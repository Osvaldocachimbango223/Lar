#!/usr/bin/env python3
"""Junta index.html + css + js num único ficheiro HTML (dist/lar-track.single.html).

Útil para publicar como Artifact do Claude (que exige um só ficheiro) ou para
enviar a aplicação como um único anexo. Não altera o código-fonte.
Uso (na raiz do projecto):  python3 tools/build_single_file.py
"""
import re, pathlib, sys
root = pathlib.Path(__file__).resolve().parent.parent
html = (root / "index.html").read_text(encoding="utf-8")
css = (root / "css/styles.css").read_text(encoding="utf-8")

link = '<link rel="stylesheet" href="css/styles.css">'
if link not in html:
    sys.exit("ERRO: não encontrei a linha do CSS em index.html (" + link + ")")
html = html.replace(link, "<style>\n" + css + "</style>")

def inline(m):
    code = (root / m.group(1)).read_text(encoding="utf-8")
    if "</script" in code.lower():
        sys.exit("ERRO: " + m.group(1) + " contém '</script' e partiria o ficheiro único")
    return "<script>\n" + code + "\n</script>"
html, n = re.subn(r'<script src="(js/[^"]+)"></script>', inline, html)
if n == 0:
    sys.exit("ERRO: nenhum <script src=\"js/...\"> encontrado em index.html")

out = root / "dist"; out.mkdir(exist_ok=True)
(out / "lar-track.single.html").write_text(html, encoding="utf-8")
print("Criado", out / "lar-track.single.html", "(%d scripts, %d bytes)" % (n, len(html.encode("utf-8"))))
