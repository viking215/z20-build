// Orbit camera: drag to rotate, wheel / pinch to zoom, Shift / right / middle button or two fingers to pan,
// double-click to reset. Any pointer interaction stops the auto-rotation.
import * as THREE from 'three';
import { cv, wrap, renderer, camera, cam } from './world';

export function initControls(): void {
  const rs = () => {
    const wd = wrap.clientWidth, ht = wrap.clientHeight;
    renderer.setSize(wd, ht, false);
    camera.aspect = wd / ht;
    camera.updateProjectionMatrix();
  };
  window.addEventListener('resize', rs);
  rs();

  const ptrs: Record<number, { x: number; y: number; pan: boolean }> = {};
  let lastPinch = 0;
  let lastMid: { d: number; mx: number; my: number } | null = null;
  const pan = (dx: number, dy: number) => {
    const k = cam.radius * 0.0016;
    const right = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 0), up = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 1);
    cam.target.addScaledVector(right, -dx * k).addScaledVector(up, dy * k);
  };
  const pinchState = () => {
    const k = Object.keys(ptrs);
    const a = ptrs[+k[0]], b = ptrs[+k[1]];
    return { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
  };
  const zoom = (f: number) => (cam.radius = Math.min(16, Math.max(1.2, cam.radius * f)));
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  cv.addEventListener('pointerdown', (e) => {
    cam.auto = false;
    ptrs[e.pointerId] = { x: e.clientX, y: e.clientY, pan: e.button === 2 || e.button === 1 || e.shiftKey };
    cv.setPointerCapture(e.pointerId);
    if (Object.keys(ptrs).length === 2) {
      const p = pinchState();
      lastPinch = p.d;
      lastMid = p;
    }
  });
  cv.addEventListener('pointermove', (e) => {
    const p = ptrs[e.pointerId];
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    const n = Object.keys(ptrs).length;
    if (n === 1) {
      if (p.pan) pan(dx, dy);
      else {
        cam.theta += dx * 0.006;
        cam.phi = Math.max(0.01, Math.min(Math.PI - 0.01, cam.phi - dy * 0.006));
      }
    } else if (n === 2) {
      const s = pinchState();
      if (lastPinch > 0) zoom(lastPinch / s.d);
      if (lastMid) pan(s.mx - lastMid.mx, s.my - lastMid.my);
      lastPinch = s.d;
      lastMid = s;
    }
  });
  const ptrEnd = (e: PointerEvent) => {
    delete ptrs[e.pointerId];
    lastPinch = 0;
    lastMid = null;
  };
  cv.addEventListener('pointerup', ptrEnd);
  cv.addEventListener('pointercancel', ptrEnd);
  cv.addEventListener('wheel', (e) => { e.preventDefault(); zoom(1 + e.deltaY * 0.001); }, { passive: false });
  cv.addEventListener('dblclick', () => {
    cam.target.set(0, 1.55, 0);
    cam.radius = 6.8;
    cam.theta = 0.95;
    cam.phi = 1.12;
  });
}
