// Memilih titik sodok di bola putih: tombol kecil di atas tarikan tenaga, dan bola besar yang bisa digeser jempol.
import { type KeyboardEvent, type PointerEvent } from "react";
import type { Spin } from "../../server/src/table8";
import { clamp } from "./parts";
import "./pool.css";

export function spinName([x, y]: Spin) {
  const names = [
    y > 0 ? "maju" : y < 0 ? "mundur" : "",
    x > 0 ? "kanan" : x < 0 ? "kiri" : "",
  ].filter(Boolean);
  return names.join(" ") || "tengah";
}
const EFFECT = {
  roll: {
    maju: "Bola putih terus maju setelah kena",
    mundur: "Bola putih ditarik mundur setelah kena",
  },
  side: {
    kanan: "belok ke kanan dari bantalan",
    kiri: "belok ke kiri dari bantalan",
  },
};
function effect([x, y]: Spin) {
  const roll = y > 0 ? EFFECT.roll.maju : y < 0 ? EFFECT.roll.mundur : "",
    side = x > 0 ? EFFECT.side.kanan : x < 0 ? EFFECT.side.kiri : "";
  return roll && side
    ? `${roll}, ${side}`
    : roll || (side && `Bola putih ${side}`) || "Geser titik merahnya";
}

/** Titik terjauh digambar di 0,68 jari-jari bola, seperti batas sodokan tanpa meleset */
const REACH = 0.68;
export const CueBall = ({
  spin: [x, y],
  guide = false,
}: {
  spin: Spin;
  guide?: boolean;
}) => (
  <svg viewBox="-50 -50 100 100" aria-hidden="true">
    <defs>
      <radialGradient id="pl-putih" cx=".36" cy=".3" r=".8">
        <stop offset="0" stopColor="#fff" />
        <stop offset=".55" stopColor="#f6f1e3" />
        <stop offset="1" stopColor="#c9bfa6" />
      </radialGradient>
    </defs>
    <circle r="49" fill="url(#pl-putih)" />
    {guide && (
      <g fill="none" stroke="#10141c" strokeOpacity=".22">
        <circle r={50 * REACH} strokeDasharray="3 4" />
        <path
          d={`M${-50 * REACH} 0H${50 * REACH}M0 ${-50 * REACH}V${50 * REACH}`}
        />
      </g>
    )}
    <circle
      cx={x * 50 * REACH}
      cy={-y * 50 * REACH}
      r={guide ? 8 : 12}
      fill="#d9381e"
      stroke="#fff"
      strokeWidth={guide ? 2 : 3}
    />
  </svg>
);

export function SpinPad({
  spin,
  onSpin,
  onClose,
}: {
  spin: Spin;
  onSpin: (x: number, y: number) => void;
  onClose: () => void;
}) {
  const at = (e: PointerEvent) => {
    const b = e.currentTarget.getBoundingClientRect(),
      k = (b.width / 2) * REACH;
    const x = (e.clientX - b.left - b.width / 2) / k,
      y = -(e.clientY - b.top - b.height / 2) / k;
    // Menempel ke garis tengah supaya spin lurus gampang didapat
    onSpin(Math.abs(x) < 0.12 ? 0 : x, Math.abs(y) < 0.12 ? 0 : y);
  };
  const keys = (e: KeyboardEvent) => {
    const go = {
      ArrowUp: [0, 1],
      ArrowDown: [0, -1],
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
    }[e.key];
    if (go) {
      e.preventDefault();
      const step = (v: number, d: number) =>
        clamp(-1, Math.round((v + d * 0.2) * 5) / 5, 1);
      onSpin(step(spin[0], go[0]), step(spin[1], go[1]));
    } else if (e.key === "Escape" || e.key === "Enter") {
      e.preventDefault();
      onClose();
    }
  };
  return (
    <div className="pl-pad" role="group" aria-label="Spin">
      <div
        className="pl-ball"
        tabIndex={0}
        role="application"
        aria-label={`Titik sodok: ${spinName(spin)}. Panah menggesernya, Enter menutup.`}
        autoFocus
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          at(e);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) at(e);
        }}
        onKeyDown={keys}
      >
        <CueBall spin={spin} guide />
      </div>
      <p aria-live="polite">{effect(spin)}</p>
      <div className="pl-pad-row">
        <button
          type="button"
          className="btn"
          disabled={!spin[0] && !spin[1]}
          onClick={() => onSpin(0, 0)}
        >
          Tengah
        </button>
        <button type="button" className="btn primary" onClick={onClose}>
          Pakai
        </button>
      </div>
    </div>
  );
}
