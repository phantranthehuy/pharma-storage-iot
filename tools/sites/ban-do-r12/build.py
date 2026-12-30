from pathlib import Path
import json,re,math,base64
here=Path(__file__).resolve().parent
old=here.parent/'do-kiem-r12-lite/dist'
parts=json.loads((old/'assembly-data.js').read_text().split(' = ',1)[1][:-1])['parts']
pcb=next((here.parents[2]/'hardware/pcb/KiCad').glob('*pcb')).read_text()
svg=(old/'so-do/pcb-mat-truoc.svg').read_text()
svg=svg[svg.index('<svg'):].replace('#B4A09A','#e4b667').replace('#F2EDA1','#e1f7ef').replace('#000000','#143539')
tracks=''
for seg in pcb.split('\n\t(segment\n')[1:]:
 s=seg.split('\n\t)')[0]
 if '"F.Cu"' in s:
  x,y,u,v,w=re.findall(r'[\d.]+',s)[:5]
  tracks+=f'<path d="M{x} {y}L{u} {v}" stroke-width="{w}"/>'
svg=svg.replace('<title>',f'<g stroke="#21736b" stroke-linecap="round">{tracks}</g><title>')
points={}
bodies=''
for block in pcb.split('\n\t(footprint ')[1:]:
 ref=re.search(r'property "Reference" "([^"]+)"',block)[1]
 if ref not in parts:continue
 def at(b):
  return list(map(float,re.search(r'\(at ([^)]*)\)',b)[1].split()))+[0]
 x,y,a=at(block)[:3]
 r=math.radians(a)
 p=parts[ref]
 points[ref]=[x,y,p['name']+' · '+p['value']]
 for pad in block.split('\n\t\t(pad "')[1:]:
  n=pad.split('"')[0]
  if n and ref.startswith(('J','Q','R','C')):
   u,v=at(pad)[:2]
   points[ref+'.'+n]=[round(x+u*math.cos(r)+v*math.sin(r),4),round(y-u*math.sin(r)+v*math.cos(r),4),p.get('pins',{}).get(n,'')]
 if p['assembly']!='FIT':continue
 if ref[0] in 'RC' and 'thru_hole' not in block:
  color='#18282d' if ref[0]=='R' else '#bb8652'
  bodies+=f'<rect transform="translate({x} {y}) rotate({-a})" x="-.59" y="-.42" width="1.18" height=".84" rx=".12" fill="{color}"/>'
 if ref.startswith('Q') or ref in ['U101','U103','U104','U603','U403']:
  bodies+=f'<rect transform="translate({x} {y}) rotate({-a})" x="-.8" y="-1.45" width="1.6" height="2.9" rx=".18" fill="#18262c"/>'
svg=svg.replace('</svg>',bodies+'</svg>')
for k in ['J801.1','J801.3','J801.11','J601.1','J601.2','J602.3','J501.1','JP601.2']:print(k,points[k])
(here/'index.html').write_text((here/'lab.html').read_text().replace('__SHOP__',(here/'workshop.js').read_text()).replace('__PRACTICE__',(here/'practice.js').read_text()).replace('__INSTRUMENTS__',(here/'instruments.js').read_text()).replace('__PCB__',base64.b64encode(svg.encode()).decode()).replace('__POINTS__',json.dumps(points,ensure_ascii=False)))
