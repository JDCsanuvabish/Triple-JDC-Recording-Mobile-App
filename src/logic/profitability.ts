export type TripCheck = {
  payment: number; // centavos
  commissionRate: number; // 0.2 means 20%
  otherCosts: number; // centavos
  toPickupKm: number;
  tripKm: number;
  returnKm: number; // drop-off back to the chosen destination, carrying nothing
  kmPerLiter: number;
  pricePerLiter: number; // centavos
  minimumProfit: number; // centavos
};

export function checkTrip(t: TripCheck) {
  const totalKm = t.toPickupKm + t.tripKm + t.returnKm;
  const fuelCost = Math.round((totalKm / t.kmPerLiter) * t.pricePerLiter);
  const commission = Math.round(t.payment * t.commissionRate);
  const profit = t.payment - commission - t.otherCosts - fuelCost;
  const verdict: 'WORTH_IT' | 'THIN' | 'LOSS' =
    profit <= 0 ? 'LOSS' : profit < t.minimumProfit ? 'THIN' : 'WORTH_IT';
  // Lowest payment that still reaches the target (at least 1 centavo of profit).
  const needed = fuelCost + t.otherCosts + Math.max(t.minimumProfit, 1);
  const minimumPayment = t.commissionRate < 1 ? Math.ceil(needed / (1 - t.commissionRate)) : null;
  return { totalKm, fuelCost, commission, profit, verdict, minimumPayment };
}
