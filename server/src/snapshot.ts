// Isi satu ronde jadi teks, dan sebaliknya, supaya meja bisa pindah ke server yang baru.
// Game tidak perlu tahu apa-apa soal ini: seluruh objeknya disalin apa adanya, termasuk Map, Set, dan class.
import { Position } from "./catur-rules.js";
import type { Game, Rng } from "./game.js";
import { CLASSES, GAMES, hasMode } from "./games.js";
import { Recap } from "./recap.js";
import type { GameId } from "./protocol.js";
import { Pace } from "./talk.js";

export interface Round {
  game: Game;
  recap: Recap | null;
}

/** Class yang boleh ada di dalam ronde. Yang belum terdaftar membuat encode() gagal, dan tesnya ikut gagal */
const KNOWN = new Map<string, Function>(
  ([...CLASSES, Recap, Pace, Position] as Function[]).map((c) => [c.name, c]),
);
const ARRAYS: Record<string, { from(xs: number[]): object }> = {
  Int8Array,
  Uint8Array,
  Int16Array,
  Uint16Array,
  Int32Array,
  Uint32Array,
  Float32Array,
  Float64Array,
};
const SPECIAL: Record<string, unknown> = {
  undefined,
  NaN,
  Infinity,
  "-Infinity": -Infinity,
  "-0": -0,
};

/** Nilai biasa ditulis langsung; [n] = isi nomor n di daftar; { $: nama } = nilai khusus */
type Cell = string | number | boolean | null | [number] | { $: string };
type Node =
  | ["o", string, ...Cell[]]
  | ["a" | "s" | "m", ...Cell[]]
  | ["t", string, number[]];

/** Objek yang sama tetap satu objek setelah dibaca lagi, jadi rujukan silang di dalam game tidak rusak */
export function encode(root: unknown, rng: Rng): string {
  const nodes: Node[] = [],
    at = new Map<object, number>();
  const cell = (v: unknown): Cell => {
    if (v === null || typeof v === "string" || typeof v === "boolean") return v;
    if (typeof v === "number")
      return Number.isFinite(v) && !Object.is(v, -0)
        ? v
        : { $: Object.is(v, -0) ? "-0" : `${v}` };
    if (v === undefined) return { $: "undefined" };
    if (v === rng) return { $: "rng" };
    if (v === Date.now) return { $: "now" };
    if (typeof v !== "object")
      throw new Error(
        `Tidak bisa disimpan: ${typeof v} ${String(v).slice(0, 80)}`,
      );
    const old = at.get(v);
    if (old !== undefined) return [old];
    const i = nodes.length;
    at.set(v, i);
    nodes.push(["a"]); // tempatnya dipesan dulu, supaya rujukan melingkar menemukannya
    if (Array.isArray(v)) nodes[i] = ["a", ...Array.from(v, cell)];
    else if (v instanceof Set) nodes[i] = ["s", ...[...v].map(cell)];
    else if (v instanceof Map) nodes[i] = ["m", ...[...v].flat().map(cell)];
    else if (ArrayBuffer.isView(v))
      nodes[i] = ["t", v.constructor.name, Array.from(v as Uint8Array)];
    else {
      const proto = Object.getPrototypeOf(v),
        name =
          proto === Object.prototype || proto === null
            ? ""
            : proto.constructor.name;
      if (name && KNOWN.get(name)?.prototype !== proto)
        throw new Error(`Class ${name} belum terdaftar di snapshot.ts`);
      nodes[i] = [
        "o",
        name,
        ...Object.entries(v).flatMap(([k, x]) => [k, cell(x)]),
      ];
    }
    return [i];
  };
  return JSON.stringify({ root: cell(root), nodes });
}

