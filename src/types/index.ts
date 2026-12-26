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
  tip: number; // centavos;
  commission_rate: number;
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