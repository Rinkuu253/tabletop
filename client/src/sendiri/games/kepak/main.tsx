import { useEffect, useRef, useState } from "react";
import { Box, Tips } from "../../../panduan";
import { useField } from "../../kanvas";
import { angka, buzz, finish, Frame, fx, play, Result, stats } from "../../kit";
import { flap, FLOOR, fresh, gapAt, H, PW, R, step, W, X } from "./rules";
import "./style.css";

const ID = "kepak";
const GUIDE = [
  {
    id: "main",
    name: "Cara main",
    line: "Ketuk untuk terbang",
    body: (
      <>
        <Box title="Kendali" tint="sun">
          <p>
            <b>Ketuk di mana saja</b> supaya lebahnya mengepak naik. Kalau
            dibiarkan, ia turun.
          </p>
        </Box>
        <Tips
          items={[
            ["warn", "Hindari", "Batang bambu dan tanah."],
            [
              "tips",
              "Ketuk pelan",
              "Ketukan kecil dan teratur lebih aman daripada beruntun.",
            ],
            [
              "trophy",
              "Skor",
              "Satu angka tiap celah. Celahnya pelan-pelan menyempit.",
            ],
          ]}
        />
      </>
    ),
  },
];

export default function Main() {
  const run = useRef(fresh()),
    t = useRef(0);
  const [score, setScore] = useState(0),
    [ready, setReady] = useState(true);
  const [end, setEnd] = useState<{ record: boolean } | null>(null);
  const field = useField(W, H, (g, dt) => {
    const r = run.current;
    t.current += dt;
    const got = step(r, dt);
    if (got === "lewat") {
      setScore(r.score);
      play("coin");
    }
    if (got === "jatuh") {
      play("hit");
      buzz(90);
      setEnd(finish(ID, { score: r.score }));
    }
    g.fillStyle = "#bfe6f5";
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#fff";
    for (const [x, y] of [
      [20, 24],
      [70, 46],
      [44, 92],
    ]) {
      g.beginPath();
      g.arc(x, y, 6, 0, 7);
      g.arc(x + 7, y + 1, 8, 0, 7);
      g.arc(x + 15, y, 5, 0, 7);
      g.fill();
    }
    for (const p of r.pipes) {
      const low = p.y + gapAt(r.score);
      for (const [y, h] of [
        [0, p.y],
        [low, FLOOR - low],
      ]) {
        g.fillStyle = "#5fa83f";
        g.fillRect(p.x, y, PW, h);
        g.fillStyle = "#8fd05f";
        g.fillRect(p.x + 2, y, 3, h);
        g.fillStyle = "#3f7d2a";
        for (let k = y + 6; k < y + h - 2; k += 14) g.fillRect(p.x, k, PW, 1.4);
      }
      g.fillStyle = "#3f7d2a";
      g.fillRect(p.x - 2, p.y - 4, PW + 4, 4);
      g.fillRect(p.x - 2, low, PW + 4, 4);
    }
    g.fillStyle = "#caa46a";
    g.fillRect(0, FLOOR, W, H - FLOOR);
    g.fillStyle = "#7fc04c";
    g.fillRect(0, FLOOR, W, 2.5);
    // Lebah
    g.save();
    g.translate(X, r.on ? r.y : r.y + Math.sin(t.current * 4) * 2);
    g.rotate(Math.max(-0.4, Math.min(0.7, r.vy / 260)));
    g.fillStyle = "#ffffffd9";
    g.beginPath();
    g.ellipse(-1, -R - 1 + Math.sin(t.current * 30), 3, 4, -0.5, 0, 7);
    g.fill();
    g.fillStyle = "#ffc52e";
    g.beginPath();
    g.ellipse(0, 0, R + 1.5, R, 0, 0, 7);
    g.fill();
    g.fillStyle = "#2b2230";
    g.fillRect(-3, -R + 0.5, 1.6, 2 * R - 1);
    g.fillRect(0, -R + 0.2, 1.6, 2 * R - 0.4);
    g.beginPath();
    g.arc(3.6, -1, 1, 0, 7);
    g.fill();
    g.restore();
  });
  const tap = () => {
    if (end) return;
    flap(run.current);
    setReady(false);
    fx((tone) => tone(0, 520, 0.06, 0.1, "triangle", 760));
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.key === " " || e.key === "ArrowUp") && !e.repeat) {
        e.preventDefault();
        tap();
      }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  });
  const again = () => {
    run.current = fresh();
    setScore(0);
    setReady(true);
    setEnd(null);
  };
  return (
    <Frame
      id={ID}
      guide={GUIDE}
      onNew={again}
      nums={[
        { label: "Skor", value: angka(score) },
        {
          label: "Terbaik",
          value: angka(Math.max(score, stats(ID).best ?? 0)),
        },
      ]}
    >
      <div className="kp-fit" ref={field.ref} onPointerDown={tap}>
        <canvas
          {...field.canvas}
          role="img"
          aria-label={`Kepak Lebah, skor ${score}`}
        />
        {ready && !end && <p>Ketuk untuk terbang</p>}
      </div>
      {end && (
        <Result
          title="Nabrak!"
          score={angka(score)}
          record={end.record}
          onAgain={again}
        />
      )}
    </Frame>
  );
}