export function decode<T>(text: string, rng: Rng): T {
  const { root, nodes } = JSON.parse(text) as { root: Cell; nodes: Node[] };
  // Dua langkah: semua wadahnya dibuat dulu, baru diisi, supaya rujukan melingkar tersambung lagi
  const made = nodes.map((n): any => {
    if (n[0] === "a") return [];
    if (n[0] === "s") return new Set();
    if (n[0] === "m") return new Map();
    if (n[0] === "t") return ARRAYS[n[1] as string].from(n[2] as number[]);
    if (!n[1]) return {};
    const c = KNOWN.get(n[1] as string);
    if (!c) throw new Error(`Class ${n[1]} sudah tidak ada`);
    return Object.create(c.prototype);
  });
  const value = (c: Cell): unknown => {
    if (c === null || typeof c !== "object") return c;
    if (Array.isArray(c)) return made[c[0]];
    return c.$ === "rng" ? rng : c.$ === "now" ? Date.now : SPECIAL[c.$];
  };
  nodes.forEach((n, i) => {
    const to = made[i];
    if (n[0] === "a") for (const c of n.slice(1) as Cell[]) to.push(value(c));
    else if (n[0] === "s")
      for (const c of n.slice(1) as Cell[]) to.add(value(c));
    else if (n[0] === "m")
      for (let k = 1; k < n.length; k += 2)
        to.set(value(n[k] as Cell), value(n[k + 1] as Cell));
    // defineProperty: kunci seperti "__proto__" tetap jadi isi biasa
    else if (n[0] === "o")
      for (let k = 2; k < n.length; k += 2)
        Object.defineProperty(to, n[k] as string, {
          value: value(n[k + 1] as Cell),
          writable: true,
          enumerable: true,
          configurable: true,
        });
  });
  // Ronde dari versi lama: game yang bentuknya berubah melengkapi dirinya sendiri
  for (const g of made) if (typeof g.mend === "function") g.mend();
  return value(root) as T;
}

const kind = (v: unknown) =>
  Array.isArray(v)
    ? "array"
    : typeof v === "object"
      ? (Object.getPrototypeOf(v)?.constructor?.name ?? "Object")
      : typeof v;
const loose = (v: unknown) => v === null || v === undefined;
/** Bagian yang ada di ronde baru tapi tidak ada (atau beda jenis) di ronde simpanan; "" kalau cocok */
function missing(
  fresh: any,
  saved: any,
  players: number,
  deep = 2,
  path = "",
): string {
  for (const k of Object.keys(fresh)) {
    const a = fresh[k],
      b = saved[k],
      at = `${path}.${k}`;
    if (!(k in saved)) return at;
    if (loose(a) || loose(b)) continue;
    if (kind(a) !== kind(b) && typeof a === "object") return at;
    if (typeof a !== "object" || !deep) continue;
    if (Array.isArray(a)) {
      // Daftar pemain: isinya selalu sama bentuknya
      if (k !== "players") continue;
      if (a.length !== players || b.length !== players) return at;
      const bad = missing(a[0], b[0], players, 0, `${at}[0]`);
      if (bad) return bad;
    } else if (k === "s") {
      const bad = missing(a, b, players, deep - 1, at);
      if (bad) return bad;
    }
  }
  return "";
}

/** Ronde tersimpan dianggap basi kalau aturan gamenya sudah tidak cocok. Alasannya dikembalikan; "" = aman dilanjutkan */
export function stale(
  text: string,
  gameId: GameId,
  mode: string,
  ids: string[],
  rng: Rng,
  rev: number,
): string {
  const entry = GAMES[gameId];
  if (rev !== (entry.rev ?? 0)) return "aturan gamenya berubah";
  if (mode && !hasMode(gameId, mode)) return `mode ${mode} sudah tidak ada`;
  try {
    // Salinan terpisah yang boleh dirusak: dilihat dari semua kursi, lalu dimainkan beberapa langkah
    const { game: g, recap } = decode<Round>(text, rng);
    const bad = missing(entry.create(ids, mode, 0, rng), g, ids.length);
    if (bad) return `bentuk isinya berubah di ${bad}`;
    g.crew?.(ids, []);
    const look = () => {
      for (const id of ids) {
        g.seat(id);
        JSON.stringify(g.view(id));
      }
    };
    look();
    if (g.winner) recap?.view();
    const end = Date.now() + 100;
    for (let i = 0; i < 12 && !g.winner && Date.now() < end; i++) {
      const id = g.actors[0];
      recap?.add(id ? g.bot(id) : g.step!());
      look();
    }
    return "";
  } catch (e) {
    return `gagal dicoba: ${e instanceof Error ? e.message : e}`;
  }
}
