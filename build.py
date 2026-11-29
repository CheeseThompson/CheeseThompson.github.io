import base64, json, os
M = [
("cozinha","Cozinha","Caldos, cachorro-quente e acompanhamentos.","""Caldo no copo||5|
Meio caldo|350 ml|10|
Caldo completo|500 ml, com 1 ovo de galinha e 1 pão|15|
Cachorro-quente||15|
Ovo de codorna|unidade|0.5|ovo-codorna
Ovo de galinha||-|ovo-galinha
Pão||1|pao"""),
("espetinho","Espetinho","Na brasa. Preço por espeto.","""Contra-filé||8|
Frango||8|
Coração||8|"""),
("cervejas","Cervejas","Piriguetes, latas e longnecks, sempre geladas.","""Brahma|Piriguete 300 ml|5|brahma-pig
Skol|Piriguete 300 ml|5|skol-pig
Amstel|Piriguete 300 ml|5|amstel-pig
Antarctica Original|300 ml|5|antarctica
Brahma|Lata 350 ml|5|brahma-lata
Skol|Lata 350 ml|5|skol-lata
Amstel|Lata 350 ml|5|amstel-lata
Spaten|Longneck|8|spaten
Stella Artois|Longneck|9|stella-artois
Stella Gold|Longneck|9|stella-gold
Budweiser|Longneck|9|budweiser
Heineken|Longneck|10|heineken
Corona|Longneck|10|corona"""),
("ices","Ices","Geladinhos para brindar.","""51 Ice|Frutas vermelhas|8|ice-51
Cabaré|Limão|9|cabare-limao
Cabaré|Frutas vermelhas|9|cabare-frutas
Sminorf Ice|Limão|12|sminorf-ice"""),
("doses","Doses","Todas as doses de 50 ml.","""Cachaça Pitu||3|d-pitu
Cachaça 51||3|d-51
Cachaça 51 Ouro||3|d-51-ouro
Conhaque Alcatrão (preto)||3|d-alcatrao
Cachaça Caribe||4|d-caribe
Cachaça Velho Barreiro||4|d-velho-barreiro
Ypioca Ouro||4|d-ypioca-ouro
Ypioca Prata||4|d-ypioca-prata
Conhaque Dreher||4|d-dreher
Conhaque Presidente||4|d-presidente
Conhaque Domus||4|d-domus
Genebra Velho||4|d-genebra
Vodka Natasha||4|d-natasha
Cachaça Seleta Umburana||5|d-seleta
Cachaça Seleta Prata||5|d-seleta-prata
Cachaça Salinas Umburana||5|d-salinas
Cachaça Fogo Paulista||5|d-fogo-paulista
Conhaque Domecq||5|d-domecq
Montilla||5|
Vodka Sminorf||7|d-sminorf
Vodka Skyy||7|d-skyy
Vodka Orloff||7|d-orloff
Stock Morango||7|
Martini Bianco||7|
Martini Rosato||7|
Stock Menta||8|
Stock Curaçau Blue||8|
Bacardi Superior||8|
Bacardi Ouro||8|
Bacardi Mojito||8|
Whisky Passport||9|
Whisky Black & White||9|
Whisky Ballantine’s||9|
Campari||10|
Whisky Teacher’s||10|
Whisky Jameson||10|
Vodka Absolut||13|d-absolut
Whisky Red Label||13|
Whisky Jack Daniel’s||13|
Whisky Jack Daniel’s Maçã Verde||13|
Stock Marula||14|
Whisky Old Parr||17|
Amarula||18|
Whisky Black Label||18|
Whisky Buchanan’s||22|"""),
("sucos","Sucos","Jarra de suco natural.","""Maracujá||13|suco-maracuja
Cacau||13|suco-cacau
Goiaba||13|suco-goiaba
Acerola||13|suco-acerola
Manga||13|suco-manga
Morango||13|suco-morango
Caju||13|suco-caju
Graviola||13|suco-graviola
Cupuaçu||13|suco-cupuacu
Laranja||15|suco-laranja
Limão||15|suco-limao"""),
("refri","Refrigerantes","Garrafinhas, latas e 1 litro.","""Coca-Cola|Garrafa de vidro 290 ml|5|coca-ks
Coca-Cola Zero|Garrafa de vidro 290 ml|5|coca-ks-zero
Coca-Cola|Lata 350 ml|5|coca-lata
Coca-Cola Zero|Lata 350 ml|5|coca-lata-zero
Fanta|Lata 350 ml|5|fanta-lata
Guaraná Antarctica|Lata 350 ml|5|guarana-lata
Guaraná Antarctica Zero|Lata 350 ml|5|guarana-lata-zero
Sprite|Lata 350 ml|5|sprite-lata
Coca-Cola|1 litro, vidro|10|coca-1l-vidro
Coca-Cola|1 litro, descartável|10|coca-1l-pet
Coca-Cola Zero|1 litro, descartável|10|coca-zero-1l
Fanta|1 litro, descartável|10|fanta-1l
Guaraná Antarctica|1 litro, descartável|10|guarana-1l
Guaraná Antarctica Zero|1 litro, descartável|10|guarana-zero-1l
São Geraldo Zero|1 litro, descartável|10|sao-geraldo-zero-1l"""),
("zero","Cervejas zero álcool","O sabor da cerveja, sem o álcool.","""Brahma Zero|Longneck|8|brahma-zero
Skol Zero|Lata|8|skol-zero
Budweiser Zero|Longneck|9|budweiser-zero
Heineken Zero|Longneck|9|heineken-zero
Corona Zero|Longneck|10|corona-zero"""),
]
menu=[];used={}
n=0
for k,t,s,body in M:
    items=[]
    for ln in body.split("\n"):
        nm,sm,pr,im=ln.split("|")
        n+=1
        price=None if pr=="-" else float(pr)
        if im:
            assert os.path.exists(f"assets/thumbs/{im}.jpg"),im
            used[im]=1
        items.append({"id":f"i{n}","n":nm,"s":sm,"p":price,"m":im})
    menu.append({"k":k,"t":t,"s":s,"i":items})
