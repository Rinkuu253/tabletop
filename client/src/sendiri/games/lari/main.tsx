import { useEffect, useRef, useState } from "react";
import { Box, Tips } from "../../../panduan";
import { useField } from "../../kanvas";
import { angka, buzz, finish, Frame, fx, play, Result, stats } from "../../kit";
import {
  BW,
  fresh,
  GROUND,
  H,
  jump,
  LOW,
  score,
  step,
  TALL,
  W,
  X,
} from "./rules";
import "./style.css";

const ID = "lari";
const GUIDE = [
  {
    id: "main",
    name: "Cara main",
    line: "Lompat dan nunduk",
    body: (
      <>
        <Box title="Kendali" tint="leaf">
          <p>
            <b>Lompat</b>: ketuk layar atau tombol Lompat. <b>Nunduk</b>: tahan
            tombol Nunduk.
          </p>
        </Box>
        <Tips
          items={[
            ["warn", "Batu", "Dilompati."],
            ["eye", "Burung", "Muncul setelah agak jauh. Tundukkan kepala."],
            ["bolt", "Makin cepat", "Larinya terus bertambah cepat."],
          ]}
        />
      </>
    ),
  },
];

export default function Main() {
  const run = useRef(fresh()),
    shown = useRef(0);
  const [pts, setPts] = useState(0),
    [ready, setReady] = useState(true);
  const [end, setEnd] = useState<{ record: boolean } | null>(null);
  const field = useField(W, H, (g, dt) => {
    const r = run.current,
      got = step(r, dt),
      n = score(r);
    if (n !== shown.current) {
      if (Math.floor(n / 100) > Math.floor(shown.current / 100)) play("coin");
      shown.current = n;
      setPts(n);
    }
    if (got === "jatuh") {
      play("hit");
      buzz(90);
      setEnd(finish(ID, { score: n }));
    }
    g.fillStyle = "#fbe7bd";
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#f6c56b";
    g.beginPath();
    g.arc(128, 26, 12, 0, 7);
    g.fill();
    g.fillStyle = "#b9d58a";
    for (let i = 0; i < 5; i++) {
      const x = ((((i * 47 - r.far * 0.2) % 235) + 235) % 235) - 30;
      g.beginPath();
      g.arc(x, GROUND, 22, Math.PI, 0);
      g.fill();
    }
    g.fillStyle = "#c98f4e";
    g.fillRect(0, GROUND, W, H - GROUND);
    g.fillStyle = "#8a5a2b";
    g.fillRect(0, GROUND, W, 1.5);
    for (let i = 0; i < 9; i++)
      g.fillRect(
        ((((i * 23 - r.far) % 207) + 207) % 207) - 20,
        GROUND + 5 + (i % 3) * 4,
        6,
        1.2,
      );
    for (const t of r.things) {
      const y = GROUND - t.up - t.h;
      if (t.up) {
        g.fillStyle = "#3b4a6b";
        g.beginPath();
        g.ellipse(t.x + 6, y + 4, 6, 3, 0, 0, 7);
        g.fill();
        const wing = Math.floor(r.far / 9) % 2 ? -5 : 5;
        g.beginPath();
        g.moveTo(t.x + 4, y + 4);
        g.lineTo(t.x + 8, y + 4 + wing);
        g.lineTo(t.x + 10, y + 4);
        g.fill();
        g.fillStyle = "#f2a01e";
        g.fillRect(t.x - 2, y + 3, 3, 1.6);
      } else {
        g.fillStyle = "#7d7f8a";
        g.beginPath();
        g.roundRect(t.x, y, t.w, t.h, [t.w / 2, t.w / 2, 1, 1]);
        g.fill();
        g.fillStyle = "#a7a9b4";
        g.fillRect(t.x + 2, y + 3, 2.5, 2);
      }
    }
    // Kancil
    const low = r.duck && r.y === 0,
      tall = low ? LOW : TALL,
      y = GROUND - r.y - tall,
      leg = r.on && !r.dead && r.y === 0 ? Math.floor(r.far / 7) % 2 : 0;
    g.fillStyle = "#b4622d";
    g.fillRect(X + 1 + leg * 2, y + tall - 6, 2, 6);
    g.fillRect(X + 8 - leg * 2, y + tall - 6, 2, 6);
    g.beginPath();
    g.roundRect(X - 1, y + tall - (low ? 9 : 11), BW, low ? 6 : 7, 3);
    g.fill();
    const hx = X + (low ? 12 : 9),
      hy = y + (low ? 4 : 5);
    g.beginPath();
    g.arc(hx, hy, 4, 0, 7);
    g.fill();
    g.beginPath();
    g.ellipse(hx - 2, hy - 4.5, 1.4, 3, -0.4, 0, 7);
    g.fill();
    g.fillStyle = "#fff";
    g.fillRect(X + 1, y + tall - 6, 6, 1.6);
    g.fillStyle = "#2b1a10";
    g.beginPath();
    g.arc(hx + 1.4, hy - 0.8, 0.9, 0, 7);
    g.arc(hx + 4, hy + 1, 1, 0, 7);
    g.fill();
  });
  const hop = () => {
    if (end) return;
    setReady(false);
    if (jump(run.current)) fx((tone) => tone(0, 360, 0.1, 0.12, "square", 620));
  };
  const duck = (on: boolean) => {
    run.current.duck = on;
  };
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "ArrowUp") {
        e.preventDefault();
        if (!e.repeat) hop();
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        duck(true);
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown") duck(false);
    };
    addEventListener("keydown", down);
    addEventListener("keyup", up);
    return () => {
      removeEventListener("keydown", down);
      removeEventListener("keyup", up);
    };
  });
  const again = () => {
    run.current = fresh();
    shown.current = 0;
    setPts(0);
    setReady(true);
    setEnd(null);
  };
  return (
    <Frame
      id={ID}
      guide={GUIDE}
      onNew={again}
      onHold={() => duck(false)}
      nums={[
        { label: "Skor", value: angka(pts) },
        { label: "Terbaik", value: angka(Math.max(pts, stats(ID).best ?? 0)) },
      ]}
      tools={
        <>
          <button
            className="btn lr-btn"
            onPointerDown={() => duck(true)}
            onPointerUp={() => duck(false)}
            onPointerCancel={() => duck(false)}
            onPointerLeave={() => duck(false)}
          >
            Nunduk
          </button>
          <button className="btn primary lr-btn" onPointerDown={hop}>
            Lompat
          </button>
        </>
      }
    >
      <div className="lr-fit" ref={field.ref} onPointerDown={hop}>
        <canvas
          {...field.canvas}
          role="img"
          aria-label={`Lari Kancil, skor ${pts}`}
        />
        {ready && !end && <p>Ketuk untuk mulai lari</p>}
      </div>
      {end && (
        <Result
          title="Kesandung!"
          score={angka(pts)}
          record={end.record}
          onAgain={again}
        />
      )}
    </Frame>
  );
}
