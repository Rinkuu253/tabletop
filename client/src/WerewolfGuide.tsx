// Panduan Werewolf. Perannya diambil dari server/src/werewolf-data.ts supaya tidak pernah beda dengan aturannya.
import {
  deckOf,
  ROLES,
  WOLVES,
  type Role,
} from "../../server/src/werewolf-data";
import {
  Book,
  Box,
  Goal,
  Ic,
  Pick,
  Story,
  Tips,
  type Chapter,
} from "./panduan";
import { RoleArt } from "./wolfart";
import "./werewolf.css";

const chapters = (deck: Role[]): Chapter[] => [
  {
    id: "dasar",
    name: "Dasar",
    line: "Ada serigala di kampung",
    art: <Ic n="moon" />,
    body: (
      <>
        <Box title="Pilih pihak" tint="sea">
          <Pick
            label="Pihak"
            items={[
              {
                name: "Warga",
                art: <RoleArt role="warga" />,
                say: (
                  <>
                    Menang kalau <b>semua serigala</b> sudah pergi.
                  </>
                ),
              },
              {
                name: "Serigala",
                art: <RoleArt role="serigala" />,
                say: (
                  <>
                    Menang kalau jumlahnya <b>sudah sama</b> dengan sisa warga.
                  </>
                ),
              },
            ]}
          />
        </Box>
        <Box title="Coba jalani satu hari" tint="sun">
          <Story
            steps={[
              {
                art: <Ic n="moon" />,
                say: (
                  <>
                    <b>Malam.</b> Semua memilih satu nama di HP masing-masing.
                    Serigala memilih mangsa, peran khusus pakai kekuatannya.
                  </>
                ),
                tap: "Ayam berkokok",
              },
              {
                art: <Ic n="sun" />,
                say: (
                  <>
                    <b>Pagi.</b> Moderator mengumumkan siapa yang gugur, beserta
                    perannya.
                  </>
                ),
                tap: "Mulai ribut",
              },
              {
                art: <Ic n="chat" />,
                say: (
                  <>
                    <b>Siang.</b> Ngobrol, menuduh, membela diri. Sudah yakin?
                    Tekan Langsung memilih.
                  </>
                ),
                tap: "Pungut suara",
              },
              {
                art: <Ic n="people" />,
                say: (
                  <>
                    <b>Suara terbanyak diusir</b> dan perannya dibuka. Imbang:
                    tidak ada yang pergi.
                  </>
                ),
                sound: "bad",
              },
            ]}
          />
        </Box>
        <Tips
          items={[
            [
              "eye",
              "Sudah gugur?",
              "Tetap bisa menonton dan ngobrol sesama yang gugur. Yang hidup tidak bisa membaca.",
            ],
            [
              "trophy",
              "Tetap menang",
              "Kalau pihakmu menang, kamu ikut menang.",
            ],
            [
              "people",
              "Tidak menganggur",
              "Warga biasa menebak serigala di malam hari. Tebakannya tidak berpengaruh, cuma biar tidak ketahuan.",
            ],
          ]}
        />
      </>
    ),
  },
  {
    id: "peran",
    name: "Peran",
    line: "Siapa bisa apa",
    art: <RoleArt role="penerawang" />,
    body: (
      <ul className="ww-roles">
        {(Object.keys(ROLES) as Role[]).map((r) => {
          const n = deck.filter((x) => x === r).length;
          return (
            <li key={r}>
              <RoleArt role={r} />
              <div>
                <b>{ROLES[r].name}</b>
                <small>
                  {n ? `${n} orang di meja ini` : "Tidak ada di meja ini"}
                </small>
                <p>{ROLES[r].about}</p>
              </div>
            </li>
          );
        })}
      </ul>
    ),
  },
  {
    id: "meja",
    name: "Susunan",
    line: "Isi meja",
    art: <Ic n="people" />,
    body: (
      <>
        <p>
          Pemburu dan Dukun cuma ada di susunan <b>Rame</b>. Sisanya selalu ada.
        </p>
        <table className="ww-table">
          <thead>
            <tr>
              <th>Pemain</th>
              <th>Serigala</th>
              <th>Peran khusus di Rame</th>
            </tr>
          </thead>
          <tbody>
            {[6, 7, 8, 9, 10, 11, 12].map((n) => (
              <tr key={n}>
                <td>{n}</td>
                <td>{WOLVES(n)}</td>
                <td>
                  {
                    deckOf(n, "rame").filter(
                      (r) => r !== "serigala" && r !== "warga",
                    ).length
                  }
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Box title="Main dengan bot" tint="leaf">
          <Tips
            items={[
              [
                "bot",
                "Bot tidak baca obrolan",
                "Yang mereka lihat: tombol Curigai, siapa yang mengaku penerawang, dan siapa yang dulu ikut mengusir warga.",
              ],
              ["people", "Paling seru", "Kalau kebanyakan pemainnya orang."],
            ]}
          />
        </Box>
      </>
    ),
  },
  {
    id: "tips",
    name: "Tips",
    line: "Akal-akalan",
    body: (
      <Tips
        items={[
          [
            "goal",
            "Curigai",
            "Ketuk orang di siang hari. Semua melihat siapa menunjuk siapa.",
          ],
          [
            "shield",
            "Jaga penerawang",
            "Yang buru-buru mengaku biasanya dimangsa malam berikutnya.",
          ],
          [
            "hide",
            "Serigala menyamar",
            "Boleh ikut mengaku penerawang. Dua yang mengaku, satu pasti bohong.",
          ],
          [
            "eye",
            "Ingat pilihannya",
            "Yang rajin mengusir warga patut ditanya.",
          ],
          ["chat", "Satu ruangan?", "Ngobrol langsung saja, jaga layarmu."],
        ]}
      />
    ),
  },
];

export const WerewolfGuide = ({
  deck,
  onClose,
}: {
  deck: Role[];
  onClose: () => void;
}) => (
  <Book
    title="Panduan Werewolf"
    color="#232a4d"
    onClose={onClose}
    chapters={chapters(deck)}
  />
);