img={k:"data:image/jpeg;base64,"+base64.b64encode(open(f"assets/thumbs/{k}.jpg","rb").read()).decode() for k in used}
img["logo"]="data:image/png;base64,"+base64.b64encode(open("assets/logo.png","rb").read()).decode()
CSS=open("src/app.css",encoding="utf-8").read(); JS=open("src/app.js",encoding="utf-8").read()
def load_cfg():
    cfg={}
    if os.path.exists(".env"):
        for l in open(".env",encoding="utf-8"):
            l=l.strip()
            if l and not l.startswith("#") and "=" in l:
                k,v=l.split("=",1); cfg[k.strip()]=v.strip().strip('"')
    for k in ("SUPABASE_URL","SUPABASE_ANON_KEY"):
        if os.environ.get(k): cfg[k]=os.environ[k]
    return cfg
cfg=load_cfg(); EXTRA=""; ADAPTER=""
QR=open("src/qr.js",encoding="utf-8").read()
if cfg.get("SUPABASE_URL") and cfg.get("SUPABASE_ANON_KEY"):
    ADAPTER=open("src/supabase-adapter.js",encoding="utf-8").read()
    EXTRA='<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"></script>\n<script>window.CLAY_CONFIG='+json.dumps({"url":cfg["SUPABASE_URL"],"key":cfg["SUPABASE_ANON_KEY"]}).replace("<","\\u003c")+';</script>'
    print("Supabase: ligado")
else:
    print("Supabase: sem configuracao (chamados caem no WhatsApp)")
PWA='''<meta name="theme-color" content="#171514">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icons/icon-192.png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Clay Lanches">
<meta name="apple-mobile-web-app-status-bar-style" content="black">'''
html=f"""<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Clay Lanches</title>
{PWA}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@600;800&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
{EXTRA}
<style>{CSS}</style></head><body>
<div id="root"></div>
<script>
const MENU={json.dumps(menu,ensure_ascii=False).replace('<','\\u003c')};
const IMG={json.dumps(img)};
{ADAPTER}
{QR}
{JS}
</script></body></html>"""
os.makedirs("dist",exist_ok=True)
open("dist/index.html","w",encoding="utf-8").write(html)
import shutil, hashlib
shutil.copytree("public","dist",dirs_exist_ok=True)
ver=hashlib.sha1(html.encode("utf-8")).hexdigest()[:10]
open("dist/sw.js","w",encoding="utf-8").write(open("src/sw.js",encoding="utf-8").read().replace("__VERSION__",ver))
print(len(html), n, len(used), "pwa:", ver)
