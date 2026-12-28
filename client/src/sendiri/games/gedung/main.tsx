import { useEffect, useRef, useState } from "react";
import { Box, Tips } from "../../../panduan";
import { useField } from "../../kanvas";
import { angka, buzz, finish, Frame, fx, play, Result, stats } from "../../kit";
import { drop, FH, fresh, H, score, step, top, W } from "./rules";
import "./style.css";

const ID = "gedung";
const GUIDE = [
  {
    id: "main",
    name: "Cara main",
    line: "Ketuk saat pas",
    body: (
      <>
        <Box title="Tujuannya" tint="sea">
          <p>
            Bangun gedung setinggi mungkin. <b>Ketuk</b> untuk menjatuhkan
            lantai yang meluncur.
          </p>
        </Box>
        <Tips
          items={[
            [
              "warn",
              "Terpotong",
              "Bagian yang menggantung jatuh, lantainya jadi makin sempit.",
            ],
            [
              "star",
              "Pas",
              "Tiga kali pas berturut-turut, lantainya melebar lagi.",
            ],
            ["no", "Selesai", "Kalau lantainya meleset sama sekali."],
          ]}
        />
      </>
    ),
  },
];
const paint = (i: number) => `hsl(${(i * 14 + 200) % 360} 62% 58%)`;

export default function Main() {
  const run = useRef(fresh()),
    cam = useRef(0);
  const [pts, setPts] = useState(0),
    [say, setSay] = useState("Ketuk untuk menaruh");
  const [end, setEnd] = useState<{ record: boolean } | null>(null);
  const field = useField(W, H, (g, dt) => {
    const r = run.current;
    step(r, dt);
    const want = Math.max(0, (r.floors.length + 1) * FH - H * 0.62);
    cam.current += (want - cam.current) * Math.min(1, dt * 8);
    const sky = g.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#1d2552");
    sky.addColorStop(1, "#e98b6b");
    g.fillStyle = sky;
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#ffffffb0";
    for (let i = 0; i < 26; i++)
      g.fillRect(
        (i * 37) % W,
        (i * 23 + cam.current * 0.15) % (H * 0.6),
        0.8,
        0.8,
      );
    const y = (i: number) => H - 6 - (i + 1) * FH + cam.current;
    const floor = (x: number, w: number, i: number) => {
      g.fillStyle = paint(i);
      g.fillRect(x, y(i), w, FH - 0.6);
      g.fillStyle = "#fff6c9";
      for (let k = x + 2.5; k < x + w - 3; k += 6)
        g.fillRect(k, y(i) + 2.4, 2.6, 3.6);
    };
    r.floors.forEach((f, i) => {
      if (y(i) < H) floor(f.x, f.w, i);
    });
    if (!r.dead) floor(r.x, top(r).w, r.floors.length);
  });
  const tap = () => {
    const r = run.current;
    if (end || r.dead) return;
    const got = drop(r);
    setPts(score(r));
    if (got === "jatuh") {
      play("lose");
      buzz(90);
      setSay("");
      setEnd(finish(ID, { score: score(r) }));
      return;
    }
    setSay(got === "pas" ? `Pas!${r.perfect > 1 ? ` ×${r.perfect}` : ""}` : "");
    fx((tone) =>
      tone(
        0,
        320 + Math.min(20, r.perfect) * 60 + (got === "pas" ? 200 : 0),
        0.09,
        0.16,
        "triangle",
      ),
    );
    buzz(got === "pas" ? [15, 30, 15] : 10);
  };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.key === " " || e.key === "ArrowDown") && !e.repeat) {
        e.preventDefault();
        tap();
      }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  });
  const again = () => {
    run.current = fresh();
    cam.current = 0;
    setPts(0);
    setSay("Ketuk untuk menaruh");
    setEnd(null);
  };
  return (
    <Frame
      id={ID}
      guide={GUIDE}
      onNew={again}
      nums={[
        { label: "Lantai", value: angka(pts) },
        {
          label: "Tertinggi",
          value: angka(Math.max(pts, stats(ID).best ?? 0)),
        },
      ]}
    >
      <div className="gd-fit" ref={field.ref} onPointerDown={tap}>
        <canvas
          {...field.canvas}
          role="img"
          aria-label={`Susun Gedung, ${pts} lantai`}
        />
        {say && !end && <p key={pts}>{say}</p>}
      </div>
      {end && (
        <Result
          title="Meleset!"
          score={angka(pts)}
          text="lantai tersusun"
          record={end.record}
          onAgain={again}
        />
      )}
    </Frame>
  );
}
