// Werewolf: moderatornya engine ini. Malam semua orang memilih bersamaan (warga menebak saja), supaya
// siapa yang sedang memegang HP tidak membocorkan perannya. Peran orang lain hanya keluar lewat view().
import type { BotLevel, Levels } from "./bots.js";
import { need, say, type Game, type Rng, shuffle } from "./game.js";
import type { GameEvent, WerewolfView } from "./protocol.js";
import { cleanLine, Pace } from "./talk.js";
import { deckOf, ROLES, type Role } from "./werewolf-data.js";

type Phase = WerewolfView["phase"];
type Line = WerewolfView["lines"][number];
interface Player {
  id: string;
  role: Role;
  alive: boolean;
  seen: Map<string, boolean>;
  hunch: number;
  hunches: number;
  onWolf: number;
  ballots: number;
  hated: number;
}

/** Sesudah ini permainan dihentikan; serigala yang masih hidup dianggap menang */
const LAST_DAY = 20;
const CLOCK: Partial<Record<Phase, number>> = {
  role: 25_000,
  night: 40_000,
  hunt: 20_000,
  vote: 30_000,
};
const PAUSE: Partial<Record<Phase, number>> = {
  talk: 1000,
  dawn: 5500,
  shot: 4500,
  verdict: 7000,
};

const ACCUSE = [
  "Perasaanku nggak enak soal {q}.",
  "{q} kok diem-diem aja dari tadi?",
  "Aku curiga sama {q}.",
  "{q}, semalam kamu ke mana?",
  "Jangan-jangan {q}?",
  "Gelagat {q} aneh deh.",
  "Kalau aku sih {q}.",
  "{q} dari kemarin mencurigakan.",
];
const DENY = [
  "Lah kok aku? Aku warga!",
  "Fitnah itu, sumpah.",
  "Salah orang, beneran.",
  "Kalau aku diusir, kalian yang rugi.",
];

/** Seberapa sering bot menuduh cuma karena perasaan, dan seberapa kuat dia memegang bukti (catatan suara, pengakuan) */
const WITS: Record<BotLevel, { hunch: number; proof: number }> = {
  pemula: { hunch: 9, proof: 0.4 },
  mudah: { hunch: 9, proof: 0.4 },
  sedang: { hunch: 1.6, proof: 1 },
  sulit: { hunch: 0.5, proof: 1.5 },
};

export class Werewolf implements Game {
  seq = 0;
  winner: "warga" | "serigala" | null = null;
  phase: Phase = "role";
  day = 1;
  players: Player[];
  readonly deck: Role[];
  /** Pilihan di fase ini; "" = lewat */
  private picks = new Map<string, string>();
  private points = new Map<string, string>();
  private ready = new Set<string>();
  private claims: { by: string; to: string; wolf: boolean; day: number }[] = [];
  private lastGuard = "";
  private curse = true;
  private fallen: string[] = [];
  private ballot: { by: string; to: string }[] = [];
  /** Pemburu yang baru gugur dan belum menembak */
  private hunter = "";
  /** Fase setelah kabar gugur selesai */
  private then: "talk" | "night" = "talk";
  private left = 0;
  private lines: Line[] = [];
  private lineNo = 0;
  private story: WerewolfView["story"] = [];
  private bots: string[] = [];
  private away: string[] = [];
  /** Detik ke berapa (sisa waktu) tiap bot bicara */
  private cues = new Map<string, number>();
  /** Yang pernah memilih mengusir warga, atau serigala */
  private record = new Map<string, number>();
  private pace = new Pace();
  private readonly talkSeconds: number;

  constructor(
    ids: string[],
    mode: string,
    private rng: Rng,
  ) {
    need(ids.length >= 6 && ids.length <= 12, "Werewolf untuk 6-12 pemain");
    const [set, minutes] = mode.split("-");
    this.talkSeconds = (Number(minutes) || 2) * 60;
    this.deck = deckOf(ids.length, set);
    const roles = shuffle([...this.deck], rng);
    this.players = ids.map((id, i) => ({
      id,
      role: roles[i],
      alive: true,
      seen: new Map(),
      hunch: 0,
      hunches: 0,
      onWolf: 0,
      ballots: 0,
      hated: 0,
    }));
  }

