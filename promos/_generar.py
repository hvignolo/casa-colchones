"""Genera los afiches de la promo (1080x1920). Uso: python3 _generar.py

Todo lo que suele cambiar está en CONFIG y PRODUCTOS: descuento, vigencia, contacto y precios.
"""
import math, random

# ---------------------------------------------------------------- CONFIG
DESCUENTO = 35            # % de descuento sobre el precio de contado
VIGENCIA = "Promo válida hasta el 31/12/2026 o hasta agotar stock."
WHATSAPP = ""             # ej. "379 4123456" (si queda vacío, no se muestra el número)
DIRECCION = ""            # ej. "Av. Siempre Viva 123"
REDONDEO = 100            # el precio "Antes" se redondea hacia arriba a este múltiplo

# precio = precio de VENTA real (contado de la tienda, Firestore). Es el que se muestra como "HOY".
# sello = (destacado, texto) sello plateado para modelos sin "premium".
# altura = si está, se destaca con un sello grande "XX cm de altura".
# premium = sello dorado (solo modelos de gama alta: espuma de altísima densidad, resortes pocket).
# sommier = precio contado del sommier completo (colchón + base). foto_base: la foto muestra base.
# El "Antes" se calcula: precio / (1 - DESCUENTO), redondeado hacia arriba.
PRODUCTOS = [
  dict(slug="impulse", nombre="Impulse", linea="Resortes Bonnell", plaza="1 plaza", medida="80 × 190 × 27 cm",
       precio=427748.40, sommier=558223.01, premium="", altura=27, foto_base="", img="img/impulse.png",
       datos=[("resorte", "Resortes Bonnell"), ("altura", "27 cm de altura"), ("peso", "90 kg por lado")]),
  dict(slug="nilo-pillow", nombre="Nilo Pillow", linea="Espuma de altísima densidad", plaza="Plaza y media", medida="100 × 190 × 28 cm",
       precio=594000, sommier=743568.44, premium="Línea Premium", altura=28, foto_base="La foto incluye base de referencia", img="img/nilo.png",
       datos=[("pillow", "Doble pillow top"), ("densidad", "Densidad 30"), ("peso", "100 kg por lado")]),
  dict(slug="harmony", nombre="Harmony Euro", linea="Espuma de alta densidad plus", plaza="2 ½ plazas", medida="140 × 190 × 27 cm",
       precio=694825.20, sommier=885763.64, premium="", sello=("Antiácaros", "18 meses de garantía"), foto_base="La foto incluye base de referencia", img="img/harmony.png",
       datos=[("escudo", "Tela antiácaros"), ("densidad", "Densidad 27"), ("garantia", "18 meses de garantía")]),
  dict(slug="legado", nombre="Legado", linea="Resortes pocket + viscoelástica", plaza="2 ½ plazas", medida="140 × 190 × 35 cm",
       precio=895548.60, sommier=1086487.04, premium="Resortes Premium", altura=35, foto_base="La foto incluye base y respaldo de referencia", img="img/legado.png",
       datos=[("resorte", "Resortes pocket"), ("visco", "Viscoelástica"), ("escudo", "Tela antiácaros")]),
]

# ---------------------------------------------------------------- helpers
def ars(n): return "$" + f"{round(n):,}".replace(",", ".")
def antes(p): return math.ceil(p / (1 - DESCUENTO / 100) / REDONDEO) * REDONDEO
def promo(p): return p

ICONOS = {  # trazos simples 24x24
  "resorte": '<path d="M6 4h12M6 20h12M8 4c8 1.5 8 3.5 0 5s8 3.5 0 5 8 3.5 0 5"/>',
  "altura": '<path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4"/>',
  "peso": '<path d="M7 8h10l2 12H5L7 8Z"/><circle cx="12" cy="5.5" r="2.5"/>',
  "pillow": '<path d="M3 9c3-3 15-3 18 0v6c-3 3-15 3-18 0V9Z"/><path d="M3 12h18"/>',
  "densidad": '<rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="8" cy="10" r="1"/><circle cx="12" cy="13" r="1"/><circle cx="16" cy="10" r="1"/><circle cx="9" cy="15" r="1"/><circle cx="15" cy="15" r="1"/>',
  "escudo": '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3Z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  "garantia": '<circle cx="12" cy="9" r="6"/><path d="M8.5 14 7 21l5-2.5L17 21l-1.5-7"/>',
  "visco": '<path d="M3 15c2-4 5-4 7 0s5 4 7 0 3-3 4-2"/><path d="M3 9c2-4 5-4 7 0s5 4 7 0 3-3 4-2"/>',
}
CORONA = '<svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5L3 8Z"/></svg>'

def icono(k, size=40, color="currentColor"):
    return f'<svg width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="{color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">{ICONOS[k]}</svg>'

