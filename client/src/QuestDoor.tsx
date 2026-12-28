// Spanduk bergambar menuju quest tutorial, cuma untuk yang sudah masuk.
import { ART } from "./Art";
import { openQuests } from "./sendiri/route";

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
        <b>Belajar Jalur Rempah</b>
        <small>Tutorial quest, sampai Jagat Rempah</small>
      </span>
      <i aria-hidden="true">›</i>
    </button>
  );
}
