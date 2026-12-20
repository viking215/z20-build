// README renders, step 1: raw frames of the built model (dist/index.html) in headless Chrome.
//   node tools/render-frames.cjs <outdir> [views a,b,c] [sets C,N]   ->  <outdir>/rnd_{set}_{view}.png
// Black case, dark scene, lighting in one hue, no labels, cables or airflow. Sets: C = current Jonsbo ZB,
// N = planned Light Wings. Frames are 3600 x 2200 (W, H env); step 2, render-compose.py, scales them down,
// adds the glow and joins the pairs. Chrome: CHROME env var, or the default macOS path. Run `npm run build` first.
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const out = path.resolve(process.argv[2]);
const which = (process.argv[3] || 'a,b,c').split(','), sets = (process.argv[4] || 'C,N').split(',');
fs.mkdirSync(out, { recursive: true });
const APP = path.resolve(__dirname, '..');
const src = fs.readFileSync(process.env.DIST || APP + '/dist/index.html', 'utf8');
const three = fs.readFileSync(APP + '/node_modules/three/build/three.min.js', 'utf8');
const W = +(process.env.W || 3600), H = +(process.env.H || 2200);
// radius, theta, phi, target x y z (three.js units), as in the orbit camera of the page
const VIEWS = JSON.parse(process.env.VIEWS || 'null') || { a: [5.5, 1.22, 1.33, 0, 1.5, 0], b: [4.1, 1.42, 1.66, -0.1, 1.62, 0.1], c: [2.3, 1.42, 1.22, -0.5, 0.42, 0.3] };
const probe = `<script>${three}</script><script>
window.addEventListener('load', () => setTimeout(() => {
  const Z = window.__z20, T3 = window.THREE, res = [];
  try {
    Z.cam.auto = false;
    for (const id of ['flowChk', 'cabChk', 'pwrChk', 'lblChk']) { const el = document.getElementById(id); if (el && el.checked) el.click(); }
    Z.scene.background = new T3.Color(0x07070b);
    Z.scene.traverse((o) => { if (o.isAmbientLight) o.intensity = ${process.env.AMB || 0.24}; if (o.isDirectionalLight) o.intensity *= ${process.env.DIR || 0.42}; });
    // The page's three.js is a separate copy: lights are cached by id, so move this copy's ids past the page's lights.
    let maxId = 0; Z.scene.traverse((o) => { if (o.isLight) maxId = Math.max(maxId, o.id); });
    for (let i = 0; i < maxId + 50; i++) new T3.Object3D();
    // Floor: the page's own ground disc with a clone of one of its standard materials.
    let ground = null, std = null;
    Z.scene.traverse((o) => { if (o.isMesh) { if (o.geometry.type === 'CircleGeometry' && o.geometry.parameters.radius === 2.9) ground = o; if (!std && o.material.isMeshStandardMaterial && !o.material.map && !o.material.transparent) std = o.material; } });
    const gm = std.clone(); gm.color.setHex(0x0d0d12); gm.roughness = 0.55; gm.metalness = 0.3; ground.material = gm; ground.scale.set(1.6, 1.6, 1.6);
    for (const p of [[-1.14,0.55,0.17,1.0],[0.26,0.55,0.17,1.0],[-0.91,2.4,0.25,0.75],[0.29,2.4,0.25,0.75],[-1.45,1.92,0.28,0.65],[1.45,2.2,0.17,0.65],[-0.4,1.5,0.8,0.22]]) {
      const L = new T3.PointLight(0xb9adff, p[3] * ${process.env.PL || 1}, 3.4, 1.6); L.position.set(p[0], p[1], p[2]); Z.scene.add(L);
    }
    for (const set of ${JSON.stringify(sets)}) {
      Object.assign(Z.state, Z.DEFAULT, Z.FAN_SETS[set], { caseColor: 'black' }); Z.update();
      Z.points.visible = false;
      const Hh = 0.72;
      for (const r of Z.rgbRings) r.mat.color.setHSL(Hh + (r.dh || 0), r.s === undefined ? 0.62 : Math.min(1, r.s * 1.1), r.l || 0.76);
      Z.scene.traverse((o) => { if (o.isMesh && o.material && o.material.color && !o.material.map) { const h = o.material.color.getHex(); if (h === 0x378add || h === 0xd85a30) o.visible = false; } });
      const VIEWS = ${JSON.stringify(VIEWS)};
      for (const v of ${JSON.stringify(which)}) {
        const q = VIEWS[v], c = new T3.PerspectiveCamera(40, ${W}/${H}, 0.05, 100);
        c.position.set(q[3] + q[0] * Math.sin(q[2]) * Math.cos(q[1]), q[4] + q[0] * Math.cos(q[2]), q[5] + q[0] * Math.sin(q[2]) * Math.sin(q[1]));
        c.lookAt(new T3.Vector3(q[3], q[4], q[5])); c.updateMatrixWorld();
        Z.renderer.setPixelRatio(1); Z.renderer.setSize(${W}, ${H}, false); Z.renderer.render(Z.scene, c);
        res.push('rnd_' + set + '_' + v + '|' + Z.renderer.domElement.toDataURL('image/png'));
      }
    }
  } catch (e) { res.push('ERR|' + e.stack); }
  const pre = document.createElement('pre'); pre.id = 'OUT'; pre.textContent = res.join('\\n'); document.body.appendChild(pre);
}, 2500));
</script>`;
const dir = fs.mkdtempSync(path.join(out, 'c-'));
fs.writeFileSync(dir + '/p.html', src.replace('</body>', probe + '</body>'));
const o = execFileSync(process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--user-data-dir=' + dir + '/prof', '--window-size=1900,1300', '--virtual-time-budget=60000', '--dump-dom', 'file://' + dir + '/p.html?lang=en'], { encoding: 'utf8', maxBuffer: 2 ** 31 - 1, timeout: 600000 });
const m = o.match(/<pre id="OUT">([\s\S]*?)<\/pre>/);
if (!m) { console.log('no output', o.slice(-800)); process.exit(1); }
for (const line of m[1].split('\n')) { if (line.startsWith('ERR|')) { console.log(line); continue; } const [n, d] = line.split('|'); fs.writeFileSync(path.join(out, n + '.png'), Buffer.from(d.replace(/^data:image\/png;base64,/, ''), 'base64')); console.log(n); }
fs.rmSync(dir, { recursive: true, force: true });
