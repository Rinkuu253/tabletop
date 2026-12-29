// Kosmetik yang dipakai tiap kursi di papan Jalur dan Jagat Rempah, dikunci ke nomor warna pemain.
// Di luar penyedianya (panduan, latihan) semua memakai gambar biasa.
import { createContext, useContext } from "react";

export interface Skin {
  kampung?: string;
  kapal?: string;
  karavan?: string;
}
export const Skins = createContext<Skin[]>([]);
export const useSkin = (seat: number) => useContext(Skins)[seat];
