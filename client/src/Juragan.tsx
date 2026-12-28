import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import {
  ACTIONS,
  buildCost,
  CARD_MS,
  DRY,
  LANDMARK,
  levelName,
  PAY_MS,
  OPEN_TAKE,
  NEWS_EVERY,
  newsBuild,
  newsRent,
  newsText,
  JAIL,
  KILAT,
  kilatWorth,
  gateTo,
  liveTheme,
  TOUR_FEE,
  RAID,
  LOOT_GROW,
  BITE_FEE,
  MAX_LEVEL,
  rentOf,
  SIZE,
  stationRent,
  STEP,
  stepMs,
  THEMES,
  utilRent,
  type NewsFx,
  type Theme,
} from "../../server/src/juragan-data";
import {
  areaBuild,
  areaRent,
  PINJOL,
  taxOf,
  times,
} from "../../server/src/juragan-khas";
import { SCENE_MS } from "../../server/src/juragan-naga";
import type {
  GameEvent,
  JuraganView,
  RoomView,
} from "../../server/src/protocol";
import { Keliling, Loket, MiniGame } from "./Arkade";
import { Die } from "./Die";
import { flyCash, type Point } from "./fly";
import type { Act } from "./dungeon3d";
import type { JuraganFit, JuraganStage } from "./juragan3d";
import { CELLS, spot } from "./juraganspot";
import {
  KhasButtons,
  khasNow,
  khasRules,
  KpiButton,
  Marks,
  PinjolTerms,
  rentNow,
  TileNotes,
  tileMarks,
} from "./Khas";
import { Modal } from "./Modal";
import {
  AlertCard,
  CardGuide,
  ChanceCard,
  Defend,
  isFull,
  MyCard,
  NewsCard,
  newsOf,
  PickSite,
  Steps,
  SwapCard,
} from "./MonopolyCards";
import { DragonLine, Fight, Smith } from "./Naga";
import { act } from "./net";
import { ABOUT, isSpecial, SPECIAL } from "./petak";
import {
  calm,
  Frame,
  lastLine,
  nameIn,
  presence,
  sayLog,
  schedule,
  Timer,
  TopBar,
  useQueue,
  useViewport,
  wait,
} from "./parts";
import { RollButton } from "./RollButton";
import { play as sound } from "./sound";
import { Tip } from "./Tips";
import { TradeAnswer, TradeSheet, tradeText } from "./Trade";
import { piles } from "./uang";
import { useStage } from "./useStage";
import { dieOf, wornBy } from "./worn";
import "./juragan.css";

const priceOf = (theme: Theme, i: number) => {
  const t = theme.board[i];
  return "price" in t ? t.price : 0;
};
/** Listrik dan air: sewanya kelipatan jumlah dadu */
const rentText = (theme: Theme, own: JuraganView["own"][number]) =>
  theme.board[own.tile].t === "util" ? `${own.rent}x dadu` : String(own.rent);

/** Diisi papan 3D selama seluruh papan terlihat: tempat uang pemain itu di layar ("" = tengah papan) */
let onBoard: ((id: string) => Point | null) | null = null;
const centre = (e: Element | null | undefined): Point | null => {
  const r = e?.getBoundingClientRect();
  return r?.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null;
};
const purseAt = (id: string) =>
  onBoard?.(id) ??
  centre(
    id
      ? document.querySelector(`.jr-players [data-seat="${id}"] b`)
      : document.querySelector(".jr-stage, .camera, .jr-board"),
  );

/** Setelah semuanya selesai, tahan sebentar di pemain itu, baru kamera pindah */
const HOLD_MS = 700,
  GLIDE_MS = 1000;
/** Pilihan kamera di perangkat ini: seluruh papan, atau mengikuti pion yang jalan */
type Lens = "papan" | "ikut";
const cameraChoice = (() => {
  const KEY = "meja.kamera",
    subs = new Set<() => void>();
  let now: Lens = (() => {
    try {
      return localStorage.getItem(KEY) === "ikut" ? "ikut" : "papan";
    } catch {
      return "papan";
    }
  })();
  return {
    get: () => now,
    watch: (f: () => void) => {
      subs.add(f);
      return () => {
        subs.delete(f);
      };
    },
    set(x: Lens) {
      now = x;
      try {
        localStorage.setItem(KEY, x);
      } catch {
        /* mode privat */
      }
      subs.forEach((f) => f());
    },
  };
})();

/** Memutar event dadu, langkah, dan kartu satu per satu supaya enak diikuti. */
function usePlayback(view: RoomView, game: JuraganView) {
  const real = () => Object.fromEntries(game.players.map((p) => [p.id, p.pos]));
  const [pos, setPos] = useState<Record<string, number>>(real);
  // Uang baru berubah setelah pionnya sampai
  const purse = () =>
    Object.fromEntries(game.players.map((p) => [p.id, p.cash]));
  const [cash, setCash] = useState<Record<string, number>>(purse);
  const [rolling, setRolling] = useState(false);
  const [card, setCard] = useState<string | null>(null);
  /** Pemain yang aksinya sedang terlihat. Server sudah pindah giliran selagi pionnya di layar masih jalan. */
  const [who, setWho] = useState(game.turn);
  const shown = useRef(who);
  const turnTo = (id: string) => {
    shown.current = id;
    setWho(id);
  };
  /** Kartu yang sedang terbuka di tengah layar; close menutupnya lebih cepat */
  const close = useRef(() => {});
  const [reveal, setReveal] = useState<
    | { p: string; text: string; deck: number }
    | { news: number }
    | { title: string; note: string; good: boolean }
    | null
  >(null);
  /** Dungeon: adegan yang sedang diputar, nyawa naga yang sudah terlihat, dan pintu yang baru terbuka setelah pionnya sampai */
  const [scene, setScene] = useState<Act | null>(null),
    scenes = useRef(0);
  const [hp, setHp] = useState(game.live?.boss?.hp ?? 0);
  const [cells, setCells] = useState(game.live?.cells);
  const busy = useQueue(
    view,
    async (e: GameEvent) => {
      // Kamera yang mengikuti pion sampai dulu ke pemain ini, baru dadunya dilempar
      if ((e.t === "roll" || e.t === "move") && e.p !== shown.current) {
        turnTo(e.p);
        if (cameraChoice.get() === "ikut") await wait(GLIDE_MS);
      }
      if (e.t === "roll") {
        setCard(null);
        setRolling(true);
        await wait(550);
        setRolling(false);
        await wait(150);
      } else if (e.t === "card" || e.t === "news" || e.t === "alert") {
        setReveal(
          e.t === "news"
            ? { news: e.i }
            : e.t === "alert"
              ? { title: e.title, note: e.text, good: e.good }
              : { p: e.p, text: e.text, deck: e.deck },
        );
        await Promise.race([
          wait(CARD_MS),
          new Promise<void>((done) => {
            close.current = done;
          }),
        ]);
        setReveal(null);
        if (e.t === "card") setCard(e.text);
      } else if (e.t === "scene") {
        if (e.what === "pintu") {
          const now = game.live?.cells[e.tile];
          if (now) setCells((x) => ({ ...x, [e.tile]: now }));
          sound("card");
          await wait(700);
          return;
        }
        setScene({ ...e, id: ++scenes.current });
        if (e.what === "sembur") sound("roar");
        else if (e.what !== "serang") sound(e.good ? "coin" : "hit");
        if (e.what === "serang") {
          await wait(420);
          setHp(e.hp);
          sound(e.hp ? "hit" : "roar");
          await wait(SCENE_MS - 420);
        } else await wait(SCENE_MS);
      } else if (e.t === "pay") {
        flyCash(purseAt(e.p), purseAt(e.q), e.n);
        const add = (id: string, n: number) =>
          id && setCash((x) => ({ ...x, [id]: (x[id] ?? 0) + n }));
        add(e.p, -e.n);
        await wait(PAY_MS - 50);
        add(e.q, e.n);
      } else if (e.t === "move") {
        const beat = schedule();
        for (let k = 1; k <= Math.abs(e.steps); k++) {
          setPos((x) => ({
            ...x,
            [e.p]: (e.from + Math.sign(e.steps) * k + SIZE) % SIZE,
          }));
          sound("step");
          await beat(stepMs(e.steps));
        }
        if (!e.steps) await wait(300);
      }
    },
    () => {
      setPos(real());
      setRolling(false);
      setCash(purse());
      setReveal(null);
      setScene(null);
      setHp(game.live?.boss?.hp ?? 0);
      setCells(game.live?.cells);
    },
  );
  const flat = JSON.stringify(game.live?.cells);
  useEffect(() => {
    if (!busy) {
      setCells(game.live?.cells);
      setHp(game.live?.boss?.hp ?? 0);
    }
  }, [busy, flat, game.live?.boss?.hp]);
  useEffect(() => {
    if (busy || shown.current === game.turn) return;
    const t = setTimeout(() => turnTo(game.turn), HOLD_MS);
    return () => clearTimeout(t);
  }, [busy, game.turn]);
  return {
    scene,
    hp,
    cells,
    who,
    pos,
    cash,
    reveal,
    dismiss: () => close.current(),
    busy,
    rolling,
    card: card ?? (busy ? null : game.card),
  };
}

