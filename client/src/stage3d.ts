// Meja sepak bola 3D. Hanya digambar kalau ada yang berubah, jadi tidak menguras baterai saat menunggu giliran.
import {
  BoxGeometry, CanvasTexture, CircleGeometry, Color, CylinderGeometry, DirectionalLight, DoubleSide, DynamicDrawUsage, Group, HemisphereLight, InstancedMesh,
  LatheGeometry, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, PCFSoftShadowMap, PerspectiveCamera, Plane, PlaneGeometry, Raycaster, RepeatWrapping,
  RingGeometry, Scene as World, SphereGeometry, SRGBColorSpace, Vector2, Vector3, WebGLRenderer, Quaternion,
} from "three";
import { BALL, BALL_AT, DISC, GOAL, L, NET, TEAM, W } from "../../server/src/pitch";
import { BLUE, paintField, RED, type Scene, type Stage } from "./stage";

const H = 3.4, BAR = 11, DOTS = 60;
const canvasTexture = (c: HTMLCanvasElement) => { const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t; };

/** Bola segi lima dan enam: tiap titik kulit dicocokkan ke bidang terdekat dari 32 sisinya. */
function ballTexture() {
  const f = (1 + Math.sqrt(5)) / 2, faces: { n: Vector3; d: number; dark: boolean }[] = [];
  const add = (x: number, y: number, z: number, d: number, dark: boolean) => faces.push({ n: new Vector3(x, y, z).normalize(), d, dark });
  for (const a of [1, -1]) for (const b of [1, -1]) {
    add(0, a, b * f, 2.327, true); add(a, b * f, 0, 2.327, true); add(b * f, 0, a, 2.327, true);
    add(0, a / f, b * f, 2.267, false); add(a / f, b * f, 0, 2.267, false); add(b * f, 0, a / f, 2.267, false);
    add(a, b, 1, 2.267, false); add(a, b, -1, 2.267, false);
  }
  const w = 512, h = 256, c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d")!, img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = (x / w) * Math.PI * 2, v = (y / h) * Math.PI;
    const px = -Math.cos(u) * Math.sin(v), py = Math.cos(v), pz = Math.sin(u) * Math.sin(v);
    let one = -9, two = -9, dark = false;
    for (const q of faces) { const s = (q.n.x * px + q.n.y * py + q.n.z * pz) / q.d; if (s > one) { two = one; one = s; dark = q.dark; } else if (s > two) two = s; }
    const seam = one - two < 0.006, k = (y * w + x) * 4, tone = dark ? 26 : seam ? 120 : 250;
    img.data.set([tone, tone, dark ? 34 : tone, 255], k);
  }
  g.putImageData(img, 0, 0);
  return canvasTexture(c);
}
function netTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 32;
  const g = c.getContext("2d")!; g.strokeStyle = "rgb(255 255 255 / .95)"; g.lineWidth = 4; g.strokeRect(0, 0, 32, 32);
  const t = canvasTexture(c); t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}
