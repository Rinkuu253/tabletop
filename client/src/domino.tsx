// Batu domino, dipakai Gaple, QiuQiu, dan Ceme. Warnanya diatur `.stone` di style.css.
const DOTS = [
  [],
  [4],
  [0, 8],
  [0, 4, 8],
  [0, 2, 6, 8],
  [0, 2, 4, 6, 8],
  [0, 2, 3, 5, 6, 8],
];

/** a di atas (atau kiri kalau rebah), b di bawah (atau kanan) */
export function Stone({
  a,
  b,
  flat = false,
}: {
  a: number;
  b: number;
  flat?: boolean;
}) {
  return (
    <svg
      className="stone"
      viewBox={flat ? "0 0 60 30" : "0 0 30 60"}
      aria-hidden="true"
    >
      <rect
        x=".7"
        y=".7"
        width={flat ? 58.6 : 28.6}
        height={flat ? 28.6 : 58.6}
        rx="5"
      />
      <path d={flat ? "M30 5v20" : "M5 30h20"} />
      {[a, b].map((n, half) =>
        DOTS[n].map((k) => {
          const u = 7.5 + (k % 3) * 7.5,
            v = 7.5 + Math.floor(k / 3) * 7.5;
          // Rebah: pola ikut diputar, seperti batu sungguhan
          return (
            <circle
              key={`${half}${k}`}
              cx={flat ? v + half * 30 : u}
              cy={flat ? u : v + half * 30}
              r="2.900"
            />
          );
        }),
      )}
    </svg>
  );
}
