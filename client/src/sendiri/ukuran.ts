import { useLayoutEffect, useRef, useState } from "react";

/** Ukuran elemen dalam piksel, ikut berubah saat layar diputar. Untuk papan yang letak isinya dihitung */
export function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null), [size, set] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current!, read = () => set({ w: el.clientWidth, h: el.clientHeight });
    read();
    const o = new ResizeObserver(read); o.observe(el);
    return () => o.disconnect();
  }, []);
  return { ref, ...size };
}
