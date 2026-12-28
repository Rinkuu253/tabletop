import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";

/** Popup yang ditutup memudar turun, bukan hilang mendadak. Yang bergerak salinannya, jadi aplikasinya tidak menunggu */
function fadeOut(el: HTMLDialogElement | null) {
  if (
    !el?.open ||
    document.hidden ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;
  const box = el.getBoundingClientRect(),
    copy = document.createElement("div");
  if (!box.width) return;
  copy.className = `${el.className} pergi`;
  copy.inert = true;
  copy.setAttribute("aria-hidden", "true");
  copy.append(...[...el.childNodes].map((x) => x.cloneNode(true)));
  copy.querySelectorAll("[name], [autofocus]").forEach((x) => {
    x.removeAttribute("name");
    x.removeAttribute("autofocus");
  });
  Object.assign(copy.style, {
    left: `${box.left}px`,
    top: `${box.top}px`,
    width: `${box.width}px`,
    height: `${box.height}px`,
  });
  const top = el.scrollTop;
  document.body.append(copy);
  copy.scrollTop = top;
  copy.animate(
    [{ opacity: 1 }, { opacity: 0, transform: "translateY(10px) scale(.985)" }],
    { duration: 150, easing: "ease-in", fill: "both" },
  ).onfinish = () => copy.remove();
}

/** Popup standar. Tutup lewat Esc, klik di luar, atau tombol di dalamnya. Pakai ini, jangan confirm/alert/prompt. */
export function Modal({
  label,
  onClose,
  className = "",
  children,
}: {
  label: string;
  onClose: () => void;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const opened = useRef(0);
  useEffect(() => {
    ref.current?.showModal();
    ref.current?.scrollTo(0, 0); // fokus otomatis ke tombol di bawah bisa menggulung isinya
    opened.current = performance.now();
  }, []);
  useLayoutEffect(() => {
    const el = ref.current;
    return () => fadeOut(el);
  }, []);
  return (
    <dialog
      ref={ref}
      className={`sheet ${className}`}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      // Jeda sebentar: click susulan dari jari yang membuka popup tidak boleh langsung menutupnya
      onClick={(e) => {
        if (
          e.target === ref.current &&
          performance.now() - opened.current > 350
        )
          onClose();
      }}
    >
      {children}
    </dialog>
  );
}

export function Confirm({
  title,
  text,
  yes,
  no = "Batal",
  onYes,
  onClose,
}: {
  title: string;
  text: string;
  yes: string;
  no?: string;
  onYes: () => void;
  onClose: () => void;
}) {
  return (
    <Modal label={title} onClose={onClose} className="ask">
      <h2>{title}</h2>
      <p>{text}</p>
      <div className="choices">
        <button className="btn" autoFocus onClick={onClose}>
          {no}
        </button>
        <button className="btn danger" onClick={onYes}>
          {yes}
        </button>
      </div>
    </Modal>
  );
}
