"""
Cruza los nombres que salen de los primeros PDFs de /public/catalogos
contra los títulos del dump para decidir qué productos se publican y
a qué catálogo pertenecen.

Genera `src/data/catalog-overrides.json` con dos listas:
- hidden: slugs que no aparecen en ninguno de los PDFs analizados y
  deben esconderse del sitio.
- catalogsByProduct: { productSlug: [catalogSlug, ...] } con los PDFs
  publicados donde cada producto aparece.

Uso:
    python scripts/match-catalogs.py

Es una heurística por nombre: un producto cuenta como "aparece" si al
menos uno de sus tokens distintivos del título (quitando palabras de
categoría y atributo) se encuentra como palabra completa dentro del
texto normalizado del PDF. Falsos positivos y negativos son posibles;
revisa visualmente el resultado antes de publicar.

Regla del cliente (estricta): lo que no se confirma en los 4 catálogos
no se publica. Por eso los productos cuyo título no tiene tokens
distintivos (ej. "Sillón", "Escritorio", "Locker") también se ocultan,
no se dejan visibles: no hay forma de confirmar que estén en un PDF.

Requiere `pypdf` (pip install pypdf).
"""
import json
import re
import unicodedata
from pathlib import Path

import pypdf

ROOT = Path(__file__).resolve().parent.parent
CATALOG = ROOT / "src/data/catalog.json"
PDFS = ROOT / "public/catalogos"
OUT = ROOT / "src/data/catalog-overrides.json"

# Mismo orden que `getCatalogs()` en `src/lib/catalogs.ts`: destacados
# primero. Son los cuatro PDFs de sillería que el cliente autorizó
# cruzar; el quinto (Colección de Diseño / Labenze) se publica pero
# no entra en el match porque cambia la nomenclatura.
PDF_SLUGS = [
    "silleria-black",
    "silleria-econo",
    "catalogo-ofifitted-2026",
    "sillas-bancos-trabajo",
]

STOP = {
    # Genéricos de categoría
    "SILLA", "SILLAS", "SILLON", "SILLONES", "MESA", "MESAS", "ESCRITORIO",
    "ESCRITORIOS", "LOCKER", "LOCKERS", "ARCHIVERO", "ARCHIVEROS", "ANAQUEL",
    "ARMARIO", "BANCA", "BANCO", "BANCOS", "GABINETE", "CREDENZA", "LIBRERO",
    "LIBREROS", "RECEPCION", "RECEPCIONES", "ESTANTE", "ESTANTERIA",
    "CAJONERA", "CAJONERAS", "CAJA", "FUERTE", "FUERTES", "MODULAR",
    # Puestos y espacios
    "DIRECTIVO", "DIRECTIVOS", "DIRECTIVA", "DIRECTIVAS",
    "EJECUTIVO", "EJECUTIVOS", "EJECUTIVA", "EJECUTIVAS",
    "OPERATIVO", "OPERATIVOS", "OPERATIVA", "OPERATIVAS",
    "VISITA", "VISITAS", "VESTIDOR", "VESTIDORES",
    "INFANTIL", "ESCOLAR", "INDUSTRIAL", "INDUSTRIALES",
    "OFICINA", "OFICINAS",
    # Materiales y acabados
    "METALICO", "METALICOS", "METALICA", "METALICAS", "METAL",
    "MADERA", "PIEL", "TELA", "MALLA", "VINIL", "CROMO", "CROMADO",
    "CROMADA", "NEGRO", "NEGRA", "BLANCO", "BLANCA", "GRIS", "AZUL",
    "ROJO", "ROJA", "AMARILLO", "VERDE", "CAFE", "MARRON", "BEIGE",
    "ACERO", "INOX", "INOXIDABLE",
    # Conectores y comunes
    "CON", "SIN", "DEL", "DELL", "LAS", "LOS", "PARA", "POR", "UNA",
    "UNO", "ESTA", "ESTE", "ESTO", "ESA", "ESE", "SUS", "SUR", "QUE",
    "MAS", "MENOS", "SOBRE", "BAJO", "ENTRE", "HASTA", "DESDE", "COMO",
    "SER", "HABER", "TENER", "LINEA", "LINEAS", "COLECCION", "MODELO",
    "MODELOS", "SERIE",
    # Formatos / medidas
    "PLAZA", "PLAZAS", "GAVETAS", "GAVETA", "PUERTAS", "PUERTA",
    "NIVELES", "NIVEL", "CAJONES", "CAJON", "ANCHO", "LARGO", "ALTO",
    # Garantías y textos de PDF
    "GARANTIA", "PRECIO", "UNITARIO", "PUBLICO", "IVA", "WHATSAPP",
    "OFICINA", "CARACTERISTICAS", "COLORES", "DISPONIBLES",
    "CERTIFICACIONES", "RETAPIZABLE", "TAPIZADO", "TAPIZADA",
    "DIMENSIONES", "RESISTENCIA", "PESO", "SUGERIDO", "MEDIDAS",
    "CANTIDAD", "CAJA", "PZA", "PZAS", "PIEZA", "PIEZAS",
    "NUEVO", "NUEVA", "INCLUYE", "INCLUYEN",
    # Marca
    "OFIFITTED", "OFIFFITED",
}

