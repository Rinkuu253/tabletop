// Alat bersama untuk panggung 3D: renderer, lampu, kamera yang selalu pas, dan pembersihan.
import {
  CanvasTexture,
  DirectionalLight,
  HemisphereLight,
  type Matrix4,
  type Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  Plane,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { pacer, type Stage3D } from "./pace";

export const canvasTexture = (c: HTMLCanvasElement) => {
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
export const paper = (
  w: number,
  h: number,
): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!];
};
export const FONT = '"Bricolage Grotesque Variable", system-ui, sans-serif';

/** Dari paling bagus ke paling ringan */
const LEVELS = [
  { dpr: 2, shadow: 2048 },
  { dpr: 1.5, shadow: 1024 },
  { dpr: 1.25, shadow: 1024 },
  { dpr: 1, shadow: 0 },
];
const KEY = "meja.kualitas30",
  FLAT = LEVELS.length,
  DAYS = 7 * 24 * 60 * 60 * 1000;
/** Gambar dikunci 30 fps, mini soccer 45. Di bawah 25 fps kualitas turun; di bawah 20 fps di tingkat paling ringan, 3D ditinggalkan. */
const SLOW_MS = 40,
  HOPELESS_MS = 50,
  SAMPLE = 12;
const saved = () => {
  try {
    const [level, at] = (localStorage.getItem(KEY) ?? "")
      .split("@")
      .map(Number);
    return Date.now() - at < DAYS ? Math.max(0, Math.min(FLAT, level || 0)) : 0;
  } catch {
    return 0;
  }
};
const save = (level: number) => {
  try {
    localStorage.setItem(KEY, `${level}@${Date.now()}`);
  } catch {
    /* mode privat */
  }
};
/** Perangkat ini baru saja terbukti terlalu lambat untuk 3D (diingat seminggu) */
export const tooSlow = () => saved() >= FLAT;