function faceTexture(n: number, color: string) {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff"; g.fillRect(0, 0, 128, 128);
  g.fillStyle = color; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.fill();
  g.fillStyle = "#fff"; g.font = '800 74px "Bricolage Grotesque Variable", system-ui, sans-serif'; g.textAlign = "center"; g.textBaseline = "alphabetic";
  const m = g.measureText(String(n)); g.fillText(String(n), 64, 64 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  return canvasTexture(c);
}

export function stage3d(canvas: HTMLCanvasElement, side: 0 | 1): Stage {
  const gl = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
  gl.setPixelRatio(Math.min(devicePixelRatio, 2));
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = PCFSoftShadowMap;
  const world = new World(), table = new Group(), camera = new PerspectiveCamera(30, 1, 10, 1500);
  world.add(table);
  /** Koordinat lapangan di dalam meja: x = x, z = y */
  const pitch = new Group(); pitch.position.set(-L / 2, 0, -W / 2); table.add(pitch);
  const trash: { dispose(): void }[] = [];
  const own = <T extends { dispose(): void }>(x: T) => { trash.push(x); return x; };
  const put = (m: Mesh, x: number, y: number, z: number, cast = true, get = true) => { m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = get; pitch.add(m); return m; };

  world.add(new HemisphereLight("#dfeaff", "#3b4a3a", 1.500));
  const sun = new DirectionalLight("#fff4dd", 2.800);
  sun.position.set(-70, 150, 60); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.3;
  Object.assign(sun.shadow.camera, { left: -105, right: 105, top: 105, bottom: -105, near: 20, far: 330 });
  world.add(sun);

  // Meja, rumput, dan pagar kayu dengan celah di gawang
  const wood = own(new MeshStandardMaterial({ color: "#7a4a22", roughness: 0.55 })), dark = own(new MeshStandardMaterial({ color: "#4b2c13", roughness: 0.7 }));
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, m = wood) => put(new Mesh(own(new BoxGeometry(w, h, d)), m), x, y, z);
  const E = NET + 5, R = 3.6, T = 4;
  box(L + E * 2, 7, W + T * 2, L / 2, -4, W / 2, dark);
  const grass = put(new Mesh(own(new PlaneGeometry(L, W)), own(new MeshStandardMaterial({ map: own(canvasTexture(paintField())), roughness: 0.95 }))), L / 2, 0.02, W / 2, false);
  grass.rotation.x = -Math.PI / 2;
  for (const z of [-T / 2, W + T / 2]) box(L + E * 2, R, T, L / 2, R / 2 - 0.5, z);
  for (const x of [-E / 2, L + E / 2]) for (const z of [GOAL[0] / 2, (W + GOAL[1]) / 2]) box(E, R, GOAL[0], x, R / 2 - 0.5, z);
  for (const x of [-E + 1.5, L + E - 1.5]) box(3, R, GOAL[1] - GOAL[0], x, R / 2 - 0.5, W / 2);

  // Gawang
  const white = own(new MeshStandardMaterial({ color: "#ffffff", roughness: 0.35 })), mesh = own(netTexture());
  const pole = (a: Vector3, b: Vector3, r = 0.75) => {
    const m = new Mesh(own(new CylinderGeometry(r, r, a.distanceTo(b), 14)), white);
    put(m, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), b.clone().sub(a).normalize());
  };
  const net = (w: number, h: number) => {
    const t = own(mesh.clone()); t.repeat.set(w / 1.6, h / 1.6); t.needsUpdate = true;
    return new Mesh(own(new PlaneGeometry(w, h)), own(new MeshBasicMaterial({ map: t, transparent: true, side: DoubleSide, opacity: 0.6, depthWrite: false })));
  };
  for (const s of [0, 1]) {
    const x0 = s ? L + 0.6 : -0.6, x1 = s ? L + NET : -NET, mid = (x0 + x1) / 2, g = GOAL[1] - GOAL[0];
    const floor = new Mesh(own(new PlaneGeometry(NET, g)), own(new MeshStandardMaterial({ color: s ? "#33507a" : "#7a3a30", roughness: 1 })));
    put(floor, s ? L + NET / 2 : -NET / 2, 0.02, W / 2, false).rotation.x = -Math.PI / 2;
    for (const z of GOAL) pole(new Vector3(x0, 0, z), new Vector3(x0, BAR, z));
    pole(new Vector3(x0, BAR, GOAL[0]), new Vector3(x0, BAR, GOAL[1]));
    for (const z of GOAL) pole(new Vector3(x0, BAR, z), new Vector3(x1, 0, z), 0.3);
    // Jaring miring dari mistar ke lantai belakang, dan dua sisi segitiga
    const slope = Math.hypot(x1 - x0, BAR), back = net(g, slope);
    put(back, mid, BAR / 2, W / 2, false, false);
    back.rotation.set(0, s ? -Math.PI / 2 : Math.PI / 2, 0); back.rotateX(Math.atan2(Math.abs(x1 - x0), BAR));
  }

  // Pion
  const profile = [[0, 0], [DISC - 0.9, 0], [DISC - 0.35, 0.5], [DISC - 0.2, H * 0.45], [DISC - 0.5, H * 0.82], [DISC - 1.1, H], [DISC * 0.72, H], [DISC * 0.7, H - 0.35], [0, H - 0.35]].map(([x, y]) => new Vector2(x, y));
  const body = own(new LatheGeometry(profile, 48)), face = own(new CircleGeometry(DISC * 0.7, 40)), halo = own(new RingGeometry(DISC + 0.3, DISC + 1.5, 48));
  const paint = [RED, BLUE].map((color) => own(new MeshStandardMaterial({ color, roughness: 0.28, metalness: 0.08, side: DoubleSide })));
  const gold = own(new MeshBasicMaterial({ color: "#ffd75e", transparent: true, opacity: 0.95 }));
  const discs = Array.from({ length: TEAM * 2 }, (_, i) => {
    const g = new Group(), t = i < TEAM ? 0 : 1, b = new Mesh(body, paint[t]);
    b.castShadow = b.receiveShadow = true;
    const top = new Mesh(face, own(new MeshStandardMaterial({ map: own(faceTexture((i % TEAM) + 1, t ? BLUE : RED)), roughness: 0.45 })));
    top.rotation.x = -Math.PI / 2; top.position.y = H - 0.3; top.receiveShadow = true;
    const spin = new Group(); spin.add(top);
    const ring = new Mesh(halo, gold); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.14;
    g.add(b, spin, ring); pitch.add(g);
    return { g, spin, ring };
  });

  const shade = put(new Mesh(own(new PlaneGeometry(L / 2, W)), own(new MeshBasicMaterial({ color: "#080e1c", transparent: true, opacity: 0.55, depthWrite: false }))), 0, 0.1, W / 2, false, false);
  shade.rotation.x = -Math.PI / 2;

  // Bola
  const ball = put(new Mesh(own(new SphereGeometry(BALL, 40, 28)), own(new MeshStandardMaterial({ map: own(ballTexture()), roughness: 0.38 }))), L / 2, BALL, W / 2);
  const roll = new Quaternion(), axis = new Vector3();

  // Bidikan: titik-titik ke depan, bayangan pion di ujung, dan karet ketapel di belakang
  const dots = new InstancedMesh(own(new CircleGeometry(0.75, 16)), own(new MeshBasicMaterial({ color: "#ffffff" })), DOTS);
  dots.instanceMatrix.setUsage(DynamicDrawUsage); dots.frustumCulled = false;
  const ghost = new Mesh(own(new RingGeometry(DISC - 0.9, DISC, 48)), own(new MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.9 }))); ghost.rotation.x = -Math.PI / 2;
  const bandMat = own(new MeshBasicMaterial({ color: "#ffd75e" })), band = new Mesh(own(new BoxGeometry(1, 0.9, 2.200)), bandMat), knob = new Mesh(own(new SphereGeometry(2, 20, 14)), bandMat);
  const aiming = new Group(); aiming.add(dots, ghost, band, knob); pitch.add(aiming);
  const cool = new Color("#ffd75e"), hot = new Color("#ff3b1f"), flat = new Matrix4().makeRotationX(-Math.PI / 2), at = new Matrix4();

  let last: Scene | null = null, was: [number, number] | null = null, turn = 0;
  const ray = new Raycaster(), floor = new Plane(new Vector3(0, 1, 0), -H * 0.6), hit = new Vector3();
  const back = () => { if (last) self.draw(last); };
  canvas.addEventListener("webglcontextrestored", back);
  void document.fonts?.ready.then(back);

  const self: Stage = {
    resize(width, height, portrait) {
      gl.setSize(width, height, false);
      turn = (portrait ? Math.PI / 2 : 0) + (side ? Math.PI : 0);
      table.rotation.y = turn;
      // Angka di pion selalu tegak untuk yang melihat
      for (const d of discs) d.spin.rotation.y = -turn;
      camera.aspect = width / height;
      const tilt = portrait ? 1.1 : 0.92, dir = new Vector3(0, Math.sin(tilt), Math.cos(tilt));
      const a = (portrait ? W / 2 + T : L / 2 + E), b = (portrait ? L / 2 + E : W / 2 + T);
      const corners = [-a, a].flatMap((x) => [-b, b].flatMap((z) => [-7, 0, z < 0 ? BAR * (portrait ? 1 : 0.4) : 3].map((y) => new Vector3(x, y, z))));
      const view = () => {
        camera.updateProjectionMatrix(); camera.updateMatrixWorld();
        const p = corners.map((c) => c.clone().project(camera)), xs = p.map((q) => q.x), ys = p.map((q) => q.y);
        return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
      };
      // Mundurkan kamera sampai seluruh meja pas, lalu geser gambarnya ke tengah
      let near = 60, far = 1400;
      for (let i = 0; i < 22; i++) {
        const d = (near + far) / 2;
        camera.position.copy(dir).multiplyScalar(d); camera.lookAt(0, 0, 0);
        const v = view();
        if (v.x1 - v.x0 < 1.96 && v.y1 - v.y0 < 1.96) far = d; else near = d;
      }
      camera.position.copy(dir).multiplyScalar(far); camera.lookAt(0, 0, 0);
      const v = view(), e = camera.projectionMatrix.elements;
      e[8] += (v.x0 + v.x1) / 2; e[9] += (v.y0 + v.y1) / 2;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      back();
    },
    ground(x, y) {
      const r = canvas.getBoundingClientRect();
      ray.setFromCamera(new Vector2(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2), camera);
      if (!ray.ray.intersectPlane(floor, hit)) return null;
      pitch.worldToLocal(hit);
      return [hit.x, hit.z];
    },
    draw(s) {
      last = s;
      discs.forEach((d, i) => {
        d.g.position.set(s.spots[i * 2], 0, s.spots[i * 2 + 1]);
        const mine = s.can === (i < TEAM ? 0 : 1);
        d.g.visible = s.hide !== (i < TEAM ? 0 : 1);
        d.ring.visible = mine && (!s.aim || s.aim.disc === i);
      });
      shade.visible = s.hide !== null; shade.position.x = s.hide ? L * 0.75 : L * 0.25;
      const x = s.spots[BALL_AT * 2], z = s.spots[BALL_AT * 2 + 1];
      if (was) {
        const dx = x - was[0], dz = z - was[1], d = Math.hypot(dx, dz);
        if (d > 1e-4 && d < 12) ball.quaternion.premultiply(roll.setFromAxisAngle(axis.set(dz / d, 0, -dx / d), d / BALL));
      }
      was = [x, z];
      ball.position.set(x, BALL, z);
      aiming.visible = !!s.aim;
      if (s.aim) {
        const { disc, dx, dy, power, tip } = s.aim, ax = s.spots[disc * 2], az = s.spots[disc * 2 + 1], far = Math.hypot(tip[0] - ax, tip[1] - az);
        let n = 0;
        for (let q = DISC + 2.5; q < far - DISC && n < DOTS; q += 3.4) dots.setMatrixAt(n++, at.copy(flat).setPosition(ax + dx * q, 0.2, az + dy * q));
        dots.count = n; dots.instanceMatrix.needsUpdate = true;
        ghost.position.set(tip[0], 0.22, tip[1]);
        const len = 6 + power * 26, from = DISC * 0.8, mid = from + len / 2;
        band.position.set(ax - dx * mid, 1.6, az - dy * mid); band.scale.x = len; band.rotation.y = -Math.atan2(dy, dx);
        knob.position.set(ax - dx * (from + len), 2, az - dy * (from + len));
        bandMat.color.copy(cool).lerp(hot, power);
      }
      gl.render(world, camera);
    },
    dispose() {
      canvas.removeEventListener("webglcontextrestored", back);
      for (const t of trash) t.dispose();
      dots.dispose(); sun.shadow.map?.dispose(); gl.dispose();
    },
  };
  return self;
}