interface Shared {
  view: RoomView;
  game: JuraganView;
  theme: Theme;
  play: ReturnType<typeof usePlayback>;
  nameOf: (id: string) => string;
  seatNo: (id: string) => number;
  open: (i: number) => void;
  rules: () => void;
  /** Panduan kartu */ cards: () => void;
  pick: () => void;
  trade: () => void;
  /** Buka loket tiket, atau daftar tujuan keliling */ shop: () => void;
  /** Buka lagi layar melawan naga */ fight: () => void;
  travel: () => void;
}

export function Juragan({ view, game }: { view: RoomView; game: JuraganView }) {
  const { w, h } = useViewport();
  const portrait = h > w;
  const play = usePlayback(view, game);
  const [tile, setTile] = useState<number | null>(null);
  const [rules, setRules] = useState(false);
  const [cards, setCards] = useState(false);
  const [picking, setPicking] = useState(false);
  const [trading, setTrading] = useState(false);
  useEffect(() => {
    if (!game.canTrade) setTrading(false);
  }, [game.canTrade]);
  const owing = game.turn === view.you && !!game.debt && !game.winner;
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    if (!owing) setHidden(false);
  }, [owing]);
  const sites = game.turn === view.you ? (game.offer?.sites.length ?? 0) : 0;
  useEffect(() => {
    if (!sites) setPicking(false);
  }, [sites]);
  const [counter, setCounter] = useState(false);
  const [aside, setAside] = useState(false);
  const [smith, setSmith] = useState(false);
  const [going, setGoing] = useState(false);
  useEffect(() => {
    if (!game.canRoll) {
      setCounter(false);
      setGoing(false);
    }
  }, [game.canRoll]);
  const theme = {
    ...liveTheme(
      THEMES[game.theme],
      game.theme === "dungeon" ? play.cells : game.live?.cells,
    ),
    tax: taxOf(THEMES[game.theme], game.round),
  };
  const fighting =
    game.phase === "fight" && game.turn === view.you && !game.winner;
  useEffect(() => {
    if (!fighting) setAside(false);
  }, [fighting]);
  const mini =
    game.phase === "mini" && game.turn === view.you && !play.busy
      ? game.players.find((x) => x.id === view.you)!.pos
      : null;
  const p: Shared = {
    view,
    game,
    play,
    theme,
    shop: () => (game.theme === "dungeon" ? setSmith(true) : setCounter(true)),
    fight: () => setAside(false),
    travel: () => setGoing(true),
    nameOf: (id) =>
      id === view.you
        ? "Kamu"
        : (view.seats.find((s) => s.id === id)?.name ?? "Pemain"),
    seatNo: (id) => game.players.findIndex((x) => x.id === id),
    open: setTile,
    rules: () => setRules(true),
    cards: () => {
      setTile(null);
      setRules(false);
      setCards(true);
    },
    pick: () => (owing ? setHidden(false) : setPicking(true)),
    trade: () => setTrading(true),
  };
  return (
    <Frame portrait={portrait} short={h < 480} cardW={80} room="green">
      <div className="juragan">
        {portrait ? (
          <Portrait {...p} w={w} h={h} />
        ) : (
          <Landscape {...p} w={w} h={h} />
        )}
      </div>
      {tile !== null && (
        <TileSheet {...p} i={tile} close={() => setTile(null)} />
      )}
      {picking && sites > 0 && (
        <PickSite
          game={game}
          theme={p.theme}
          onClose={() => setPicking(false)}
        />
      )}
      {game.swap && !play.busy && <SwapCard game={game} />}
      {game.attack && !play.busy && (
        <Defend view={view} game={game} theme={p.theme} />
      )}
      {trading && game.canTrade && (
        <TradeSheet
          view={view}
          game={game}
          theme={p.theme}
          onClose={() => setTrading(false)}
        />
      )}
      {game.trade?.to === view.you && !play.busy && (
        <TradeAnswer view={view} game={game} theme={p.theme} />
      )}
      {fighting && !aside && !play.busy && (
        <Fight game={game} theme={p.theme} onClose={() => setAside(true)} />
      )}
      {smith && game.khas.naga?.shop && !play.busy && (
        <Smith game={game} you={view.you} onClose={() => setSmith(false)} />
      )}
      {mini !== null && theme.board[mini].t === "mini" && (
        <MiniGame
          key={`${game.round}-${mini}`}
          game={(theme.board[mini] as { game: number }).game}
          name={theme.tiles[mini]}
          staked={game.khas.staked}
          cash={game.players.find((x) => x.id === view.you)!.cash}
        />
      )}
      {counter && game.canRoll && game.live && (
        <Loket
          game={game}
          theme={p.theme}
          you={view.you}
          onClose={() => setCounter(false)}
        />
      )}
      {going && game.live?.tour && (
        <Keliling
          game={game}
          theme={p.theme}
          you={view.you}
          onClose={() => setGoing(false)}
        />
      )}
      {play.reveal && "title" in play.reveal && (
        <AlertCard
          key={play.reveal.title + play.reveal.note}
          title={play.reveal.title}
          text={play.reveal.note}
          good={play.reveal.good}
          theme={p.theme}
          onClose={play.dismiss}
        />
      )}
      {play.reveal && "news" in play.reveal && (
        <NewsCard i={play.reveal.news} theme={p.theme} onClose={play.dismiss} />
      )}
      {play.reveal && "p" in play.reveal && (
        <ChanceCard
          key={play.reveal.p + play.reveal.text}
          who={p.nameOf(play.reveal.p)}
          text={play.reveal.text}
          deck={play.reveal.deck}
          theme={p.theme}
          onClose={play.dismiss}
        />
      )}
      {cards && (
        <CardGuide theme={game.theme} only onClose={() => setCards(false)} />
      )}
      {rules && <Rules {...p} close={() => setRules(false)} />}
      {owing && !play.busy && !hidden && (
        <Debt {...p} close={() => setHidden(true)} />
      )}
    </Frame>
  );
}
type Sized = Shared & { w: number; h: number };

