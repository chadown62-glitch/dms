from pathlib import Path
root=Path(__file__).parent
s=(root/'src/template.html').read_text(encoding='utf-8')
for marker,file in [('/* CORE */','core.js'),('/* APP */','app.js')]:
    s=s.replace(marker,(root/'src'/file).read_text(encoding='utf-8'))
(root/'DMS.html').write_bytes(s.encode('utf-8'))