TOK_RE = re.compile(r"[A-Z][A-Z0-9/\-]{2,}")


def nfkd(s: str) -> str:
    nf = unicodedata.normalize("NFKD", s)
    nf = "".join(c for c in nf if not unicodedata.combining(c))
    return nf.upper()


def pdf_text(path: Path) -> str:
    r = pypdf.PdfReader(str(path))
    out = []
    for page in r.pages:
        try:
            raw = page.extract_text() or ""
            # pypdf mete bytes latin interpretados como utf-8; roundtrip best-effort.
            raw = raw.encode("latin1", errors="ignore").decode("utf-8", errors="ignore") or raw
            out.append(raw)
        except Exception:
            pass
    return nfkd("\n".join(out))


def title_distinctive(title: str) -> set[str]:
    up = nfkd(title)
    tokens = set(TOK_RE.findall(up))
    return {t for t in tokens if t not in STOP and len(t) >= 3}


def main() -> None:
    catalog = json.loads(CATALOG.read_text(encoding="utf-8"))
    products = catalog["products"]

    texts = {slug: pdf_text(PDFS / f"{slug}.pdf") for slug in PDF_SLUGS}
    print("Texto normalizado por PDF:")
    for slug, t in texts.items():
        print(f"  {slug:30} {len(t):8} chars")

    catalogs_by_prod: dict[str, list[str]] = {}
    hidden: list[str] = []
    tokenless = 0

    for p in products:
        tokens = title_distinctive(p["title"])
        if not tokens:
            # Sin tokens distintivos no se puede confirmar en ningún PDF.
            # Regla estricta del cliente: se oculta en vez de publicarse.
            tokenless += 1
            hidden.append(p["slug"])
            continue

        for slug, text in texts.items():
            for tok in tokens:
                if re.search(rf"(?<![A-Z0-9]){re.escape(tok)}(?![A-Z0-9])", text):
                    catalogs_by_prod.setdefault(p["slug"], []).append(slug)
                    break

        if p["slug"] not in catalogs_by_prod:
            hidden.append(p["slug"])

    total = len(products)
    visible = total - len(hidden)
    print(f"\nTotal productos: {total}")
    print(f"Sin tokens distintivos (ocultos, estricto): {tokenless}")
    print(f"Visibles (todos con match en los 4 PDFs): {visible}")
    print(f"Ocultos: {len(hidden)}")

    overrides = {
        "generatedAt": "2026-12-08",
        "generatedBy": "scripts/match-catalogs.py",
        "pdfsAnalyzed": PDF_SLUGS,
        "hiddenPolicy": "strict: tokenless y sin-match ocultos",
        "hidden": sorted(hidden),
        "catalogsByProduct": {
            k: sorted(set(v)) for k, v in sorted(catalogs_by_prod.items())
        },
    }
    OUT.write_text(json.dumps(overrides, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"\nEscrito: {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