/** Papan 3D. Kalau petaknya terlalu kecil untuk dibaca, kamera mengikuti pion dan peta kecil menunjukkan sisanya. */
/** Kamera di layar ini: pilihan yang diingat, atau null selama pemain menggesernya sendiri */
function useLens() {
  const kept = useSyncExternalStore(cameraChoice.watch, cameraChoice.get);
  const [free, setFree] = useState(false);
  return {
    lens: kept,
    free,
    setFree,
    choose: (x: Lens) => {
      cameraChoice.set(x);
      setFree(false);
    },
  };
}
function LensButtons({ lens, free, choose }: ReturnType<typeof useLens>) {
  return (
    <div className="jr-lens" role="group" aria-label="Kamera">
      {(["papan", "ikut"] as const).map((x) => (
        <button
          key={x}
          type="button"
          aria-pressed={!free && lens === x}
          onClick={() => choose(x)}
        >
          {x === "papan" ? "Seluruh papan" : "Ikuti pion"}
        </button>
      ))}
    </div>
  );
}

function useSolid(p: Shared, portrait: boolean) {
  const { game, play, theme, view } = p;
  const camera = useLens(),
    { lens, free, setFree } = camera;
  const [fit, setFit] = useState<JuraganFit>({ cell: 100, x: 0, y: 0 });
  const [look, setLook] = useState<number | null>(null);
  useEffect(() => setLook(null), [play.who, play.busy]);
  const { canvas, stage, on, flat } = useStage<JuraganStage>(
    () =>
      Promise.all([
        import("./juragan3d"),
        document.fonts?.load("800 20px 'Bricolage Grotesque Variable'"),
      ]).then(
        ([m]) =>
          (el, giveUp) =>
            m.juragan3d(el, theme, calm(), setFit, () => setFree(true), giveUp),
      ),
    game.theme,
  );
  const close = portrait || fit.cell < 38 || free || lens === "ikut";
  const at = look ?? play.pos[play.who] ?? 0;
  const me = Math.max(0, p.seatNo(view.you));
  const scene = {
    theme,
    warn: game.live?.warn ?? [],
    hot: game.live?.hot ?? [],
    sick: game.live?.sick ?? [],
    treasure: game.live?.treasure?.tile ?? -1,
    marks: tileMarks(game, theme),
    own: game.own.map((o) => ({
      tile: o.tile,
      level: o.level,
      rent:
        theme.board[o.tile].t === "util"
          ? rentText(theme, o)
          : `sewa ${o.rent}`,
      color: p.seatNo(o.p),
      skin: wornBy(view, o.p, "rumah"),
      name: view.seats.find((q) => q.id === o.p)?.name ?? "",
    })),
    pot: game.pot,
    boss: game.live?.boss ? { hp: play.hp, max: game.live.boss.max } : null,
    act: play.scene,
    pawns: game.players.flatMap((x, color) =>
      x.out
        ? []
        : [
            {
              key: x.id,
              color,
              tile: play.pos[x.id] ?? x.pos,
              letter: (
                view.seats.find((q) => q.id === x.id)?.name[0] ?? "?"
              ).toUpperCase(),
              lit: x.id === play.who && !game.winner,
              skin: wornBy(view, x.id, "pion"),
            },
          ],
    ),
    dieSkin: dieOf(view),
    dice: (game.dice ?? [1, 1]) as [number, number],
    rolling: play.rolling,
    offer: play.busy ? null : (game.offer?.tile ?? null),
    money: [...game.players.slice(me), ...game.players.slice(0, me)].map(
      (x) => ({
        name: p.nameOf(x.id),
        cash: play.cash[x.id],
        color: p.seatNo(x.id),
        lit: x.id === play.who && !game.winner,
        out: x.out,
      }),
    ),
    look: at,
    want: lens === "ikut" ? (portrait ? 68 : 92) : 0,
    free,
  };
  useEffect(
    () => stage.current?.draw(scene),
    [JSON.stringify({ ...scene, theme: [theme.board, theme.tax] }), on],
  );
  const ids = [...game.players.slice(me), ...game.players.slice(0, me)]
    .map((x) => x.id)
    .join();
  useEffect(() => {
    onBoard = (id) =>
      stage.current?.purse(id ? ids.split(",").indexOf(id) : null) ?? null;
    return () => {
      onBoard = null;
    };
  }, [ids]);
  const node = flat ? null : (
    <div className="jr-stage">
      <canvas
        ref={canvas}
        tabIndex={0}
        role="application"
        aria-label={`Papan ${theme.name}. Petak ${theme.tiles[at]}. Panah kiri dan kanan untuk melihat petak lain, Enter untuk rinciannya`}
        onClick={(e) => {
          if (stage.current?.dragged()) return;
          const i = stage.current?.pick(e.clientX, e.clientY);
          if (i != null) p.open(i);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") p.open(at);
          else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault();
            setLook((at + (e.key === "ArrowRight" ? 1 : SIZE - 1)) % SIZE);
          }
        }}
      />
      {!close && (
        <div className="jr-center" style={{ left: fit.x, top: fit.y }}>
          <Middle {...p} solid />
        </div>
      )}
      <LensButtons {...camera} />
      {portrait && <PinchHint gone={free} />}
    </div>
  );
  // Tengah papan bisa di luar layar, jadi hasil dadunya juga ditulis di panel
  return { node, close, away: free || lens === "ikut" };
}

/** Laptop dan tablet: seluruh papan terlihat. Kalau petaknya jadi terlalu kecil, pakai kamera. */
/** Sekali saja per perangkat: papan ini bisa dicubit dan digeser */
function PinchHint({ gone }: { gone: boolean }) {
  const KEY = "meja.cubit";
  const [show, setShow] = useState(() => {
    try {
      return !localStorage.getItem(KEY);
    } catch {
      return false;
    }
  });
  useEffect(() => {
    if (!show) return;
    const end = () => {
      setShow(false);
      try {
        localStorage.setItem(KEY, "1");
      } catch {
        /* mode privat */
      }
    };
    if (gone) return end();
    const t = setTimeout(end, 9000);
    return () => clearTimeout(t);
  }, [show, gone]);
  return show ? (
    <p className="jr-pinch">Cubit untuk memperbesar, lalu geser</p>
  ) : null;
}

function Landscape(p: Sized) {
  const { node, close, away } = useSolid(p, false);
  const size = Math.min(p.h - 24, p.w * 0.62),
    cramped = size / CELLS < 60;
  return (
    <>
      {node ??
        (cramped ? (
          <FlatMap {...p} width={size} height={size} />
        ) : (
          <div className="jr-board">
            <Board {...p} cell={size / CELLS}>
              <Middle {...p} />
            </Board>
          </div>
        ))}
      <aside className="jr-panel">
        <TopBar view={p.view} />
        <Players {...p} />
        {(node ? close : cramped) ? (
          <Middle {...p} solid={!!node && !away} />
        ) : (
          <History view={p.view} />
        )}
        <Actions {...p} />
      </aside>
    </>
  );
}

