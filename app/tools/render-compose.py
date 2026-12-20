# README renders, step 2: glow and pairs, drawn on a canvas in headless Chrome (no OpenCV needed).
#   python3 tools/render-compose.py FRAMES_DIR OUT_DIR   (absolute paths; FRAMES_DIR holds rnd_{C|N}_{a|b|c}.png
#   from render-frames.cjs, twice the final size; here they are scaled down to 1800 x 1100)
# Out: single frames of the current set (render-z20-jonsbo-*.png) and current / planned pairs, 2400 x 802,
# with Russian and English captions.
import base64, os, subprocess, sys
FR, OUT = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
os.makedirs(OUT, exist_ok=True)
CH = os.environ.get('CHROME', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
PROF = os.path.join(OUT, 'chrome-prof')
imgs = {k: 'data:image/png;base64,' + base64.b64encode(open(f'{FR}/rnd_{k}.png', 'rb').read()).decode()
        for k in ['C_a', 'C_b', 'C_c', 'N_a', 'N_b', 'N_c']}
CAP = {'ru': ['Сейчас · Jonsbo ZB-240 / ZB-120 / ZB-240BR', 'План · be quiet! Light Wings 120 / 140 Reverse'],
       'en': ['Current · Jonsbo ZB-240 / ZB-120 / ZB-240BR', 'Planned · be quiet! Light Wings 120 / 140 Reverse']}
JS = r"""
const P=location.hash.slice(1).split(':');
function load(k){return new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.src=IM[k];});}
function bloom(img){const W=1800,H=1100;
 const a=document.createElement('canvas');a.width=W;a.height=H;const x=a.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(img,0,0,W,H);
 const d=x.getImageData(0,0,W,H),p=d.data,b=new ImageData(W,H),q=b.data;
 for(let i=0;i<p.length;i+=4){const v=Math.max(p[i],p[i+1],p[i+2]);const m=v>150?Math.min(255,(v-150)*2.6)/255:0;
  q[i]=p[i]*m;q[i+1]=p[i+1]*m;q[i+2]=p[i+2]*m;q[i+3]=255;}
 const bc=document.createElement('canvas');bc.width=W;bc.height=H;bc.getContext('2d').putImageData(b,0,0);
 const w=Math.round(W/4),h=Math.round(H/4);
 const qc=document.createElement('canvas');qc.width=w;qc.height=h;const qx=qc.getContext('2d');qx.imageSmoothingQuality='high';qx.drawImage(bc,0,0,w,h);
 const g=document.createElement('canvas');g.width=w;g.height=h;const gx=g.getContext('2d');gx.fillStyle='#000';gx.fillRect(0,0,w,h);
 gx.globalCompositeOperation='lighter';
 gx.filter='blur(3.5px)';gx.globalAlpha=0.9;gx.drawImage(qc,0,0);
 gx.filter='blur(14px)';gx.globalAlpha=1;gx.drawImage(qc,0,0);gx.globalAlpha=0.1;gx.drawImage(qc,0,0);
 x.globalCompositeOperation='lighter';x.globalAlpha=1;x.filter='none';x.imageSmoothingQuality='high';x.drawImage(g,0,0,W,H);
 return a;}
(async()=>{const c=document.getElementById('c'),cx=c.getContext('2d');
 if(P[0]==='solo'){const o=bloom(await load('C_'+P[1]));c.width=o.width;c.height=o.height;cx.drawImage(o,0,0);}
 else{c.width=2400;c.height=802;cx.fillStyle='rgb(7,7,11)';cx.fillRect(0,0,2400,802);
  const L=CAP[P[2]];const ks=['C','N'];
  for(let i=0;i<2;i++){const o=bloom(await load(ks[i]+'_'+P[1]));cx.imageSmoothingQuality='high';cx.drawImage(o,i*1200,69,1200,733);
   cx.font='bold 26px "Helvetica Neue", Arial, sans-serif';cx.fillStyle='rgb(240,240,240)';cx.textBaseline='middle';cx.fillText(L[i],26+i*1200,35);}}
 document.title='done';})();
"""
import json
html = ('<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:#000;overflow:hidden}canvas{display:block}</style>'
        '<canvas id="c"></canvas><script>const IM=' + json.dumps(imgs) + ';const CAP=' + json.dumps(CAP, ensure_ascii=False) + ';' + JS + '</script>')
page = os.path.join(OUT, 'compose.html')
open(page, 'w', encoding='utf-8').write(html)

def shot(mode, w, h, name):
    subprocess.run([CH, '--headless=new', f'--user-data-dir={PROF}', '--hide-scrollbars', f'--window-size={w},{h}',
                    '--virtual-time-budget=10000', f'--screenshot={os.path.join(OUT, name)}', f'file://{page}#{mode}'],
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
    print(name)

SOLO = {'a': 'overview', 'b': 'closeup', 'c': 'fans'}
RU = {'a': 'obshiy-v7', 'b': 'krupno-v7', 'c': 'ventilyatory-v4'}
for v in 'abc':
    shot(f'solo:{v}', 1800, 1100, f'render-z20-jonsbo-{SOLO[v]}.png')
    shot(f'pair:{v}:ru', 2400, 802, f'render-z20-{RU[v]}.png')
    shot(f'pair:{v}:en', 2400, 802, f'render-z20-{SOLO[v]}-en.png')

import shutil
os.remove(page)
shutil.rmtree(PROF, ignore_errors=True)
