"""
Genera la 2a imagen "ambiente" para productos que solo tienen una foto.

El cliente quiere 2 imagenes por producto: el recorte limpio (ya existe como
foto de estudio) + una imagen de ambiente. Como no hay fotos de oficina con
licencia para componer escenas foto-reales, se arma un fondo de ESTUDIO NEUTRO
(pared+piso en degradado, sombra de contacto y luz suave) y se posa encima el
recorte del producto. Look de e-commerce, consistente y seguro.

Por cada producto con UNA sola imagen y recorte disponible:
  - rembg saca el recorte transparente de su foto de estudio,
  - se compone sobre el fondo neutro (1100x1100),
  - se guarda  public/products/<slug>/1.webp,
  - se agrega la entrada {src,width,height,blurDataURL} a src/data/catalog.json.

Idempotente: si el producto ya tiene 2+ imagenes, se salta.
Reversible: catalog.json y los webp estan en git.

  python scripts/make-ambients.py [--limit N]

Requiere: rembg, pillow, numpy, scipy (ya instalados).
NOTA: si se vuelve a correr import-media.mjs (regenera catalog.json desde el
dump), hay que volver a correr este script despues.
"""
import sys, io, json, base64, time
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage
from rembg import remove, new_session

ROOT = Path(__file__).resolve().parent.parent
PUB = ROOT / "public"
CATALOG = ROOT / "src/data/catalog.json"
CUTS = ROOT / "src/data/cutouts.json"
REVIEW = ROOT / "_bg-review" / "ambients"
REVIEW.mkdir(parents=True, exist_ok=True)

W = H = 1100
session = new_session("isnet-general-use")
args = sys.argv[1:]
limit = int(args[args.index("--limit")+1]) if "--limit" in args else None

def pieces_count(a, w, h):
    """Masas separadas en la silueta completa. 2+ = recorte multi-pieza (malo)."""
    lbl, n = ndimage.label(a >= 40)
    if n == 0:
        return 0
    sizes = ndimage.sum(np.ones_like(lbl), lbl, range(1, n+1))
    return int((sizes >= 0.02*w*h).sum())

def cutout_transparent(src):
    img = Image.open(src).convert("RGBA")
    cut = remove(img, session=session, post_process_mask=True)
    a = np.asarray(cut.split()[-1]).astype(np.float32)
    # gate: solo un objeto. Recortes de escritorio+silla u otros multi-pieza se saltan.
    if pieces_count(a, img.width, img.height) != 1:
        return None
    binary = a >= 175
    lbl, n = ndimage.label(binary)
    if n:
        sizes = ndimage.sum(np.ones_like(lbl), lbl, range(1, n+1))
        keep = [i+1 for i, s in enumerate(sizes) if s >= max(sizes.max()*0.12, 400)]
        mask = np.isin(lbl, keep)
        soft = np.clip((a-165)/14.0, 0, 1) * mask
        am = Image.fromarray((soft*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))
        cut.putalpha(am)
    bbox = cut.getbbox()
    return cut.crop(bbox) if bbox else None

def vgrad(w, h, top, bot):
    t = np.linspace(0, 1, h)[:, None, None]
    arr = np.array(top)[None, None, :] * (1 - t) + np.array(bot)[None, None, :] * t
    return np.repeat(arr.astype(np.uint8), w, axis=1)

def studio_bg(horizon=0.64):
    hy = int(H * horizon)
    bg = np.zeros((H, W, 3), np.uint8)
    bg[:hy] = vgrad(W, hy, (244, 244, 242), (232, 232, 230))
    bg[hy:] = vgrad(W, H - hy, (228, 226, 222), (210, 208, 204))
    im = Image.fromarray(bg)
    glow = Image.new("L", (W, H), 0); ImageDraw.Draw(glow).ellipse(
        [W*0.2, -H*0.2, W*0.8, H*0.5], fill=60)
    glow = glow.filter(ImageFilter.GaussianBlur(120))
    return Image.composite(Image.new("RGB", (W, H), (255, 255, 255)), im, glow), hy

