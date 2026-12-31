export type WorkingDay = {
  id: number;
  work_date: string;
  start_odometer: number;
  end_odometer: number | null;
  status: 'OPEN' | 'FINALIZED';
  fuel_price_per_liter: number | null; // centavos
  fuel_efficiency_km_per_l: number | null;
};

export type Booking = {
  id: number;
  working_day_id: number;
  booking_date: string;
  source: 'LALAMOVE' | 'DIRECT';
  posted_payment: number; // centavos
  pickup_location: string;
  dropoff_location: string;
  tip: number; // centavos
  commission_rate: number;
  commission_mode: 'PERCENT' | 'MANUAL';
  commission_fee: number; // centavos, the only amount ever deducted
  start_odometer: number | null;
  end_odometer: number | null; // null until the trip is completed
  distance_km: number;
  fuel_efficiency_km_per_l: number | null;
  fuel_price_per_liter: number | null; // centavos
  fuel_liters: number | null;
  fuel_expense: number | null; // estimated, centavos
  fuel_expense_per_km: number | null; // estimated, centavos
  actual_fuel_expense: number | null; // centavos
};

export type BookingFee = {
  id: number;
  booking_id: number;
  category: string;
  amount: number; // centavos
  description: string | null;
};
export type Expense = {
  id: number;
  working_day_id: number;
  expense_date: string;
  category: string;
  description: string | null;
  amount: number; // centavos
};