WA = '<svg viewBox="0 0 32 32" fill="currentColor"><path d="M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.9 2 7L3 29l6.4-2c2 1.1 4.3 1.7 6.6 1.7 7.2 0 13-5.7 13-12.8S23.2 3 16 3Zm0 23.4c-2.1 0-4.1-.6-5.8-1.7l-.4-.3-3.8 1.2 1.2-3.7-.3-.4a10.5 10.5 0 0 1-1.8-5.8C5.1 10 10 5.3 16 5.3S26.9 10 26.9 15.8 22 26.4 16 26.4Zm6-7.8c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2l-1 1.2c-.2.2-.4.2-.7.1a8.8 8.8 0 0 1-4.4-3.8c-.3-.6.3-.5 1-1.7.1-.2 0-.4 0-.5l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.2-1.2 2.9s1.2 3.3 1.4 3.6c.2.2 2.4 3.7 5.9 5.1 2.2.9 3 1 4.1.8.7-.1 1.9-.8 2.2-1.5.3-.7.3-1.4.2-1.5-.1-.1-.3-.2-.6-.4Z"/></svg>'

def garland():
    """Guirnalda de luces que cuelga de arriba."""
    out = ['<svg class="garland" viewBox="0 0 1080 150" xmlns="http://www.w3.org/2000/svg">']
    cols = ["#F2B632", "#FFFFFF", "#F8E2AE", "#FF8A65", "#9FE0C9"]
    for (x0, x1, sag) in [(-40, 560, 70), (520, 1120, 70)]:
        cx = (x0 + x1) / 2
        out.append(f'<path d="M{x0} 6 Q{cx} {sag*2} {x1} 6" fill="none" stroke="#1b2a2b" stroke-width="3" opacity=".8"/>')
        for k in range(1, 9):
            t = k / 9
            x = (1-t)**2*x0 + 2*(1-t)*t*cx + t*t*x1
            y = (1-t)**2*6 + 2*(1-t)*t*sag*2 + t*t*6
            c = cols[(k + int(x0 > 0)) % len(cols)]
            out.append(f'<g><circle cx="{x:.0f}" cy="{y+16:.0f}" r="20" fill="{c}" opacity=".28" filter="blur(6px)"/>'
                       f'<rect x="{x-5:.0f}" y="{y-2:.0f}" width="10" height="9" rx="2" fill="#2b3b3c"/>'
                       f'<ellipse cx="{x:.0f}" cy="{y+16:.0f}" rx="8" ry="11" fill="{c}"/>'
                       f'<ellipse cx="{x-2.5:.0f}" cy="{y+12:.0f}" rx="2.5" ry="4" fill="#fff" opacity=".7"/></g>')
    out.append('</svg>')
    return "".join(out)

def bokeh(seed):
    random.seed(seed)
    cols = ["242,182,50", "248,226,174", "255,255,255", "159,189,188"]
    out = ['<div class="bokeh">']
    for _ in range(22):
        r = random.randint(14, 70); x = random.randint(-40, 1080); y = random.randint(120, 1900)
        c = random.choice(cols); o = random.uniform(.06, .2)
        out.append(f'<i style="left:{x}px;top:{y}px;width:{r*2}px;height:{r*2}px;'
                   f'background:radial-gradient(circle,rgba({c},{o*1.6:.2f}),rgba({c},{o:.2f}) 60%,transparent 72%)"></i>')
    out.append('</div><div class="snow"></div>')
    return "".join(out)

LOCK = ('<div class="lock"><img src="img/logo-mark.svg" alt=""><div><small>LA CASA DE LOS</small>'
        '<b>Colchones</b><em>Sommiers &amp; Descanso</em></div></div>')

def seal(style):
    return (f'<div class="seal" style="{style}"><small>LANZAMIENTO</small>'
            f'<b>{DESCUENTO}<sup>%</sup></b><span>OFF</span></div>')

def contacto():
    partes = [x for x in [f"WhatsApp {WHATSAPP}" if WHATSAPP else "", DIRECCION] if x]
    return " · ".join(partes)

def legado_svg(w=940):
    """Corte ilustrativo del Legado (no hay foto publicada): capas + resortes pocket."""
    pockets = []
    for i in range(16):
        x = 92 + i * 49
        coil = " ".join(f"{x+8 if k%2==0 else x+38},{300+k*16}" for k in range(9))
        pockets.append(f'<rect x="{x}" y="292" width="46" height="142" rx="12" fill="#3E5D60"/>'
                       f'<polyline points="{coil}" fill="none" stroke="#C7D8D6" stroke-width="5" stroke-linejoin="round"/>')
    quilt = "".join(f'<path d="M{x} 150 l26 24 l26 -24" fill="none" stroke="#E6D8B8" stroke-width="2.5"/>' for x in range(84, 880, 52))
    return f'''<svg viewBox="0 0 960 520" width="{w}" xmlns="http://www.w3.org/2000/svg">
<defs><linearGradient id="lt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#EDE3CC"/></linearGradient>
<linearGradient id="lv" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#F3CF7E"/><stop offset="1" stop-color="#F8E2AE"/></linearGradient>
<linearGradient id="ls" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d9d0bd"/><stop offset="1" stop-color="#bfb5a0"/></linearGradient></defs>
<path d="M80 140 L190 40 H880 L880 140 Z" fill="url(#lt)" stroke="#d8cdb4" stroke-width="2"/>
<rect x="80" y="140" width="800" height="72" fill="#FBF4E4"/>{quilt}
<rect x="80" y="212" width="800" height="48" fill="url(#lv)"/>
<rect x="80" y="260" width="800" height="26" fill="#F1F5F4"/>
<rect x="80" y="286" width="800" height="154" fill="#243638"/>{"".join(pockets)}
<rect x="80" y="440" width="800" height="34" fill="#E3ECEA"/>
<rect x="80" y="138" width="800" height="5" rx="2" fill="#9FBDBC"/><rect x="80" y="472" width="800" height="5" rx="2" fill="#9FBDBC"/>
<g font-family="Outfit,sans-serif" font-weight="800" text-anchor="middle" letter-spacing="4">
<text x="480" y="186" font-size="24" fill="#9a8758">TELA ANTIÁCAROS</text>
<text x="480" y="245" font-size="24" fill="#7a5a10">VISCOELÁSTICA</text>
<rect x="330" y="340" width="300" height="46" rx="23" fill="#F2B632"/>
<text x="480" y="372" font-size="24" fill="#243638">RESORTES POCKET</text></g></svg>'''