  // ---------- kontrak room ----------
  /** Hanya pemburu yang gilirannya terbuka; selain itu semua bergerak bersamaan */
  get turn() {
    return this.phase === "hunt" && !this.winner ? this.hunter : "";
  }
  get actors() {
    if (this.winner) return [];
    if (this.phase === "role")
      return this.players.filter((p) => !this.ready.has(p.id)).map((p) => p.id);
    if (this.phase === "hunt") return [this.hunter];
    if (this.phase === "night" || this.phase === "vote")
      return this.living.filter((p) => !this.picks.has(p.id)).map((p) => p.id);
    return [];
  }
  get winners() {
    return this.winner
      ? this.players
          .filter(
            (p) => (p.role === "serigala") === (this.winner === "serigala"),
          )
          .map((p) => p.id)
      : [];
  }
  get clockMs() {
    return this.phase === "talk"
      ? this.left * 1000
      : (CLOCK[this.phase] ?? PAUSE[this.phase]!);
  }
  get pauseMs() {
    return PAUSE[this.phase] ?? 1000;
  }
  private levels: Levels = {};
  crew(bots: string[], away: string[], levels: Levels = {}) {
    this.bots = bots;
    this.away = away;
    this.levels = levels;
  }
  private level(id: string): BotLevel {
    return this.levels[id] ?? "sedang";
  }
  seat(id: string) {
    const p = this.get(id);
    // Skor ikut terkirim ke semua orang, jadi kosong sampai permainan selesai
    return {
      cards: 0,
      called: false,
      score:
        this.winner && p
          ? `${ROLES[p.role].name}, ${p.alive ? "selamat" : "gugur"}`
          : "",
    };
  }

  // ---------- bantuan ----------
  private get living() {
    return this.players.filter((p) => p.alive);
  }
  private get wolves() {
    return this.living.filter((p) => p.role === "serigala");
  }
  private get(id: string) {
    return this.players.find((p) => p.id === id);
  }
  private any<T>(xs: T[]): T {
    return xs[Math.floor(this.rng() * xs.length)];
  }
  private write(room: Line["room"], p: string, text: string, q = "") {
    this.lines.push({ n: ++this.lineNo, p, text, room, ...(q ? { q } : {}) });
    this.lines = this.lines.slice(-240);
  }
  private tell(text: string, p = "", q = "") {
    this.story.push({
      day: this.day,
      night: this.phase === "night",
      text,
      p,
      q,
    });
  }
  /** Kabar moderator: masuk obrolan, dan jadi event untuk suara dan teriakan */
  private announce(text: string, q = ""): GameEvent {
    this.write("all", "", text, q);
    return say(text.replace("{q}", "{p}"), q);
  }
  private enter(phase: Phase) {
    this.phase = phase;
    this.seq++;
    this.picks.clear();
    this.ready.clear();
  }
  private targets(p: Player): string[] {
    if (this.winner) return [];
    if (this.phase === "hunt")
      return p.id === this.hunter ? this.living.map((x) => x.id) : [];
    if (!p.alive) return [];
    const rest = this.living.filter((x) => x !== p);
    if (this.phase === "vote" || this.phase === "talk")
      return rest.map((x) => x.id);
    if (this.phase !== "night") return [];
    if (p.role === "serigala")
      return rest.filter((x) => x.role !== "serigala").map((x) => x.id);
    if (p.role === "penjaga")
      return this.living
        .filter((x) => x.id !== this.lastGuard)
        .map((x) => x.id);
    if (p.role === "penerawang") {
      const fresh = rest.filter((x) => !p.seen.has(x.id));
      return (fresh.length ? fresh : rest).map((x) => x.id);
    }
    return rest.map((x) => x.id);
  }
  private room(p: Player): Line["room"] | null {
    if (this.winner) return "all";
    if (!p.alive) return "ghost";
    if (this.phase === "night")
      return p.role === "serigala" && this.wolves.length > 1 ? "wolf" : null;
    return "all";
  }

