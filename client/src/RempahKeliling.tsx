// Memilih tempat di papan Jagat Rempah: yang lain meredup, tempatnya menyala, dan tombol panah berkeliling satu-satu
import type { CSSProperties } from "react";
import { gridOf, type SizeId } from "../../server/src/rempah-map";
import type { Box, XY } from "./RempahCamera";
import { hex } from "./rempahart";

/** Yang bisa dipilih: petak, ruas, atau titik, dengan nomornya */
export interface Tempat {
  kind: "petak" | "ruas" | "titik";
  ids: number[];
}

export const letak = (size: SizeId, { kind, ids }: Tempat): XY[] => {
  const g = gridOf(size),
    from = kind === "petak" ? g.cells : kind === "ruas" ? g.edges : g.verts;
  return ids.map((i) => from[i]);
};

/** Urutan berkeliling: mulai dari kiri atas, lalu selalu ke yang terdekat, supaya papannya tidak melompat jauh */
export function urutan(size: SizeId, tempat: Tempat): number[] {
  const at = letak(size, tempat),
    left = tempat.ids.map((id, i) => ({ id, ...at[i] })),
    out: number[] = [];
  let here = { x: 0, y: 0 };
  while (left.length) {
    let k = 0;
    left.forEach((p, i) => {
      if (
        Math.hypot(p.x - here.x, p.y - here.y) <
        Math.hypot(left[k].x - here.x, left[k].y - here.y)
      )
        k = i;
    });
    [here] = left.splice(k, 1);
    out.push((here as (typeof left)[number]).id);
  }
  return out;
}

const bulat = (p: XY, r: number) =>
  `M${p.x - r} ${p.y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0z`;

/** Tirai gelap yang bolong di tempat pilihannya. Tebal garisnya dalam piksel layar, jadi tetap jelas waktu petanya dilihat dari jauh */
export function Redup({
  u,
  view,
  size,
  tempat,
  sel,
  besar,
  jalur,
  warna,
  nada,
}: {
  /** Piksel tiap satuan papan: di peta yang sangat kecil garisnya ditipiskan supaya tidak menumpuk */ u: number;
  view: Box;
  size: SizeId;
  tempat: Tempat;
  sel: number | null;
  /** Menaikkan bangunan yang sudah ada: dilingkari, bukan diberi titik */ besar: boolean;
  /** Jalurku ikut terang, supaya kelihatan tempatnya menyambung ke mana */ jalur: number[];
  warna: string;
  /** Warna khusus tiap ruas: lebih murah atau lebih mahal */ nada?: (
    e: number,
  ) => string;
}) {
  const g = gridOf(size),
    { kind, ids } = tempat,
    at = letak(size, tempat),
    r = kind === "ruas" ? 0.42 : 0.49,
    chosen = sel === null ? -1 : ids.indexOf(sel),
    ruas = (e: number, k: number) => {
      const { a, b, x, y } = g.edges[e],
        end = (v: number) =>
          `${x + (g.verts[v].x - x) * k} ${y + (g.verts[v].y - y) * k}`;
      return `M${end(a)}L${end(b)}`;
    };
  // Yang terpilih digambar utuh, jadi lubangnya lebih besar. Lubang yang bertumpuk akan saling menutup
  const holes = at
    .map((p, i) =>
      kind === "petak"
        ? `M${hex(p.x, p.y, 0.95).split(" ").join("L")}z`
        : i === chosen
          ? bulat(p, 0.8)
          : chosen >= 0 &&
              Math.hypot(p.x - at[chosen].x, p.y - at[chosen].y) < 0.8 + r
            ? ""
            : bulat(p, r),
    )
    .join("");
  return (
    <svg
      className="rp-redup"
      viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
      aria-hidden="true"
      style={{ "--tebal": Math.min(1, Math.max(0.5, u / 20)) } as CSSProperties}
    >
      <path
        className="tirai"
        fillRule="evenodd"
        d={`M${view.x - 9} ${view.y - 9}h${view.w + 18}v${view.h + 18}h${-view.w - 18}z${holes}`}
      />
      {jalur.length > 0 && (
        <path
          className="jalurku"
          style={{ stroke: warna }}
          d={jalur.map((e) => ruas(e, 0.7)).join("")}
        />
      )}
      {at.map((p, i) => {
        const on = i === chosen;
        if (kind === "petak") {
          const points = hex(p.x, p.y, 0.95);
          return (
            <g key={ids[i]} className={on ? "on" : ""}>
              <polygon className="tepi" points={points} />
              <polygon className="garis" points={points} />
            </g>
          );
        }
        if (on)
          return (
            <g key={ids[i]} className="lingkar">
              <circle className="tepi" cx={p.x} cy={p.y} r=".8" />
              <circle className="garis" cx={p.x} cy={p.y} r=".8" />
            </g>
          );
        if (kind === "ruas") {
          const d = ruas(ids[i], 0.55);
          return (
            <g key={ids[i]} className={`ruas${nada?.(ids[i]) ?? ""}`}>
              <path className="tepi" d={d} />
              <path className="garis" d={d} />
            </g>
          );
        }
        return besar ? (
          <g key={ids[i]}>
            <circle className="tepi" cx={p.x} cy={p.y} r={r} />
            <circle className="garis" cx={p.x} cy={p.y} r={r} />
          </g>
        ) : (
          <g key={ids[i]} className="titik">
            <path className="tepi" d={`M${p.x} ${p.y}h0`} />
            <path className="garis" d={`M${p.x} ${p.y}h0`} />
          </g>
        );
      })}
    </svg>
  );
}

/** Tombol panah untuk mendatangi tempatnya satu-satu */
export function Keliling({
  nama,
  n,
  dari,
  onGo,
}: {
  nama: string;
  /** Yang sedang dipilih, mulai dari 0; -1 kalau belum ada */ n: number;
  dari: number;
  onGo: (n: number) => void;
}) {
  return (
    <div
      className="rp-keliling"
      role="group"
      aria-label={`Keliling tempat: ${nama}`}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        aria-label="Tempat sebelumnya"
        onClick={() => onGo(n < 1 ? dari - 1 : n - 1)}
      >
        ‹
      </button>
      <span aria-live="polite">
        {n < 0 ? `${nama}: ${dari} tempat` : `${nama} ${n + 1} dari ${dari}`}
      </span>
      <button
        type="button"
        aria-label="Tempat berikutnya"
        onClick={() => onGo((n + 1) % dari)}
      >
        ›
      </button>
    </div>
  );
}
