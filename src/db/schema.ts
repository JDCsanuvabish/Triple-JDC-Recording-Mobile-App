export const SCHEMA_SQL = `
CREATE TABLE working_days (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  work_date TEXT NOT NULL,
  start_odometer REAL NOT NULL,
  end_odometer REAL,
  status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'FINALIZED')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX one_open_day ON working_days(status) WHERE status = 'OPEN';

CREATE TABLE bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  working_day_id INTEGER NOT NULL REFERENCES working_days(id),
  booking_date TEXT NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('LALAMOVE', 'DIRECT')),
  posted_payment INTEGER NOT NULL CHECK (posted_payment >= 0),
  pickup_location TEXT NOT NULL,
  dropoff_location TEXT NOT NULL,
  distance_km REAL NOT NULL CHECK (distance_km >= 0),
  commission_rate REAL NOT NULL,
  fuel_cost_per_km INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE booking_fees (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id INTEGER NOT NULL REFERENCES bookings(id),
  category TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount >= 0),
  description TEXT
);

CREATE TABLE expenses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  working_day_id INTEGER NOT NULL REFERENCES working_days(id),
  expense_date TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT,
  amount INTEGER NOT NULL CHECK (amount >= 0)
);

CREATE TABLE settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  commission_rate REAL NOT NULL DEFAULT 0.20,
  fuel_cost_per_km INTEGER NOT NULL DEFAULT 0
);

INSERT INTO settings (id) VALUES (1);
`;

export const MIGRATION_V2_SQL = `
ALTER TABLE working_days ADD COLUMN fuel_price_per_liter INTEGER;
ALTER TABLE working_days ADD COLUMN fuel_efficiency_km_per_l REAL;
ALTER TABLE settings ADD COLUMN fuel_efficiency_km_per_l REAL;
ALTER TABLE bookings DROP COLUMN fuel_cost_per_km;
ALTER TABLE settings DROP COLUMN fuel_cost_per_km;
`;

// distance_km stays in the table so old records are not lost; new bookings store 0.
export const MIGRATION_V3_SQL = `
ALTER TABLE bookings ADD COLUMN tip INTEGER NOT NULL DEFAULT 0 CHECK (tip >= 0);
`;

// Per-booking odometer, fuel snapshots and commission fee. Old bookings keep NULL fuel data.
// bookings.distance_km is only meaningful once end_odometer is set.
export const MIGRATION_V4_SQL = `
ALTER TABLE bookings ADD COLUMN start_odometer REAL;
ALTER TABLE bookings ADD COLUMN end_odometer REAL CHECK (end_odometer IS NULL OR (start_odometer IS NOT NULL AND end_odometer >= start_odometer));
ALTER TABLE bookings ADD COLUMN fuel_efficiency_km_per_l REAL;
ALTER TABLE bookings ADD COLUMN fuel_price_per_liter INTEGER;
ALTER TABLE bookings ADD COLUMN fuel_liters REAL;
ALTER TABLE bookings ADD COLUMN fuel_expense INTEGER;
ALTER TABLE bookings ADD COLUMN fuel_expense_per_km INTEGER;
ALTER TABLE bookings ADD COLUMN actual_fuel_expense INTEGER CHECK (actual_fuel_expense >= 0);
ALTER TABLE bookings ADD COLUMN commission_mode TEXT NOT NULL DEFAULT 'PERCENT' CHECK (commission_mode IN ('PERCENT', 'MANUAL'));
ALTER TABLE bookings ADD COLUMN commission_fee INTEGER NOT NULL DEFAULT 0 CHECK (commission_fee >= 0);
ALTER TABLE settings ADD COLUMN fuel_price_per_liter INTEGER;
UPDATE bookings SET commission_fee = CAST(ROUND(posted_payment * commission_rate) AS INTEGER);
`;
