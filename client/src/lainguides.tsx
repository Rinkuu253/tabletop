// Panduan untuk game yang tombolnya tidak dipasang di layarnya sendiri: lobby dan TopBar mengambilnya dari sini.
import type { ComponentType } from "react";
import type { GameId } from "../../server/src/protocol";
import {
  BlackjackGuide,
  CangkulGuide,
  CapsaGuide,
  GapleGuide,
  PokerGuide,
  RemiGuide,
  UnoGuide,
  type GuideProps,
} from "./LainKartuGuides";
import {
  BolaGuide,
  CongklakGuide,
  GunduGuide,
  LudoGuide,
  MonopolyGuide,
  PoolGuide,
  UlarGuide,
  XoxGuide,
} from "./LainPapanGuides";
import { BolingGuide, GolfGuide } from "./SasaranGuides";
import { PetasanGuide } from "./PetasanGuide";
import "./lain.css";

export const LAIN_GUIDES: Partial<Record<GameId, ComponentType<GuideProps>>> = {
  satu: UnoGuide,
  capsa: CapsaGuide,
  blackjack: BlackjackGuide,
  gaple: GapleGuide,
  remi: RemiGuide,
  cangkul: CangkulGuide,
  poker: PokerGuide,
  ludo: LudoGuide,
  juragan: MonopolyGuide,
  ular: UlarGuide,
  congklak: CongklakGuide,
  xox: XoxGuide,
  pool: PoolGuide,
  bola: BolaGuide,
  gundu: GunduGuide,
  golf: GolfGuide,
  boling: BolingGuide,
  petasan: PetasanGuide,
};
