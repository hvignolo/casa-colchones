"""Genera los productos Super Espuma (colchones + sommiers con box Reposar).

Precio al público = precio de lista + GANANCIA % (la vigente se cambia en el panel:
                    Configuración → Ganancia por Marca).
Precio tarjeta    = contado × 1.4 (TARJETA_FACTOR de la app).
Sommier           = contado colchón + contado del/los box Reposar (como hace la app).

Uso:
  curl -s "https://firestore.googleapis.com/v1/projects/casa-colchones/databases/(default)/documents/products?pageSize=1000" > raw.json
  (convertir raw.json a una lista simple de productos -> products.json)
  python3 generar_productos.py products.json superespuma.json

products.json son los productos actuales (se usan para los precios de los box Reposar y
para numerar los id). superespuma.json es la salida, lista para escribir en `products`
(id del documento = codigo).
"""
import json, sys

PRODUCTS = json.load(open(sys.argv[1]))          # productos actuales de Firestore
OUT = sys.argv[2]
TARJETA = 1.4
GANANCIA = 80
GANANCIA_MODELO = {"LEGADO": 100}   # modelos con ganancia propia
MARCA = "Super Espuma"
FUENTE = "Catálogo Superspuma Argentina 2026 + Lista mayorista Posadas nov-2026 + web Superspuma (dic-2026, prevalece)"

by_code = {p["codigo"]: p for p in PRODUCTS}
next_id = max(p["id"] for p in PRODUCTS) + 1

# Nombre según densidad (kg/m³): 20 = media, 25 = alta, 26 a 29 = alta plus, 30 o más = altísima.
# --- Fichas por modelo (catálogo; lo que no está en el catálogo sale de las notas del análisis) ---
M = {}
M["NEW PAMPA"] = dict(
    subtipo="Espuma Baja Densidad",
    detalles="Descanso simple, práctico y accesible. Una opción económica y funcional, ideal para quienes buscan comodidad básica y un soporte liviano para el uso diario.",
    ficha=dict(tecnologia="Espuma", densidad=14, pesoPorLado=60, alturaColchon=20,
               medidasDisponibles=["80x190", "100x190", "130x190", "140x190"]))
M["JORDAN"] = dict(
    nombre="JORDÁN ESTÁNDAR", subtipo="Espuma Media Densidad",
    detalles="Práctico, funcional y cómodo. Un colchón pensado para quienes buscan un descanso confiable todos los días con la firmeza justa y una estructura liviana.",
    ficha=dict(tecnologia="Espuma", densidad=18, pesoPorLado=70, alturaColchon=20, alturaConjunto=50,
               garantia="6 meses", tejido="Tricot", colores=["Azul", "Bordó"],
               medidasDisponibles=["80x190", "100x190", "130x190", "140x190"]))
M["JORDAN EURO"] = dict(
    nombre="JORDÁN EURO", subtipo="Espuma Media Densidad",
    detalles="Una opción que combina soporte y comodidad en la medida justa. Su diseño con euro pillow suma una sensación extra de confort para disfrutar de noches más relajadas.",
    ficha=dict(tecnologia="Espuma", densidad=20, pesoPorLado=90, pillow="Falso euro pillow", alturaColchon=26,
               alturaConjunto=56, garantia="6 meses", tejido="Tricot", colores=["Azul", "Bordó"],
               medidasDisponibles=["80x190", "100x190", "130x190", "140x190"]))
_luna = "El sommier indicado para quienes buscan comodidad y al mismo tiempo el soporte adecuado para un buen descanso. Con diseño moderno y elegante para crear un espacio armónico."
M["LUNA SOFT 20"] = dict(
    subtipo="Espuma Media Densidad", detalles=_luna,
    ficha=dict(tecnologia="Espuma", densidad=20, pesoPorLado=90, alturaColchon=20, alturaConjunto=50,
               garantia="1 año", medidasDisponibles=["80x190", "100x190", "130x190", "140x190"]))
M["LUNA SOFT 25"] = dict(
    subtipo="Espuma Media Densidad", detalles=_luna,
    ficha=dict(tecnologia="Espuma", densidad=20, pesoPorLado=90, alturaColchon=25, alturaConjunto=55,
               garantia="1 año", medidasDisponibles=["80x190", "100x190", "130x190", "140x190"]))
M["NILO 24"] = dict(
    subtipo="Espuma Alta Densidad",
    detalles="Colchón de espuma de la línea Nilo, de 24 cm de altura.",
    ficha=dict(tecnologia="Espuma", alturaColchon=24,
               medidasDisponibles=["80x190", "100x190", "130x190", "140x190"]))