def head(titulo, extra_css):
    return f'''<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{titulo} — La Casa de los Colchones</title><link rel="stylesheet" href="afiche.css">
<style>{extra_css}</style></head><body>
<div class="poster">'''

FOOT = '</div><script src="_comun.js"></script></body></html>'

# ---------------------------------------------------------------- afiche de producto
CSS_PROD = '''
.kicker{top:246px}
h1{left:40px;right:40px;top:310px;text-align:center;line-height:.95;font-weight:900;letter-spacing:-.035em;
  background:linear-gradient(180deg,#fff 35%,var(--h200));-webkit-background-clip:text;background-clip:text;color:transparent;
  filter:drop-shadow(0 8px 18px rgba(0,0,0,.35))}
.sub{left:0;right:0;top:488px;text-align:center;font-size:36px;font-weight:400;color:#E8F0EF}
.sub.prem{top:478px;display:flex;justify-content:center}
.sub.prem>div{display:inline-flex;align-items:center;gap:14px;padding:10px 30px 10px 14px;border-radius:999px;font-size:29px;color:#fff;
  background:rgba(0,0,0,.28);border:2px solid rgba(242,182,50,.75);box-shadow:0 0 30px -6px rgba(242,182,50,.55)}
.sub.prem b{display:inline-flex;align-items:center;gap:10px;padding:8px 20px 8px 14px;border-radius:999px;font-weight:900;letter-spacing:.1em;text-transform:uppercase;color:#2a1d00;
  background:linear-gradient(135deg,#FFE7A3,#F2B632 45%,#C98F1A 75%,#F8D77A)}
.sub.plus>div{border-color:rgba(199,216,214,.75);box-shadow:0 0 30px -8px rgba(199,216,214,.5)}
.sub.plus b{color:var(--s900);background:linear-gradient(135deg,#FFFFFF,#E3ECEA 45%,#9FBDBC 80%,#F1F5F4)}
.alto{left:30px;top:556px;width:236px;height:236px;border-radius:50%;z-index:5;transform:rotate(8deg);display:flex;flex-direction:column;align-items:center;justify-content:center;
  background:radial-gradient(circle at 35% 30%,#FFFFFF,var(--cream) 55%,#EADFC4);color:var(--s900);
  box-shadow:0 22px 40px -14px rgba(0,0,0,.6),inset 0 0 0 8px rgba(242,182,50,.75)}
.alto svg{color:var(--coral);margin-bottom:-4px}
.alto b{font-size:104px;line-height:.9;font-weight:900;letter-spacing:-.05em}
.alto b small{font-size:38px;letter-spacing:0;margin-left:4px}
.alto span{font-size:22px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:var(--s600)}
.medida .hl{color:var(--s900);background:var(--h200);padding:2px 12px;border-radius:10px;font-weight:900}
h1.gold{background:linear-gradient(180deg,#FFF6DA 10%,#F3CF7E 55%,#E3A92E);-webkit-background-clip:text;background-clip:text}
.glow{left:40px;top:560px;width:1000px;height:640px}
.hero{left:70px;right:70px;top:600px;height:530px;display:flex;align-items:flex-end;justify-content:center}
.hero img{max-width:100%;max-height:100%;filter:drop-shadow(0 30px 30px rgba(0,0,0,.45))}
.floor{left:150px;width:780px;top:1118px;height:64px}
.medida{left:0;right:0;top:1170px;display:flex;justify-content:center}
.medida div{display:flex;align-items:center;gap:22px;background:var(--s950);border:2px solid rgba(242,182,50,.6);border-radius:999px;padding:14px 34px;
  font-size:31px;font-weight:500;box-shadow:0 14px 30px -14px rgba(0,0,0,.8)}
.medida b{color:var(--honey);font-weight:800;text-transform:uppercase;letter-spacing:.06em}
.medida .tipo{background:var(--honey);color:var(--s900);font-weight:900;text-transform:uppercase;letter-spacing:.06em;padding:8px 18px;border-radius:999px;margin-left:-18px;font-size:29px}
.medida i{width:2px;height:30px;background:rgba(255,255,255,.3)}
.precio{left:56px;right:56px;top:1262px;background:linear-gradient(180deg,#FFFDF7,var(--cream));color:var(--ink);border-radius:46px;padding:30px 44px 28px;
  box-shadow:0 34px 60px -26px rgba(0,0,0,.75),inset 0 0 0 4px rgba(242,182,50,.55)}
.precio .r1{display:flex;align-items:center;justify-content:space-between}
.antes{font-size:30px;color:var(--soft);font-weight:500}
.antes s{font-weight:700;text-decoration-color:var(--coral);text-decoration-thickness:4px}
.ahorro{background:var(--coral);color:#fff;font-weight:800;font-size:27px;letter-spacing:.02em;padding:10px 22px;border-radius:999px}
.hoy{display:flex;align-items:baseline;gap:18px;margin-top:4px}
.hoy small{font-size:34px;font-weight:800;color:var(--coral);letter-spacing:.06em}
.hoy b{font-size:128px;line-height:1.02;font-weight:900;letter-spacing:-.035em;color:var(--s900)}
.precio p{margin-top:2px;font-size:25px;color:var(--soft);font-weight:500}
.precio p strong{color:var(--s800)}
.somm{left:56px;right:56px;top:1592px;display:flex;align-items:center;gap:20px;padding:16px 30px;border-radius:30px;background:rgba(0,0,0,.22);border:2px dashed rgba(248,226,174,.45)}
.somm .ic{flex:none;width:64px;height:64px;border-radius:50%;display:grid;place-items:center;background:rgba(242,182,50,.16);color:var(--h300)}
.somm div{flex:1;font-size:26px;line-height:1.2;color:#EAF1F0}.somm div strong{display:block;font-size:31px;color:#fff}
.somm b{font-size:52px;white-space:nowrap;font-weight:900;color:var(--honey);letter-spacing:-.02em}
.datos{display:none}
.datos div{flex:1;display:flex;align-items:center;gap:12px;font-size:24px;font-weight:500;line-height:1.15;color:#EAF1F0}
.datos span.ic{flex:none;width:62px;height:62px;border-radius:50%;display:grid;place-items:center;background:rgba(242,182,50,.16);border:1.5px solid rgba(242,182,50,.5);color:var(--h300)}
.cta{top:1716px}
.legal{top:1852px}
.capas div{position:absolute;right:0;font-size:24px;font-weight:600;color:var(--h200);white-space:nowrap}
.ilus{left:0;right:0;top:1140px;text-align:center;font-size:18px;opacity:.55;letter-spacing:.1em;text-transform:uppercase}
'''