/** HP tegak: papan jadi pusatnya, yang lain menempel tipis di atas dan bawah */
function Portrait(p: Sized) {
  const { node, away } = useSolid(p, true),
    { game, theme, rules } = p;
  return (
    <>
      <TopBar view={p.view} />
      <Players {...p} slim />
      <div className="jr-pills">
        <button onClick={rules}>
          {game.rounds
            ? game.round >= game.rounds
              ? "Putaran terakhir"
              : `Putaran ${game.round} dari ${game.rounds}`
            : `Putaran ${game.round}${game.heat > 1 ? `, sewa ${game.heat}x` : ""}`}
        </button>
        {game.news && !p.play.busy && (
          <button className="news" onClick={rules}>
            {theme.news[game.news.i].text}
            {newsShort(theme.news[game.news.i].fx, theme) &&
              `: ${newsShort(theme.news[game.news.i].fx, theme)}`}
          </button>
        )}
      </div>
      {node ?? <FlatMap {...p} width={p.w} height={0} />}
      <div className="jr-dock">
        <Middle {...p} solid={!!node && !away} brief />
        <Actions {...p} />
      </div>
    </>
  );
}

/** Papan datar untuk perangkat tanpa 3D: digeser seperti halaman biasa */
function FlatMap(p: Shared & { width: number; height: number }) {
  const { play, width, height } = p,
    camera = useLens(),
    { lens, free, setFree } = camera;
  const box = useRef<HTMLDivElement>(null);
  const [tall, setTall] = useState(height || width);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setTall(e.contentRect.height));
    ro.observe(box.current!);
    return () => ro.disconnect();
  }, []);
  const near = lens === "ikut",
    cell = near ? 68 : (Math.min(width, tall) - 12) / CELLS,
    [r, c] = spot(play.pos[play.who] ?? 0);
  useEffect(() => {
    const e = box.current!;
    if (near && !free)
      e.scrollTo({
        left: (c + 0.5) * cell + 6 - e.clientWidth / 2,
        top: (r + 0.5) * cell + 6 - e.clientHeight / 2,
        behavior: calm() ? "auto" : "smooth",
      });
  }, [near, free, r, c, tall]);
  return (
    <div
      className="flat-map"
      style={height ? { width, height, flex: "none" } : undefined}
    >
      <div
        ref={box}
        className="scroll"
        onPointerDown={() => near && setFree(true)}
        onWheel={() => near && setFree(true)}
      >
        <div className={cell < 48 ? "far" : ""}>
          <Board {...p} cell={cell} />
        </div>
      </div>
      <LensButtons {...camera} />
    </div>
  );
}

function Board({
  view,
  game,
  theme,
  play,
  seatNo,
  nameOf,
  open,
  cell,
  children,
}: Shared & { cell: number; children?: React.ReactNode }) {
  const marks = tileMarks(game, theme),
    crowned = (i: number) => marks.crown.find((x) => x.tile === i);
  const initial = (id: string) =>
    view.seats.find((s) => s.id === id)?.name[0].toUpperCase();
  return (
    <div className="board" style={{ "--cell": `${cell}px` } as CSSProperties}>
      {theme.board.map((t, i) => {
        const [r, c] = spot(i);
        const own = game.own.find((o) => o.tile === i);
        const price = priceOf(theme, i);
        return (
          <button
            key={i}
            className={`sq ${t.t}${t.t === "card" && t.deck ? " deck1" : ""}${own ? ` own p${seatNo(own.p)}` : ""}${t.t === "prop" ? ` g${t.group}` : ""}${game.live?.warn.includes(i) ? " warn" : ""}${game.live?.hot.includes(i) ? " hot" : ""}${game.live?.sick.includes(i) ? " sick" : ""}${game.live?.treasure?.tile === i ? " loot" : ""}${marks.down.includes(i) ? (marks.flood ? " flood" : " down") : ""}${marks.nest.includes(i) ? " nest" : ""}${marks.warm.includes(i) ? " warm" : ""}${marks.clinic.includes(i) ? " clinic" : ""}`}
            data-mark={theme.mark}
            style={{ gridRow: r + 1, gridColumn: c + 1 }}
            onClick={() => open(i)}
            aria-label={`${theme.tiles[i]}${own ? `, milik ${nameOf(own.p)}` : ""}`}
          >
            {t.t === "prop" && (
              <span className="band">
                {own &&
                  Array.from({ length: own.level }, (_, k) => <i key={k} />)}
              </span>
            )}
            <span className="nm">{theme.tiles[i]}</span>
            {isSpecial(t.t) && (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d={SPECIAL[t.t].path} />
              </svg>
            )}
            {crowned(i) && (
              <i
                className={`rec p${crowned(i)!.color}`}
                aria-label="Ada pemegang rekor"
              />
            )}
            {price > 0 && (
              <span className="pr">
                {own ? (
                  <>
                    <b>{view.seats.find((q) => q.id === own.p)?.name}</b>{" "}
                    {rentText(theme, own)}
                  </>
                ) : (
                  price
                )}
              </span>
            )}
            {t.t === "tax" && <span className="pr">bayar {theme.tax}</span>}
            {t.t === "free" && game.pot > 0 && (
              <span className="pr">kas {game.pot}</span>
            )}
          </button>
        );
      })}
      {children && <div className="inside">{children}</div>}
      {game.players.map((p, k) => {
        if (p.out) return null;
        const at = play.pos[p.id] ?? p.pos;
        const here = game.players.filter(
          (x) => !x.out && (play.pos[x.id] ?? x.pos) === at,
        );
        const n = here.indexOf(p);
        const [r, c] = spot(at);
        const off = [
          [0.22, 0.6],
          [0.52, 0.6],
          [0.22, 0.32],
          [0.52, 0.32],
          [0.37, 0.46],
          [0.67, 0.46],
        ][here.length === 1 ? 4 : n];
        return (
          <span
            key={p.id}
            className={`pawn p${k}${play.who === p.id ? " active" : ""}`}
            aria-hidden="true"
            style={{
              transform: `translate(calc(var(--cell) * ${c + off[0]}), calc(var(--cell) * ${r + off[1]}))`,
            }}
          >
            {initial(p.id)}
          </span>
        );
      })}
    </div>
  );
}

/** Apa untungnya tawaran ini, dalam satu kalimat */
function gain(game: JuraganView, theme: Theme) {
  const o = game.offer!,
    { tile, build } = o,
    t = theme.board[tile],
    own = game.own.find((x) => x.tile === tile),
    price = priceOf(theme, tile);
  if (o.sites.length) return "Pilih satu petakmu untuk naik satu tingkat";
  if (t.t === "shop") return "Pedang, zirah, dan enchant diskon 25%";
  if (t.t !== "prop") return "Makin banyak yang sejenis, makin mahal sewanya";
  const set = theme.board.flatMap((x, i) =>
      x.t === "prop" && x.group === t.group ? [i] : [],
    ),
    mine = set.filter(
      (i) => i === tile || game.own.find((x) => x.tile === i)?.p === game.turn,
    ),
    full = mine.length === theme.sizes[t.group];
  const level = own?.level ?? 0,
    next =
      rentNow(theme, game, rentOf(price, build || level, full), tile) *
      newsRent(theme, newsOf(game, theme), tile);
  return build
    ? `Jadi ${levelName(theme, build)}, sewa naik dari ${own!.rent} jadi ${next}`
    : `Sewanya ${next}${full ? ", satu warna lengkap" : `${level ? ", bangunannya ikut" : ""}. Punyamu jadi ${mine.length} dari ${theme.sizes[t.group]} warna ini`}`;
}

