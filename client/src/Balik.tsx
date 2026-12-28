import { useEffect, useRef } from "react";
import type { BalikView, RoomView } from "../../server/src/protocol";
import { Keping, SISI } from "./balikart";
import { BalikGuide } from "./DuaGuides";
import { act, oops } from "./net";
import { Papan } from "./Papan";
import { lastLine, nameIn } from "./parts";
import { play } from "./sound";
import "./balik.css";

export function Balik({ view, game }: { view: RoomView; game: BalikView }) {
  const n = game.n,
    seat = game.ids.indexOf(view.you),
    mine = game.turn === view.you && !game.winner;
  const step = JSON.stringify(game.last);
  const heard = useRef(step);
  useEffect(() => {
    if (heard.current !== step) {
      heard.current = step;
      play("flip");
    }
  }, [step]);

  const put = (at: number) => {
    if (!mine) {
      if (!game.winner) oops("Belum giliran kamu");
      return;
    }
    if (!game.legal.includes(at))
      return oops(
        game.cells[at] === -1
          ? "Di situ tidak ada yang terjepit"
          : "Petak itu sudah terisi",
      );
    act({ t: "put", at });
  };
  const turned = new Set(game.last?.flipped);
  const distance = (i: number) =>
    Math.max(
      Math.abs((i % n) - (game.last!.at % n)),
      Math.abs(Math.floor(i / n) - Math.floor(game.last!.at / n)),
    );
  const picture = (
    <svg
      className={`bw-board${mine ? " can" : ""}`}
      viewBox={`-.2 -.2 ${n + 0.4} ${n + 0.4}`}
      role="group"
      aria-label="Papan Balik Warna"
    >
      <rect
        x="-.18"
        y="-.18"
        width={n + 0.36}
        height={n + 0.36}
        rx=".22"
        className="bw-frame"
      />
      {game.cells.map((c, i) => {
        const x = i % n,
          y = Math.floor(i / n),
          can = mine && game.legal.includes(i);
        return (
          <g
            key={i}
            transform={`translate(${x + 0.5} ${y + 0.5})`}
            className="bw-cell"
            role="button"
            tabIndex={can ? 0 : -1}
            aria-label={`Baris ${y + 1} kolom ${x + 1}${c < 0 ? (can ? ", bisa diisi" : "") : `, ${SISI[c][3]}`}`}
            onClick={() => put(i)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                put(i);
              }
            }}
          >
            <rect
              x="-.47"
              y="-.47"
              width=".94"
              height=".94"
              rx=".08"
              className="bw-sq"
            />
            {can && (
              <circle r=".17" className="aim" style={{ fill: SISI[seat][0] }} />
            )}
            {c >= 0 &&
              (turned.has(i) ? (
                <g
                  key={step}
                  style={{ animationDelay: `${(distance(i) - 1) * 70}ms` }}
                  className="bw-flip"
                >
                  <g
                    className="old"
                    style={{ animationDelay: `${(distance(i) - 1) * 70}ms` }}
                  >
                    <Keping c={1 - c} />
                  </g>
                  <g
                    className="new"
                    style={{ animationDelay: `${(distance(i) - 1) * 70}ms` }}
                  >
                    <Keping c={c} />
                  </g>
                </g>
              ) : (
                <g className={game.last?.at === i ? "bw-new" : undefined}>
                  <Keping c={c} />
                </g>
              ))}
            {game.last?.at === i && <circle r=".45" className="last" />}
          </g>
        );
      })}
    </svg>
  );
  const rows = game.ids.map((id, p) => ({
    id,
    chip: (
      <svg viewBox="-.45 -.45 .9 .9">
        <Keping c={p} />
      </svg>
    ),
    info: SISI[p][3],
    score: game.score[p],
  }));
  const title = game.winner
    ? "Permainan selesai"
    : mine
      ? "Giliranmu"
      : `Giliran ${nameIn(view, game.turn)}`;
  const hint = game.winner
    ? ""
    : mine
      ? game.last
        ? lastLine(view) === "Ronde dimulai"
          ? `Ketuk titik ${SISI[seat][3]} untuk menjepit`
          : lastLine(view)
        : `Kamu ${SISI[seat][3]}. Ketuk titik untuk menjepit`
      : game.last
        ? `${game.last.flipped.length} keping dibalik`
        : "";
  return (
    <Papan
      view={view}
      game={game}
      room="bw-room"
      rows={rows}
      board={picture}
      title={title}
      hint={hint}
      guide={(close, alert) => <BalikGuide onClose={close} alert={alert} />}
    />
  );
}
