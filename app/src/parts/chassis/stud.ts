// Glass stud (rules/wall.ts GLASS_STUD): a threaded standoff the glass hangs on, drawn on the fixed frame (three)
// and on the top bracket's lip (one). Dark body with a bare end and its thread hole (owner's photo, glass off).
import * as THREE from 'three';
import { M } from '../../core/world';
import { GLASS_STUD } from '../../rules/wall';

/** Bare end's height and the thread hole's depth: read off the photo (≈ 1 mm of bare steel), the depth an assumption. */
const BARE = 1, DEEP = 2.5;

/** The stud at (x, y) from z0 (case mm) to its end; a group named `name`. */
export function glassStud(x: number, y: number, z0: number, name = 'glassStud'): THREE.Group {
  const S = GLASS_STUD, r = S.d / 2, rh = S.hole / 2, zb = S.z1 - BARE, g = new THREE.Group();
  // One lathe per profile segment: the faces keep their own normals, so the edges stay sharp.
  const lathe = (prof: [number, number][], mat: THREE.Material) => {
    for (let i = 0; i + 1 < prof.length; i++) {
      const seg = [prof[i], prof[i + 1]].map(([a, z]) => new THREE.Vector2(a / 100, z / 100));
      const m = new THREE.Mesh(new THREE.LatheGeometry(seg, 24), mat);
      m.rotation.x = Math.PI / 2; // lathe +Y → +Z
      m.name = name;
      g.add(m);
    }
  };
  lathe([[0, z0], [r, z0], [r, zb], [rh, zb]], M(0x1f2023));
  lathe([[r, zb], [r, S.z1], [rh, S.z1], [rh, S.z1 - DEEP], [0, S.z1 - DEEP]], new THREE.MeshStandardMaterial({ color: 0x9a9da3, roughness: 0.4, metalness: 0.5 }));
  g.position.set(x / 100 - 1.85, y / 100 + 0.15, -0.93);
  g.name = name;
  return g;
}