M["NILO PILLOW"] = dict(
    subtipo="Espuma de Altísima Densidad",
    detalles="Pensado para quienes buscan equilibrio entre firmeza y comodidad. Su diseño con pillow y espuma de altísima densidad ofrece estabilidad y confort para un descanso pleno.",
    ficha=dict(tecnologia="Espuma", densidad=30, pesoPorLado=100, pillow="Doble pillow top", alturaColchon=28,
               alturaConjunto=58, garantia="1 año", tejido="Jackard",
               medidasDisponibles=["80x190", "100x190", "130x190", "140x190", "160x190"]))
M["HARMONY"] = dict(
    subtipo="Espuma Alta Densidad Plus",
    detalles="Diseñado para brindar un descanso cómodo y saludable. Su excelente espuma de alta densidad plus y tela anti ácaros acompañan cada noche con suavidad, frescura y el soporte ideal para dormir mejor.",
    ficha=dict(tecnologia="Espuma", densidad=27, pesoPorLado=100, alturaColchon=27, alturaConjunto=63,
               antiAcaros=True, garantia="18 meses", colores=["Gris", "Beige"],
               medidasDisponibles=["140x190", "160x200", "200x200"]))
M["SS30"] = dict(
    subtipo="Espuma de Altísima Densidad",
    detalles="Un descanso superior con mayor altura y confort. Su estructura de espuma de altísima densidad junto al euro pillow brinda soporte firme y una sensación envolvente al descansar.",
    ficha=dict(tecnologia="Espuma", densidad=30, pesoPorLado=100, pillow="Euro pillow top", alturaColchon=30,
               alturaConjunto=58, antiAcaros=True, garantia="1 año",
               medidasDisponibles=["80x190", "100x190", "130x190", "140x190", "160x190", "160x200", "200x200"]))
M["SUPER FIRME"] = dict(
    subtipo="Espuma de Altísima Densidad",
    detalles="Es la combinación perfecta entre firmeza y confort. Su estructura de alta densidad brinda un soporte sólido, mientras su pillow top aporta una capa extra de suavidad para un descanso equilibrado.",
    # Altura: la lista dice 28 cm (código x028); catálogo y web publican 30 cm (conjunto 58) -> se usa 30.
    ficha=dict(tecnologia="Espuma aglomerada alta densidad", pesoPorLado=150, pillow="Euro pillow top", alturaColchon=30,
               alturaConjunto=58, antiAcaros=True, garantia="2 años", tejido="Punto",
               medidasDisponibles=["80x190", "100x190", "130x190", "140x190", "160x190"]))
M["TITANIUM"] = dict(
    subtipo="Resortes Tradicionales",
    detalles="La resistencia de los resortes Bonell combinada con confort y frescura. Su tela anti ácaros y estructura reforzada brindan soporte y durabilidad para un descanso seguro.",
    ficha=dict(tecnologia="Resortes Bonnell", pesoPorLado=90, alturaColchon=29, alturaConjunto=66,
               antiAcaros=True, garantia="1 año", colores=["Azul", "Rojo", "Gris"],
               medidasDisponibles=["140x190"]))
M["IMPULSE"] = dict(
    subtipo="Resortes Tradicionales",
    detalles="Colchón de resortes Bonnell de 27 cm.",
    ficha=dict(tecnologia="Resortes Bonnell", pesoPorLado=90, alturaColchon=27))
M["LEGADO"] = dict(
    subtipo="Resortes Individuales",
    detalles="Colchón de resortes pocket con espuma viscoelástica y tela anti ácaros, de 35 cm.",
    ficha=dict(tecnologia="Resortes Pocket", pesoPorLado=115, alturaColchon=35, viscoelastica=True, antiAcaros=True))
M["COLCHON LISO TNT 13"] = dict(
    nombre="COLCHÓN LISO TNT 13", subtipo="Espuma Baja Densidad",
    detalles="Colchón de espuma liso, tela TNT, 13 cm.", ficha=dict(tecnologia="Espuma", alturaColchon=13))
M["COLCHON LISO TNT 17"] = dict(
    nombre="COLCHÓN LISO TNT 17", subtipo="Espuma Baja Densidad",
    detalles="Colchón de espuma liso, tela TNT, 17 cm.",
    ficha=dict(tecnologia="Espuma densidad media", pesoPorLado=40, alturaColchon=17, tejido="Alg/Pol"))
