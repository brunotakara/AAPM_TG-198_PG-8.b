"""Gera gas/Index.html (app completo em um arquivo) a partir de src/.
Uso: python3 build.py
O mesmo Index.html serve para o Google Apps Script e para uso local no navegador."""
import pathlib

ROOT = pathlib.Path(__file__).parent
SRC = ROOT / 'src'
ORDER = ['catalog.js', 'proc.js', 'engine.js', 'api.js', 'app.js']

js = '\n'.join((SRC / f).read_text(encoding='utf-8') for f in ORDER)
html = (SRC / 'shell.html').read_text(encoding='utf-8').replace('/*__JS__*/', js)
out = ROOT / 'gas' / 'Index.html'
out.write_text(html, encoding='utf-8')
print(f'{out} — {len(html):,} caracteres')
