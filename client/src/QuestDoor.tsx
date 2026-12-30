// Pintu bergambar menuju quest tutorial, latihan Jagat Rempah, dan mancing: ikon di halaman depan (short), spanduk di tab sendiri. Tamu juga melihatnya; di dalamnya diminta masuk.
import { ART } from "./Art";
import { openFishing, openLatihan, openQuests } from "./sendiri/route";

export function QuestDoor({ short }: { short?: boolean }) {
  const { g, Draw } = ART.rempah;
  return (
    <button
      type="button"
      className="quest-door"
      aria-label={short ? "Belajar main di sini" : undefined}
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
        <b>{short ? "Belajar" : "Belajar main di sini"}</b>
        <small>Dituntun untuk Mahjong, Sikat, Rempah, dan lainnya</small>
      </span>
      <i aria-hidden="true">›</i>
    </button>
  );
}

/** Latihan Jagat Rempah sendirian, tanpa bot dan tanpa akun */
export function LatihanDoor({ short }: { short?: boolean }) {
  const { g, Draw } = ART.jagat;
  return (
    <button
      type="button"
      className="quest-door latihan-door"
      aria-label={short ? "Latihan Jagat Rempah" : undefined}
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
        <b>{short ? "Latihan" : "Latihan Jagat Rempah"}</b>
        <small>Main sendirian tanpa bot, ada cheat-nya</small>
      </span>
      <i aria-hidden="true">›</i>
    </button>
  );
}

export function MancingDoor({ short }: { short?: boolean }) {
  return (
    <button
      type="button"
      className="quest-door mancing-door"
      aria-label={short ? "Mancing santai" : undefined}
      onClick={openFishing}
    >
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <rect width="200" height="200" fill="#173a5e" />
        <circle cx="152" cy="44" r="22" fill="#ffe9a8" />
        <path d="M0 116q50-14 100 0t100 0v84H0z" fill="#1f6f8b" />
        <path
          d="M18 108 132 30"
          stroke="#c9a45c"
          strokeWidth="8"
          fill="none"
          strokeLinecap="round"
        />
        <path d="M132 30v92" stroke="#e8f1ff" strokeWidth="2.5" />
        <circle cx="132" cy="126" r="10" fill="#e2483d" />
        <path
          d="M58 164q28-30 62 0-34 30-62 0zm62 0 26-18v36z"
          fill="#ffb15c"
        />
        <circle cx="76" cy="160" r="5" fill="#14213a" />
      </svg>
      <span>
        <b>{short ? "Mancing" : "Mancing santai"}</b>
        <small>Gacha joran, AFK, dan papan peringkat</small>
      </span>
      <i aria-hidden="true">›</i>
    </button>
  );
}