  // ---------- langkah pemain ----------
  act(id: string, m: any): GameEvent[] {
    const p = this.get(id);
    need(p, "Kamu tidak ikut ronde ini");
    if (m?.t === "say") {
      const room = this.room(p),
        text = cleanLine(m.text, 140);
      need(room, "Malam hari, semua tidur. Ngobrolnya besok pagi.");
      if (!text) return [];
      need(this.pace.ok(id), "Pelan-pelan ngetiknya");
      this.write(room, id, text);
      return [];
    }
    need(!this.winner, "Permainan sudah selesai");
    if (m?.t === "ready") {
      if (this.phase === "role") {
        this.ready.add(id);
        return this.actors.length ? [] : this.nightfall();
      }
      need(this.phase === "talk" && p.alive, "Belum waktunya");
      if (this.ready.has(id)) this.ready.delete(id);
      else this.ready.add(id);
      return this.hurry() ? this.poll() : [];
    }
    const to = typeof m?.id === "string" ? m.id : "";
    if (m?.t === "point") {
      need(this.phase === "talk" && p.alive, "Belum waktunya menunjuk");
      if (this.points.get(id) === to) {
        this.points.delete(id);
        return [];
      }
      need(this.targets(p).includes(to), "Orang itu tidak bisa ditunjuk");
      this.points.set(id, to);
      return [];
    }
    if (m?.t === "claim") {
      need(this.phase === "talk" && p.alive, "Belum waktunya mengaku");
      need(this.targets(p).includes(to), "Orang itu tidak bisa dipilih");
      need(
        !this.claims.some((c) => c.by === id && c.day === this.day),
        "Cukup sekali sehari",
      );
      return this.claim(id, to, !!m.wolf);
    }
    need(m?.t === "pick", "Pesan tidak dikenal");
    need(
      this.phase === "night" || this.phase === "vote" || this.phase === "hunt",
      "Belum waktunya memilih",
    );
    need(p.alive || this.phase === "hunt", "Kamu sudah gugur");
    const free =
      this.phase === "vote" ||
      this.phase === "hunt" ||
      (this.phase === "night" && p.role === "dukun");
    need(to ? this.targets(p).includes(to) : free, "Pilih salah satu pemain");
    if (this.phase === "hunt") {
      need(id === this.hunter, "Cuma pemburu yang memilih");
      return this.shoot(to);
    }
    return this.put(id, to);
  }
  private put(id: string, to: string) {
    this.picks.set(id, to);
    if (this.actors.length) return [];
    return this.phase === "night" ? this.sunrise() : this.count();
  }
  /** Semua orang yang masih hidup dan ada di mejanya sudah mau lanjut */
  private hurry() {
    const people = this.living.filter(
      (p) => !this.bots.includes(p.id) && !this.away.includes(p.id),
    );
    return people.length > 0 && people.every((p) => this.ready.has(p.id));
  }
  private claim(by: string, to: string, wolf: boolean) {
    this.claims.push({ by, to, wolf, day: this.day });
    this.points.set(by, wolf ? to : (this.points.get(by) ?? ""));
    if (!this.points.get(by)) this.points.delete(by);
    this.write(
      "all",
      by,
      wolf
        ? "Aku penerawang. {q} itu SERIGALA!"
        : "Aku penerawang. {q} bukan serigala.",
      to,
    );
    return [say("{p} mengaku penerawang", by)];
  }

