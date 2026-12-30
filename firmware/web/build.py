from pathlib import Path
import base64
root=Path(__file__).parent
s=(root/'template.html').read_text()
for p in (root/'assets').iterdir():
 if p.suffix not in ('.png','.svg'):continue
 mime='png' if p.suffix=='.png' else 'svg+xml'
 s=s.replace('@'+p.stem+'@','data:image/'+mime+';base64,'+base64.b64encode(p.read_bytes()).decode())
for k,f in [('css','styles.css'),('app','app.js'),('gesture','gesture.js'),('weather','weather.js'),('hydro','hydro.js'),('tide','tide.js'),('plotscript','dashboard.js')]:
 data=(root/f).read_text()
 if k=='app':data=(root.parent/'server/alarm.mjs').read_text().replace('export function','function')+'\n'+data
 s=s.replace('@'+k+'@',data)
(root.parent/'main/index.html').write_text(s)
