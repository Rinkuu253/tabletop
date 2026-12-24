import { createRoot } from "react-dom/client";
import "@fontsource-variable/bricolage-grotesque";
import "./style.css";
import { App } from "./App";

createRoot(document.getElementById("root")!).render(<App />);

// Berhasil dimuat: hitungan muat ulang di index.html mulai dari nol lagi
try { sessionStorage.removeItem("meja.muat"); } catch { /* mode privat */ }