def afiche_producto(p):
    pr = promo(p["precio"]); ahorro = antes(p["precio"]) - pr
    fs = min(178, int(960 / (0.6 * len(p["nombre"]))))
    if p["img"]:
        hero = f'<div class="hero"><img src="{p["img"]}" alt="{p["nombre"]}"></div>'
        ilus = f'<div class="ilus">{p["foto_base"]}</div>' if p["foto_base"] else ""
    else:
        hero = (f'<div class="hero" style="align-items:center">{legado_svg(900)}</div>')
        ilus = '<div class="ilus">Imagen ilustrativa</div>'
    datos = "".join(f'<div><span class="ic">{icono(k, 34)}</span>{t}</div>' for k, t in p["datos"])
    sello = p.get("sello")
    alt = p.get("altura")
    alto = (f'<div class="alto">{icono("altura", 44)}<b>{alt}<small>cm</small></b><span>de altura</span></div>' if alt else "")
    medida = p["medida"].replace(f"× {alt} cm", f'× <strong class="hl">{alt} cm</strong>') if alt else p["medida"]
    sub = (f'<div class="sub prem"><div><b>{CORONA}{p["premium"]}</b>{p["linea"]}</div></div>' if p["premium"]
           else f'<div class="sub prem plus"><div><b>{icono("escudo", 30)}{sello[0]}</b>{sello[1]}</div></div>' if sello
           else f'<div class="sub">{p["linea"]}</div>')
    c = contacto()
    html = head(f'Afiche {p["nombre"]}', CSS_PROD) + f'''
{bokeh(p["slug"])}
<div class="glow"></div>
{garland()}
<div class="brandrow">{LOCK}<div class="lineapill"><small>NUEVA LÍNEA</small><b>SUPER ESPUMA</b></div></div>
<div class="kicker"><span>Promo lanzamiento + Navidad</span></div>
<h1 class="{"gold" if p["premium"] else ""}" style="font-size:{fs}px">{p["nombre"]}</h1>
{sub}
<div class="floor"></div>
{hero}
{ilus}
{seal("right:36px;top:540px")}
{alto}
<div class="medida"><div><span class="tipo">Colchón solo</span><b>{p["plaza"]}</b><i></i>{medida}</div></div>
<div class="precio">
  <div class="r1"><div class="antes">Antes <s>{ars(antes(p["precio"]))}</s></div><div class="ahorro">Ahorrás {ars(ahorro)}</div></div>
  <div class="hoy"><small>HOY</small><b>{ars(pr)}</b></div>
  <p><strong>Colchón solo, sin base</strong> · Contado o transferencia · También en cuotas</p>
</div>
<div class="somm"><span class="ic">{icono("pillow", 36)}</span><div><strong>Sommier completo (con base)</strong>Antes <s style="opacity:.7;text-decoration-color:var(--coral);text-decoration-thickness:3px">{ars(antes(p["sommier"]))}</s> · −{DESCUENTO}%</div><b>{ars(p["sommier"])}</b></div>
<div class="cta"><div>{WA} Pedilo ya por WhatsApp</div></div>
<div class="legal">{VIGENCIA}{" " + c if c else ""}</div>
''' + FOOT
    open(f'afiche-{p["slug"]}.html', "w").write(html)

