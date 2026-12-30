from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
import hashlib,shutil
base=Path(__file__).resolve().parent
out=base/'release'
def package():
 files=['bootloader/bootloader.bin','partition_table/partition-table.bin','r12.bin']
 if (base/'main/local.hpp').exists():raise RuntimeError('Private configuration present')
 data=(base/'build/r12.bin').read_bytes()
 assert (base/'main/index.html').read_bytes() in data
 assert b'example.invalid' not in data
 lines=[]
 for f in files:
  path=out/Path(f).name
  shutil.copyfile(base/'build'/f,path)
  lines.append(hashlib.sha256(path.read_bytes()).hexdigest()+'  '+path.name)
 (out/'SHA256.txt').write_text('\n'.join(lines)+'\n')
 for name,paths in [('R12-Lite-Bench',list(out.iterdir())),('R12-Control-Source',[base/f for f in ['README.md','build.sh','CMakeLists.txt','configure.py','sdkconfig.defaults','package.py','.gitignore','release/DOC-TRUOC.txt','release/flash.py']]+[f for d in ['main','server','tests','web'] for f in (base/d).rglob('*') if f.is_file() and (f.suffix in {'.cpp','.hpp','.cjs','.html','.txt','.mjs','.svg','.png','.js','.css','.service','.py'} or f.name=='Caddyfile')])]:
  with ZipFile(base/(name+'.zip'),'w',ZIP_DEFLATED) as z:
   for path in paths:
    if path.name!='local.hpp' and path.name!='.DS_Store':z.write(path,name+'/'+str(path.relative_to(out if name.endswith('Bench') else base)))
if __name__=='__main__':package()
