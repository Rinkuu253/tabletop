// Gambar kecil di halaman depan: bidak di samping judul, dan ikon di pilihan cara main.
import { INK, PAPER, RED, YELLOW, BLUE } from "./Art";

/** Dadu, kartu, dan pion di samping judul: jatuh sekali saat dibuka, goyang kalau disentuh */
export function Bidak() {
  return (
    <span className="bidak" aria-hidden="true">
      <svg viewBox="0 0 48 48">
        <rect x="5" y="5" width="38" height="38" rx="10" fill={PAPER} />
        <g fill={INK}>
          <circle cx="15" cy="15" r="4" />
          <circle cx="24" cy="24" r="4" />
          <circle cx="33" cy="33" r="4" />
        </g>
      </svg>
      <svg viewBox="0 0 48 48">
        <rect x="9" y="3" width="30" height="42" rx="6" fill={PAPER} />
        <path
          d="M24 34C12 26 13 16 19 16c3 0 4 2 5 4 1-2 2-4 5-4 6 0 7 10-5 18z"
          fill={RED}
        />
      </svg>
      <svg viewBox="0 0 48 48">
        <path d="M11 44q0-8 7-14l2-7h8l2 7q7 6 7 14z" fill={YELLOW} />
        <circle cx="24" cy="15" r="10" fill={YELLOW} />
        <path d="M11 40h26v4H11z" fill={BLUE} opacity=".35" />
      </svg>
    </span>
  );
}

const Orang = ({ x }: { x: number }) => (
  <g transform={`translate(${x} 0)`}>
    <circle cx="0" cy="7" r="4.5" />
    <path d="M-7.5 21q0-8 7.5-8t7.5 8z" />
  </g>
);

export const IkonBareng = () => (
  <svg viewBox="0 0 34 24" aria-hidden="true">
    <Orang x={10} />
    <Orang x={24} />
  </svg>
);
export const IkonSendiri = () => (
  <svg viewBox="0 0 34 24" aria-hidden="true">
    <Orang x={17} />
  </svg>
);
