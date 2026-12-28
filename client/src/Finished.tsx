// Halaman hasil: menggantikan meja begitu ronde selesai, untuk semua game.
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { GameView, RecapView, RoomView } from "../../server/src/protocol";
import { LineChart } from "./Chart";
import { GamePicker } from "./GamePicker";
import { gameTitle } from "./games";
import { Kick, Kicked } from "./Kick";
import { PrizeCard } from "./Koleksi";
import { leave, send } from "./net";
import { calm, nameIn, TopBar } from "./parts";

const time = (ms: number) => {
  const s = Math.max(1, Math.round(ms / 1000));
  return s < 60
    ? `${s} detik`
    : `${Math.floor(s / 60)} menit${s % 60 ? ` ${s % 60} detik` : ""}`;
};
const WHY: Partial<Record<GameView["kind"], string>> = {
  satu: "Kartunya habis duluan.",
  capsa: "Kartunya habis duluan.",
  cangkul: "Kartunya habis duluan.",
  ludo: "Semua pionnya sampai duluan.",
  ular: "Sampai di petak 100 duluan.",
  congklak: "Biji di lumbungnya paling banyak.",
  gaple: "Batunya habis duluan.",
  macanan: "Menguasai papan.",
  surakarta: "Bidak lawannya habis.",
  gundu: "Dapat gundu paling banyak.",
  golf: "Pukulannya paling sedikit.",
  boling: "Poinnya paling banyak.",
  petasan: "Paling sering jadi yang terakhir berdiri.",
  labirin: "Sampai di seberang duluan.",
  balik: "Kepingnya paling banyak saat papan buntu.",
  halma: "Semua pionnya sampai di seberang duluan.",
  kapal: "Semua kapal lawan tenggelam.",
  kampung: "Poinnya paling banyak setelah semua ubin habis.",
  padang: "Piringnya paling mantap setelah semua babak.",
  bom: "Satu-satunya yang tidak meledak.",
  bohong: "Kartunya habis, dan tidak ada yang bisa membuktikan dia bohong.",
  receh: "Kartunya paling sering dipilih juri.",
  gambar: "Poinnya paling banyak setelah semua putaran.",
  blackjack: "Chipnya paling banyak setelah semua tangan.",
  poker: "Chipnya paling banyak di akhir.",
};
function why(view: RoomView, game: GameView): string {
  if (game.kind === "catur" && game.end)
    return {
      mat: "Skakmat.",
      menyerah: "Lawannya menyerah.",
      sepakat: "Kedua pemain sepakat seri.",
      pat: "Pat: tidak ada langkah yang sah, tapi rajanya tidak diskak.",
      ulang: "Posisi yang sama muncul tiga kali.",
      limapuluh: "50 langkah tanpa ada yang makan dan tanpa pion jalan.",
      kurang: "Buah yang tersisa tidak cukup untuk skakmat.",
    }[game.end];
  if (game.winner === "draw") return "Tidak ada yang menang kali ini.";
  if (game.kind === "werewolf")
    return game.winner === "warga"
      ? `Semua serigala tersingkir setelah ${game.day} malam.`
      : `Kampung jatuh setelah ${game.day} malam.`;
  if (game.kind === "truf")
    return `Skor akhir ${Math.max(...game.score)} lawan ${Math.min(...game.score)}, setelah ${game.history.length} ronde.`;
  if (game.kind === "empatsatu")
    return game.rounds > 1
      ? `Poinnya paling tinggi setelah ${game.rounds} ronde.`
      : `Nilai tangannya ${game.result?.hands[0].value}, paling tinggi di meja.`;
  if (game.kind === "juragan" && game.khas.naga?.slayer)
    return `Menumbangkan naga di putaran ${game.round}.`;
  if (game.kind === "juragan")
    return game.players.filter((p) => !p.out).length === 1
      ? "Semua lawan bangkrut."
      : `Paling kaya setelah ${game.round} putaran.`;
  if (game.kind === "satu" && game.match)
    return `Duluan sampai ${game.match.goal} poin, setelah ${game.match.round} ronde.`;
  if (
    game.kind === "satu" &&
    game.out.length &&
    game.out.length === (view.recap?.players.length ?? 0) - 1
  )
    return "Semua lawan tersingkir.";
  if (game.kind === "gaple" && game.blocked)
    return "Permainan buntu, dan isi tangannya paling ringan.";
  // Kalimat terakhir dari game yang menutup rondenya dengan cara tertentu, misalnya menang karena waktu habis
  const last = view.events.findLast(
    (x) =>
      x.e.t === "log" &&
      /TSUMO|RON|TUTUP|Tumpukan habis|Terlalu lama|Macannya terkepung|Orangnya tinggal|bola [89]/.test(
        x.e.text,
      ),
  )?.e;
  if (last?.t === "log")
    return `${last.text.replace("{p}", nameIn(view, last.p)).replace("{q}", nameIn(view, last.q)).replace(/!$/, "")}.`;
  if (game.kind === "pasar")
    return `${game.goal} lapak lengkap duluan, di putaran ke-${game.round}.`;
  if (game.kind === "duel")
    return game.winner === "draw"
      ? "Keduanya tumbang bersamaan."
      : `Selesai di babak ke-${game.round}.`;
  if (game.kind === "permata")
    return `Poin terbanyak setelah ${game.round} putaran.`;
  if (game.kind === "nelayan")
    return `Desanya paling maju setelah ${game.round} putaran.`;
  if (game.kind === "front")
    return `Poin wilayahnya paling banyak di giliran ke-${game.round}.`;
  if (game.kind === "kereta")
    return `Poinnya paling banyak setelah ${game.round} putaran.`;
  if (game.kind === "bola")
    return game.bestOf > 1
      ? `Menang ${Math.max(...game.sets)} babak.`
      : `Skor akhir ${[...game.score].sort((a, b) => b - a).join("-")}.`;
  if (game.kind === "rempah" && game.extra.includes("tim"))
    return `Poin gabungannya ${game.players.reduce((a, p) => a + (game.winners.includes(p.id) ? p.points : 0), 0)} di putaran ke-${game.round}.`;
  if (game.kind === "rempah")
    return `Mengumpulkan ${game.players.find((p) => p.id === game.winner)?.points ?? game.goal} poin di putaran ke-${game.round}.`;
  if (game.kind === "xox")
    return game.target > 1
      ? `Skor akhir ${[...game.score].sort((a, b) => b - a).join("-")}.`
      : "Lima berjajar duluan.";
  return WHY[game.kind] ?? "";
}

