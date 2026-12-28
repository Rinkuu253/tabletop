// Laut dan kapal untuk Perang Kapal. Satu petak = 1 satuan.
import type { ReactNode } from "react";
import {
  ARMS,
  cellName,
  FLEET,
  SIZE,
  type Ship,
} from "../../server/src/kapal-map";
import type { Arm } from "../../server/src/protocol";

/** Kapal mendatar dari 0,0 sepanjang len petak, haluannya di kanan */
export function Hull({ k }: { k: number }) {
  const { len } = FLEET[k],
    e = len - 0.08;
  const gun = (x: number, flip = false) => (
    <g key={x} transform={`translate(${x} .5)${flip ? " scale(-1 1)" : ""}`}>
      <path d="M.1-.06H.42M.1 .06H.42" className="gun" />
      <circle r=".17" className="deckhouse" />
    </g>
  );
  return (
    <g className="kp-ship">
      {k === 0 ? (
        <path
          className="hull"
          d={`M.1 .2L.3 .1H${e - 0.35}L${e} .28V.72L${e - 0.35} .9H.3L.1 .8z`}
        />
      ) : k === 3 ? (
        <path
          className="hull"
          d={`M.08 .5C.2 .2 .6 .22 .9 .22H${e - 0.5}C${e - 0.1} .22 ${e} .4 ${e} .5S${e - 0.1} .78 ${e - 0.5} .78H.9C.6 .78 .2 .8 .08 .5z`}
        />
      ) : (
        <path
          className="hull"
          d={`M.1 .28Q.1 .16 .3 .16H${e - 0.75}Q${e - 0.2} .2 ${e} .5 ${e - 0.2} .8 ${e - 0.75} .84H.3Q.1 .84 .1 .72z`}
        />
      )}
      {k === 0 && (
        <>
          <path d={`M.4 .5H${e - 0.3}`} className="lane" />
          <rect
            x="2.500"
            y=".62"
            width=".9"
            height=".22"
            rx=".06"
            className="deckhouse"
          />
          {[0.7, 1.35, 3.75].map((x) => (
            <path
              key={x}
              d={`M${x} .3l.26-.09-.07 .09 .07 .09z`}
              className="jet"
            />
          ))}
        </>
      )}
      {k === 1 && (
        <>
          {gun(0.6, true)}
          <rect
            x="1.250"
            y=".3"
            width="1"
            height=".4"
            rx=".1"
            className="deckhouse"
          />
          <circle cx="1.550" cy=".5" r=".1" className="dark" />
          <circle cx="1.950" cy=".5" r=".1" className="dark" />
          {gun(2.75)}
        </>
      )}
      {k === 2 && (
        <>
          {gun(0.6, true)}
          <rect
            x="1.050"
            y=".32"
            width=".7"
            height=".36"
            rx=".1"
            className="deckhouse"
          />
          <circle cx="1.400" cy=".5" r=".1" className="dark" />
          {gun(2.1)}
        </>
      )}
      {k === 3 && (
        <>
          <rect
            x="1.150"
            y=".36"
            width=".7"
            height=".28"
            rx=".14"
            className="deckhouse"
          />
          <circle cx="1.600" cy=".5" r=".07" className="dark" />
          <path d="M.35 .3V.7" className="gun" />
        </>
      )}
      {k === 4 && (
        <>
          <rect
            x=".4"
            y=".33"
            width=".55"
            height=".34"
            rx=".09"
            className="deckhouse"
          />
          {gun(1.25)}
        </>
      )}
    </g>
  );
}
export const Vessel = ({
  k,
  spot,
  className = "",
}: {
  k: number;
  spot: Ship;
  className?: string;
}) => {
  const x = spot.at % SIZE,
    y = Math.floor(spot.at / SIZE);
  return (
    <g
      className={className}
      transform={`translate(${x + (spot.down ? 1 : 0)} ${y})${spot.down ? " rotate(90)" : ""}`}
    >
      <Hull k={k} />
    </g>
  );
};
export const Miss = () => (
  <g className="kp-miss">
    <circle r=".2" />
    <circle r=".07" className="mid" />
  </g>
);
export const Hit = () => (
  <g className="kp-hit">
    <path d="M0-.4L.11-.16 .34-.26 .22-.04 .42 .1 .17 .13 .15 .4 0 .2-.15 .4-.17 .13-.42 .1-.22-.04-.34-.26-.11-.16z" />
    <circle r=".13" />
  </g>
);

