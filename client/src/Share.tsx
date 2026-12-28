// Mengajak teman: link, kode, dan kode QR. Dipakai di lobby dan di bar atas selama ronde jalan.
import qrcode from "qrcode-generator";
import { useMemo, useState } from "react";
import type { RoomView } from "../../server/src/protocol";
import { gameTitle } from "./GamePicker";
import { Modal } from "./Modal";
import { oops } from "./net";

const linkOf = (code: string) => `${location.origin}/r/${code}`;
const canShare = () =>
  !!navigator.share && matchMedia("(pointer: coarse)").matches;

/** false = tidak bisa berbagi atau menyalin sendiri; tampilkan ShareModal */
export async function share(view: RoomView): Promise<boolean> {
  const url = linkOf(view.code);
  try {
    if (canShare())
      await navigator.share({
        title: "Main yuk",
        text: `Main ${gameTitle({ ...view, game: null })} bareng yuk! Kode meja ${view.code}`,
        url,
      });
    else {
      await navigator.clipboard.writeText(url);
      oops("Link meja disalin");
    }
    return true;
  } catch (e) {
    return (e as Error).name === "AbortError"; // batal berbagi bukan kegagalan
  }
}

/** Selalu hitam di atas putih, juga di tema gelap: banyak kamera gagal membaca warna terbalik */
function Qr({ text }: { text: string }) {
  const { n, d } = useMemo(() => {
    const q = qrcode(0, "M");
    q.addData(text);
    q.make();
    const n = q.getModuleCount();
    let d = "";
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
    return { n, d };
  }, [text]);
  return (
    <svg
      className="qr"
      viewBox={`-3 -3 ${n + 6} ${n + 6}`}
      role="img"
      aria-label="Kode QR link meja"
      shapeRendering="crispEdges"
    >
      <path d={`M-3 -3h${n + 6}v${n + 6}h-${n + 6}z`} fill="#fff" />
      <path d={d} fill="#000" />
    </svg>
  );
}

export function ShareModal({
  view,
  onClose,
}: {
  view: RoomView;
  onClose: () => void;
}) {
  const url = linkOf(view.code);
  const copy = () => {
    const old = () => {
      // Cara lama ini masih jalan saat clipboard API diblokir, misalnya di browser dalam aplikasi chat
      document.querySelector<HTMLInputElement>("#share-link")?.select();
      return document.execCommand("copy");
    };
    const ok = () => {
      onClose();
      oops("Link meja disalin");
    };
    if (!navigator.clipboard) {
      if (old()) ok();
      return;
    }
    navigator.clipboard.writeText(url).then(ok, () => {
      if (old()) ok();
    });
  };
  return (
    <Modal label="Ajak teman" onClose={onClose} className="ask share">
      <h2>Ajak teman</h2>
      <Qr text={url} />
      <p>
        Arahkan kamera HP temanmu ke sini, atau sebutkan kode{" "}
        <b className="share-code">{view.code}</b>
      </p>
      {view.phase === "playing" && (
        <p className="muted">
          Ronde sedang jalan, jadi yang baru datang ikut di ronde berikutnya.
        </p>
      )}
      <input
        id="share-link"
        readOnly
        aria-label="Link meja"
        value={url}
        onFocus={(e) => e.target.select()}
      />
      <div className="choices">
        <button type="button" className="btn" onClick={onClose}>
          Tutup
        </button>
        <button type="button" className="btn" onClick={copy}>
          Salin link
        </button>
        {canShare() && (
          <button
            type="button"
            className="btn primary"
            onClick={() => {
              void share(view).then((ok) => {
                if (ok) onClose();
              });
            }}
          >
            Kirim link
          </button>
        )}
      </div>
    </Modal>
  );
}

/** Kode meja di bar atas; ditekan untuk mengajak teman */
export function CodeButton({ view }: { view: RoomView }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="code-tag"
        aria-label={`Meja ${view.code}, ajak teman`}
        title="Ajak teman"
        onClick={() => setOpen(true)}
      >
        {view.code}
      </button>
      {open && <ShareModal view={view} onClose={() => setOpen(false)} />}
    </>
  );
}
export function QrButton({ view }: { view: RoomView }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className="btn qr-open"
        aria-label="Tampilkan kode QR"
        title="Kode QR"
        onClick={() => setOpen(true)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2.500v2.500H14zM20 14v2.500M17.500 20H20M14 20v-.5" />
        </svg>
      </button>
      {open && <ShareModal view={view} onClose={() => setOpen(false)} />}
    </>
  );
}
