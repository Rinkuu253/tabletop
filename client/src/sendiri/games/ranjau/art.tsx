/** Gambar di kotak 24x24 */
export const Flag = () => (
  <g>
    <path
      d="M8 21V3.500"
      stroke="#10141c"
      strokeWidth="2.200"
      strokeLinecap="round"
    />
    <path d="M8 3.500L19 8 8 12.500z" fill="#d9381e" />
    <path
      d="M4.500 21h8"
      stroke="#10141c"
      strokeWidth="2.200"
      strokeLinecap="round"
    />
  </g>
);
export const Mine = () => (
  <g>
    <path
      d="M12 2.500v19M2.500 12h19M5.300 5.300l13.400 13.400M18.700 5.300L5.300 18.700"
      stroke="#10141c"
      strokeWidth="2.200"
      strokeLinecap="round"
    />
    <circle cx="12" cy="12" r="6.600" fill="#10141c" />
    <circle cx="9.800" cy="9.800" r="1.800" fill="#fff" />
  </g>
);
export const Icon = ({ of }: { of: "flag" | "mine" }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    {of === "flag" ? <Flag /> : <Mine />}
  </svg>
);
