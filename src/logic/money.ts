// "1,250.50" -> 125050. Returns null if the text is not a valid amount.
export function pesosToCentavos(text: string): number | null {
  const cleaned = text.replace(/[,₱\s]/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  return Math.round(parseFloat(cleaned) * 100);
}

// 125050 -> "₱1,250.50"
export function formatPeso(centavos: number): string {
  const [whole, decimals] = (centavos / 100).toFixed(2).split('.');
  return `₱${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${decimals}`;
}