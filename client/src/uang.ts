/** Satu lembar senilai ini, satu tumpuk penuh isi segini: tingginya langsung menunjukkan siapa yang banyak uang */
export const NOTE = 50,
  PILE = 10,
  MOST = 15;
/** Jumlah lembar di tiap tumpukan, dari kiri */
export const piles = (cash: number): number[] => {
  let left = Math.min(Math.ceil(cash / NOTE), PILE * MOST);
  const out: number[] = [];
  for (; left > 0; left -= PILE) out.push(Math.min(PILE, left));
  return out;
};
