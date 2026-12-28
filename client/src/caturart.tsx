import { manLook } from "./kosmetikgame";
// Buah catur, digambar sendiri di bidang 100x100. Dipakai papan, panduan, dan ilustrasi halaman depan.
export const BASE = "M21 92V84Q21 78 29 78H71Q79 78 79 84V92z";
export const SHAPE: Record<number, string[]> = {
  1: [
    "M41 47H59C60 60 65 69 71 78H29C35 69 40 60 41 47z",
    "M34 42H66V49H34z",
    "M50 14A15.500 15.500 0 0 1 58 43H42A15.500 15.500 0 0 1 50 14z",
  ],
  2: [
    "M31 78C30 62 46 56 47 43 41 48 33 48 28 54 24 59 14 56 14 47 14 40 23 36 27 27 30 20 36 16 42 14L43 4 53 13C72 17 81 37 79 62 78 69 76 74 74 78z",
  ],
  3: [
    "M43 60H57L63 78H37z",
    "M50 17C65 28 71 39 69 49 68 57 62 62 57 64H43C38 62 32 57 31 49 29 39 35 28 50 17z",
    "M50 5A6.500 6.500 0 0 1 50 18 6.500 6.500 0 0 1 50 5z",
  ],
  4: [
    "M34 43H66L70 78H30z",
    "M25 14H37V22H44V14H56V22H63V14H75V35L67 44H33L25 35z",
  ],
  5: [
    "M27 78L15 33 32 53 34 22 46 50 50 17 54 50 66 22 68 53 85 33 73 78z",
    "M15 26A5.500 5.500 0 0 1 15 37 5.500 5.500 0 0 1 15 26zM34 14A5.500 5.500 0 0 1 34 25 5.500 5.500 0 0 1 34 14zM50 8A5.500 5.500 0 0 1 50 19 5.500 5.500 0 0 1 50 8zM66 14A5.500 5.500 0 0 1 66 25 5.500 5.500 0 0 1 66 14zM85 26A5.500 5.500 0 0 1 85 37 5.500 5.500 0 0 1 85 26z",
  ],
  6: [
    "M46 4H54V11H61V19H54V30H46V19H39V11H46z",
    "M50 37C57 25 82 27 82 46 82 60 70 66 69 78H31C30 66 18 60 18 46 18 27 43 25 50 37z",
  ],
};
export const FINE: Record<number, string> = {
  2: "M56 22C66 32 70 46 68 64M27 45L25 47",
  3: "M55 31L45 45",
  4: "M37 52H63",
  5: "M29 68H71",
  6: "M31 68H69M50 41V62",
};
export const PIECE = [
  "",
  "Pion",
  "Kuda",
  "Gajah",
  "Benteng",
  "Menteri",
  "Raja",
];

export function Man({
  k,
  side,
  skin,
}: {
  k: number;
  side: 0 | 1;
  skin?: string;
}) {
  const [fill, line, fine] = manLook(skin, side);
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <g fill={fill} stroke={line} strokeWidth="4.500">
        {SHAPE[k].map((d) => (
          <path key={d} d={d} />
        ))}
        <path d={BASE} />
      </g>
      {FINE[k] && (
        <path d={FINE[k]} fill="none" stroke={fine} strokeWidth="3.500" />
      )}
      {k === 2 && <circle cx="41" cy="31" r="3.600" fill={fine} />}
    </g>
  );
}
export const ManIcon = ({
  k,
  side,
  skin,
}: {
  k: number;
  side: 0 | 1;
  skin?: string;
}) => (
  <svg className="ct-icon" viewBox="6 0 88 96" aria-hidden="true">
    <Man k={k} side={side} skin={skin} />
  </svg>
);