/** `reach` = setengah lebar benda terjauh yang perlu bayangan */
export function kit(
  canvas: HTMLCanvasElement,
  reach: number,
  redraw: () => void,
  giveUp: () => void,
) {
  const gl = new WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "low-power",
  });
  gl.shadowMap.enabled = true;
  gl.shadowMap.type = PCFShadowMap;
  const world = new Scene(),
    camera = new PerspectiveCamera(30, 1, reach / 10, reach * 15);
  world.add(new HemisphereLight("#dfeaff", "#3b4a3a", 1.5));
  const sun = new DirectionalLight("#fff4dd", 2.8);
  sun.position.set(-0.67 * reach, 1.43 * reach, 0.57 * reach);
  sun.castShadow = true;
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = reach / 350;
  Object.assign(sun.shadow.camera, {
    left: -reach,
    right: reach,
    top: reach,
    bottom: -reach,
    near: reach / 5,
    far: reach * 3.2,
  });
  world.add(sun);

  let whole: { m: Matrix4; x: number; y: number } | null = null;
  let size = [1, 1],
    level = Math.min(saved(), FLAT - 1),
    locked = false;
  const apply = () => {
    const q = LEVELS[level];
    gl.setPixelRatio(Math.min(devicePixelRatio, q.dpr));
    gl.setSize(size[0], size[1], false);
    sun.castShadow = q.shadow > 0;
    if (q.shadow && sun.shadow.mapSize.x !== q.shadow) {
      sun.shadow.mapSize.set(q.shadow, q.shadow);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
  };
  apply();
  /**
   * Jarak antar frame selama animasi. Kalau terlalu renggang kualitas turun bertahap; kalau tingkat paling ringan
   * pun masih berat, giveUp() memindahkan layar ke versi datar.
   */
  let prev = 0,
    gaps: number[] = [];
  const watch = () => {
    const now = performance.now(),
      gap = now - prev;
    prev = now;
    if (locked || gap > 400) return; // baru mulai bergerak lagi, bukan frame lambat
    if (gaps.push(gap) < SAMPLE) return;
    const mid = [...gaps].sort((a, b) => a - b)[SAMPLE / 2];
    gaps = [];
    if (mid <= SLOW_MS) return;
    level = Math.min(FLAT, level + (mid > 70 ? 2 : 1));
    if (level < FLAT) {
      save(level);
      return apply();
    }
    if (mid < HOPELESS_MS) {
      level = FLAT - 1;
      locked = true;
      return save(level);
    }
    locked = true;
    save(FLAT);
    setTimeout(giveUp);
  };
  const trash: { dispose(): void }[] = [];
  const own = <T extends { dispose(): void }>(x: T) => {
    trash.push(x);
    return x;
  };
  canvas.addEventListener("webglcontextrestored", redraw);
  // Angka dan nama di kanvas memakai font halaman, yang bisa datang belakangan
  void document.fonts?.ready.then(redraw);
  const ray = new Raycaster(),
    floor = new Plane(new Vector3(0, 1, 0)),
    hit = new Vector3();

  return {
    gl,
    world,
    camera,
    own,
    /** Memundurkan kamera sampai semua titik masuk layar, lalu menggeser gambarnya ke tengah. tilt = radian dari mendatar. */
    fit(corners: Vector3[], tilt: number, width: number, height: number) {
      size = [width, height];
      gl.setSize(width, height, false);
      camera.aspect = width / height;
      const dir = new Vector3(0, Math.sin(tilt), Math.cos(tilt));
      const view = () => {
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();
        const p = corners.map((c) => c.clone().project(camera)),
          xs = p.map((q) => q.x),
          ys = p.map((q) => q.y);
        return {
          x0: Math.min(...xs),
          x1: Math.max(...xs),
          y0: Math.min(...ys),
          y1: Math.max(...ys),
        };
      };
      const at = (d: number) => {
        camera.position.copy(dir).multiplyScalar(d);
        camera.lookAt(0, 0, 0);
        return view();
      };
      let near = reach / 2,
        far = reach * 13;
      for (let i = 0; i < 24; i++) {
        const d = (near + far) / 2,
          v = at(d);
        if (v.x1 - v.x0 < 1.96 && v.y1 - v.y0 < 1.96) far = d;
        else near = d;
      }
      const v = at(far),
        e = camera.projectionMatrix.elements;
      e[8] += (v.x0 + v.x1) / 2;
      e[9] += (v.y0 + v.y1) / 2;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      whole = {
        m: camera.projectionMatrix.clone(),
        x: (v.x1 - v.x0) / 2 + 0.03,
        y: (v.y1 - v.y0) / 2 + 0.03,
      };
    },
    /** Memperbesar gambar dari fit() di sekitar titik itu tanpa keluar dari papan */
    look(at: Vector3, zoom: number) {
      if (!whole) return;
      camera.projectionMatrix.copy(whole.m);
      const p = at.clone().project(camera),
        e = camera.projectionMatrix.elements;
      const hold = (n: number, edge: number) => {
        const room = Math.max(0, edge - 1 / zoom);
        return Math.max(-room, Math.min(room, n));
      };
      const x = hold(p.x, whole.x),
        y = hold(p.y, whole.y);
      for (let c = 0; c < 16; c += 4) {
        e[c] = zoom * (e[c] - x * e[c + 3]);
        e[c + 1] = zoom * (e[c + 1] - y * e[c + 3]);
      }
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    },
    /** Titik di bidang datar setinggi y yang ditunjuk di layar, dalam koordinat `space` */
    pick(
      clientX: number,
      clientY: number,
      y: number,
      space: Object3D,
    ): Vector3 | null {
      const r = canvas.getBoundingClientRect();
      ray.setFromCamera(
        new Vector2(
          ((clientX - r.left) / r.width) * 2 - 1,
          1 - ((clientY - r.top) / r.height) * 2,
        ),
        camera,
      );
      floor.constant = -y;
      return ray.ray.intersectPlane(floor, hit)
        ? space.worldToLocal(hit.clone())
        : null;
    },
    /** Kualitas sudah diturunkan karena perangkatnya berat */
    get weak() {
      return level >= 2;
    },
    /** idle = frame santai di antara gerakan: tidak ikut menilai kecepatan perangkat, dan bayangannya tidak dihitung ulang */
    render(idle = false) {
      if (idle) prev = 0;
      else watch();
      gl.shadowMap.autoUpdate = !idle;
      gl.render(world, camera);
    },
    dispose() {
      canvas.removeEventListener("webglcontextrestored", redraw);
      for (const t of trash) t.dispose();
      sun.shadow.map?.dispose();
      gl.dispose();
    },
  };
}

/** Pengulang frame yang berhenti sendiri begitu tidak ada yang bergerak. */
export function loop(game: Stage3D, frame: (now: number) => boolean) {
  let id = 0;
  const due = pacer(game);
  const tick = (now: number) => {
    if (!due(now)) {
      id = requestAnimationFrame(tick);
      return;
    }
    id = frame(now) ? requestAnimationFrame(tick) : 0;
  };
  return {
    wake: () => {
      if (!id) id = requestAnimationFrame(tick);
    },
    stop: () => {
      cancelAnimationFrame(id);
      id = 0;
    },
  };
}