M["CUNA TNT"] = dict(
    nombre="COLCHÓN CUNA TNT", subtipo="Para Bebés",
    detalles="Colchón de cuna de espuma, tela TNT, 8 cm.", ficha=dict(tecnologia="Espuma", alturaColchon=8))
M["CUNA SIESTA"] = dict(
    nombre="COLCHÓN CUNA SIESTA", subtipo="Para Bebés",
    detalles="Colchón de cuna de espuma, tela Siesta, 8 cm.", ficha=dict(tecnologia="Espuma", alturaColchon=8))

# --- Lista de precios (precio de lista del colchón; NO se toman los conjuntos ni bases) ---
# (modelo, ancho, largo, precio_lista)
LISTA = [
    ("NEW PAMPA", 80, 190, 82800), ("NEW PAMPA", 100, 190, 109250), ("NEW PAMPA", 130, 190, 139150), ("NEW PAMPA", 140, 190, 149500),
    ("JORDAN", 80, 190, 100300), ("JORDAN", 100, 190, 126260), ("JORDAN", 130, 190, 160015), ("JORDAN", 140, 190, 177000),
    ("JORDAN EURO", 80, 190, 128620), ("JORDAN EURO", 100, 190, 165200), ("JORDAN EURO", 130, 190, 226560), ("JORDAN EURO", 140, 190, 240720),
    ("LUNA SOFT 20", 80, 190, 143000), ("LUNA SOFT 20", 100, 190, 176000), ("LUNA SOFT 20", 130, 190, 213400), ("LUNA SOFT 20", 140, 190, 236500),
    ("LUNA SOFT 25", 80, 190, 156200), ("LUNA SOFT 25", 100, 190, 198000), ("LUNA SOFT 25", 130, 190, 253000), ("LUNA SOFT 25", 140, 190, 266200),
    ("NILO 24", 80, 190, 203500), ("NILO 24", 100, 190, 242000), ("NILO 24", 130, 190, 302500), ("NILO 24", 140, 190, 310200),
    ("NILO PILLOW", 80, 190, 264000), ("NILO PILLOW", 100, 190, 330000), ("NILO PILLOW", 130, 190, 405900), ("NILO PILLOW", 140, 190, 426800), ("NILO PILLOW", 160, 190, 524700),
    ("HARMONY", 140, 190, 386014), ("HARMONY", 160, 200, 456435), ("HARMONY", 200, 200, 571196),
    ("SS30", 140, 190, 449280), ("SS30", 160, 190, 513000), ("SS30", 200, 200, 675000),
    ("SUPER FIRME", 80, 190, 288360), ("SUPER FIRME", 100, 190, 351000), ("SUPER FIRME", 130, 190, 475610),
    ("SUPER FIRME", 140, 190, 498258), ("SUPER FIRME", 160, 190, 550800), ("SUPER FIRME", 160, 200, 579800),
    ("TITANIUM", 140, 190, 421200), ("TITANIUM", 160, 200, 506707),
    ("IMPULSE", 80, 190, 237638), ("IMPULSE", 100, 190, 329178),
    ("LEGADO", 140, 190, 497527),
    ("COLCHON LISO TNT 13", 80, 190, 55200),
    ("COLCHON LISO TNT 17", 80, 190, 69600), ("COLCHON LISO TNT 17", 100, 190, 85200),
    ("COLCHON LISO TNT 17", 130, 190, 110400), ("COLCHON LISO TNT 17", 140, 190, 118800),
    ("CUNA TNT", 60, 100, 30597), ("CUNA TNT", 70, 100, 34082), ("CUNA TNT", 60, 120, 38679), ("CUNA TNT", 60, 130, 41149),
    ("CUNA SIESTA", 60, 100, 34436), ("CUNA SIESTA", 70, 100, 42712), ("CUNA SIESTA", 60, 120, 40800), ("CUNA SIESTA", 60, 130, 44027),
]

# --- Box Reposar por medida (los que ya están en la base) ---
BOX = {
    (80, 190): ["500085"],              # BOX EXTRA 080
    (100, 190): ["500092"],             # BOX EXTRA 100
    (140, 190): ["500095"],             # BOX EXTRA 140
    (160, 190): ["500085", "500085"],   # 2 × BOX EXTRA 080 (80x190)
    (160, 200): ["500096", "500096"],   # 2 × BOX T CLAS 080 (80x200), igual que los sommiers 160 de Reposar
    (200, 200): ["500461", "500461"],   # 2 × BOX BERLIN 100x2, igual que los sommiers 200 de Reposar
    # 130x190: Reposar no tiene box de 130 -> no se arma sommier
}
NO_SOMMIER = {"CUNA TNT", "CUNA SIESTA"}

