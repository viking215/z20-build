// Injected into the built page by tools/check.mjs (runs synchronously at the end of the main module,
// before the first animation frame). For every configuration: a hash of all visible objects
// (geometry, world transform, bounds, material), the notes under the model, label texts and positions.
/* global THREE */
function __sig(SCENE) {
  function vis(o) { for (; o; o = o.parent) if (!o.visible) return false; return true; }
  const r = (v) => Math.round(v * 1000) / 1000;
  const out = [];
  SCENE.updateMatrixWorld(true);
  SCENE.traverse((o) => {
    if (!(o.isMesh || o.isLine || o.isPoints) || !vis(o)) return;
    if (o.isPoints) { out.push('POINTS'); return; }
    const g = o.geometry, m = o.material, b = new THREE.Box3().setFromObject(o);
    const e = o.matrixWorld.elements.map((v) => Math.round(v * 1e4) / 1e4).join(',');
    const p = g.attributes.position ? g.attributes.position.count : 0, ix = g.index ? g.index.count : 0;
    const mt = [m.type, m.color ? m.color.getHexString() : '', r(m.opacity), m.transparent, m.side, m.depthWrite, !!m.map, m.emissive ? m.emissive.getHexString() : '', m.emissiveIntensity, m.roughness, m.metalness].join('/');
    out.push([o.type, g.type, p, ix, [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].map(r).join(','), e, mt].join('|'));
  });
  return out.sort();
}
function __h(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16); }
function __texts(Z) {
  const o = {};
  for (const i of ['varNote', 'aioNote', 'gpuNote', 'cfgNote', 'fanNote']) o[i] = document.getElementById(i).textContent;
  o.labels = [...document.querySelectorAll('.lbl3d')].map((d) => d.textContent);
  o.red = Z.clashG.children.length;
  o.redPart = Z.partG.children.length;
  return o;
}
function __configs(Z) {
  const cfgs = [];
  const add = (o) => cfgs.push(o);
  // The v48 matrix: fan set × PSU fan side × PSU layouts × three cards.
  for (const set of ['C', 'N'])
    for (const psuFan of ['out', 'in'])
      for (const [psu, pos, atxLen] of [['A', 'P2', 140], ['B', 'P2', 140], ['ATX', 'P1', 140], ['ATX', 'P2', 140], ['ATX', 'P3', 140], ['ATX', 'P4', 140], ['ATX', 'P2', 180], ['ATX', 'P4', 180], ['ATX', 'P3', 160], ['SFXV', 'P1', 140], ['SFXV', 'P2', 140], ['SFXV', 'P3', 140], ['SFXV', 'P4', 140], ['SFXS', 'P2', 140], ['SFXS', 'P4', 140]])
        for (const gpu of ['fe5070', 'prime5070', 'tuf5070ti']) add({ ...Z.FAN_SETS[set], psuFan, psu, pos, atxLen, gpu });
  // Every card in the own layout A and on the side-mounted SFX.
  for (const gpu of ['fe5070', 'ventus5070', 'prime5070', 'fe5080', 'fe5090', 'pulse9070xt', 'tuf5070ti', 'custom'])
    for (const psu of ['A', 'SFXS']) add({ psu, gpu });
  // Tower cooler with every top option.
  for (const top of ['zb240', 'lw120', 'lw140', 'none'])
    for (const [psu, pos] of [['A', 'P2'], ['ATX', 'P1'], ['ATX', 'P2'], ['SFXV', 'P1']]) add({ cooler: 'air', top, psu, pos, gpu: 'fe5090' });
  add({ cooler: 'air', coolerH: 170 });
  // Drives × bottom fans.
  for (const drive of ['ssdSide', 'ssdBot', 'hddStd', 'hddAdd'])
    for (const bot of ['zb240', 'lw140x2', 'lw120x2', 'lw140', 'lw120', 'none']) add({ psu: 'ATX', pos: 'P2', drive, bot });
  add({ psu: 'SFXS', drive: 'ssdSide' });
  // Slot 2, support bracket.
  for (const gpu of ['fe5070', 'fe5080', 'tuf5070ti', 'pulse9070xt']) add({ psu: 'SFXS', slot: 2, gpu });
  for (const gpuSup of ['std', 'low'])
    for (const bot of ['lw140x2', 'none']) for (const gpu of ['fe5070', 'fe5080']) add({ psu: 'SFXS', gpuSup, bot, gpu });
  // Rear and front.
  for (const rear of ['lw120', 'f92', 'none']) for (const psu of ['A', 'ATX']) add({ rear, psu, pos: 'P2' });
  add({ front: 'none' });
  add({ top: 'none' });
  // v49 recheck: the standard HDD with the support bracket (manual 7.A: compatible), the side SSD on the
  // front frame, parts against the stock PSU and its cables, own cards below the floor or beside the fans,
  // the lowest support positions (p. 26).
  for (const gpuSup of ['std', 'low']) for (const bot of ['none', 'lw140']) for (const gpu of ['fe5070', 'fe5080']) add({ psu: 'SFXS', drive: 'hddStd', gpuSup, bot, gpu });
  for (const [psu, pos, front] of [['A', 'P2', 'lw140'], ['A', 'P2', 'none'], ['ATX', 'P2', 'lw140'], ['SFXV', 'P1', 'lw140']]) add({ psu, pos, front, drive: 'ssdSide' });
  add({ psu: 'ATX', pos: 'P4', atxLen: 160, bot: 'lw140x2' });
  add({ psu: 'ATX', pos: 'P4', atxLen: 180, bot: 'lw140', drive: 'hddStd' });
  add({ psu: 'B', bot: 'lw140x2' });
  add({ psu: 'SFXS', bot: 'none', gpu: 'custom', cT: 90 });
  add({ psu: 'SFXS', gpu: 'custom', cH: 40, cT: 70 });
  add({ psu: 'SFXS', bot: 'none', slot: 2, gpu: 'ventus5070', gpuSup: 'std' });
  add({ psu: 'SFXS', bot: 'none', slot: 2, gpu: 'tuf5070ti', gpuSup: 'low' });
  for (const gpu of ['fe5080', 'tuf5070ti']) for (const psu of ['A', 'B']) add({ psu, gpu, slot: 2 });
  return cfgs;
}
function __run(Z) {
  const res = [];
  for (const c of __configs(Z)) {
    Object.assign(Z.state, Z.DEFAULT, c);
    Z.update();
    const s = __sig(Z.scene);
    const lp = Z.labelPos.map((v) => [v.x, v.y, v.z].map((x) => Math.round(x * 1e4) / 1e4).join(','));
    res.push({ cfg: c, hash: __h(s.join('\n')), n: s.length, texts: __texts(Z), lp });
  }
  return res;
}