export function Finished({
  view,
  onTable,
  children,
}: {
  view: RoomView;
  onTable: () => void;
  children?: ReactNode;
}) {
  const game = view.game!,
    w = game.winner!;
  // Diingat sejak dibuka: pemenangnya bisa saja keluar, atau host sudah mengganti game, selagi halaman ini tampil
  const [recap] = useState<RecapView | null>(view.recap);
  const [reason] = useState(() => why(view, game));
  const head = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    head.current?.focus({ preventScroll: true });
  }, []);
  const team =
    game.kind === "werewolf" ||
    game.kind === "truf" ||
    (game.kind === "rempah" && game.extra.includes("tim"))
      ? game.winners
      : null;
  const won = team ? team.includes(view.you) : w === view.you,
    host = view.host === view.you;
  const called = (id: string, fallback = "Pemain") =>
    id === view.you
      ? "Kamu"
      : (recap?.players.find((p) => p.id === id)?.name ?? fallback);
  const title =
    game.kind === "truf" || (team && game.kind === "rempah")
      ? won
        ? "Timmu menang!"
        : `${team!.map((id) => called(id)).join(" & ")} menang`
      : team
        ? `${w === "warga" ? "Warga" : "Serigala"} menang${won ? "!" : ""}`
        : won
          ? "Kamu menang!"
          : w === "house"
            ? "Bandar menang"
            : w === "draw"
              ? "Seri"
              : `${called(w)} menang`;
  const ranks = recap?.players ?? [],
    named = ranks.map((p) => ({ ...p, name: called(p.id) }));
  const place = (i: number): number =>
    team
      ? team.includes(ranks[i].id)
        ? 1
        : 2
      : i && ranks[i].score === ranks[i - 1].score && ranks[i - 1].id !== w
        ? place(i - 1)
        : i + 1;
  const short =
    view.seats.length < view.minSeats && view.minSeats < view.maxSeats;
  const fresh = view.seats.filter((s) => !ranks.some((p) => p.id === s.id));
  // Host tidak perlu menunggu semuanya siap; ini cuma supaya kelihatan siapa yang masih di depan layar
  const others = view.seats.filter((s) => !s.bot && s.id !== view.host),
    set = others.filter((s) => view.again.includes(s.id)),
    ready = view.again.includes(view.you);
  return (
    <div className={`finished${won ? " won" : ""}`}>
      <TopBar view={view} />
      {won && !calm() && (
        <div className="confetti" aria-hidden="true">
          {Array.from({ length: 36 }, (_, i) => (
            <i
              key={i}
              style={{
                left: `${(i * 61) % 100}%`,
                animationDelay: `${(i * 137) % 900}ms`,
                animationDuration: `${2200 + ((i * 311) % 1400)}ms`,
                background: `var(--s${i % 6})`,
              }}
            />
          ))}
        </div>
      )}
      <main>
        <header className="fin-hero">
          <svg viewBox="0 0 48 36" width="76" height="57" aria-hidden="true">
            <path
              d="M5 32h38l4-24-13 9L24 2 14 17 1 8z"
              fill="#f2b01e"
              stroke="#7a5600"
              strokeWidth="2.500"
              strokeLinejoin="round"
            />
          </svg>
          <h1 ref={head} tabIndex={-1}>
            {title}
          </h1>
          {reason && <p>{reason}</p>}
          <small>
            {gameTitle({
              ...view,
              gameId:
                game.kind === "rempah" && game.jagat ? "jagat" : game.kind,
            })}
            {recap && `, ${time(recap.ms)}`}
          </small>
        </header>
        {view.prize && <PrizeCard prize={view.prize} />}
        {children && (
          <section className="fin-card fin-show">{children}</section>
        )}
        <section className="fin-card fin-rank" aria-label="Peringkat">
          <h2>Peringkat</h2>
          <ol>
            {ranks.map((p, i) => {
              const s = view.seats.find((x) => x.id === p.id);
              return (
                <li
                  key={p.id}
                  data-seat={p.id}
                  className={
                    (team ? team.includes(p.id) : p.id === w) ? "first" : ""
                  }
                >
                  <b className="no">{place(i)}</b>
                  <i style={{ background: `var(--s${p.seat})` }} />
                  <span>{called(p.id)}</span>
                  <em>{p.score}</em>
                  {s ? (
                    <small>
                      {s.wins} kali menang di meja ini
                      {view.again.includes(s.id) && (
                        <b className="set">, siap lagi</b>
                      )}
                    </small>
                  ) : (
                    <small>Sudah keluar</small>
                  )}
                  {host && s && !s.bot && s.id !== view.you && (
                    <Kick seat={s} />
                  )}
                </li>
              );
            })}
          </ol>
          {fresh.length > 0 && (
            <p className="muted">
              Baru bergabung: {fresh.map((s) => s.name).join(", ")}
            </p>
          )}
          {host && <Kicked view={view} />}
        </section>
        {recap?.chart && (
          <section className="fin-card fin-chart">
            <LineChart chart={recap.chart} players={named} />
          </section>
        )}
        {!!recap?.rows.length && (
          <section className="fin-card fin-stats">
            <h2>Rincian</h2>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th />
                    {named.map((p) => (
                      <th key={p.id}>{p.name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {recap.rows.map((r) => {
                    const top = Math.max(...r.v.map((v) => v ?? 0));
                    return (
                      <tr key={r.label}>
                        <th>{r.label}</th>
                        {r.v.map((v, i) => (
                          <td
                            key={i}
                            className={
                              v !== null &&
                              v > 0 &&
                              v === top &&
                              r.v.filter((q) => q === top).length === 1
                                ? "top"
                                : ""
                            }
                          >
                            {v === null
                              ? "-"
                              : `${String(v).replace(".", ",")}${r.unit ?? ""}`}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
        {!!recap?.facts.length && (
          <section className="fin-facts">
            {recap.facts.map((f) => (
              <div key={f.label} className="fin-card">
                <small>{f.label}</small>
                <b>
                  {f.text
                    .replace("{p}", called(f.p))
                    .replace("{q}", f.q === view.you ? "kamu" : called(f.q))}
                </b>
              </div>
            ))}
          </section>
        )}
        {host && (
          <section className="fin-card fin-next">
            <h2>Ronde berikutnya</h2>
            <GamePicker view={view} />
          </section>
        )}
      </main>
      <footer>
        <button className="btn" onClick={onTable}>
          Lihat meja
        </button>
        {host ? (
          <button
            className="btn primary"
            disabled={short}
            onClick={() => send("start")}
          >
            {short
              ? `Tunggu ${view.minSeats - view.seats.length} pemain lagi`
              : others.length
                ? `Main lagi, ${set.length} dari ${others.length} siap`
                : "Main lagi"}
          </button>
        ) : (
          <button
            className={`btn${ready ? "" : " primary"}`}
            aria-pressed={ready}
            onClick={() => send("again")}
          >
            {ready
              ? `Siap, menunggu ${view.seats.find((s) => s.id === view.host)?.name ?? "host"}`
              : "Siap lagi"}
          </button>
        )}
        <button className="link" onClick={leave}>
          Keluar dari meja
        </button>
      </footer>
    </div>
  );
}
