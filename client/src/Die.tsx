export const Die = ({ n, rolling }: { n: number; rolling: boolean }) => (
  <svg
    className={`die${rolling ? " rolling" : ""}`}
    viewBox="0 0 30 30"
    role="img"
    aria-label={rolling ? "Dadu berputar" : `Dadu ${n}`}
  >
    <rect x="1" y="1" width="28" height="28" rx="6" />
    {[
      [],
      [4],
      [0, 8],
      [0, 4, 8],
      [0, 2, 6, 8],
      [0, 2, 4, 6, 8],
      [0, 2, 3, 5, 6, 8],
    ][n].map((k) => (
      <circle
        key={k}
        cx={8 + (k % 3) * 7}
        cy={8 + Math.floor(k / 3) * 7}
        r="2.500"
      />
    ))}
  </svg>
);