  // ---------- jalannya hari ----------
  private nightfall(): GameEvent[] {
    this.enter("night");
    this.points.clear();
    this.ballot = [];
    this.fallen = [];
    return [
      this.announce(
        this.day === 1
          ? "Malam pertama. Semua warga tidur, serigala mulai berkeliaran."
          : `Malam ke-${this.day}. Kunci pintu rapat-rapat.`,
      ),
    ];
  }
  private sunrise(): GameEvent[] {
    const by = (role: Role) => this.living.find((p) => p.role === role);
    const guard = by("penjaga"),
      seer = by("penerawang"),
      witch = by("dukun");
    const kept = guard ? (this.picks.get(guard.id) ?? "") : "";
    this.lastGuard = kept;
    if (kept) this.tell("{p} menjaga {q}", guard!.id, kept);
    const look = seer ? (this.picks.get(seer.id) ?? "") : "";
    if (look) {
      seer!.seen.set(look, this.get(look)!.role === "serigala");
      this.tell(
        `{p} menerawang {q}: ${seer!.seen.get(look) ? "serigala" : "bukan serigala"}`,
        seer!.id,
        look,
      );
    }
    for (const p of this.living)
      if (this.picks.get(p.id) && ["warga", "pemburu"].includes(p.role)) {
        p.hunches++;
        if (this.get(this.picks.get(p.id)!)!.role === "serigala") p.hunch++;
      }

    // Suara serigala terbanyak; kalau seri, pilihan orang didahulukan daripada pilihan bot
    const votes = new Map<string, number>();
    for (const w of this.wolves) {
      const t = this.picks.get(w.id);
      if (t)
        votes.set(
          t,
          (votes.get(t) ?? 0) + (this.bots.includes(w.id) ? 1 : 1.1),
        );
    }
    const top = Math.max(0, ...votes.values()),
      prey = top
        ? this.any([...votes].filter(([, n]) => n === top).map(([t]) => t))
        : "";
    const dead: string[] = [];
    if (prey && prey === kept)
      this.tell("Serigala menyerang {p}, tapi ada yang menjaga", prey);
    else if (prey) {
      dead.push(prey);
      this.tell("Serigala memangsa {p}", prey);
    }
    const cursed = witch && this.curse ? (this.picks.get(witch.id) ?? "") : "";
    if (cursed) {
      this.curse = false;
      this.tell("{p} menyantet {q}", witch!.id, cursed);
      if (!dead.includes(cursed)) dead.push(cursed);
    }

    this.enter("dawn");
    this.then = "talk";
    if (!dead.length) {
      this.fallen = [];
      return [this.announce("Pagi yang tenang. Tidak ada korban semalam.")];
    }
    return this.fall(dead, "{q} tidak bangun pagi ini");
  }
  private fall(dead: string[], text: string): GameEvent[] {
    this.fallen = dead;
    return dead.map((id) => {
      const p = this.get(id)!;
      p.alive = false;
      if (p.role === "pemburu") this.hunter = id;
      return this.announce(`${text}. Dia ${ROLES[p.role].name}.`, id);
    });
  }
  private shoot(to: string): GameEvent[] {
    const by = this.hunter;
    this.hunter = "";
    this.enter("shot");
    if (!to) {
      this.fallen = [];
      return [
        this.announce("{q} menurunkan busurnya dan pergi dengan tenang.", by),
      ];
    }
    this.tell("{p} membawa {q} ikut pergi", by, to);
    return this.fall([to], "Panah terakhir pemburu mengenai {q}");
  }
  private poll(): GameEvent[] {
    this.enter("vote");
    return [this.announce("Waktunya memilih. Siapa yang diusir dari kampung?")];
  }
  private count(): GameEvent[] {
    this.ballot = this.living.map((p) => ({
      by: p.id,
      to: this.picks.get(p.id) ?? "",
    }));
    const n = new Map<string, number>();
    for (const { to } of this.ballot) n.set(to, (n.get(to) ?? 0) + 1);
    const top = Math.max(...n.values()),
      first = [...n].filter(([, x]) => x === top);
    const out = first.length === 1 ? first[0][0] : "";
    for (const { by, to } of this.ballot) {
      if (!to) continue;
      const p = this.get(by)!,
        hit = this.get(to)!.role === "serigala";
      p.ballots++;
      if (hit) p.onWolf++;
      this.get(to)!.hated++;
    }
    this.enter("verdict");
    this.then = "night";
    if (!out) {
      this.fallen = [];
      this.tell("Tidak ada yang diusir");
      return [
        this.announce(
          first.length > 1
            ? "Suaranya imbang. Tidak ada yang diusir hari ini."
            : "Kebanyakan memilih lewat. Tidak ada yang diusir hari ini.",
        ),
      ];
    }
    const wolf = this.get(out)!.role === "serigala";
    // Bahan bot untuk hari berikutnya: siapa yang ikut mengusir siapa
    for (const { by, to } of this.ballot)
      if (to === out)
        this.record.set(by, (this.record.get(by) ?? 0) + (wolf ? -1.2 : 0.5));
    this.tell(
      `Warga mengusir {p}, seorang ${ROLES[this.get(out)!.role].name}`,
      out,
    );
    return this.fall([out], "{q} diusir dari kampung");
  }
  private over(): GameEvent[] | null {
    const bad = this.wolves.length,
      good = this.living.length - bad;
    if (bad && good > bad && this.day < LAST_DAY) return null;
    this.winner = bad ? "serigala" : "warga";
    this.write(
      "all",
      "",
      bad
        ? "Serigala menguasai kampung."
        : "Semua serigala sudah pergi. Kampung aman.",
    );
    return this.winners.map((p) => ({ t: "win" as const, p }));
  }
  step(): GameEvent[] {
    if (this.phase === "talk") return this.tick();
    if (this.hunter) {
      this.enter("hunt");
      return [
        this.announce(
          "{q} seorang pemburu. Dia boleh membawa satu orang.",
          this.hunter,
        ),
      ];
    }
    const end = this.over();
    if (end) {
      this.seq++;
      return end;
    }
    if (this.then === "night") {
      this.day++;
      return this.nightfall();
    }
    this.enter("talk");
    this.left = this.talkSeconds;
    this.cues.clear();
    // Bot bicara di sepertiga pertama, supaya orang sempat menanggapi
    for (const p of this.living)
      if (this.bots.includes(p.id))
        this.cues.set(
          p.id,
          this.left - 3 - Math.floor(this.rng() * Math.min(30, this.left / 3)),
        );
    return [
      this.announce(
        `Siang hari ke-${this.day}. Ada ${this.wolves.length === 1 ? "serigala" : "beberapa serigala"} di antara kalian. Siapa?`,
      ),
    ];
  }
  private tick(): GameEvent[] {
    this.seq++;
    this.left--;
    const people = this.living.some(
      (p) => !this.bots.includes(p.id) && !this.away.includes(p.id),
    );
    // Tinggal bot yang hidup: yang sudah gugur tidak perlu menonton obrolan kosong
    if (!people && this.left > 8) this.left = 8;
    const out: GameEvent[] = [];
    for (const [id, at] of [...this.cues])
      if (this.left <= at) {
        this.cues.delete(id);
        out.push(...this.chatter(id));
        if (people) break;
      }
    return this.left <= 0 || (people && this.hurry())
      ? [...out, ...this.poll()]
      : out;
  }