function Middle({
  view,
  game,
  play,
  theme,
  nameOf,
  rules,
  solid = false,
  brief = false,
}: Shared & { solid?: boolean; brief?: boolean }) {
  const mine = game.turn === view.you && !play.busy,
    o = game.offer,
    who = play.busy ? play.who : game.turn,
    turn = nameOf(who);
  const status = game.winner
    ? "Permainan selesai"
    : game.trade
      ? game.trade.to === view.you
        ? "Ada tawaran buat kamu"
        : `Menunggu jawaban ${nameOf(game.trade.to)}`
      : game.phase === "react"
        ? game.attack
          ? "Kamu diserang!"
          : "Menunggu jawaban lawan"
        : !mine
          ? who === view.you
            ? "Giliran kamu"
            : `Giliran ${turn}`
          : game.phase === "mini"
            ? "Ayo main!"
            : game.phase === "fight"
              ? "Lawan naganya!"
              : game.live?.tour
                ? "Lempar dadu, atau keliling"
                : game.debt
                  ? "Uangmu tidak cukup"
                  : game.rent
                    ? "Kena sewa"
                    : game.swap
                      ? "Pilih kartu"
                      : o
                        ? theme.board[o.tile].t === "shop"
                          ? "Mau belanja?"
                          : o.sites.length
                            ? `Pas di ${theme.tiles[0]}, bonus bangun!`
                            : o.build
                              ? "Petakmu sendiri, mau bangun?"
                              : o.from
                                ? "Mau ambil alih?"
                                : "Mau beli?"
                        : "Giliran kamu";
  const goal = game.live?.boss
    ? "tumbangkan naga atau jadi paling kaya"
    : "paling kaya menang";
  return (
    <div className={`middle${solid ? " only" : ""}`}>
      {!solid && (
        <div className="dice">
          {(game.dice ?? [1, 1]).map((d, i) => (
            <Die key={i} n={d} rolling={play.rolling} />
          ))}
        </div>
      )}
      <div className="say" aria-live="polite">
        <strong>{status}</strong>
        {game.trade && !play.busy ? (
          <span>{tradeText(view, game, theme)}</span>
        ) : mine && game.debt ? (
          <span>
            Tagihan {game.debt.n}, uangmu{" "}
            {game.players.find((x) => x.id === view.you)?.cash}
          </span>
        ) : mine && game.rent ? (
          <span>
            Sewa {game.rent.n} ke {nameOf(game.rent.to)}
          </span>
        ) : mine && o ? (
          <span>{gain(game, theme)}</span>
        ) : play.card ? (
          <span className="fate">{play.card}</span>
        ) : (
          <span>{play.busy ? "" : lastLine(view)}</span>
        )}
        <LiveLine
          game={game}
          view={view}
          theme={theme}
          nameOf={nameOf}
          hp={play.hp}
          bare={solid && !brief}
        />
        {!brief && (
          <button className="link jr-goal" onClick={rules}>
            {game.rounds
              ? game.round >= game.rounds
                ? `Putaran terakhir, ${goal}`
                : `Putaran ${game.round} dari ${game.rounds}, ${goal}`
              : `Putaran ${game.round}, main sampai lawan bangkrut${game.heat > 1 ? `. Sewa ${game.heat}x` : ""}`}
          </button>
        )}
        {!brief && game.news && !play.busy && (
          <button
            className="jr-news"
            onClick={rules}
            title={newsText(theme.news[game.news.i].fx, theme)}
          >
            <b>{theme.news[game.news.i].text}</b>{" "}
            {newsShort(theme.news[game.news.i].fx, theme)},{" "}
            {game.news.until > game.round
              ? "sampai putaran depan"
              : "putaran ini saja"}
          </button>
        )}
      </div>
    </div>
  );
}

/** Tiket di arcade, nyawa naga di dungeon, peringatan lava di gunung */
function LiveLine({
  game,
  view,
  theme,
  nameOf,
  hp,
  bare,
}: {
  game: JuraganView;
  view: RoomView;
  theme: Theme;
  nameOf: (id: string) => string;
  hp: number;
  bare: boolean;
}) {
  const live = game.live,
    now = khasNow(game, theme);
  if (!live)
    return now || game.khas.kpi ? (
      <span className="jr-live">
        {now && <b>{now}</b>}
        <KpiButton game={game} theme={theme} />
      </span>
    ) : null;
  const mine = live.tickets.find((x) => x.id === view.you)?.n;
  return (
    <span className="jr-live">
      {game.theme === "arcade" && mine !== undefined && <b>Tiketmu {mine}</b>}
      {live.boss && (
        <DragonLine
          game={game}
          theme={theme}
          you={view.you}
          nameOf={nameOf}
          hp={hp}
          bare={bare}
        />
      )}
      {live.treasure && (
        <b>
          Harta {live.treasure.n} di{" "}
          {game.live!.cells[live.treasure.tile]?.name ??
            THEMES[game.theme].tiles[live.treasure.tile]}
        </b>
      )}
      {game.theme === "zombie" && (
        <b>
          {live.bitten.includes(view.you)
            ? "Kamu tergigit!"
            : `${live.sick.length} lahan tertular`}
        </b>
      )}
      {live.warn.length > 0 && <b>Awas lava: petak berkedip</b>}
      {now && <b>{now}</b>}
    </span>
  );
}

/** Versi pendek newsText untuk ditempel di layar */
function newsShort(fx: NewsFx, theme: Theme) {
  if ("rent" in fx) {
    const all = newsText(fx, theme),
      many = all.split(", ").length;
    return many > 3
      ? fx.rent
        ? `sewa ${fx.rent}x di ${many} petak`
        : `gratis sewa di ${many} petak`
      : all[0].toLowerCase() + all.slice(1);
  }
  return "build" in fx
    ? "bangun setengah harga"
    : "salary" in fx
      ? `gaji ${fx.salary}x`
      : "";
}

function History({ view }: { view: RoomView }) {
  const lines = view.events
    .map(({ n, e }) => ({ n, text: sayLog(e, view) }))
    .filter((x) => x.text)
    .slice(-7);
  return (
    <ol className="log" aria-label="Langkah terakhir">
      {lines.map((x) => (
        <li key={x.n}>{x.text}</li>
      ))}
    </ol>
  );
}

const CROWN = (
  <svg
    className="crown"
    viewBox="0 0 24 18"
    width="18"
    height="14"
    role="img"
    aria-label="Paling kaya"
  >
    <path
      d="M2 16h20l1.500-13-6.500 5L12 0 7 8 .5 3z"
      fill="#e0a100"
      stroke="#7a5600"
    />
  </svg>
);
/** Yang paling kaya sekarang; null kalau masih seri */
const leader = (game: JuraganView) => {
  const [a, b] = game.players
    .filter((p) => !p.out)
    .sort((x, y) => y.worth - x.worth);
  return a && (!b || a.worth > b.worth) ? a.id : null;
};

