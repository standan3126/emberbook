// The 3D view of the house.
import * as T from "../vendor/three.module.min.js";
import { OrbitControls } from "../vendor/OrbitControls.js";
import { D } from "./data.js";
import { K, XYZ } from "./house.js";
import { surface } from "./tex.js";
const mats = {};
const mat = k => mats[k] ??= (() => { const v = D.items[k] ?? { c: "#888", tx: "stone" }, t = new T.CanvasTexture(surface(v.c, v.tx, 64)); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return new T.MeshLambertMaterial({ map: t, ...(v.tx === "glow" ? { emissive: v.c, emissiveIntensity: .5 } : {}) }); })();
export function scene(cv, tap) {
  const r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const s = new T.Scene(), cam = new T.PerspectiveCamera(38, 1, .1, 200), box = new T.BoxGeometry(.5, .5, .5);
  s.add(new T.HemisphereLight(0xffffff, 0x6f7f68, 2.300)); const sun = new T.DirectionalLight(0xfff0d0, 2.400); sun.position.set(-7, 12, 9); s.add(sun);
  const ground = new T.Mesh(new T.CircleGeometry(17, 48), new T.MeshLambertMaterial({ color: 0x6d9159 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -.01; s.add(ground);
  const man = new T.Group(), cloth = new T.MeshLambertMaterial({ color: 0xc8502a }), skin = new T.MeshLambertMaterial({ color: 0xd9a47c }); // a 1.8 m person for scale
  const body = new T.Mesh(new T.CapsuleGeometry(.24, .95, 4, 10), cloth), head = new T.Mesh(new T.SphereGeometry(.17, 14, 10), skin); body.position.y = .72; head.position.y = 1.620; man.add(body, head); s.add(man);
  const c = new OrbitControls(cam, cv); c.enablePan = false; c.maxPolarAngle = 1.540; c.minDistance = 4; c.maxDistance = 46; c.enableDamping = false; c.addEventListener("change", () => ask());
  let raf = 0, live = true, meshes = []; const ask = () => { raf ||= requestAnimationFrame(() => { raf = 0; live && r.render(s, cam); }); };
  const size = () => { const w = cv.clientWidth, h = cv.clientHeight; if (!w) return; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); ask(); }; const ro = new ResizeObserver(size); ro.observe(cv.parentNode); size();
  const ray = new T.Raycaster(), p = new T.Vector2(); let d = null;
  cv.addEventListener("pointerdown", e => { d = d ? "multi" : [e.clientX, e.clientY]; });
  cv.addEventListener("pointerup", e => { const a = d; d = null; if (!Array.isArray(a) || Math.hypot(e.clientX - a[0], e.clientY - a[1]) > 7) return; const b = cv.getBoundingClientRect(); p.set((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2); ray.setFromCamera(p, cam); const h = ray.intersectObjects(meshes)[0]; if (h) tap(h.object.userData.k[h.instanceId], h.face.normal.toArray().map(Math.round)); });
  cv.addEventListener("pointercancel", () => d = null);
  return {
    build(v, m, cut) {
      for (const x of meshes) { s.remove(x); x.dispose(); } meshes = []; const by = {}, has = k => v.has(k) && XYZ(k)[1] < cut;
      for (const [k, part] of v) { const [x, y, z] = XYZ(k); if (y >= cut) continue; if (has(K(x + 1, y, z)) && has(K(x - 1, y, z)) && has(K(x, y + 1, z)) && has(K(x, y - 1, z)) && has(K(x, y, z + 1)) && has(K(x, y, z - 1))) continue; (by[m[part] ?? m[3]] ??= []).push(k); }
      const q = new T.Matrix4(), col = new T.Color();
      for (const [k, l] of Object.entries(by)) { const i = new T.InstancedMesh(box, mat(k), l.length); l.forEach((id, n) => { const [x, y, z] = XYZ(id); q.setPosition(x / 2 + .25, y / 2 + .25, z / 2 + .25); i.setMatrixAt(n, q); const j = .93 + ((x * 73 + y * 151 + z * 37) & 7) * .018; i.setColorAt(n, col.setRGB(j, j, j)); }); i.userData.k = l; i.computeBoundingSphere(); s.add(i); meshes.push(i); } ask();
    },
    home(p) { const w = p.w, z = p.d, t = (p.h + .5) * p.st + p.f / 2, a = Math.max(w, z + p.porch * 2, t) + 1.5; c.target.set(w / 2, t * .62 + .4, z / 2); cam.position.set(w / 2 + a * 1.55 + 1, t * .6 + a * 1.05 + 1, z / 2 + a * 2.15 + 2); man.position.set(w / 2 - 2.200, 0, z + 2.900 + p.porch * 1); ground.position.set(w / 2, -.01, z / 2); c.update(); ask(); },
    stop() { live = false; ro.disconnect(); c.dispose(); r.dispose(); }
  };
}
