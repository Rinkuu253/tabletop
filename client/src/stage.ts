// Panggung mini soccer: kontrak yang sama untuk versi 3D (stage3d.ts) dan cadangan datar.
import {
  BALL,
  BALL_AT,
  DISC,
  GOAL,
  L,
  NET,
  TEAM,
  W,
  type Spots,
} from "../../server/src/pitch";

export interface Scene {
  spots: Spots;
  /** Pion tim ini boleh ditendang sekarang; null = bukan giliranmu */
  can: 0 | 1 | null;
  /** Sedang menyusun formasi: tim ini disembunyikan dan separuh lapangannya digelapkan */
  hide: 0 | 1 | null;
  aim: {
    disc: number;
    /** arah tendangan, panjang 1 */ dx: number;
    dy: number;
    /** 0-1 */ power: number;
    /** Panjang karet yang terlihat, tidak pernah melewati garis lapangan */ pull: number;
    tip: [number, number];
  } | null;
}
export interface Stage {
  draw(s: Scene): void;
  /** Titik lapangan yang ditunjuk di layar */
  ground(clientX: number, clientY: number): [number, number] | null;
  resize(width: number, height: number, portrait: boolean): void;
  dispose(): void;
}
export const RED = "#d9381e",
  BLUE = "#2f6fc4";

/** Lapangan dan garisnya, dipakai kedua versi. 10 piksel per satuan lapangan. */
export function paintField(): HTMLCanvasElement {
  const c = document.createElement("canvas"),
    k = 10;
  c.width = L * k;
  c.height = W * k;
  const g = c.getContext("2d")!;
  for (let i = 0; i < 10; i++) {
    g.fillStyle = i % 2 ? "#2f8a4a" : "#38994f";
    g.fillRect((i * L * k) / 10, 0, (L * k) / 10, W * k);
  }
  // Serat rumput
  for (let i = 0; i < 26000; i++) {
    g.fillStyle = i % 2 ? "rgb(255 255 255 / .05)" : "rgb(0 30 10 / .08)";
    g.fillRect(Math.random() * c.width, Math.random() * c.height, 2, 5);
  }
  g.scale(k, k);
  g.strokeStyle = "rgb(255 255 255 / .9)";
  g.lineWidth = 0.8;
  const line = (f: () => void) => {
    g.beginPath();
    f();
    g.stroke();
  };
  line(() => g.rect(0.6, 0.6, L - 1.2, W - 1.2));
  line(() => {
    g.moveTo(L / 2, 0);
    g.lineTo(L / 2, W);
  });
  line(() => g.arc(L / 2, W / 2, 14, 0, 7));
  for (const s of [0, 1]) {
    const x = (v: number) => (s ? L - v : v);
    line(() => {
      g.moveTo(x(0), 20);
      g.lineTo(x(22), 20);
      g.lineTo(x(22), 70);
      g.lineTo(x(0), 70);
    });
    line(() => {
      g.moveTo(x(0), GOAL[0] + 4);
      g.lineTo(x(9), GOAL[0] + 4);
      g.lineTo(x(9), GOAL[1] - 4);
      g.lineTo(x(0), GOAL[1] - 4);
    });
    line(() =>
      s
        ? g.arc(L - 14, W / 2, 12, Math.PI - 0.84, Math.PI + 0.84)
        : g.arc(14, W / 2, 12, -0.84, 0.84),
    );
  }
  g.fillStyle = "#fff";
  g.beginPath();
  g.arc(L / 2, W / 2, 1, 0, 7);
  g.fill();
  return c;
}

/** Dipakai hanya kalau browser tidak punya WebGL. */
export function flatStage(canvas: HTMLCanvasElement, side: 0 | 1): Stage {
  const g = canvas.getContext("2d")!,
    field = paintField();
  let m = new DOMMatrix(),
    last: Scene | null = null;
  const self: Stage = {
    resize(width, height, portrait) {
      const d = Math.min(devicePixelRatio, 2);
      canvas.width = width * d;
      canvas.height = height * d;
      const [a, b] = portrait
          ? [W + 8, L + NET * 2 + 4]
          : [L + NET * 2 + 4, W + 8],
        s = Math.min(canvas.width / a, canvas.height / b);
      m = new DOMMatrix()
        .translate(canvas.width / 2, canvas.height / 2)
        .scale(s)
        .rotate((portrait ? -90 : 0) + (side ? 180 : 0))
        .translate(-L / 2, -W / 2);
      if (last) self.draw(last);
    },
    ground(x, y) {
      const r = canvas.getBoundingClientRect(),
        p = new DOMPoint(
          ((x - r.left) * canvas.width) / r.width,
          ((y - r.top) * canvas.height) / r.height,
        ).matrixTransform(m.inverse());
      return [p.x, p.y];
    },
    draw(s) {
      last = s;
      g.setTransform();
      g.clearRect(0, 0, canvas.width, canvas.height);
      g.setTransform(m);
      g.fillStyle = "#c9d2de";
      g.fillRect(-NET, GOAL[0], NET, 30);
      g.fillRect(L, GOAL[0], NET, 30);
      g.drawImage(field, 0, 0, L, W);
      if (s.hide !== null) {
        g.fillStyle = "rgb(8 14 28 / .55)";
        g.fillRect(s.hide ? L / 2 : 0, 0, L / 2, W);
      }
      const dot = (
        x: number,
        y: number,
        r: number,
        fill: string,
        stroke: string,
      ) => {
        g.beginPath();
        g.arc(x, y, r, 0, 7);
        g.fillStyle = fill;
        g.fill();
        g.lineWidth = 0.8;
        g.strokeStyle = stroke;
        g.stroke();
      };
      if (s.aim) {
        const { disc, tip, dx, dy, pull, power } = s.aim,
          x = s.spots[disc * 2],
          y = s.spots[disc * 2 + 1];
        g.strokeStyle = power > 0.6 ? "#ff3b1f" : "#ffd75e";
        g.lineWidth = 2.4;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x - dx * pull, y - dy * pull);
        g.stroke();
        g.lineWidth = 0.8;
        g.setLineDash([2, 2]);
        g.strokeStyle = "#fff";
        g.beginPath();
        g.moveTo(s.spots[disc * 2], s.spots[disc * 2 + 1]);
        g.lineTo(...tip);
        g.stroke();
        dot(...tip, DISC, "rgb(255 255 255 / .2)", "#fff");
        g.setLineDash([]);
      }
      for (let i = 0; i < BALL_AT; i++) {
        const t = i < TEAM ? 0 : 1;
        if (s.hide !== t)
          dot(
            s.spots[i * 2],
            s.spots[i * 2 + 1],
            DISC - 0.4,
            t ? BLUE : RED,
            s.can === t ? "#ffd75e" : "#fff",
          );
      }
      dot(
        s.spots[BALL_AT * 2],
        s.spots[BALL_AT * 2 + 1],
        BALL,
        "#fff",
        "#10141c",
      );
    },
    dispose() {},
  };
  return self;
}
