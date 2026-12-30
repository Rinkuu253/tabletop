// Kamera papan Jalur Rempah dan Bangun Kampung: digeser, dicubit, dan mendekat sendiri ke tempat yang bisa dipilih. Dibutuhkan peta Besar dan Kerajaan di layar HP.
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import {
  gridOf,
  vast,
  VOID,
  type RempahMap,
} from "../../server/src/rempah-map";
import { calm } from "./parts";

export interface XY {
  x: number;
  y: number;
}
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** u = piksel tiap sisi segi enam; cx, cy = titik papan di tengah layar */
interface Cam {
  u: number;
  cx: number;
  cy: number;
}

/** Letak hiasan (.rp-at) di papan, dalam persen papannya. Bukan piksel: piksel berubah tiap papan diperbesar, lalu hiasannya ikut meluncur seolah pindah petak */
export const onTile = (c: XY, view: Box) =>
  `translate(${((c.x - view.x) / view.w) * 100}%, ${((c.y - view.y) / view.h) * 100}%)`;

/** Batas perbesaran bawaan; papan lain boleh memberi angkanya sendiri lewat `zoom` */
export interface Zoom {
  /** Di bawah ini ketukan mendekatkan papan dulu */ touch: number;
  /** Mulai ukuran ini titik yang diketuk langsung terpilih walau papannya masih kecil */ tap?: number;
  near: number;
  max: number;
  /** Jarak tujuan dari tepi layar supaya dianggap terlihat, dalam satuan papan */ pad?: number;
}
const HEX: Zoom = { touch: 29, tap: 14, near: 46, max: 68 },
  DRAG_PX = 8,
  MOVE_MS = 480,
  /** Roda dianggap selesai setelah diam selama ini, lalu papannya digambar tajam lagi */
  ROLL_MS = 220;
/** Ketukan yang meleset sedikit tetap dihitung ke titik terdekat, dan perbesaran saat papan mulai dari satu tempat, dalam piksel */
const MISS_PX = 26,
  FOCUS_U = 35;

let last: { key: string; box: Box } | null = null;
/** Bidang gambar secukupnya untuk daratan dan pelabuhannya, dalam satuan sisi segi enam */
export function viewOf(map: RempahMap): Box {
  const key = `${map.size}${map.island}${map.ports.map((p) => p.edge)}`;
  if (last?.key === key) return last.box;
  // Peta berkabut penuh: bentuk pulaunya belum diketahui, jadi bidangnya sampai tepi laut
  if (vast(map.size) && map.size !== "samudra") {
    const all = gridOf(map.size).cells.filter((_, i) => map.island[i] !== VOID),
      xs = all.map((c) => c.x),
      ys = all.map((c) => c.y),
      x = Math.min(...xs) - 1.5,
      y = Math.min(...ys) - 1.6;
    last = {
      key,
      box: { x, y, w: Math.max(...xs) + 1.5 - x, h: Math.max(...ys) + 1.8 - y },
    };
    return last.box;
  }
  if (map.size === "samudra") {
    const { w, h } = gridOf(map.size);
    last = { key, box: { x: 0, y: 0, w, h: h + 0.2 } };
    return last.box;
  }
  const land = gridOf(map.size).cells.filter((_, i) => map.island[i] >= 0);
  const x0 = Math.min(
      ...land.map((c) => c.x - 1.05),
      ...map.ports.map((p) => p.x - 0.5),
    ),
    x1 = Math.max(
      ...land.map((c) => c.x + 1.05),
      ...map.ports.map((p) => p.x + 0.5),
    );
  const y0 = Math.min(
      ...land.map((c) => c.y - 1.15),
      ...map.ports.map((p) => p.y - 0.35),
    ),
    y1 = Math.max(
      ...land.map((c) => c.y + 1.4),
      ...map.ports.map((p) => p.y + 0.35),
    );
  last = { key, box: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } };
  return last.box;
}

/** `focus`: kalau tempatnya terlalu tersebar untuk dilihat sekaligus, papannya mulai dari sini.
    `spots`: tempat yang sedang bisa dipilih, null kalau tidak sedang memilih. `stay`: jangan mundur ke seluruh peta walau tidak sedang memilih */
