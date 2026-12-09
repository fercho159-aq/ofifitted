"""
Quita el fondo de las fotos de producto que vienen con un entorno (piso,
pared, oficina borrosa) y deja el mueble/silla sobre blanco puro.

A diferencia de make-cutouts.mjs —que separa un fondo blanco por flood-fill y
se salta justamente las fotos de ambiente— aquí se usa segmentacion con red
neuronal (rembg / U^2-Net isnet-general-use), que sí entiende dónde termina el
mueble aunque el fondo sea una escena real.

Flujo por cada imagen del catálogo:
  1. rembg saca una máscara del sujeto.
  2. Se mira el fondo (los pixeles claramente fuera del sujeto) EN EL ORIGINAL:
       - si ya son casi todos blancos  -> la foto ya está limpia, NO se toca.
       - si tienen color/textura (escena) -> se procesa.
  3. Al procesar: umbral duro del alfa (mata el "lavado" gris de fondos
     borrosos), se conservan solo los componentes conexos grandes (descarta
     manchas sueltas que el modelo confunde con sujeto), borde suavizado, y se
     compone sobre blanco. Se conserva el tamaño original (no recorta), para no
     alterar el encuadre de las tarjetas.

Seguridad / reversibilidad:
  - Los .webp están en git: `git checkout -- public/products` revierte todo.
  - Además se copia cada original modificado a  _bg-backup/<ruta>.
  - Se generan hojas de contacto antes/después en  _bg-review/  para revisar.
  - NADA se sube solo; el push lo decide la persona tras revisar.

Requiere (ya instalados en esta máquina): python, rembg, pillow, numpy, scipy.
Uso:
  python scripts/quita-fondos.py            # procesa todo
  python scripts/quita-fondos.py --only <slug>
  python scripts/quita-fondos.py --limit 50 # primeras 50 (prueba)
  python scripts/quita-fondos.py --resume   # salta las ya hechas (segun reporte)
"""
import sys, json, time, shutil
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
PUB = ROOT / "public"
CATALOG = ROOT / "src/data/catalog.json"
BACKUP = ROOT / "_bg-backup"
REVIEW = ROOT / "_bg-review"
REPORT = ROOT / "_bg-review" / "reporte.json"

WHITE_BG_FRAC = 0.90   # si >=, el fondo ya es blanco -> saltar
ALPHA_T = 175          # umbral duro de alfa
COMP_FRAC = 0.12       # componentes conexos a conservar (>= frac del mayor)
COMP_MIN = 400         # ...o al menos tantos pixeles
PIECE_SOFT = 40        # alfa minima para contar una "pieza" de mobiliario
PIECE_AREA = 0.02      # una pieza cuenta si ocupa >= 2% de la imagen
WIDTH_MAX = 0.62       # si la silueta abarca mas ancho que esto -> escritorio/cuarto -> saltar
ASPECT_MAX = 1.05      # ancho/alto: >1 = objeto horizontal (escritorio/banca/cuarto) -> saltar
SOLID_MIN = 0.34       # relleno solido dentro del recuadro; por debajo = figura rota/delgada -> saltar

args = sys.argv[1:]
only = args[args.index("--only")+1] if "--only" in args else None
limit = int(args[args.index("--limit")+1]) if "--limit" in args else None
resume = "--resume" in args

from rembg import remove, new_session
session = new_session("isnet-general-use")

def bg_whiteness(orig_rgb, alpha):
    a = np.asarray(alpha)
    rgb = np.asarray(orig_rgb).astype(np.int16)
    bg = a < 20
    if bg.sum() < 50:
        return 1.0, 0.0  # casi todo sujeto -> nada que quitar
    px = rgb[bg]
    lo = px.min(axis=1); hi = px.max(axis=1)
    white = (lo > 232) & ((hi - lo) < 18)
    return float(white.mean()), float(bg.mean())

def silhouette(alpha, w, h):
    """Mira la silueta completa del sujeto (antes de filtrar componentes).
       Devuelve (n_piezas>=2%, ancho_fraccion). 2+ piezas o silueta ancha = escena/escritorio."""
    a = np.asarray(alpha)
    binary = a >= PIECE_SOFT
    lbl, n = ndimage.label(binary)
    if n == 0:
        return 0, 0.0
    sizes = ndimage.sum(np.ones_like(lbl), lbl, range(1, n+1))
    minpx = PIECE_AREA * w * h
    big = sizes >= minpx
    pieces = int(big.sum())
    keep_labels = [i+1 for i, ok in enumerate(big) if ok]
    mask = np.isin(lbl, keep_labels)
    cols = np.where(mask.any(axis=0))[0]
    rows = np.where(mask.any(axis=1))[0]
    if not cols.size:
        return pieces, 0.0, 0.0
    bw = cols.max() - cols.min() + 1
    bh = rows.max() - rows.min() + 1
    return pieces, bw / w, bw / bh  # (piezas, ancho_frac, aspecto ancho/alto)

