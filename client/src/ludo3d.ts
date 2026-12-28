// Papan ludo 3D: papan kayu, pion berdiri yang melompat dari petak ke petak, dan dadu yang benar-benar berguling.
import {
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { canvasTexture, kit, loop, paper } from "./kit3d";
import { die3d, troop } from "./pieces3d";
import type { Fits } from "./useStage";

export interface LudoScene {
  /** x dan y = titik tengah petak di papan 15x15 */
  pawns: {
    key: string;
    color: number;
    x: number;
    y: number;
    can: boolean;
    small: boolean;
    skin?: string;
  }[];
  die: number;
  rolling: boolean;
  /** Kosmetik dadu yang melempar */
  dieSkin: string | null;
}
export interface LudoStage extends Fits {
  draw(s: LudoScene): void;
  /** Pion yang boleh jalan di dekat titik itu */ pick(
    x: number,
    y: number,
  ): string | null;
}

/** `paint` menggambar papan 15x15 satuan; dipanggil sekali */
export function ludo3d(
  canvas: HTMLCanvasElement,
  paint: (g: CanvasRenderingContext2D) => void,
  calm: boolean,
  giveUp: () => void,
): LudoStage {
  let last: LudoScene | null = null;
  const k = kit(
      canvas,
      12,
      () => {
        if (last) self.draw(last);
      },
      giveUp,
    ),
    { own, world } = k;
  const board = new Group();
  board.position.set(-7.5, 0, -7.5);
  world.add(board);

  const [c, g] = paper(1500, 1500);
  g.scale(100, 100);
  paint(g);
  const wood = own(
    new MeshStandardMaterial({ color: "#7a4a22", roughness: 0.45 }),
  );
  const slab = new Mesh(
    own(new RoundedBoxGeometry(16.4, 0.9, 16.4, 4, 0.22)),
    wood,
  );
  slab.position.y = -0.47;
  slab.castShadow = slab.receiveShadow = true;
  world.add(slab);
  const top = new Mesh(
    own(new PlaneGeometry(15, 15)),
    own(
      new MeshStandardMaterial({ map: own(canvasTexture(c)), roughness: 0.55 }),
    ),
  );
  top.rotation.x = -Math.PI / 2;
  top.receiveShadow = true;
  world.add(top);

  const pawns = troop(own, board, calm ? 0 : 130, () => run.wake()),
    die = die3d(own);
  world.add(die.g);
  const frame = (now: number) => {
    const walking = pawns.frame(now),
      tossing = die.frame(now);
    k.render();
    return walking || tossing;
  };
  const run = loop("ludo", frame);
  const self: LudoStage = {
    resize(width, height, portrait) {
      const e = 8.2;
      k.fit(
        [-e, e].flatMap((x) =>
          [-e, e].flatMap((z) =>
            [-0.9, z < 0 ? 0.9 : 0].map((y) => new Vector3(x, y, z)),
          ),
        ),
        portrait ? 1.02 : 0.92,
        width,
        height,
      );
      frame(performance.now());
      run.wake();
    },
    pick(x, y) {
      const p = k.pick(x, y, 0.4, board);
      if (!p || !last) return null;
      const near = last.pawns
        .filter((q) => q.can)
        .map((q) => ({ q, d: Math.hypot(q.x - p.x, q.y - p.z) }))
        .sort((a, b) => a.d - b.d)[0];
      return near && near.d < 1.1 ? near.q.key : null;
    },
    draw(s) {
      const now = performance.now();
      pawns.put(
        s.pawns.map((q) => ({
          key: q.key,
          color: q.color,
          x: q.x,
          z: q.y,
          size: q.small ? 0.8 : 1.05,
          lit: q.can,
          skin: q.skin,
        })),
        now,
      );
      die.dress(s.dieSkin);
      die.show(s.die, s.rolling, now);
      last = s;
      run.wake();
    },
    dispose() {
      run.stop();
      k.dispose();
    },
  };
  return self;
}
