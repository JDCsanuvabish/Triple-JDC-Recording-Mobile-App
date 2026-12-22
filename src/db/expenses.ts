import { SQLiteDatabase } from 'expo-sqlite';
import { Expense } from '@/types';
import { getOpenDay } from './workingDays';
import { GAS_RECEIPT_CATEGORY } from '@/logic/categories';

export async function addExpense(
  db: SQLiteDatabase,
  category: string,
  amount: number, // centavos
  description: string | null
) {
  const day = await getOpenDay(db);
  if (!day) throw new Error('Start a working day first.');

  const result = await db.runAsync(
    `INSERT INTO expenses (working_day_id, expense_date, category, description, amount)
     VALUES (?, ?, ?, ?, ?)`,
    day.id,
    day.work_date,
    category,
    description,
    amount
  );
  return result.lastInsertRowId;
}

export async function getExpensesForDay(db: SQLiteDatabase, dayId: number): Promise<Expense[]> {
  return db.getAllAsync<Expense>(
    'SELECT * FROM expenses WHERE working_day_id = ? ORDER BY id DESC',
    dayId
  );
}

// counted = deducted from earnings; recordOnly = gas receipts, shown but not deducted
export async function getExpenseTotals(db: SQLiteDatabase, dayId: number) {
  const row = await db.getFirstAsync<{ counted: number; record_only: number }>(
    `SELECT
       COALESCE(SUM(CASE WHEN category = ? THEN 0 ELSE amount END), 0) AS counted,
       COALESCE(SUM(CASE WHEN category = ? THEN amount ELSE 0 END), 0) AS record_only
     FROM expenses WHERE working_day_id = ?`,
    GAS_RECEIPT_CATEGORY,
    GAS_RECEIPT_CATEGORY,
    dayId
  );
  return { counted: row?.counted ?? 0, recordOnly: row?.record_only ?? 0 };
}

async function assertExpenseEditable(db: SQLiteDatabase, id: number) {
  const row = await db.getFirstAsync<{ status: string }>(
    `SELECT d.status FROM expenses e
     JOIN working_days d ON d.id = e.working_day_id
     WHERE e.id = ?`,
    id
  );
  if (!row) throw new Error('Expense not found.');
  if (row.status !== 'OPEN') throw new Error('This working day is already finalized.');
}

export async function getExpenseById(db: SQLiteDatabase, id: number): Promise<Expense | null> {
  return db.getFirstAsync<Expense>('SELECT * FROM expenses WHERE id = ?', id);
}

export async function updateExpense(
  db: SQLiteDatabase,
  id: number,
  category: string,
  amount: number,
  description: string | null
) {
  await assertExpenseEditable(db, id);
  await db.runAsync(
    'UPDATE expenses SET category = ?, amount = ?, description = ? WHERE id = ?',
    category,
    amount,
    description,
    id
  );
}

export async function deleteExpense(db: SQLiteDatabase, id: number) {
  await assertExpenseEditable(db, id);
  await db.runAsync('DELETE FROM expenses WHERE id = ?', id);
}