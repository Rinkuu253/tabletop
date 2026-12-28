import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

/** Mengisi src/sendiri/sw.js dengan file yang dibutuhkan game sendirian saja: halaman utama, isi games/, gaya, dan huruf. Musik dan game bareng tidak ikut */
function offline(): Plugin {
  return {
    name: "meja-offline",
    apply: "build",
    enforce: "post",
    writeBundle(out, bundle) {
      const want = new Set<string>();
      const add = (file: string) => {
        const c = bundle[file];
        if (!c || want.has(file)) return;
        want.add(file);
        if (c.type !== "chunk") return;
        c.imports.forEach(add);
        const meta = (
          c as {
            viteMetadata?: {
              importedCss: Set<string>;
              importedAssets: Set<string>;
            };
          }
        ).viteMetadata;
        meta?.importedCss.forEach(add);
        if (!c.isEntry)
          meta?.importedAssets.forEach((f) => {
            if (!f.endsWith(".mp3")) add(f);
          });
      };
      const chunks = Object.values(bundle).filter((c) => c.type === "chunk");
      const entry = chunks.find((c) => c.isEntry)!;
      add(entry.fileName);
      chunks
        .filter((c) =>
          /\/sendiri\/games\/|\/src\/berdua\//.test(c.facadeModuleId ?? ""),
        )
        .forEach((c) => add(c.fileName));
      Object.keys(bundle)
        .filter((f) => f.endsWith(".woff2"))
        .forEach(add);
      const files = [
        ...[...want].sort().map((f) => `/${f}`),
        "/logo.png",
        "/ikon-192.png",
        "/ikon-512.png",
        "/meja.webmanifest",
      ];
      const src = readFileSync(
        path.join(import.meta.dirname, "src/sendiri/sw.js"),
        "utf8",
      );
      const version = createHash("sha256")
        .update(
          src + files.join() + readFileSync(path.join(out.dir!, "index.html")),
        )
        .digest("hex")
        .slice(0, 10);
      writeFileSync(
        path.join(out.dir!, "sw.js"),
        src
          .replace("__FILES__", JSON.stringify(files))
          .replace("__ENTRY__", JSON.stringify(entry.fileName))
          .replace("__VERSION__", version),
      );
    },
  };
}

export default defineConfig({
  plugins: [react(), offline()],
  server: { host: true, port: 5173 },
});