/** Laut 10x10 dengan huruf di atas dan angka di kiri */
export function Sea({
  children,
  label,
  className = "",
  ...rest
}: {
  children: ReactNode;
  label: string;
  className?: string;
} & React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      className={`kp-sea ${className}`}
      viewBox="-.62 -.62 10.740 10.740"
      role="group"
      aria-label={label}
      {...rest}
    >
      <rect
        x="-.62"
        y="-.62"
        width="10.740"
        height="10.740"
        rx=".4"
        className="rim"
      />
      <rect width="10" height="10" className="water" />
      <path
        className="swell"
        d={Array.from(
          { length: 10 },
          (_, i) =>
            `M${(i * 3.7) % 8.6} ${i + 0.55}q.2-.16 .4 0t.4 0M${(i * 3.7 + 4.9) % 8.6} ${i + 0.35}q.2-.16 .4 0t.4 0`,
        ).join("")}
      />
      <path
        className="net"
        d={Array.from({ length: 11 }, (_, i) => `M${i} 0V10M0 ${i}H10`).join(
          "",
        )}
      />
      {Array.from({ length: 10 }, (_, i) => (
        <g key={i} className="mark">
          <text x={i + 0.5} y="-.17">
            {cellName(i)[0]}
          </text>
          <text x="-.32" y={i + 0.64}>
            {i + 1}
          </text>
        </g>
      ))}
      {children}
    </svg>
  );
}
/** Siluet armada; yang tenggelam dicoret */
export const Roster = ({ ships }: { ships: { sunk: boolean }[] }) => (
  <span
    className="kp-roster"
    role="img"
    aria-label={`${ships.filter((s) => !s.sunk).length} kapal tersisa`}
  >
    {ships.map((s, k) => (
      <i
        key={k}
        className={s.sunk ? "sunk" : ""}
        style={{ width: `${FLEET[k].len * 7}px` }}
      />
    ))}
  </span>
);

