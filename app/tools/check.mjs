// Regression check of the built model in headless Chrome.
//   npm run check            build, run every configuration of tools/scene-dump.js × RU/EN, compare with
//                            tests/snapshot.json and check invariants
//   npm run snapshot         write a new snapshot (after an intended change)
// Invariants: no page errors; no Cyrillic in EN; every configuration has a card verdict and a wiring
// note; red zones on the card ⇔ the card check reports an overlap (thickness or length into a part);
// red zones between other parts ⇒ a ✗ in the manual note.
// Chrome: CHROME env var, or the default macOS path.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const SNAP = join(root, 'tests', 'snapshot.json');
const update = process.argv.includes('--update');

// Same pseudo-random sequence on every run (particles, three.js ids).
const SEED = `(function(){var a=12345;Math.random=function(){a|=0;a=a+0x6D2B79F5|0;var t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};})();`;

const dist = readFileSync(join(root, 'dist', 'index.html'), 'utf8');
const dump = readFileSync(join(root, 'tools', 'scene-dump.js'), 'utf8');
const m = /<script type="module"[^>]*>([\s\S]*?)<\/script>/.exec(dist);
if (!m) throw new Error('no inline module in dist/index.html');
const hook = `
;(function(){var Z=window.__z20,THREE=Z.THREE;
var errs=window.__errs||[];var res;try{
${dump}
res=__run(Z);}catch(e){errs.push(String(e&&e.stack||e));}
var pre=document.createElement('pre');pre.id='RESULT';pre.textContent=JSON.stringify({res:res,errs:errs});document.body.appendChild(pre);})();
`;
const end = m.index + m[0].length - '</script>'.length;
const page = dist.slice(0, end) + hook + dist.slice(end);
const withSeed = page.replace(
  '<head>',
  `<head><script>${SEED}window.__errs=[];addEventListener('error',function(e){__errs.push(String(e.message))});</script>`,
);

const dir = mkdtempSync(join(tmpdir(), 'z20-check-'));
const file = join(dir, 'page.html');
writeFileSync(file, withSeed);

function run(lang) {
  const out = execFileSync(
    CHROME,
    ['--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', `--user-data-dir=${join(dir, 'prof-' + lang)}`, '--virtual-time-budget=60000', '--dump-dom', `file://${file}?lang=${lang}`],
    { encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] },
  );
  const r = /<pre id="RESULT">([\s\S]*?)<\/pre>/.exec(out);
  if (!r) throw new Error(`${lang}: no result (page failed to run)`);
  const txt = r[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  return JSON.parse(txt);
}

const now = {};
let failed = false;
for (const lang of ['ru', 'en']) {
  const { res, errs } = run(lang);
  if (errs.length || !res) {
    console.error(`${lang}: page errors:\n  ` + errs.join('\n  '));
    failed = true;
    continue;
  }
  now[lang] = res;
  if (lang === 'en') {
    const cyr = res.flatMap((r) => Object.values(r.texts).flat()).filter((s) => /[А-Яа-яЁё]/.test(s));
    if (cyr.length) { console.error(`en: Cyrillic in ${cyr.length} texts, e.g. ${cyr[0].slice(0, 80)}`); failed = true; }
  }
  // Invariants between the rules (notes) and the scene (red zones).
  if (lang === 'ru') {
    for (const r of res) {
      const tag = JSON.stringify(r.cfg), g = r.texts.gpuNote;
      if (!/Итог: /.test(g)) { console.error(`${tag}: no verdict`); failed = true; }
      if (!/_FAN|PUMP_SYS/.test(r.texts.fanNote)) { console.error(`${tag}: no header in the wiring note`); failed = true; }
      const over = /залезает/.test(g), lenBad = /✗ Длина/.test(g);
      if (over && !r.texts.red) { console.error(`${tag}: overlap in the card check without a red zone`); failed = true; }
      if (r.texts.red && !over && !lenBad) { console.error(`${tag}: red zone on the card without a ✗ in the card check`); failed = true; }
      if (r.texts.redPart && !/✗/.test(r.texts.cfgNote)) { console.error(`${tag}: red zone between parts without a ✗ in the manual note`); failed = true; }
    }
    const notes = (r) => [r.texts.gpuNote, r.texts.cfgNote, r.texts.aioNote].join('\n');
    const bad = res.filter((r) => /✗/.test(notes(r)));
    const soft = res.filter((r) => !/✗/.test(notes(r)) && /(^|\s)! /.test(notes(r)));
    const psuBad = res.filter((r) => /✗/.test(r.texts.aioNote));
    const red = res.filter((r) => r.texts.red || r.texts.redPart);
    console.log(`model check (${res.length} configs): ${bad.length} with ✗ anywhere, ${soft.length} more with ! only; PSU-AIO check ✗ in ${psuBad.length}; red zones in ${red.length}`);
  }
}

if (update) {
  writeFileSync(SNAP, JSON.stringify(now, null, 1) + '\n');
  console.log(`snapshot written: ${Object.values(now).reduce((a, r) => a + r.length, 0)} configurations`);
} else if (!existsSync(SNAP)) {
  console.error('no tests/snapshot.json — run with --update first');
  failed = true;
} else {
  const ref = JSON.parse(readFileSync(SNAP, 'utf8'));
  for (const lang of Object.keys(now)) {
    let scene = 0, text = 0, lbl = 0;
    now[lang].forEach((r, i) => {
      const o = ref[lang][i];
      const tag = `${lang} ${JSON.stringify(r.cfg)}`;
      if (!o || JSON.stringify(o.cfg) !== JSON.stringify(r.cfg)) { console.error(`${tag}: not in snapshot`); failed = true; return; }
      if (o.hash !== r.hash) { if (scene++ < 3) console.error(`${tag}: scene differs (${o.n} → ${r.n} objects)`); }
      for (const k of Object.keys(r.texts))
        if (JSON.stringify(o.texts[k]) !== JSON.stringify(r.texts[k]) && text++ < 3) console.error(`${tag}: ${k} differs\n  was: ${o.texts[k]}\n  now: ${r.texts[k]}`);
      if (JSON.stringify(o.lp) !== JSON.stringify(r.lp)) lbl++;
    });
    console.log(`${lang}: ${now[lang].length} configs · scene diffs ${scene} · text diffs ${text} · label position diffs ${lbl}`);
    if (scene || text || lbl) failed = true;
  }
}
process.exit(failed ? 1 : 0);
