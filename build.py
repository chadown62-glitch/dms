from pathlib import Path
import hashlib
root=Path(__file__).parent
s=(root/'src/template.html').read_text(encoding='utf-8')
for marker,file in [('/* CORE */','core.js'),('/* APP */','app.js')]:
    s=s.replace(marker,(root/'src'/file).read_text(encoding='utf-8'))
# Fingerprint of the assembled UTF-8 payload before substituting the marker.
# Git blob format makes it reproducible without a working Git repository.
marker='__DMS_BUILD_FINGERPRINT__'
if s.count(marker)!=1:
    raise ValueError('Expected exactly one build fingerprint marker')
payload=s.encode('utf-8')
fingerprint=hashlib.sha1(b'blob '+str(len(payload)).encode('ascii')+b'\0'+payload).hexdigest()
(root/'DMS.html').write_bytes(s.replace(marker,fingerprint).encode('utf-8'))