const INK = {
  stroke: "#1b1512",
  strokeWidth: 1.8,
  strokeLinejoin: "round",
  strokeLinecap: "round",
} as const;
/** Gambar senjata khusus dalam kotak 48x48; dipakai di ubin lobby, tombol, dan panduan */
export const ARM_ART: Record<Arm, { art: ReactNode; tint: string }> = {
  radar: {
    tint: "#cdeedd",
    art: (
      <>
        <circle cx="24" cy="24" r="20" fill="#12503c" {...INK} />
        <path d="M24 24L24 4A20 20 0 0 1 41.300 14z" fill="#49d694" />
        <circle
          cx="24"
          cy="24"
          r="13"
          fill="none"
          stroke="#49d694"
          strokeWidth="1.500"
        />
        <circle
          cx="24"
          cy="24"
          r="6.500"
          fill="none"
          stroke="#49d694"
          strokeWidth="1.500"
        />
        <path d="M4 24h40M24 4v40" stroke="#49d694" strokeWidth="1.200" />
        <path
          d="M24 24L41.300 14"
          stroke="#eafff4"
          strokeWidth="2.600"
          strokeLinecap="round"
        />
        <circle
          cx="15"
          cy="31"
          r="3.400"
          fill="#ffd34d"
          {...INK}
          strokeWidth="1.400"
        />
        <circle
          cx="24"
          cy="24"
          r="20"
          fill="none"
          {...INK}
          strokeWidth="2.200"
        />
      </>
    ),
  },
  bom: {
    tint: "#ffd9cf",
    art: (
      <>
        <path d="M17 3h14l-3 8h-8z" fill="#d9412f" {...INK} />
        <path
          d="M12 5l8 7M36 5l-8 7"
          fill="none"
          {...INK}
          strokeWidth="3.200"
        />
        <path
          d="M24 9c9 4 11 12 10 19-1 6-5 10-10 13-5-3-9-7-10-13-1-7 1-15 10-19z"
          fill="#4c596a"
          {...INK}
        />
        <path d="M14 23.500h20l.1 5.500H13.900z" fill="#ffd34d" {...INK} />
        <path
          d="M19.500 15c-1.500 2-2 3.500-2.200 5.500"
          fill="none"
          stroke="#fff"
          strokeWidth="2"
          strokeLinecap="round"
          opacity=".7"
        />
        <path
          d="M5 36l5 2M43 36l-5 2M8 45l5-3M40 45l-5-3"
          fill="none"
          {...INK}
          strokeWidth="2.600"
          stroke="#d9412f"
        />
      </>
    ),
  },
  torpedo: {
    tint: "#d3e6fb",
    art: (
      <>
        <path
          d="M4 13l8 8v7l-8 8zM12 17l6-7h5l-2 8M12 31l6 7h5l-2-8"
          fill="#d9412f"
          {...INK}
        />
        <path
          d="M10 18h23c7 0 12 3.500 12 6.500S40 31 33 31H10z"
          fill="#8492a2"
          {...INK}
        />
        <path
          d="M33 18c7 0 12 3.500 12 6.500S40 31 33 31z"
          fill="#ffd34d"
          {...INK}
        />
        <path
          d="M15 22h11"
          stroke="#fff"
          strokeWidth="2"
          strokeLinecap="round"
          opacity=".75"
        />
        <path
          d="M2 44q5-3 10 0t10 0 10 0 10 0"
          fill="none"
          {...INK}
          strokeWidth="2.600"
          stroke="#2f6fd0"
        />
      </>
    ),
  },
};
export const ArmIcon = ({ arm }: { arm: Arm }) => (
  <svg className="kp-arm" viewBox="0 0 48 48" aria-hidden="true">
    {ARM_ART[arm].art}
  </svg>
);
/** Senjata khusus yang masih dipegang seorang pemain */
export const ArmsLeft = ({ arms }: { arms: Arm[] }) => (
  <span
    className="kp-kit"
    role="img"
    aria-label={`Senjata tersisa: ${
      ARMS.filter((a) => arms.includes(a.id))
        .map((a) => a.name)
        .join(", ") || "tidak ada"
    }`}
  >
    {arms.map((a) => (
      <ArmIcon key={a} arm={a} />
    ))}
  </span>
);
/** Satu petak yang sudah diintip radar */
export const Blip = ({ ship }: { ship: boolean }) => (
  <g className={`kp-blip${ship ? " ship" : ""}`}>
    <rect x="-.5" y="-.5" width="1" height="1" />
    {ship ? <path d="M-.3 0L0-.3 .3 0 0 .3z" /> : <circle r=".08" />}
  </g>
);
/** Senjata yang sedang bekerja di atas laut, sumbunya di titik sasaran */
export const ArmShow = ({ arm }: { arm: Arm }) =>
  arm === "radar" ? (
    <g className="kp-sweep">
      <rect x="-1.500" y="-1.500" width="3" height="3" />
      <circle r="1.400" />
      <path d="M0 0L0-1.400A1.400 1.400 0 0 1 1.210-.7z" />
    </g>
  ) : arm === "bom" ? (
    <g>
      <circle r="1.500" className="kp-boom" />
      <g className="kp-drop">
        <svg x="-.9" y="-.9" width="1.800" height="1.800" viewBox="0 0 48 48">
          {ARM_ART.bom.art}
        </svg>
      </g>
    </g>
  ) : (
    <g>
      <rect x="-.5" y="-.5" width="10" height="1" className="kp-lane" />
      <g className="kp-run">
        <path d="M-2.400-.16L-.4-.05V.05L-2.400 .16z" className="wake" />
        <svg x="-.6" y="-.62" width="1.300" height="1.300" viewBox="0 0 48 48">
          <g>{ARM_ART.torpedo.art}</g>
        </svg>
      </g>
    </g>
  );