# ---------------------------------------------------------------- afiche con los 4 modelos
CSS_LINEUP = '''
.brandrow{justify-content:center}
.lock img{width:118px;height:118px;border-radius:28px}
.lock small{font-size:24px}.lock b{font-size:64px}.lock em{font-size:17px}
.kicker{top:280px}
.big{left:0;right:0;top:340px;text-align:center}
.big b{display:block;font-size:250px;line-height:.9;font-weight:900;letter-spacing:-.05em;color:var(--honey);
  text-shadow:0 10px 0 var(--h500),0 24px 40px rgba(0,0,0,.45)}
.big b sup{font-size:.45em;vertical-align:.95em;margin-left:4px}
.big b span{font-size:.5em;letter-spacing:-.02em;margin-left:14px;color:#fff;text-shadow:0 6px 0 rgba(0,0,0,.18),0 18px 30px rgba(0,0,0,.4)}
.big p{margin-top:26px;font-size:42px;font-weight:500}
.big p strong{font-weight:800;color:var(--h200)}
.grid{left:44px;right:44px;top:690px;display:grid;grid-template-columns:1fr 1fr;gap:26px}
.card{position:relative;height:470px;border-radius:40px;padding:22px 22px 24px;text-align:center;overflow:hidden;
  background:linear-gradient(180deg,rgba(255,255,255,.14),rgba(255,255,255,.04));border:2px solid rgba(248,226,174,.35);
  box-shadow:0 24px 50px -24px rgba(0,0,0,.7)}
.card .ph{height:220px;display:flex;align-items:center;justify-content:center;
  background:radial-gradient(closest-side,rgba(255,240,205,.45),transparent);margin:-6px -10px 6px}
.card .ph img{max-width:100%;max-height:100%;filter:drop-shadow(0 16px 16px rgba(0,0,0,.45))}
.card .ph svg{max-width:100%;height:auto}
.card .prem{position:absolute;left:50%;top:184px;transform:translateX(-50%);display:inline-flex;align-items:center;gap:6px;white-space:nowrap;padding:6px 16px 6px 10px;border-radius:999px;font-size:19px;font-weight:900;letter-spacing:.08em;text-transform:uppercase;color:#2a1d00;background:linear-gradient(135deg,#FFE7A3,#F2B632 45%,#C98F1A 75%,#F8D77A);box-shadow:0 8px 18px -8px rgba(0,0,0,.6);z-index:2}
.card .prem.plus{color:var(--s900);background:linear-gradient(135deg,#FFFFFF,#E3ECEA 45%,#9FBDBC 80%,#F1F5F4)}
.card.is-prem{border-color:rgba(242,182,50,.85);box-shadow:0 24px 50px -24px rgba(0,0,0,.7),0 0 34px -10px rgba(242,182,50,.6)}
.card h3{font-size:44px;font-weight:800;line-height:1;letter-spacing:-.02em}
.card .m{margin-top:6px;font-size:22px;color:var(--h200);font-weight:500}
.card s{display:block;margin-top:12px;font-size:24px;opacity:.7;text-decoration-color:var(--coral);text-decoration-thickness:3px}
.card .p{font-size:58px;line-height:1.05;font-weight:900;letter-spacing:-.03em;color:var(--honey)}
.card .tag2{position:absolute;top:18px;right:18px;background:var(--honey);color:var(--s900);font-weight:900;font-size:19px;letter-spacing:.06em;text-transform:uppercase;padding:8px 14px;border-radius:999px;z-index:2}
.card .tag{z-index:2;position:absolute;top:18px;left:18px;background:var(--coral);color:#fff;font-weight:800;font-size:22px;padding:7px 14px;border-radius:999px}
.nota{left:0;right:0;top:1688px;text-align:center;font-size:27px;font-weight:500;color:#E8F0EF}
.cta{top:1742px}.cta div{font-size:40px;padding:22px 52px}
.legal{top:1868px;font-size:18px}
'''

