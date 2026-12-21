#!/bin/zsh
# Screenshot of the built page (dist/index.html) with its panel and notes, in headless Chrome, at 2x.
#   tools/page-shot.sh <name> <state json or ''> <camera: radius,theta,phi,tx,ty,tz or ''> [width height] [extra js]
# Writes <name>.png into $OUT (default: the current folder). The state is what the page keeps in #s=.
# Extra js runs in the page after load, e.g. to untick a checkbox. Run `npm run build` first.
S=${OUT:-$PWD}
D="$(cd "$(dirname "$0")/.." && pwd)/dist/index.html"
name=$1; hash=$2; cam=$3; W=${4:-1600}; H=${5:-1000}; js=$6
python3 - "$D" "$S/p_$name.html" "$cam" "$js" <<'PY'
import sys
src,out,cam,js=sys.argv[1:5]
s=open(src,encoding='utf-8').read()
c=''
if cam:
    r,t,p,x,y,z=cam.split(',')
    c=f"Z.cam.radius={r};Z.cam.theta={t};Z.cam.phi={p};Z.cam.target.set({x},{y},{z});"
probe="<script>window.addEventListener('load',()=>setTimeout(()=>{const Z=window.__z20;Z.cam.auto=false;"+c+js+"},300));</script>"
open(out,'w',encoding='utf-8').write(s.replace('</body>',probe+'</body>'))
PY
h=""; [ -n "$hash" ] && h="#s=$(python3 -c 'import sys,urllib.parse;print(urllib.parse.quote(sys.argv[1]))' "$hash")"
rm -rf $S/prof
"${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}" --headless=new --use-angle=swiftshader --enable-unsafe-swiftshader --user-data-dir=$S/prof --hide-scrollbars --force-device-scale-factor=2 --window-size=$W,$H --virtual-time-budget=9000 --screenshot=$S/$name.png "file://$S/p_$name.html?lang=en$h" >/dev/null 2>&1
rm -rf $S/prof $S/p_$name.html
sips -g pixelWidth -g pixelHeight $S/$name.png | grep pixel | paste - -