/** Urutan kekayaan dan rinciannya */
function Standing({ view, game }: { view: RoomView; game: JuraganView }) {
  const rows = [...game.players].sort(
    (a, b) => Number(a.out) - Number(b.out) || b.worth - a.worth,
  );
  return (
    <table className="standing">
      <thead>
        <tr>
          <th>Pemain</th>
          <th>Uang</th>
          <th>Petak</th>
          <th>Bangunan</th>
          <th>Total</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((p) => (
          <tr
            key={p.id}
            className={p.id === (game.winner ?? leader(game)) ? "on" : ""}
          >
            <td>{nameIn(view, p.id)}</td>
            {p.out ? (
              <td colSpan={4}>bangkrut</td>
            ) : (
              <>
                <td>{p.cash}</td>
                <td>{p.land}</td>
                <td>{p.build}</td>
                <td>{p.worth}</td>
              </>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
function Rules({
  view,
  game,
  theme,
  cards,
  close,
}: Shared & { close: () => void }) {
  return (
    <Sheet label="Cara menang" close={close}>
      <h2>Cara menang</h2>
      {game.live?.boss && (
        <p>
          Yang memberi <b>pukulan terakhir ke naga</b> langsung menang, sekaya
          apa pun lawannya. Kalau naganya masih hidup:
        </p>
      )}
      {game.rounds ? (
        <p>
          Permainan berhenti setelah <b>{game.rounds} putaran</b>. Yang total
          kekayaannya paling besar menang. Kalau semua lawan bangkrut duluan,
          langsung menang.
          {game.rounds === KILAT.rounds && (
            <>
              {" "}
              Di mode Kilat semua mulai dengan kekayaan {kilatWorth(
                theme,
              )}: {KILAT.deal.length} petak acak, sisanya uang.
            </>
          )}
        </p>
      ) : (
        <p>
          Main sampai <b>semua lawan bangkrut</b>. Mulai putaran {DRY} gaji
          berhenti dan sewa jadi 2x, lalu naik lagi tiap {STEP} putaran.
        </p>
      )}
      <p>
        Total = uang + harga petak yang dimiliki + biaya bangunan. Jadi membeli
        petak tidak mengurangi totalmu.
      </p>
      <Standing view={view} game={game} />
      <ul className="tips">
        {game.live && (
          <li>
            <b>{theme.name}:</b> {theme.about}
            {game.theme === "arcade" &&
              " Tiket ditukar lewat tombol Loket di giliranmu. Tiap 3 putaran mesinnya pindah dan satu warna lagi ramai (sewa 2x)."}
            {game.theme === "gunung" &&
              " Tiap 2 putaran petak yang berkedip ditelan lava. Pemiliknya diganti setengah harga."}
            {game.theme === "bajak" &&
              ` Menyalip atau menyusul kapal lawan merampas ${RAID} darinya. Berhenti tepat di tanda X mengambil harta, yang bertambah ${LOOT_GROW} tiap putaran.`}
            {game.theme === "zombie" &&
              ` Lahan tertular tidak menagih sewa. Berhenti di sana membuatmu tergigit dan bayar ${BITE_FEE}, kecuali pemiliknya, yang malah membersihkannya. Selagi tergigit, lahan berikutnya yang kamu injak tertular. Lewat Pos Vaksin menyembuhkan.`}
            {game.theme === "orbit" &&
              " Petak, pemilik, dan bangunannya bergeser bersama. Pionmu diam di tempat."}
            {["arcade", "gunung"].includes(game.theme) &&
              ` Petak bergambar dua panah adalah jalan pintas, dan petak bergambar bola dunia membolehkanmu keliling (ongkos ${TOUR_FEE}).`}
          </li>
        )}
        {khasRules(theme) && (
          <li>
            <b>Khas {theme.name}:</b> {khasRules(theme)}
          </li>
        )}
        <li>
          Petak kosong bisa dibeli. Lawan yang berhenti di sana bayar sewa ke
          kamu.
        </li>
        <li>
          <b>Membangun:</b> setiap kali berhenti di lahanmu sendiri, kamu boleh
          naik satu tingkat di petak itu: tanah, 1 sampai 3 {theme.house}, lalu{" "}
          {theme.landmark}. Satu giliran cuma satu tingkat.
        </li>
        <li>
          Berhenti <b>pas</b> di {theme.tiles[0]}: boleh bangun satu tingkat di
          petakmu yang mana saja.
        </li>
        <li>
          Berhenti di {theme.tiles[JAIL]}: angka kembar hangus, giliran pindah.
          Kalau tertahan, bebas begitu dapat angka kembar atau setelah{" "}
          {theme.term} giliran.
        </li>
        <li>Punya semua petak satu warna: sewanya dobel.</li>
        <li>
          <b>Ambil alih:</b> habis bayar sewa, petaknya boleh langsung diambil
          dengan 1,5x sewa tadi, bangunannya ikut, dan mulai putaran kedua boleh
          langsung dibangun satu tingkat. Berlaku sampai {OPEN_TAKE}{" "}
          {theme.house}; 3 {theme.house} dan {theme.landmark} cuma bisa diambil
          dengan kartu.
        </li>
        <li>
          <b>Kartu aksi:</b> cuma didapat dari petak {theme.chance}, dan paling
          banyak menyimpan 1. Kartu lain di {theme.chance} langsung kena.{" "}
          <button className="link inline" onClick={cards}>
            Lihat semua kartu
          </button>
        </li>
        <li>
          <b>Uang tidak cukup:</b> jual petak (laku 0,8x sewanya), atau pinjam
          sekali seumur permainan: semua uangmu ke lawan dan kamu jadi 0. Kalau
          waktumu habis, otomatis pinjam; kalau pinjaman sudah dipakai, petakmu
          dijual otomatis. Kalau keduanya tidak bisa menutup, kamu bangkrut:
          petakmu hilang dan uangmu ke yang menagih.
        </li>
        <li>
          Lewat {theme.tiles[0]} dapat {theme.salary}.
        </li>
        <li>
          <b>Tukar petak:</b> sebelum lempar dadu, boleh menawar petak lawan
          dengan petakmu, uang, atau dua-duanya. Bangunannya ikut pindah. Paling
          banyak 2 tawaran tiap giliran, dan lawan punya 20 detik untuk
          menjawab.
        </li>
        <li>
          <b>Kabar papan:</b> tiap {NEWS_EVERY} putaran ada kejadian yang kena
          ke semua orang.
          {game.news && (
            <>
              {" "}
              Sekarang: <b>{theme.news[game.news.i].text}</b>.{" "}
              {newsText(theme.news[game.news.i].fx, theme)}.
            </>
          )}
        </li>
      </ul>
    </Sheet>
  );
}

/** Tumpukan uang kecil di daftar pemain, takarannya sama dengan yang di papan */
function Cash({ n }: { n: number }) {
  const all = piles(n);
  return (
    <svg
      className="cash"
      viewBox={`0 0 ${Math.max(1, all.length) * 13} 22`}
      height="18"
      aria-hidden="true"
    >
      {all.flatMap((count, k) =>
        Array.from({ length: count }, (_, j) => (
          <rect
            key={`${k}-${j}`}
            x={k * 13 + 0.5 + (j % 2) * 0.6}
            y={19 - j * 2}
            width="11"
            height="2.200"
            rx=".6"
            fill={j === count - 1 ? "#e3f6dd" : "#7cc08a"}
            stroke="#2f7d4a"
            strokeWidth=".5"
          />
        )),
      )}
    </svg>
  );
}

function Players({
  view,
  game,
  play,
  nameOf,
  rules,
  slim = false,
}: Shared & { slim?: boolean }) {
  const rich = leader(game);
  return (
    <ul
      className={`jr-players${slim ? " slim" : ""}`}
      onClick={slim ? rules : undefined}
    >
      {game.players.map((p, k) => {
        const s = view.seats.find((x) => x.id === p.id);
        const active =
          (play.busy ? play.who : game.turn) === p.id && !game.winner;
        return (
          <li
            key={p.id}
            className={`${active ? "active" : ""}${p.out ? " out" : ""}`}
            data-seat={p.id}
          >
            <i className={`dot p${k}`} />
            <span className="who">
              {nameOf(p.id)}
              {p.id === rich && CROWN}
              {p.boost && (
                <em className="boost" title="Sewanya sedang 2x">
                  {slim ? "2x" : "sewa 2x"}
                </em>
              )}
              {p.holding && (
                <i
                  className="held"
                  role="img"
                  aria-label="Menyimpan kartu aksi"
                />
              )}
              {!slim && <Marks game={game} id={p.id} />}
            </span>
            <b>
              {p.out ? (
                "bangkrut"
              ) : (
                <>
                  {!slim && <Cash n={play.cash[p.id]} />}
                  {play.cash[p.id]}
                </>
              )}
            </b>
            <small>
              {p.out ? (
                ""
              ) : slim && !p.jailed && !presence(s) ? (
                <Marks game={game} id={p.id} />
              ) : presence(s) ? (
                presence(s)
              ) : p.jailed ? (
                "tertahan"
              ) : (
                <>
                  <span className="lots">
                    {game.own.filter((o) => o.p === p.id).length} petak,{" "}
                  </span>
                  total {p.worth}
                </>
              )}
            </small>
            {active && game.turn === p.id && <Timer game={game} />}
          </li>
        );
      })}
    </ul>
  );
}

function Actions(p: Shared) {
  return (
    <div className="jr-side">
      <Tip view={p.view} game={p.game} theme={p.theme} busy={p.play.busy} />
      <MyCard view={p.view} game={p.game} theme={p.theme} busy={p.play.busy} />
      <div className="jr-btns">
        <Buttons {...p} />
      </div>
    </div>
  );
}
function Buttons({
  view,
  game,
  play,
  theme,
  nameOf,
  pick,
  trade,
  shop,
  fight,
  travel,
}: Shared) {
  const mine = game.turn === view.you && !game.winner,
    o = mine ? game.offer : null,
    card = game.hand ? ACTIONS[game.hand].name : "";
  if (mine && play.busy) return <div className="jr-actions" />;
  if (mine && game.debt)
    return (
      <div className="jr-actions one">
        <button className="btn danger hot" onClick={pick}>
          Bayar {game.debt.n}
        </button>
      </div>
    );
  if (mine && game.phase === "fight")
    return (
      <div className="jr-actions one">
        <button className="btn danger hot" onClick={fight}>
          Lawan naga
        </button>
      </div>
    );
  if (o && theme.board[o.tile].t === "shop")
    return (
      <div className="jr-actions">
        <button className="btn" onClick={() => act({ t: "skip" })}>
          Lewati
        </button>
        <button className="btn primary hot" onClick={shop}>
          Lihat barang
        </button>
      </div>
    );
  if (game.rent)
    return (
      <>
        {game.rent.card && game.rent.kasbon !== null && (
          <button className="btn usecard" onClick={() => act({ t: "card" })}>
            Pakai {card}
          </button>
        )}
        <div className="jr-actions even">
          <button
            className={`btn${game.rent.kasbon !== null ? " primary" : ""}`}
            onClick={() => act({ t: "pay" })}
          >
            Bayar {game.rent.n}
          </button>
          {game.rent.kasbon !== null ? (
            <button className="btn" onClick={() => act({ t: "kasbon" })}>
              Kasbon, nanti {game.rent.kasbon}
            </button>
          ) : (
            <button
              className="btn primary hot"
              onClick={() => act({ t: "card" })}
            >
              Pakai {card}
            </button>
          )}
        </div>
      </>
    );
  if (o?.sites.length)
    return (
      <div className="jr-actions">
        <button className="btn" onClick={() => act({ t: "skip" })}>
          Lewati
        </button>
        <button className="btn primary hot" onClick={pick}>
          Pilih petak
        </button>
      </div>
    );
  if (o)
    return (
      <>
        {o.build > 0 && (
          <Steps level={o.build - 1} next={o.build} theme={theme} />
        )}
        {o.card && (
          <button className="btn usecard" onClick={() => act({ t: "card" })}>
            Pakai kartu {card}
            {o.build
              ? `: langsung ${levelName(theme, o.build + 1)}`
              : ", tanpa bayar"}
          </button>
        )}
        <div className={`jr-actions${o.price === null ? " one" : ""}`}>
          <button className="btn" onClick={() => act({ t: "skip" })}>
            Lewati
          </button>
          {o.price !== null && (
            <button
              className="btn primary hot"
              onClick={() => act({ t: "buy" })}
            >
              {o.build
                ? `Bangun ${levelName(theme, o.build)}`
                : o.from
                  ? `Ambil alih dari ${nameOf(o.from)}`
                  : `Beli ${theme.tiles[o.tile]}`}
              {" ·\u00a0"}
              {o.price}
            </button>
          )}
        </div>
      </>
    );
  const counter =
    game.theme === "arcade" &&
    game.canRoll &&
    (game.live?.tickets.find((x) => x.id === view.you)?.n ?? 0) >= 3;
  return (
    <>
      {(counter || game.live?.tour) && (
        <div
          className={`jr-actions even${counter && game.live?.tour ? "" : " one"}`}
        >
          {counter && (
            <button className="btn" onClick={shop}>
              Loket tiket
            </button>
          )}
          {game.live?.tour && (
            <button className="btn primary" onClick={travel}>
              Keliling · {TOUR_FEE}
            </button>
          )}
        </div>
      )}
      <KhasButtons game={game} theme={theme} nameOf={nameOf} you={view.you} />
      <div className={`jr-actions${game.canTrade ? "" : " one"}`}>
        {game.canTrade && (
          <button className="btn" onClick={trade}>
            Tukar
          </button>
        )}
        <RollButton ready={game.canRoll} turn={view.events.at(-1)?.n ?? 0}>
          {game.trade
            ? "Menunggu jawaban"
            : mine || game.winner
              ? "Lempar dadu"
              : `Tunggu ${nameOf(game.turn)}`}
        </RollButton>
      </div>
    </>
  );
}

function Sheet({
  label,
  close,
  children,
}: {
  label: string;
  close: () => void;
  children: React.ReactNode;
}) {
  return (
    <Modal label={label} onClose={close} className="info">
      {children}
      <button className="btn" onClick={close}>
        Tutup
      </button>
    </Modal>
  );
}

/** Tagihan lebih besar dari uang di tangan: jual petak, atau pinjam sekali seumur permainan */
function Debt({
  view,
  game,
  theme,
  nameOf,
  close,
}: Shared & { close: () => void }) {
  const d = game.debt!,
    cash = game.players.find((x) => x.id === view.you)?.cash ?? 0,
    short = d.n - cash;
  return (
    <Sheet label="Uangmu tidak cukup" close={close}>
      <h2>Uangmu tidak cukup</h2>
      <p>
        Tagihan <b>{d.n}</b>
        {d.to ? ` ke ${nameOf(d.to)}` : ""}, uangmu <b>{cash}</b>. Kurang{" "}
        <b>{short}</b>.
      </p>
      {d.loan && (
        <div className="loan">
          <p>
            <b>Pinjam</b> cuma bisa sekali. Semua uangmu
            {d.to ? ` diberikan ke ${nameOf(d.to)}` : " dibayarkan"}, sisa
            tagihannya lunas, dan uangmu jadi 0.
          </p>
          <button className="btn danger" onClick={() => act({ t: "loan" })}>
            Pinjam (1x)
          </button>
        </div>
      )}
      {game.khas.borrow && (
        <div className="loan">
          <PinjolTerms theme={theme} />
          <button className="btn" onClick={() => act({ t: "pinjol" })}>
            Pinjol, dapat {PINJOL.get}
          </button>
        </div>
      )}
      {d.sell.length > 0 && (
        <p>
          <b>Jual petak</b> beserta bangunannya, laku 0,8x sewanya:
        </p>
      )}
      {d.auto && (
        <div className="loan">
          <p>
            <b>Otomatis:</b>{" "}
            {d.auto.tiles.map((i) => theme.tiles[i]).join(", ")}. Dapat{" "}
            {d.auto.total}, sisa uangmu {cash + d.auto.total - d.n}.
          </p>
          <button
            className="btn primary"
            onClick={() => act({ t: "sellauto" })}
          >
            Jual otomatis {d.auto.total}
          </button>
        </div>
      )}
      <ul className="builds sell">
        {[...d.sell]
          .sort((a, b) => a.price - b.price)
          .map(({ tile, price }) => {
            const own = game.own.find((o) => o.tile === tile),
              t = theme.board[tile];
            return (
              <li key={tile}>
                <span
                  className={`jr-tag${t.t === "prop" ? ` g${t.group}` : ""}`}
                >
                  {theme.tiles[tile]}
                  {own?.level ? (
                    <small> {levelName(theme, own.level)}</small>
                  ) : (
                    ""
                  )}
                </span>
                <button
                  className={`btn${price >= short ? " primary" : ""}`}
                  onClick={() => act({ t: "sell", tile })}
                >
                  Jual {price}
                </button>
              </li>
            );
          })}
      </ul>
    </Sheet>
  );
}

function TileSheet({
  view,
  game,
  theme,
  nameOf,
  cards,
  i,
  close,
}: Shared & { i: number; close: () => void }) {
  const t = theme.board[i],
    own = game.own.find((o) => o.tile === i),
    price = priceOf(theme, i);
  const about = {
    start:
      "Lewat sini dapat gaji. Berhenti pas di sini: boleh bangun satu tingkat di petakmu yang mana saja.",
    jail: `Berhenti di sini: angka kembar hangus. Kalau cuma lewat, aman. Kalau tertahan: bebas begitu dapat angka kembar, atau setelah ${theme.term} giliran.`,
    free: `Ambil semua uang kas: ${game.pot}.`,
    gotojail: `Langsung ke ${theme.tiles[JAIL]}.`,
    card: "Ambil satu kartu.",
    tax: `Bayar ${theme.tax} ke kas.`,
    prop: "",
    station: "",
    util: "Sewanya kelipatan jumlah dadu yang keluar.",
    ...ABOUT,
  }[t.t];
  const full = isFull(theme, game, i),
    fx = newsOf(game, theme),
    news = newsRent(theme, fx, i),
    lively = game.live?.hot.includes(i) ? 2 : 1,
    hot = news * lively,
    cost = (level: number) =>
      times(
        buildCost(price, level) * newsBuild(fx),
        areaBuild(game.theme, game.round),
      ),
    show = (v: number) =>
      (t.t === "util"
        ? (Math.round(areaRent(game.theme, theme.board, game.round, i) * 10) /
            10) *
          v *
          game.heat
        : rentNow(theme, game, v, i)) * hot;
  const rows: [string, number][] =
    t.t === "prop"
      ? Array.from({ length: MAX_LEVEL + 1 }, (_, k): [string, number] => [
          k ? levelName(theme, k) : "Lahan kosong",
          rentOf(price, k, full),
        ])
      : t.t === "station"
        ? theme.board
            .filter((x) => x.t === "station")
            .map((_, k): [string, number] => [
              `Punya ${k + 1}`,
              stationRent(k + 1),
            ])
        : t.t === "util"
          ? [1, 2].map((n): [string, number] => [`Punya ${n}`, utilRent(n)])
          : [];
  return (
    <Sheet label={theme.tiles[i]} close={close}>
      <h2 className={t.t === "prop" ? `jr-tag g${t.group}` : ""}>
        {theme.tiles[i]}
      </h2>
      {about && <p>{about}</p>}
      {t.t === "card" && (
        <button className="btn primary" onClick={cards}>
          Lihat semua kartu dan efeknya
        </button>
      )}
      {price > 0 && (
        <p>
          Harga {price}.{" "}
          {own ? `Milik ${nameOf(own.p)}.` : "Belum ada pemilik."}
        </p>
      )}
      {own && t.t === "prop" && <Steps level={own.level} theme={theme} />}
      {news !== 1 && (
        <p>
          <b>{theme.news[game.news!.i].text}:</b>{" "}
          {news ? `sewanya sedang ${news}x` : "sedang gratis sewa"}.
        </p>
      )}
      {lively > 1 && (
        <p>
          <b>Lagi ramai:</b> sewanya 2x.
        </p>
      )}
      {game.live?.warn.includes(i) && (
        <p>
          <b>Awas lava!</b> Petak ini akan ditelan di kejadian berikutnya.
        </p>
      )}
      {game.live?.sick.includes(i) && (
        <p>
          <b>Tertular wabah:</b> tidak ada sewa sampai pemiliknya singgah.
        </p>
      )}
      {game.live?.treasure?.tile === i && (
        <p>
          <b>Harta karun {game.live.treasure.n}</b> dikubur di sini.
        </p>
      )}
      <TileNotes game={game} theme={theme} nameOf={nameOf} i={i} />
      {t.t === "gate" && (
        <p>
          Tujuan: <b>{theme.tiles[gateTo(theme.board, i)]}</b>.
        </p>
      )}
      {game.live?.tour &&
        game.players.find((x) => x.id === view.you)?.pos !== i && (
          <button
            className="btn primary"
            onClick={() => {
              act({ t: "tour", tile: i });
              close();
            }}
          >
            Pergi ke sini · {TOUR_FEE}
          </button>
        )}
      {rows.length > 0 && (
        <table>
          <tbody>
            {rows.map(([n, v]) => (
              <tr
                key={n}
                className={
                  own &&
                  (t.t === "prop"
                    ? n ===
                      (own.level ? levelName(theme, own.level) : "Lahan kosong")
                    : own.rent === show(v))
                    ? "on"
                    : ""
                }
              >
                <td>{n}</td>
                <td>
                  {Math.round(show(v) * 10) / 10}
                  {t.t === "util" ? "x dadu" : ""}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {t.t === "prop" && (
        <p className="muted">
          {full
            ? "Satu warna sudah lengkap, jadi sewanya dobel. "
            : "Kalau satu warna lengkap, semua sewa ini dobel. "}
          Tiap pemiliknya berhenti di sini boleh naik satu tingkat: {cost(1)}{" "}
          per {theme.house}, {cost(LANDMARK)} untuk {theme.landmark}.
        </p>
      )}
    </Sheet>
  );
}
