// Spanduk bergambar menuju quest tutorial dan latihan Jagat Rempah. Tamu juga melihatnya; di dalamnya diminta masuk.
import { ART } from "./Art";
import { openLatihan, openQuests } from "./sendiri/route";

export function QuestDoor({ className = "" }: { className?: string }) {
  const { g, Draw } = ART.rempah;
  return (
    <button
      type="button"
      className={`quest-door ${className}`}
      onClick={openQuests}
    >
      <svg
        viewBox="0 0 200 200"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        style={{ background: g }}
      >
        <Draw />
      </svg>
      <span>
        <b>Belajar main di sini</b>
        <small>Dituntun untuk Mahjong, UNO, Rempah, dan lainnya</small>
      </span>
      <i aria-hidden="true">›</i>
    </button>
  );
}

/** Latihan Jagat Rempah sendirian, tanpa bot dan tanpa akun */
export function LatihanDoor() {
  const { g, Draw } = ART.jagat;
  return (
    <button
      type="button"
      className="quest-door latihan-door"
      onClick={openLatihan}
    >
      <svg
        viewBox="0 0 200 200"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        style={{ background: g }}
      >
        <Draw />
      </svg>
      <span>
        <b>Latihan Jagat Rempah</b>
        <small>Main sendirian tanpa bot, ada cheat-nya</small>
      </span>
      <i aria-hidden="true">›</i>
    </button>
  );
}