def afiche_lineup():
    cards = []
    for p in PRODUCTOS:
        ph = f'<img src="{p["img"]}" alt="">' if p["img"] else legado_svg(400)
        prem = (f'<span class="prem">{CORONA.replace("30","18")}{p["premium"]}</span>' if p["premium"]
                else f'<span class="prem plus">{icono("escudo", 18)}{p["sello"][0]} · {p["sello"][1].replace(" de garantía","")}</span>' if p.get("sello") else "")
        cards.append(f'''<div class="card{" is-prem" if p["premium"] else ""}">{prem}<span class="tag">-{DESCUENTO}%</span><span class="tag2">Colchón solo</span><div class="ph">{ph}</div>
<h3>{p["nombre"]}</h3><div class="m">{p["plaza"]} · {p["medida"].replace(" cm","")}</div>
<s>{ars(antes(p["precio"]))}</s><div class="p">{ars(promo(p["precio"]))}</div></div>''')
    html = head("Afiche Promo Nueva Línea", CSS_LINEUP) + f'''
{bokeh("lineup")}
{garland()}
<div class="brandrow" style="top:92px">{LOCK}</div>
<div class="kicker"><span>Esta Navidad regalá descanso</span></div>
<div class="big"><b>{DESCUENTO}<sup>%</sup><span>OFF</span></b><p>en la nueva línea <strong>Super Espuma</strong></p></div>
<div class="grid">{"".join(cards)}</div>
<div class="nota"><b style="color:var(--honey)">Precios de colchón solo, sin base</b> · Contado o transferencia</div>
<div class="cta"><div>{WA} Reservá el tuyo por WhatsApp</div></div>
<div class="legal">{VIGENCIA} Fotos con base/respaldo de referencia.{" " + contacto() if contacto() else ""}</div>
''' + FOOT
    open("afiche-promo-lineup.html", "w").write(html)

# ---------------------------------------------------------------- afiche árbol de colchones
CSS_ARBOL = """
.brandrow{justify-content:center}
.lock img{width:118px;height:118px;border-radius:28px}
.lock small{font-size:24px}.lock b{font-size:64px}.lock em{font-size:17px}
.tglow{left:90px;top:330px;width:900px;height:820px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,226,150,.42),rgba(255,226,150,.14) 55%,transparent);pointer-events:none}
.tree{left:0;top:240px;width:1080px;height:820px}
.tree>*{position:absolute}
.tree .lay{left:50%;transform:translateX(-50%);filter:drop-shadow(0 10px 10px rgba(0,0,0,.5))}
.tree svg.fx{left:0;top:0;width:1080px;height:820px;overflow:visible}
.h{left:0;right:0;top:1062px;text-align:center}
.h .s{font-size:30px;font-weight:600;letter-spacing:.3em;text-transform:uppercase;color:var(--h200)}
.h h1{margin-top:6px;font-size:98px;line-height:1;font-weight:900;letter-spacing:-.035em;filter:drop-shadow(0 8px 18px rgba(0,0,0,.35))}
.h h1 em{font-style:normal;background:linear-gradient(180deg,#FFF1C9,#F2B632 60%,#E3A92E);-webkit-background-clip:text;background-clip:text;color:transparent}
.off{left:56px;right:56px;top:1340px;display:flex;align-items:center;gap:28px;border-radius:44px;padding:22px 34px;
  background:linear-gradient(180deg,#FFFDF7,var(--cream));color:var(--ink);box-shadow:0 30px 60px -24px rgba(0,0,0,.7),inset 0 0 0 4px rgba(242,182,50,.55)}
.off b{flex:none;font-size:190px;line-height:.82;font-weight:900;letter-spacing:-.06em;color:var(--coral)}
.off b sup{font-size:.42em;vertical-align:.95em}
.off div{font-size:36px;line-height:1.12;font-weight:600}
.off div strong{display:block;font-size:46px;font-weight:900;color:var(--s900)}
.off div span{display:block;margin-top:8px;font-size:25px;color:var(--soft);font-weight:500}
.desde{left:0;right:0;top:1566px;text-align:center;font-size:32px;font-weight:500}
.desde b{color:var(--honey);font-weight:900;font-size:54px;letter-spacing:-.02em}
.cta{top:1640px}
.legal{top:1846px}
"""

def _bulbs_on_curve(x0, y0, cx, cy, x1, y1, n, cols, off=0):
    out = []
    for k in range(1, n):
        t = k / n
        x = (1-t)**2*x0 + 2*(1-t)*t*cx + t*t*x1
        y = (1-t)**2*y0 + 2*(1-t)*t*cy + t*t*y1
        c = cols[(k + off) % len(cols)]
        out.append(f'<circle cx="{x:.0f}" cy="{y:.0f}" r="17" fill="{c}" opacity=".35" filter="url(#bl)"/>'
                   f'<circle cx="{x:.0f}" cy="{y:.0f}" r="7" fill="{c}"/><circle cx="{x-2:.0f}" cy="{y-2:.0f}" r="2.4" fill="#fff" opacity=".85"/>')
    return "".join(out)

