import { useCallback, useRef, useState } from "react";

/** Ukuran elemen dalam piksel, ikut berubah saat layar diputar. Untuk papan yang letak isinya dihitung.
 *  Elemennya boleh baru muncul belakangan, misalnya setelah memilih tingkat */
export function useSize() {
  const [size, set] = useState({ w: 0, h: 0 }),
    watch = useRef<ResizeObserver | null>(null);
  const ref = useCallback((el: HTMLElement | null) => {
    watch.current?.disconnect();
    watch.current = null;
    if (!el) return;
    const read = () => set({ w: el.clientWidth, h: el.clientHeight });
    read();
    watch.current = new ResizeObserver(read);
    watch.current.observe(el);
  }, []);
  return { ref, ...size };
}