export function Camera({
  view,
  spots,
  stay,
  start,
  focus,
  aim,
  rim: reserved = 0,
  over,
  head = 0,
  zoom: {
    touch: TOUCH_U,
    tap: TAP_U = Infinity,
    near: NEAR_U,
    max: MAX_U,
    pad = 0,
  } = HEX,
  children,
}: {
  view: Box;
  /** Di layar kecil, papan yang kebesaran langsung didekatkan ke sini, sekali */ start?: XY | null;
  zoom?: Zoom;
  spots: XY[] | null;
  focus?: XY | null;
  /** Papan mendekat ke sini tiap kali diganti dengan objek baru */ aim?: XY | null;
  /** Piksel di atas dan bawah papan yang tertutup tombol selama memilih, supaya tempatnya tidak tersembunyi di baliknya */ rim?: number;
  stay: boolean;
  over?: ReactNode;
  /** Tinggi penanda di pojok atas: selama ada tempat, papannya turun supaya tidak tertutup */ head?: number;
  children: (u: number) => ReactNode;
}) {
  const stage = useRef<HTMLDivElement>(null),
    el = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 }),
    [cam, setCam] = useState<Cam | null>(null);
  /** Yang sedang terlihat; selama jari bergerak ini mendahului `cam` */
  const live = useRef<Cam | null>(null),
    from = useRef<Cam | null>(null),
    glide = useRef<Animation | null>(null);
  const rim = Math.min(reserved, size.h * 0.12);
  const fingers = useRef(new Map<number, XY>()),
    moved = useRef(false);
  /** Pemain mengatur sendiri letaknya saat tidak sedang memilih: jangan diubah lagi */
  const own = useRef(false);

  /** Selama jari menggeser, hiasan yang bergerak terus ditahan dulu supaya tenaganya untuk papan. Yang di CSS lewat [data-moving] */
  const held = useRef<Animation[]>([]);
  const hush = (on: boolean) => {
    const root = stage.current?.parentElement;
    if (!root) return;
    root.toggleAttribute("data-moving", on);
    if (on) {
      held.current = (
        el.current?.getAnimations({ subtree: true }) ?? []
      ).filter(
        (a) =>
          !(a instanceof CSSAnimation) &&
          a.playState === "running" &&
          a.effect?.getTiming().iterations === Infinity,
      );
      held.current.forEach((a) => a.pause());
    } else {
      held.current.forEach((a) => {
        if (a.playState === "paused") a.play();
      });
      held.current = [];
    }
  };

  const home: Cam = {
    u: Math.min(size.w / view.w, size.h / view.h),
    cx: view.x + view.w / 2,
    cy: view.y + view.h / 2,
  };
  const clamp = (c: Cam): Cam => {
    const u = Math.min(Math.max(c.u, home.u), Math.max(MAX_U, home.u));
    // Setelah diperbesar, petak ujung boleh digeser sampai dekat tengah layar. Ruangnya tumbuh pelan-pelan supaya tidak melompat saat dicubit
    // dan tidak menyisakan laut kosong waktu petanya hampir terlihat semua
    const room = 0.62 * Math.min(1, Math.max(0, u / home.u - 1.15));
    const keep = (
      v: number,
      start: number,
      len: number,
      half: number,
      down = 0,
    ) => {
      const mid = start + len / 2 - down,
        slack = Math.max(0, len / 2 - half) + half * room;
      return Math.min(Math.max(v, mid - slack), mid + slack);
    };
    const spare = Math.max(0, (size.h - view.h * u) / 2),
      down = Math.min(spare, Math.max(0, head - spare)) / u;
    return {
      u,
      cx: keep(c.cx, view.x, view.w, size.w / 2 / u),
      cy: keep(c.cy, view.y, view.h, size.h / 2 / u, down),
    };
  };
  /** Letak bidang yang digambar pada ukuran `drawn` supaya terlihat seperti kamera c */
  const css = (c: Cam, drawn: number) =>
    `translate(${size.w / 2 - (c.cx - view.x) * c.u}px, ${size.h / 2 - (c.cy - view.y) * c.u}px) scale(${c.u / drawn})`;
  const go = (c: Cam, smooth = true) => {
    const to = clamp(c),
      now = live.current;
    if (
      now &&
      Math.abs(now.u - to.u) < 0.01 &&
      Math.hypot(now.cx - to.cx, now.cy - to.cy) < 0.01 &&
      cam === now
    )
      return;
    from.current = smooth && !calm() ? now : null;
    setCam((live.current = to));
  };

  useLayoutEffect(() => {
    const ro = new ResizeObserver(([e]) =>
      setSize({ w: e.contentRect.width, h: e.contentRect.height }),
    );
    ro.observe(stage.current!);
    return () => ro.disconnect();
  }, []);
  useLayoutEffect(() => {
    // Panel bawah yang membesar mengecilkan `home.u`: perbesaran lama cuma dipertahankan kalau memang disengaja
    const keep = stay || own.current || !!spots?.length;
    if (size.w && size.h)
      go(cam && keep && cam.u > home.u * 1.02 ? cam : home, false);
  }, [size.w, size.h, view, head]);
  useLayoutEffect(() => {
    if (!cam || !el.current) return;
    glide.current?.cancel();
    el.current.style.transform = css(cam, cam.u);
    if (from.current)
      glide.current = el.current.animate(
        [
          { transform: css(from.current, cam.u) },
          { transform: css(cam, cam.u) },
        ],
        { duration: MOVE_MS, easing: "cubic-bezier(.3, .1, .2, 1)" },
      );
    from.current = null;
  }, [cam]);

  const want =
    spots && spots.map((s) => `${s.x.toFixed(1)},${s.y.toFixed(1)}`).join();
  useEffect(() => {
    if (!cam) return;
    if (spots?.length) {
      own.current = false;
      const xs = spots.map((s) => s.x),
        ys = spots.map((s) => s.y),
        x0 = Math.min(...xs),
        x1 = Math.max(...xs),
        y0 = Math.min(...ys),
        y1 = Math.max(...ys);
      // Kalau sudah dekat dan semuanya terlihat, papannya tidak perlu bergerak
      const seen =
        cam.u >= TOUCH_U &&
        spots.every(
          (s) =>
            Math.abs(s.x - cam.cx) * cam.u <
              size.w / 2 - Math.max(14, pad * cam.u) &&
            Math.abs(s.y - cam.cy) * cam.u <
              size.h / 2 - Math.max(14, pad * cam.u, rim && rim + 0.9 * cam.u),
        );
      if (seen) return;
      const u = Math.min(
        NEAR_U,
        size.w / (x1 - x0 + 2.2),
        (size.h - rim * 2) / (y1 - y0 + 2.2),
      );
      go(
        focus && u < TOUCH_U
          ? { u: FOCUS_U, cx: focus.x, cy: focus.y }
          : { u, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 },
      );
    } else if (!stay && !own.current) go(home);
  }, [want, stay, !cam]);

  useEffect(() => {
    if (aim && cam) go({ u: Math.max(cam.u, NEAR_U), cx: aim.x, cy: aim.y });
  }, [aim]);

  const opened = useRef(false);
  useEffect(() => {
    if (!cam || !start || opened.current) return;
    opened.current = true;
    if (home.u >= TOUCH_U) return;
    own.current = true;
    go({ u: NEAR_U, cx: start.x, cy: start.y });
  }, [!!start, !cam]);

  const at = (e: { clientX: number; clientY: number }): XY => {
    const r = stage.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  /** Titik papan di bawah a pindah ke bawah b, sambil diperbesar k kali */
  const shift = (c: Cam, a: XY, b: XY, k: number): Cam => {
    const u = clamp({ ...c, u: c.u * k }).u;
    return clamp({
      u,
      cx: c.cx + (a.x - size.w / 2) / c.u - (b.x - size.w / 2) / u,
      cy: c.cy + (a.y - size.h / 2) / c.u - (b.y - size.h / 2) / u,
    });
  };
  const byHand = () => {
    if (!spots) own.current = true;
  };
  const zoom = (k: number, p: XY = { x: size.w / 2, y: size.h / 2 }) => {
    if (live.current) {
      byHand();
      go(shift(live.current, p, p, k));
    }
  };

  const down = (e: PointerEvent) => {
    if (e.button || !cam) return;
    if (!fingers.current.size) moved.current = false;
    fingers.current.set(e.pointerId, at(e));
  };
  const move = (e: PointerEvent) => {
    const fs = fingers.current,
      old = fs.get(e.pointerId);
    if (!old || !cam || !live.current) return;
    const now = at(e);
    if (!moved.current) {
      if (fs.size === 1 && Math.hypot(now.x - old.x, now.y - old.y) < DRAG_PX)
        return;
      moved.current = true;
      glide.current?.cancel();
      hush(true);
    }
    if (!stage.current!.hasPointerCapture(e.pointerId))
      stage.current!.setPointerCapture(e.pointerId);
    const other = [...fs].find(([id]) => id !== e.pointerId)?.[1];
    fs.set(e.pointerId, now);
    const mid = (p: XY) =>
        other ? { x: (p.x + other.x) / 2, y: (p.y + other.y) / 2 } : p,
      far = (p: XY) =>
        other ? Math.max(20, Math.hypot(p.x - other.x, p.y - other.y)) : 1;
    live.current = shift(live.current, mid(old), mid(now), far(now) / far(old));
    el.current!.style.transform = css(live.current, cam.u);
  };
  const up = (e: PointerEvent) => {
    if (
      !fingers.current.delete(e.pointerId) ||
      fingers.current.size ||
      !moved.current ||
      !live.current
    )
      return;
    hush(false);
    byHand();
    from.current = null;
    setCam({ ...live.current });
  };
  const click = (e: MouseEvent) => {
    if (
      (e.target as Element).closest(
        ".rp-zoom, .rp-keliling, .rp-musim, .rp-autobtn, .jg-alam",
      )
    )
      return;
    // Habis digeser atau dicubit, sentuhannya bukan pilihan. Papan yang masih kecil didekatkan dulu
    if (moved.current) {
      e.stopPropagation();
      moved.current = false;
      return;
    }
    if (!e.detail || !cam) return;
    if (
      spots &&
      cam.u >= TAP_U &&
      !(e.target as Element).closest("[role=button], button")
    ) {
      const [spot] = [...stage.current!.querySelectorAll(".rp-spot")]
        .map((x) => {
          const r = x.getBoundingClientRect();
          return {
            x,
            d: Math.hypot(
              r.x + r.width / 2 - e.clientX,
              r.y + r.height / 2 - e.clientY,
            ),
          };
        })
        .sort((a, b) => a.d - b.d);
      if (spot && spot.d <= MISS_PX) {
        e.stopPropagation();
        spot.x.dispatchEvent(new MouseEvent("click", { bubbles: true }));
        return;
      }
    }
    if (
      cam.u >= TOUCH_U ||
      (spots &&
        cam.u >= TAP_U &&
        (e.target as Element).closest(".rp-spot, .rp-pick"))
    )
      return;
    e.stopPropagation();
    const p = at(e);
    byHand();
    go({
      u: NEAR_U,
      cx: cam.cx + (p.x - size.w / 2) / cam.u,
      cy: cam.cy + (p.y - size.h / 2) / cam.u,
    });
  };
  const rolling = useRef(0);
  const wheel = useRef((_: WheelEvent) => {});
  wheel.current = (e) => {
    e.preventDefault();
    if (!live.current || !cam || !el.current) return;
    byHand();
    glide.current?.cancel();
    live.current = shift(
      live.current,
      at(e),
      at(e),
      Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0016)),
    );
    // Selama roda berputar papannya cuma ditarik GPU. Menggambar ulang ratusan petak tiap langkah bikin tersendat, jadi sekali saja di akhir
    el.current.style.transform = css(live.current, cam.u);
    window.clearTimeout(rolling.current);
    rolling.current = window.setTimeout(settle, ROLL_MS);
  };
  const rest = useRef(() => {});
  rest.current = () => {
    from.current = null;
    if (live.current && !fingers.current.size) setCam({ ...live.current });
  };
  const settle = () => rest.current();
  useEffect(() => () => window.clearTimeout(rolling.current), []);
  useEffect(() => {
    const s = stage.current!,
      on = (e: WheelEvent) => wheel.current(e);
    s.addEventListener("wheel", on, { passive: false });
    return () => s.removeEventListener("wheel", on);
  }, []);

  // Selesai digeser, isi papannya tidak perlu dihitung ulang; hanya kalau ukurannya atau permainannya berubah
  const world = useMemo(() => cam && children(cam.u), [children, cam?.u]);
  const near = !!cam && cam.u > home.u * 1.02;
  // Selagi seluruh peta terlihat, tombolnya hanya tampil kalau ada tempat kosong di samping, supaya tidak menutupi petak
  return (
    <div
      className={`rp-stage${near ? " near" : ""}`}
      ref={stage}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onClickCapture={click}
    >
      {cam && (
        <div
          className="rp-cam"
          ref={el}
          style={
            { width: view.w * cam.u, height: view.h * cam.u } as CSSProperties
          }
        >
          <div className="rp-world">{world}</div>
        </div>
      )}
      {over}
      {spots && cam && cam.u < Math.min(TOUCH_U, TAP_U) && (
        <p className="rp-near">Ketuk papan untuk mendekat</p>
      )}
      {cam && (near || size.w - view.w * home.u > 120) && (
        <div
          className="rp-zoom"
          role="group"
          aria-label="Perbesaran papan"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            aria-label="Perbesar"
            disabled={cam.u >= Math.max(MAX_U, home.u) - 0.1}
            onClick={() => zoom(1.5)}
          >
            +
          </button>
          {near && (
            <button
              type="button"
              aria-label="Perkecil"
              onClick={() => zoom(1 / 1.5)}
            >
              −
            </button>
          )}
          {near && (
            <button
              type="button"
              aria-label="Lihat seluruh peta"
              onClick={() => {
                own.current = false;
                go(home);
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
              </svg>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