def _regalo(x, y, w, h, col, rot):
    cx = x + w / 2
    return (f'<g transform="rotate({rot} {cx} {y+h/2})">'
            f'<rect x="{x}" y="{y+h*.22}" width="{w}" height="{h*.78}" rx="8" fill="{col}"/>'
            f'<rect x="{x-6}" y="{y+h*.1}" width="{w+12}" height="{h*.2}" rx="6" fill="{col}" style="filter:brightness(1.12)"/>'
            f'<rect x="{x}" y="{y+h*.22}" width="{w}" height="{h*.78}" rx="8" fill="url(#gsh)"/>'
            f'<rect x="{cx-9}" y="{y+h*.1}" width="18" height="{h*.9}" fill="#F2B632"/>'
            f'<path d="M{cx} {y+h*.1} C{cx-50} {y-h*.35} {cx-60} {y+h*.15} {cx} {y+h*.1} Z" fill="#F2B632"/>'
            f'<path d="M{cx} {y+h*.1} C{cx+50} {y-h*.35} {cx+60} {y+h*.15} {cx} {y+h*.1} Z" fill="#E3A92E"/>'
            f'<circle cx="{cx}" cy="{y+h*.1}" r="9" fill="#C98F1A"/></g>')

def afiche_arbol():
    # Árbol armado con las franjas reales de los colchones (img/arbol/*.png).
    asp = {"impulse": 5.1, "nilo": 5.41, "harmony": 5.21, "legado": 5.15}
    orden = ["impulse", "nilo", "harmony", "impulse", "nilo", "harmony", "legado"]   # de arriba hacia abajo
    w0, w1, overlap, y = 200, 712, 6, 118
    capas, geo = [], []
    for i, k in enumerate(orden):
        w = w0 + (w1 - w0) * i / (len(orden) - 1); h = w / asp[k]
        capas.append(f'<img class="lay" src="img/arbol/{k}.png" alt="" style="top:{y:.0f}px;width:{w:.0f}px;z-index:{30-i}">')
        geo.append((540 - w/2, y, w, h)); y += h - overlap
    bw = 752; capas.append(f'<img class="lay" src="img/arbol/base.png" alt="" style="top:{y-4:.0f}px;width:{bw}px;z-index:1">')
    base_y = y - 4 + bw / 6.42
    luces = ["#FFD36B", "#FFFFFF", "#FF8A65", "#9FE0C9", "#F8E2AE"]
    fx = ['<svg class="fx" viewBox="0 0 1080 820" style="z-index:40"><defs><filter id="bl"><feGaussianBlur stdDeviation="5"/></filter>'
          '<filter id="bl2"><feGaussianBlur stdDeviation="14"/></filter>'
          '<linearGradient id="gsh" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".25"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient>'
          '<radialGradient id="bola" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>']
    # guirnaldas sobre las uniones entre capas (no tapan los nombres)
    for i in range(len(geo) - 1):
        xb, yb, wb, hb = geo[i + 1]
        x0, x1, y0 = xb + 14, xb + wb - 14, yb + 5
        cx, cy = 540, y0 + 30
        fx.append(f'<path d="M{x0:.0f} {y0:.0f} Q{cx:.0f} {cy:.0f} {x1:.0f} {y0:.0f}" fill="none" stroke="#3b2a12" stroke-width="2.5" opacity=".75"/>')
        fx.append(_bulbs_on_curve(x0, y0, cx, cy, x1, y0, max(5, int(wb / 52)), luces, i))
    # bolas colgando de los costados
    for i, lado, col, r in [(1, -1, "#E4572E", 17), (2, 1, "#F2B632", 19), (3, -1, "#F8E2AE", 20), (4, 1, "#E4572E", 22), (5, -1, "#F2B632", 23), (5, 1, "#9FBDBC", 20), (6, -1, "#E4572E", 25)]:
        x, yy, w, h = geo[i]
        bx = x + 26 if lado < 0 else x + w - 26
        if lado < 0: bx = x - 4
        else: bx = x + w + 4
        top = yy + h * .35; cyb = top + 34 + r
        fx.append(f'<line x1="{bx:.0f}" y1="{top:.0f}" x2="{bx:.0f}" y2="{cyb-r:.0f}" stroke="#F3CF7E" stroke-width="2"/>'
                  f'<rect x="{bx-6:.0f}" y="{cyb-r-8:.0f}" width="12" height="9" rx="2" fill="#C98F1A"/>'
                  f'<circle cx="{bx:.0f}" cy="{cyb:.0f}" r="{r}" fill="{col}"/><circle cx="{bx:.0f}" cy="{cyb:.0f}" r="{r}" fill="url(#bola)"/>')
    # estrella dorada arriba
    pts = " ".join(f"{540 + (58 if k%2==0 else 24)*math.sin(math.pi*k/5):.1f},{62 - (58 if k%2==0 else 24)*math.cos(math.pi*k/5):.1f}" for k in range(10))
    fx.append(f'<circle cx="540" cy="66" r="70" fill="#FFD36B" opacity=".5" filter="url(#bl2)"/>'
              + "".join(f'<line x1="540" y1="62" x2="{540+82*math.cos(a):.0f}" y2="{62+82*math.sin(a):.0f}" stroke="#FFE7A3" stroke-width="3" opacity=".35"/>' for a in [k*math.pi/6 for k in range(12)])
              + f'<polygon points="{pts}" fill="#F2B632" stroke="#FFE7A3" stroke-width="4" stroke-linejoin="round"/>'
              + f'<polygon points="{pts}" fill="url(#bola)"/>')
    # regalos al pie
    gy = base_y - 100
    fx.append(_regalo(96, gy - 10, 128, 112, "#E4572E", -6) + _regalo(214, gy + 30, 96, 80, "#F8E2AE", 4)
              + _regalo(850, gy - 20, 136, 124, "#4C7275", 5) + _regalo(770, gy + 34, 92, 76, "#F2B632", -4))
    fx.append('</svg>')
    html = head("Afiche Promo Navidad", CSS_ARBOL) + f"""
{bokeh("arbol")}
<div class="tglow"></div>
{garland()}
<div class="brandrow" style="top:92px">{LOCK}</div>
<div class="tree">{"".join(capas)}{"".join(fx)}</div>
<div class="h"><div class="s">Esta Navidad regalá</div><h1>Celebremos con<br>el mejor <em>descanso</em></h1></div>
<div class="off"><b>{DESCUENTO}<sup>%</sup></b><div><strong>DE DESCUENTO</strong>en la nueva línea Super Espuma<span>Impulse · Nilo Pillow · Harmony Euro · Legado</span></div></div>
<div class="cta"><div>{WA} Escribinos por WhatsApp</div></div>
<div class="legal">{VIGENCIA} Precio contado o transferencia.{" " + contacto() if contacto() else ""}</div>
""" + FOOT
    open("afiche-promo-navidad.html", "w").write(html)

