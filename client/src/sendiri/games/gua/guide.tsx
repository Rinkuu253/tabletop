// Panduan Turun Gua. Angka dan kalimat kartunya diambil dari data.ts dan rules.ts.
import { Box, Goal, Ic, More, Steps, Story, Tips } from "../../../panduan";
import type { Chapter } from "../../kit";
import { Hero, Icon, Monster } from "./art";
import { KartuMuka } from "./Kartu";
import { LANTAI, TOKOH, type TokohId } from "./data";

export const STATUS: { k: string; name: string; about: string }[] = [
  {
    k: "tameng",
    name: "Tameng",
    about: "Menahan luka duluan. Hilang di awal giliran pemiliknya.",
  },
  {
    k: "otot",
    name: "Otot",
    about: "Tiap pukulan bertambah segitu, sampai pertarungan selesai.",
  },
  {
    k: "racun",
    name: "Racun",
    about:
      "Tiap giliran mengurangi darah sebanyak angkanya, menembus tameng, lalu berkurang 1.",
  },
  {
    k: "rapuh",
    name: "Rapuh",
    about: "Terkena pukulan 50% lebih sakit. Berkurang 1 tiap giliran.",
  },
  {
    k: "lemah",
    name: "Lemah",
    about: "Pukulannya 25% lebih pelan. Berkurang 1 tiap giliran.",
  },
  {
    k: "duri",
    name: "Duri",
    about: "Tiap kali kamu dipukul, pemukulnya ikut terluka segitu.",
  },
];
export const GUIDE: Chapter[] = [
  {
    id: "main",
    name: "Cara main",
    line: "Turun sampai dasar",
    body: (
      <>
        <Goal
          art={<Monster k="tikus" />}
          top={`Turun ${LANTAI} lantai,`}
          big="kalahkan rajanya"
          bottom="Mati berarti ulang dari atas, gua dan kartunya beda"
        />
        <Box title="Cara jalan" tint="sun">
          <Steps
            items={[
              [
                <Icon isi="minyak" />,
                "Melangkah",
                "Ketuk petak sebelah yang terbuka. Tiap petak baru membakar 1 minyak. Habis, tiap langkah melukaimu.",
              ],
              [
                <Icon isi="lawan" />,
                "Bertarung",
                "3 tenaga tiap giliran. Ketuk kartunya, lalu ketuk musuhnya.",
              ],
              [
                <Icon isi="tangga" />,
                "Cari tangga",
                "Selalu ada yang menjaga. Di lantai genap penjaganya raja gua.",
              ],
            ]}
          />
        </Box>
        <p>
          Tiap menang kamu memilih kartu baru. Tidak harus diambil: dek ramping
          lebih sering memberi kartu yang kamu mau.
        </p>
      </>
    ),
  },
  {
    id: "tarung",
    name: "Bertarung",
    line: "Baca niat musuh",
    art: <Ic n="attack" />,
    body: (
      <>
        <p>
          Di atas tiap musuh tertulis yang akan ia lakukan. Tangkis kalau mau
          memukul, serang kalau tidak.
        </p>
        <Box title="Siapa yang di depan?" tint="clove">
          <Story
            steps={[
              {
                art: (
                  <div className="tg-demo" aria-hidden="true">
                    <Hero k="tambang" />
                    <span>
                      <Monster k="tikus" />
                      <b>Terdepan</b>
                    </span>
                    <span>
                      <Monster k="payung" />
                      <b>Belakang</b>
                    </span>
                  </div>
                ),
                say: (
                  <>
                    Musuh jarak dekat{" "}
                    <b>cuma bisa memukul kalau paling depan</b>.
                  </>
                ),
                tap: "Dorong!",
              },
              {
                art: (
                  <div className="tg-demo" aria-hidden="true">
                    <Hero k="tambang" />
                    <span>
                      <Monster k="payung" />
                      <b>Terdepan</b>
                    </span>
                    <span>
                      <Monster k="tikus" />
                      <b>Belakang</b>
                    </span>
                  </div>
                ),
                say: "Yang tadi di depan pindah ke belakang, serangannya bisa batal. Kalau sendirian, ia terbentur dinding dan terluka.",
                sound: "bad",
              },
            ]}
          />
        </Box>
        <More title="Istilah">
          {STATUS.map((x) => (
            <li key={x.k}>
              <b>{x.name}</b>: {x.about}
            </li>
          ))}
          <li>
            <b>Habis</b>: kartunya cuma bisa dipakai sekali tiap pertarungan.
          </li>
        </More>
      </>
    ),
  },
  {
    id: "gua",
    name: "Isi gua",
    line: "Yang bisa kamu temui",
    art: <Ic n="map" />,
    body: (
      <Tips
        items={[
          [
            <Icon isi="besar" />,
            "Penjaga besar",
            "Jauh lebih kuat, tapi menjatuhkan jimat.",
          ],
          [
            <Icon isi="harta" />,
            "Harta",
            "Jimat dan koin. Jimat bekerja sampai permainan selesai.",
          ],
          [
            <Icon isi="unggun" />,
            "Api unggun",
            "Tidur untuk sembuh, atau asah satu kartu.",
          ],
          [
            <Icon isi="warung" />,
            "Warung",
            "Beli kartu, jimat, ramuan, minyak, atau buang kartu pengganggu. Bisa didatangi lagi selama di lantai itu.",
          ],
          [
            <Icon isi="acara" />,
            "Kejadian",
            "Baca, lalu pilih. Akibatnya selalu ditulis.",
          ],
          [<Icon isi="koin" />, "Koin dan minyak", "Langsung diambil."],
        ]}
      />
    ),
  },
  {
    id: "tokoh",
    name: "Tokoh",
    body: (
      <ul className="tg-heroes">
        {(Object.keys(TOKOH) as TokohId[]).map((k) => (
          <li key={k}>
            <Hero k={k} />
            <div>
              <b>{TOKOH[k].name}</b>
              <p>{TOKOH[k].about}</p>
            </div>
          </li>
        ))}
      </ul>
    ),
  },
  {
    id: "tips",
    name: "Tips",
    line: "Biar sampai dasar",
    body: (
      <>
        <div className="tg-few">
          <KartuMuka c={{ k: "tendang" }} />
          <KartuMuka c={{ k: "sorot" }} />
          <KartuMuka c={{ k: "tangkis" }} />
        </div>
        <Tips
          items={[
            [
              "goal",
              "Pilih satu arah",
              "Racun, tameng, dorongan, api, atau gelap.",
            ],
            [
              "sun",
              "Rapuh dulu",
              "Baru pukul. Lampu Sorot tidak makan tenaga.",
            ],
            [
              "bolt",
              "Serang habis-habisan",
              "Saat musuh mau mengeras atau memanggil kawan.",
            ],
            ["map", "Sisakan minyak", "3 atau 4 untuk mencari tangga."],
            [
              "heart",
              "Minum ramuanmu",
              "Penjaga besar dan raja adalah waktunya.",
            ],
            [
              "trash",
              "Buang yang lemah",
              "Pukul dan Tangkis, di warung, begitu dekmu punya yang lebih bagus.",
            ],
          ]}
        />
      </>
    ),
  },
];
