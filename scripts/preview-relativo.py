"""Copia dist/ a otra carpeta con rutas relativas (para la vista previa privada en Claude).
Uso: python3 scripts/preview-relativo.py dist salida/
"""
import os, re, shutil, sys
src, out = sys.argv[1], sys.argv[2]
shutil.rmtree(out, ignore_errors=True); shutil.copytree(src, out)

# Solo en la vista previa: /nota/ID/titulo-largo -> /nota/ID (menos datos para subir)
nota_dir = os.path.join(out, 'nota')
if os.path.isdir(nota_dir):
    for nid in os.listdir(nota_dir):
        d = os.path.join(nota_dir, nid)
        if nid.isdigit() and os.path.isdir(d):
            for sub in os.listdir(d):
                sd = os.path.join(d, sub)
                if os.path.isdir(sd):
                    shutil.move(os.path.join(sd, 'index.html'), os.path.join(d, 'index.html'))
                    shutil.rmtree(sd)
    for root, _, files in os.walk(out):
        for f in files:
            if f.endswith('.html'):
                fp = os.path.join(root, f); t = open(fp, encoding='utf-8').read()
                t2 = re.sub(r'(href=")/nota/(\d+)/[^"/?#]+/?', r'\1/nota/\2', t)
                if t2 != t: open(fp, 'w', encoding='utf-8').write(t2)
STATIC = ('_astro/', 'brand/', 'favicon.svg', 'rss.xml')

def rel(path, prefix):
    if path.startswith('//'): return None
    p = path[1:]
    if any(p.startswith(s) for s in STATIC): return prefix + p
    m = re.match(r'([^?#]*)(.*)', p); base, rest = m.group(1), m.group(2)
    base = base.rstrip('/')
    return prefix + (base + '/index.html' if base else 'index.html') + rest

for root, _, files in os.walk(out):
    for f in files:
        fp = os.path.join(root, f)
        depth = os.path.relpath(fp, out).count(os.sep)
        prefix = '../' * depth if depth else './'
        if f.endswith('.html'):
            s = open(fp, encoding='utf-8').read()
            s = re.sub(r'(\s(?:href|src|action)=")(/[^"]*)"', lambda m: m.group(1) + (rel(m.group(2), prefix) or m.group(2)) + '"', s)
            s = re.sub(r'url\((/_astro/[^)]*)\)', lambda m: 'url(' + prefix + m.group(1)[1:] + ')', s)
            open(fp, 'w', encoding='utf-8').write(s)
        elif f.endswith('.css'):
            s = open(fp, encoding='utf-8').read()
            s = re.sub(r'url\(/_astro/([^)]*)\)', r'url(./\1)', s)
            open(fp, 'w', encoding='utf-8').write(s)

idx = os.path.join(out, 'index.html')
s = open(idx, encoding='utf-8').read()
meta = '<meta name="claude:search" content="Prototipo del rediseño de un portal de noticias regional con portada, notas, secciones y buscador. Diseño rojo y azul con tipografía Montserrat, cinta de último momento, lo más leído, opinión y newsletter. Incluye modo oscuro y versión para celular. Contenido de demostración.">'
s = re.sub(r'(</title>)', r'\1' + meta, s, count=1)
open(idx, 'w', encoding='utf-8').write(s)
print('ok')

# Los nombres que empiezan con "_" están reservados por el visor: renombrarlos
renames = {}
os.rename(os.path.join(out, '_astro'), os.path.join(out, 'assets'))
renames['_astro/'] = 'assets/'
for f in os.listdir(os.path.join(out, 'assets')):
    if f.startswith('_') or '..' in f:
        nuevo = 'p' + re.sub(r'\.{2,}', '.', f.lstrip('_'))
        os.rename(os.path.join(out, 'assets', f), os.path.join(out, 'assets', nuevo))
        renames[f] = nuevo
for root, _, files in os.walk(out):
    for f in files:
        if f.endswith(('.html', '.css', '.js')):
            fp = os.path.join(root, f); s = open(fp, encoding='utf-8').read()
            for a, b in renames.items(): s = s.replace(a, b)
            open(fp, 'w', encoding='utf-8').write(s)
print(renames)