def compose(cut):
    bg, hy = studio_bg()
    # escala que ajusta: cabe en ~72% del alto y ~80% del ancho (objetos anchos incluidos)
    s = min((H*0.72)/cut.height, (W*0.80)/cut.width)
    cw, ch = max(1, int(cut.width*s)), max(1, int(cut.height*s))
    c = cut.resize((cw, ch), Image.LANCZOS)
    x = (W - cw) // 2
    y = hy - ch + int(ch*0.02)        # base del objeto apoyada en el horizonte
    # sombra de contacto bajo la base real del objeto
    cx = x + cw/2; base = hy + int(ch*0.01)
    sw, shh = cw*0.42, max(10, ch*0.045)
    sh = Image.new("L", (W, H), 0); ImageDraw.Draw(sh).ellipse(
        [cx-sw, base-shh, cx+sw, base+shh], fill=95)
    sh = sh.filter(ImageFilter.GaussianBlur(26))
    shadow = Image.new("RGBA", (W, H), (0, 0, 0, 0)); shadow.putalpha(sh)
    out = Image.alpha_composite(bg.convert("RGBA"), shadow)
    out.alpha_composite(c, (x, max(0, y)))
    return out.convert("RGB")

def blur_data(im):
    s = im.resize((16, 16))
    buf = io.BytesIO(); s.save(buf, "WEBP", quality=45)
    return "data:image/webp;base64," + base64.b64encode(buf.getvalue()).decode()

def main():
    catalog = json.loads(CATALOG.read_text(encoding="utf8"))
    cuts = json.loads(CUTS.read_text(encoding="utf8"))
    targets = [p for p in catalog["products"]
               if len(p["images"]) == 1 and p["slug"] in cuts]
    if limit:
        targets = targets[:limit]
    print(f"objetivo: {len(targets)} productos", flush=True)

    done = 0; t0 = time.time(); pairs = []
    for i, p in enumerate(targets):
        slug = p["slug"]
        src = PUB / p["images"][0]["src"].lstrip("/")
        if not src.exists():
            continue
        cut = cutout_transparent(src)
        if cut is None:
            continue
        comp = compose(cut)
        dest = PUB / "products" / slug / "1.webp"
        comp.save(dest, "WEBP", quality=82, method=6)
        p["images"].append({
            "src": f"/products/{slug}/1.webp",
            "width": W, "height": H, "blurDataURL": blur_data(comp),
        })
        done += 1
        if len(pairs) < 48:
            a = Image.open(src).convert("RGB"); a.thumbnail((360, 360))
            b = comp.copy(); b.thumbnail((360, 360))
            pairs.append((a, b, f"{slug}"))
        if (i+1) % 25 == 0:
            print(f"  {i+1}/{len(targets)} | hechas {done} | {time.time()-t0:.0f}s", flush=True)

    CATALOG.write_text(json.dumps(catalog, ensure_ascii=False, indent=1), encoding="utf8")

    # hoja de revision
    COLS, ROWS, T = 4, 6, 360
    per = COLS*ROWS
    for s in range(0, len(pairs), per):
        chunk = pairs[s:s+per]
        sheet = Image.new("RGB", (COLS*(2*T+16)+16, ROWS*(T+40)+16), (255, 255, 255))
        d = ImageDraw.Draw(sheet)
        for k, (a, b, lbl) in enumerate(chunk):
            r, c = divmod(k, COLS)
            x = 16 + c*(2*T+16); y = 16 + r*(T+40)
            sheet.paste(a, (x, y)); sheet.paste(b, (x+T+4, y))
            d.text((x, y+T+6), lbl[:46], fill=(20, 20, 20))
        sheet.save(REVIEW / f"amb_{s//per+1:02d}.png")

    print(f"\nambientes generados: {done}")
    print(f"hojas: {REVIEW}")

if __name__ == "__main__":
    main()