# ---------------------------------------------------------------- galería
def galeria(files):
    figs = "".join(
        f'<figure><a href="png/{f[:-5]}.png" download="{f[:-5]}.png" title="Descargar"><img src="png/{f[:-5]}.png" alt="{t}"></a>'
        f'<figcaption><b>{t}</b><a class="btn" href="png/{f[:-5]}.png" download="{f[:-5]}.png">Descargar PNG</a>'
        f'<a class="lnk" href="{f}">ver HTML</a></figcaption></figure>' for f, t in files)
    open("index.html", "w").write(f'''<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Afiches — La Casa de los Colchones</title><style>
body{{margin:0;background:#162426;font-family:system-ui,sans-serif;color:#fff;padding:32px}}h1{{font-weight:600;margin:0 0 6px}}p{{margin:0 0 24px;opacity:.7}}
.g{{display:flex;gap:28px;flex-wrap:wrap}}figure{{margin:0;width:297px}}
figure img{{width:297px;height:528px;border-radius:16px;display:block;background:#000;box-shadow:0 14px 30px -14px #000}}
figcaption{{margin-top:12px;display:flex;flex-direction:column;align-items:center;gap:8px}}
.btn{{background:#F2B632;color:#243638;font-weight:700;text-decoration:none;padding:10px 22px;border-radius:999px}}
.lnk{{color:#9FBDBC;font-size:13px;text-decoration:none}}</style></head><body>
<h1>Afiches 1080×1920</h1><p>Click en la imagen o en "Descargar PNG" para bajarla. También podés hacer click derecho → Guardar imagen.</p>
<div class="g">{figs}</div></body></html>''')

def exportar_png(files):
    """Renderiza cada afiche a PNG 1080x1920 con Chrome headless (carpeta png/)."""
    import os, subprocess, shutil
    chrome = next((c for c in ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
                               shutil.which("google-chrome") or "", shutil.which("chromium") or ""] if c and os.path.exists(c)), None)
    if not chrome:
        print("No encontré Chrome: no se exportaron PNG."); return
    os.makedirs("png", exist_ok=True)
    for f, _ in files:
        subprocess.run([chrome, "--headless", "--disable-gpu", "--hide-scrollbars", "--window-size=1080,1920",
                        "--virtual-time-budget=6000", f"--screenshot={os.path.abspath('png/' + f[:-5] + '.png')}",
                        "file://" + os.path.abspath(f) + "?real"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        print("  png/" + f[:-5] + ".png")

for p in PRODUCTOS:
    afiche_producto(p)
afiche_lineup()
afiche_arbol()
ARCHIVOS = [("afiche-promo-navidad.html", "Promo Navidad"), ("afiche-promo-lineup.html", "Promo 4 modelos")] + \
           [(f'afiche-{p["slug"]}.html', p["nombre"]) for p in PRODUCTOS]
galeria(ARCHIVOS)
exportar_png(ARCHIVOS)
print("Listo:", DESCUENTO, "% OFF")
for p in PRODUCTOS:
    print(f'  {p["nombre"]:13} antes {ars(antes(p["precio"])):>11}  hoy {ars(promo(p["precio"])):>11}')