IMG = {  # imágenes genéricas ya usadas en la base (se reemplazan desde el panel)
    "COLCHONES": "https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=500&h=400&fit=crop",
    "SOMMIERS": "https://images.unsplash.com/photo-1505693314120-0d443641fde1?w=500&h=400&fit=crop",
}

# Fotos reales por modelo (recortadas de la web y del catálogo de Superspuma; viven en public/productos/superespuma/)
FOTOS_BASE = "https://hvignolo.github.io/casa-colchones/productos/superespuma/"
FOTO = {"NILO PILLOW": "nilo", "HARMONY": "harmony", "SS30": "ss30", "SUPER FIRME": "superfirme", "TITANIUM": "titanium",
        "NEW PAMPA": "newpampa", "JORDAN": "jordan", "JORDAN EURO": "jordaneuro",
        "LUNA SOFT 20": "lunasoft", "LUNA SOFT 25": "lunasoft"}
def foto(modelo, tipo):
    return f"{FOTOS_BASE}{FOTO[modelo]}.jpg" if modelo in FOTO else IMG[tipo]

def r2(x): return round(x + 1e-9, 2)
def slug(s): return "".join(ch for ch in s.upper() if ch.isalnum())
def medida_tag(w, l):
    return f"{w:03d}" if l == 190 and w <= 140 else f"{w}x{l}"

out, skipped = [], []
for modelo, w, l, lista in LISTA:
    info = M[modelo]
    nombre_base = info.get("nombre", modelo)
    tag = medida_tag(w, l) if not modelo.startswith("CUNA") else f"{w}x{l}"
    alto = info["ficha"].get("alturaColchon")
    medidas = f"{w:03d} x {l} x {alto}" if w >= 80 else f"{w} x {l} x {alto}"
    codigo = f"SE-{slug(modelo)}-{w}{'' if l == 190 else 'x' + str(l)}"
    contado = r2(lista * (1 + GANANCIA_MODELO.get(modelo, GANANCIA) / 100))
    ficha = dict(info["ficha"], fuente=FUENTE)
    col = dict(id=next_id, codigo=codigo, nombre=f"{nombre_base} {tag}", medidas=medidas, tipo="COLCHONES",
               subtipo=info["subtipo"], precioContado=contado, precioTarjeta=r2(contado * TARJETA),
               detalles=info["detalles"], image=foto(modelo, "COLCHONES"), marca=MARCA, stock=0, minStock=0, ficha=ficha)
    next_id += 1
    out.append(col)

    if modelo in NO_SOMMIER:
        continue
    boxes = BOX.get((w, l))
    if not boxes:
        skipped.append(f"{col['nombre']} (no hay box Reposar {w}x{l})")
        continue
    total = r2(contado + sum(by_code[b]["precioContado"] for b in boxes))
    box_names = by_code[boxes[0]]["nombre"].title().replace("Box ", "box ")
    cant = f"{len(boxes)} {box_names}" if len(boxes) == 1 else f"{len(boxes)} {box_names}"
    sficha = {k: v for k, v in ficha.items() if k != "alturaConjunto"}
    out.append(dict(id=next_id, codigo=f"SOM-{codigo}", nombre=f"Sommier {col['nombre']}", medidas=medidas,
                    tipo="SOMMIERS", subtipo=info["subtipo"], precioContado=total, precioTarjeta=r2(total * TARJETA),
                    detalles=f"Sommier completo con colchón {col['nombre']} (Super Espuma) y {cant} (Reposar) incluido.",
                    image=foto(modelo, "SOMMIERS"), marca=MARCA, stock=0, minStock=0, componentes=[codigo] + boxes, ficha=sficha))
    next_id += 1

codes = [p["codigo"] for p in out]
assert len(codes) == len(set(codes)) and not (set(codes) & set(by_code)), "código duplicado"
json.dump(out, open(OUT, "w"), ensure_ascii=False, indent=1)
print(len(out), "productos:", sum(p["tipo"] == "COLCHONES" for p in out), "colchones,",
      sum(p["tipo"] == "SOMMIERS" for p in out), "sommiers")
print("Sin sommier:", *skipped, sep="\n  ")
for p in out:
    print(f"{p['id']:>4} {p['codigo']:<28} {p['nombre']:<38} {p['medidas']:<16} {p['precioContado']:>12,.0f}  {p.get('componentes','')}")