def clean_on_white(cut):
    a = np.asarray(cut.split()[-1]).astype(np.float32)
    binary = a >= ALPHA_T
    if binary.sum() == 0:
        return None
    lbl, n = ndimage.label(binary)
    sizes = ndimage.sum(np.ones_like(lbl), lbl, range(1, n+1))
    biggest = sizes.max()
    keep = [i+1 for i, s in enumerate(sizes) if s >= max(biggest*COMP_FRAC, COMP_MIN)]
    mask = np.isin(lbl, keep)
    soft = np.clip((a - (ALPHA_T-10)) / 14.0, 0, 1) * mask
    # solidez: cuanto del recuadro del sujeto esta realmente lleno (figura rota = bajo)
    ys, xs = np.where(mask)
    bbox = (xs.max()-xs.min()+1) * (ys.max()-ys.min()+1)
    solid = float((soft > 0.78).sum()) / bbox if bbox else 0.0
    am = Image.fromarray((soft*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))
    cut2 = cut.copy(); cut2.putalpha(am)
    white = Image.new("RGBA", cut2.size, (255,255,255,255))
    return Image.alpha_composite(white, cut2).convert("RGB"), solid

def thumb(img, box=360):
    im = img.convert("RGB").copy(); im.thumbnail((box, box))
    canvas = Image.new("RGB", (box, box), (245,245,245))
    canvas.paste(im, ((box-im.width)//2, (box-im.height)//2))
    return canvas

def main():
    catalog = json.loads(CATALOG.read_text(encoding="utf8"))
    BACKUP.mkdir(exist_ok=True); REVIEW.mkdir(exist_ok=True)
    done = set()
    report = {"processed": [], "skipped_white": 0, "skipped_nobg": 0, "skipped_multi": 0, "errors": []}
    if resume and REPORT.exists():
        prev = json.loads(REPORT.read_text(encoding="utf8"))
        report = prev
        done = {(p["slug"], p["i"]) for p in prev["processed"]}

    products = [p for p in catalog["products"] if p["images"] and (not only or p["slug"] == only)]
    if limit: products = products[:limit]

    pairs = []  # (antes_thumb, despues_thumb, etiqueta) para hojas de contacto
    t0 = time.time(); seen = 0
    for pi, p in enumerate(products):
        for i, image in enumerate(p["images"]):
            if (p["slug"], i) in done: continue
            seen += 1
            src = PUB / image["src"].lstrip("/")
            if not src.exists():
                report["errors"].append({"slug": p["slug"], "i": i, "err": "falta archivo"}); continue
            try:
                img = Image.open(src).convert("RGBA")
                cut = remove(img, session=session, post_process_mask=True)
                fw, fbg = bg_whiteness(img.convert("RGB"), cut.split()[-1])
                if fbg < 0.02:
                    report["skipped_nobg"] += 1; continue
                if fw >= WHITE_BG_FRAC:
                    report["skipped_white"] += 1; continue
                # solo objeto individual: silueta completa debe ser UNA pieza y angosta.
                # 2+ piezas = varios muebles; silueta ancha = escritorio/cuarto. Ambos se saltan.
                pieces, wfrac, aspect = silhouette(cut.split()[-1], img.width, img.height)
                if pieces != 1 or wfrac > WIDTH_MAX or aspect > ASPECT_MAX:
                    report["skipped_multi"] += 1; continue
                res = clean_on_white(cut)
                if res is None:
                    report["skipped_nobg"] += 1; continue
                comp, solid = res
                if solid < SOLID_MIN:   # figura rota / fragmentada -> no publicar
                    report["skipped_multi"] += 1; continue
                # respaldo + escritura
                bdest = BACKUP / image["src"].lstrip("/")
                bdest.parent.mkdir(parents=True, exist_ok=True)
                if not bdest.exists(): shutil.copy2(src, bdest)
                comp.save(src, "WEBP", quality=86, method=6)
                report["processed"].append({"slug": p["slug"], "i": i, "fw": round(fw,2)})
                pairs.append((thumb(img), thumb(comp), f"{p['slug']} #{i}"))
            except Exception as e:
                report["errors"].append({"slug": p["slug"], "i": i, "err": str(e)})
        if (pi+1) % 50 == 0:
            el = time.time()-t0
            print(f"  {pi+1}/{len(products)} prod | {seen} img | hechas {len(report['processed'])} | {el:.0f}s", flush=True)
            REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding="utf8")

    # hojas de contacto (antes|despues), 4 pares por fila, 6 filas por hoja
    COLS, ROWS, T = 4, 6, 360
    per = COLS*ROWS
    for s in range(0, len(pairs), per):
        chunk = pairs[s:s+per]
        sheet = Image.new("RGB", (COLS*(2*T+16)+16, ROWS*(T+40)+16), (255,255,255))
        d = ImageDraw.Draw(sheet)
        for k,(a,b,lbl) in enumerate(chunk):
            r,c = divmod(k, COLS)
            x = 16 + c*(2*T+16); y = 16 + r*(T+40)
            sheet.paste(a,(x,y)); sheet.paste(b,(x+T+4,y))
            d.text((x, y+T+6), lbl[:46], fill=(20,20,20))
        sheet.save(REVIEW / f"hoja_{s//per+1:02d}.png")

    REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=1), encoding="utf8")
    print(f"\nTotal productos: {len(products)} | imagenes vistas: {seen}")
    print(f"  procesadas (escena->blanco): {len(report['processed'])}")
    print(f"  saltadas ya-blancas: {report['skipped_white']}")
    print(f"  saltadas render-de-cuarto (multi-mueble): {report['skipped_multi']}")
    print(f"  saltadas sin-fondo/sujeto-lleno: {report['skipped_nobg']}")
    print(f"  errores: {len(report['errors'])}")
    print(f"  hojas de revision: {REVIEW}")

if __name__ == "__main__":
    main()