  // ---------- bot ----------
  /** Makin besar makin dicurigai bot `me`. Hanya memakai yang boleh dia tahu. */
  private doubt(me: Player, x: Player): number {
    if (me.role === "penerawang" && me.seen.has(x.id))
      return me.seen.get(x.id) ? 20 : -20;
    const { hunch, proof } = WITS[this.level(me.id)];
    let n = this.rng() * hunch + (this.record.get(x.id) ?? 0) * proof;
    const honest = this.claims.filter((c) => {
      const t = this.get(c.to)!;
      return t.alive || (t.role === "serigala") === c.wolf;
    });
    for (const c of this.claims)
      if (c.by === x.id && !honest.includes(c)) n += 6;
    const voices = new Set(honest.map((c) => c.by)).size;
    // Yang mengaku penerawang padahal si bot sendiri penerawangnya pasti bohong
    if (me.role === "penerawang" && this.claims.some((c) => c.by === x.id))
      n += 8;
    for (const c of honest)
      if (c.to === x.id && c.by !== me.id)
        n += ((c.wolf ? 4 : -2) * proof) / Math.max(1, voices);
    for (const [by, to] of this.points)
      if (by !== me.id) {
        if (to === x.id) n += 0.45;
        if (to === me.id && by === x.id) n += 0.5;
      }
    return n;
  }
  private suspect(
    me: Player,
    from = this.living.filter((p) => p !== me),
  ): Player {
    // Serigala tingkat Sulit ikut arus: menunjuk warga yang memang sudah dicurigai orang lain
    if (me.role === "serigala" && this.level(me.id) === "sulit") {
      const heat = (p: Player) =>
        [...this.points].filter(([by, to]) => by !== me.id && to === p.id)
          .length +
        this.claims.filter((c) => c.to === p.id && c.wolf).length * 2 +
        this.rng() * 0.5;
      const prey = from
        .filter((p) => p.role !== "serigala")
        .map((p) => ({
          p,
          n:
            heat(p) +
            (this.claims.some(
              (c) => c.by === p.id && this.get(c.to)?.role === "serigala",
            )
              ? 1.5
              : 0),
        }));
      if (prey.length) return prey.reduce((a, b) => (b.n > a.n ? b : a)).p;
    }
    const pool =
      me.role === "serigala" ? from.filter((p) => p.role !== "serigala") : from;
    return (pool.length ? pool : from)
      .map((p) => ({ p, n: this.doubt(me, p) }))
      .reduce((a, b) => (b.n > a.n ? b : a)).p;
  }
  /** Mangsa yang paling berbahaya bagi serigala: yang suaranya sering mengenai serigala dan tidak dicurigai siapa pun */
  private threat(all: Player[]): Player {
    return all
      .map((p) => ({
        p,
        n:
          this.ballot.filter(
            (b) => b.by === p.id && this.get(b.to)?.role === "serigala",
          ).length *
            2 -
          (this.record.get(p.id) ?? 0) +
          this.rng(),
      }))
      .reduce((a, b) => (b.n > a.n ? b : a)).p;
  }
  private chatter(id: string): GameEvent[] {
    const me = this.get(id)!;
    if (me.role === "penerawang") {
      const wolf = [...me.seen].find(([t, bad]) => bad && this.get(t)!.alive);
      if (wolf && !(this.level(id) === "mudah" && this.rng() < 0.6))
        return this.claim(id, wolf[0], true);
    }
    // Serigala tingkat Mudah suka mengaku-ngaku, dan ketahuan bohong begitu yang dituduhnya terbukti warga
    if (
      me.role === "serigala" &&
      this.level(id) === "mudah" &&
      !this.claims.some((c) => c.by === id) &&
      this.rng() < 0.5
    )
      return this.claim(
        id,
        this.any(this.living.filter((p) => p.role !== "serigala")).id,
        true,
      );
    const accuser = this.claims.find(
      (c) => c.day === this.day && c.to === id && c.wolf,
    );
    if (
      accuser &&
      me.role === "serigala" &&
      this.rng() < 0.4 &&
      this.get(accuser.by)!.alive
    )
      return this.claim(id, accuser.by, true);
    const q = this.suspect(me);
    this.points.set(id, q.id);
    if (
      accuser ||
      ([...this.points.values()].filter((t) => t === id).length > 1 &&
        this.rng() < 0.6)
    )
      this.write("all", id, this.any(DENY));
    else this.write("all", id, this.any(ACCUSE), q.id);
    return [];
  }
  bot(id: string, level: BotLevel = "sedang"): GameEvent[] {
    const me = this.get(id)!,
      sure = level === "sulit" ? 1 : level === "mudah" ? 0.15 : 0;
    if (this.phase === "role") return this.act(id, { t: "ready" });
    if (this.phase === "vote") return this.put(id, this.suspect(me).id);
    if (this.phase === "hunt") return this.shoot(this.suspect(me).id);
    const all = this.targets(me).map((t) => this.get(t)!);
    const claimant = all.find((p) =>
      this.claims.some(
        (c) => c.by === p.id && (me.role === "serigala" || c.wolf),
      ),
    );
    switch (me.role) {
      case "serigala": {
        const mates = this.wolves.filter(
          (w) => !this.bots.includes(w.id) && w !== me,
        );
        // Menunggu serigala yang dimainkan orang, lalu ikut pilihannya
        if (mates.some((w) => !this.picks.has(w.id))) return [];
        const led = [...mates, ...this.wolves]
          .map((w) => this.picks.get(w.id))
          .find(Boolean);
        return this.put(
          id,
          led ??
            (claimant && this.rng() < (sure || 0.7)
              ? claimant
              : level === "sulit"
                ? this.threat(all)
                : this.any(all)
            ).id,
        );
      }
      case "penjaga":
        return this.put(
          id,
          (claimant && this.rng() < (sure || 0.8) ? claimant : this.any(all))
            .id,
        );
      case "dukun": {
        const q = this.suspect(me);
        return this.put(
          id,
          !this.curse || (this.day > 1 && this.doubt(me, q) > 3) ? q.id : "",
        );
      }
      default:
        return this.put(id, this.suspect(me, all).id);
    }
  }
  timeout(id: string): GameEvent[] {
    if (this.phase === "role") return this.act(id, { t: "ready" });
    return this.phase === "hunt" ? this.shoot("") : this.put(id, "");
  }

