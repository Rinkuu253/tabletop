// Lembaran uang yang terbang dari satu tempat ke tempat lain di layar.
export interface Point {
  x: number;
  y: number;
}
const FLY_MS = 620;

export function flyCash(from: Point | null, to: Point | null, n: number) {
  if (!from || !to || document.hidden) return;
  const layer = document.createElement("div");
  layer.className = "fly-cash";
  layer.setAttribute("aria-hidden", "true");
  document.body.append(layer);
  const count = Math.max(3, Math.min(9, Math.round(n / 40))),
    lift = Math.min(120, 40 + Math.hypot(to.x - from.x, to.y - from.y) * 0.18);
  for (let i = 0; i < count; i++) {
    const note = document.createElement("i"),
      dx = ((i * 37) % 22) - 11,
      dy = ((i * 23) % 16) - 8,
      turn = ((i * 53) % 60) - 30;
    layer.append(note);
    note.animate(
      [
        {
          transform: `translate(${from.x + dx}px, ${from.y + dy}px) rotate(${turn}deg) scale(.7)`,
          opacity: 0,
        },
        {
          transform: `translate(${from.x + dx}px, ${from.y + dy - 14}px) rotate(${turn}deg) scale(1.1)`,
          opacity: 1,
          offset: 0.18,
        },
        {
          transform: `translate(${(from.x + to.x) / 2 + dx * 2}px, ${(from.y + to.y) / 2 - lift + dy}px) rotate(${turn * -2}deg) scale(1.15)`,
          offset: 0.55,
        },
        {
          transform: `translate(${to.x + dx / 2}px, ${to.y + dy / 2}px) rotate(${turn / 3}deg) scale(.75)`,
          opacity: 1,
          offset: 0.94,
        },
        { transform: `translate(${to.x}px, ${to.y}px) scale(.6)`, opacity: 0 },
      ],
      {
        duration: FLY_MS,
        delay: i * 35,
        easing: "cubic-bezier(.4, .1, .5, 1)",
        fill: "both",
      },
    );
  }
  const label = (at: Point, text: string, cls: string, delay: number) => {
    const b = document.createElement("b");
    b.textContent = text;
    b.className = cls;
    b.style.left = `${Math.max(40, Math.min(innerWidth - 40, at.x))}px`;
    b.style.top = `${at.y}px`;
    layer.append(b);
    b.animate(
      [
        { opacity: 0, transform: "translate(-50%, 0) scale(.7)" },
        {
          opacity: 1,
          transform: "translate(-50%, -16px) scale(1.1)",
          offset: 0.2,
        },
        { opacity: 1, transform: "translate(-50%, -26px)", offset: 0.75 },
        { opacity: 0, transform: "translate(-50%, -40px)" },
      ],
      { duration: 1100, delay, fill: "both" },
    );
  };
  label(from, `−${n}`, "minus", 0);
  label(to, `+${n}`, "plus", FLY_MS * 0.7);
  setTimeout(() => layer.remove(), 1700);
}
