import { useEffect, useRef, type ReactNode } from "react";

/** Popup standar. Tutup lewat Esc, klik di luar, atau tombol di dalamnya. Pakai ini, jangan confirm/alert/prompt. */
export function Modal({ label, onClose, className = "", children }: { label: string; onClose: () => void; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const opened = useRef(0);
  useEffect(() => {
    ref.current?.showModal();
    ref.current?.scrollTo(0, 0); // fokus otomatis ke tombol di bawah bisa menggulung isinya
    opened.current = performance.now();
  }, []);
  return (
    <dialog ref={ref} className={`sheet ${className}`} aria-label={label}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      // Jeda sebentar: click susulan dari jari yang membuka popup tidak boleh langsung menutupnya
      onClick={(e) => { if (e.target === ref.current && performance.now() - opened.current > 350) onClose(); }}>
      {children}
    </dialog>
  );
}

export function Confirm({ title, text, yes, no = "Batal", onYes, onClose }: {
  title: string; text: string; yes: string; no?: string; onYes: () => void; onClose: () => void;
}) {
  return (
    <Modal label={title} onClose={onClose} className="ask">
      <h2>{title}</h2>
      <p>{text}</p>
      <div className="choices">
        <button className="btn" autoFocus onClick={onClose}>{no}</button>
        <button className="btn danger" onClick={onYes}>{yes}</button>
      </div>
    </Modal>
  );
}