  recap(ids: string[]) {
    const v = (f: (p: Player) => number | null) =>
      ids.map((id) => f(this.get(id)!));
    return {
      rows: [
        {
          label: "Suara kena serigala",
          v: v((p) => (p.role === "serigala" ? null : p.onWolf)),
        },
        {
          label: "Tebakan malam yang benar",
          v: v((p) => (p.hunches ? p.hunch : null)),
        },
        { label: "Dapat suara diusir", v: v((p) => p.hated) },
      ],
      facts: [
        { label: "Lama permainan", text: `${this.day} malam`, p: "", q: "" },
      ],
    };
  }
  view(id: string): Omit<WerewolfView, "remainingMs" | "totalMs"> {
    const me = this.get(id)!,
      over = !!this.winner,
      wolf = me.role === "serigala";
    const knows = (p: Player) =>
      over || p === me || !p.alive || (wolf && p.role === "serigala");
    const room = this.room(me),
      voters = this.phase === "role" ? this.players.length : this.living.length;
    return {
      kind: "werewolf",
      turn: this.turn,
      winner: this.winner,
      winners: this.winners,
      phase: this.phase,
      day: this.day,
      role: me.role,
      deck: this.deck,
      players: this.players.map((p) => ({
        id: p.id,
        alive: p.alive,
        role: knows(p) ? p.role : null,
        point: this.phase === "talk" ? (this.points.get(p.id) ?? null) : null,
        // Siapa yang sudah memilih di malam hari tetap rahasia
        ready:
          this.phase === "vote"
            ? this.picks.has(p.id)
            : this.phase !== "night" && this.ready.has(p.id),
      })),
      targets: this.targets(me),
      pick: this.picks.get(id) ?? null,
      pack:
        wolf && this.phase === "night"
          ? this.wolves
              .filter((w) => this.picks.get(w.id))
              .map((w) => ({ by: w.id, to: this.picks.get(w.id)! }))
          : [],
      done: this.phase === "role" ? this.ready.size : this.picks.size,
      total: voters,
      seen: [...me.seen].map(([x, bad]) => ({ id: x, wolf: bad })),
      curse: me.role === "dukun" && this.curse,
      fallen: this.fallen,
      ballot: this.phase === "verdict" ? this.ballot : [],
      room,
      lines: this.lines
        .filter(
          (l) =>
            over ||
            l.room === "all" ||
            (l.room === "wolf" && wolf) ||
            (l.room === "ghost" && !me.alive),
        )
        .slice(-60),
      claimed: this.claims.some((c) => c.by === id && c.day === this.day),
      story: over ? this.story : [],
    };
  }
}
