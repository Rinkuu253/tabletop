// Panduan untuk game yang tombolnya tidak dipasang di layarnya sendiri: lobby dan TopBar mengambilnya dari sini.
import type { ComponentType } from "react";
import type { GameId } from "../../server/src/protocol";
import type { GuideProps } from "./LainKartuGuides";
import { part } from "./part";
import "./lain.css";

export const LAIN_GUIDES: Partial<Record<GameId, ComponentType<GuideProps>>> = {
  satu: part(() => import("./LainKartuGuides").then((m) => m.UnoGuide)),
  capsa: part(() => import("./LainKartuGuides").then((m) => m.CapsaGuide)),
  blackjack: part(() =>
    import("./LainKartuGuides").then((m) => m.BlackjackGuide),
  ),
  gaple: part(() => import("./LainKartuGuides").then((m) => m.GapleGuide)),
  qiuqiu: part(() => import("./DominoGuides").then((m) => m.QiuqiuGuide)),
  ceme: part(() => import("./DominoGuides").then((m) => m.CemeGuide)),
  remi: part(() => import("./LainKartuGuides").then((m) => m.RemiGuide)),
  cangkul: part(() => import("./LainKartuGuides").then((m) => m.CangkulGuide)),
  sevens: part(() => import("./SevensGuide").then((m) => m.SevensGuide)),
  poker: part(() => import("./LainKartuGuides").then((m) => m.PokerGuide)),
  ludo: part(() => import("./LainPapanGuides").then((m) => m.LudoGuide)),
  juragan: part(() => import("./LainPapanGuides").then((m) => m.MonopolyGuide)),
  ular: part(() => import("./LainPapanGuides").then((m) => m.UlarGuide)),
  congklak: part(() =>
    import("./LainPapanGuides").then((m) => m.CongklakGuide),
  ),
  xox: part(() => import("./LainPapanGuides").then((m) => m.XoxGuide)),
  pool: part(() => import("./LainPapanGuides").then((m) => m.PoolGuide)),
  bola: part(() => import("./LainPapanGuides").then((m) => m.BolaGuide)),
  gundu: part(() => import("./LainPapanGuides").then((m) => m.GunduGuide)),
  golf: part(() => import("./SasaranGuides").then((m) => m.GolfGuide)),
  boling: part(() => import("./SasaranGuides").then((m) => m.BolingGuide)),
};
