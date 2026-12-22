import { useCallback, useState } from 'react';
import { ScrollView, View, Text } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import AppButton from '@/components/AppButton';
import SummaryRow from '@/components/SummaryRow';
import { getOpenDay } from '@/db/workingDays';
import { getBookingsForDay } from '@/db/bookings';
import { getFeeTotalsForDay } from '@/db/bookingFees';
import { getExpenseTotals } from '@/db/expenses';
import { calculateBooking } from '@/logic/calculations';
import { formatPeso } from '@/logic/money';
import { dayLabel } from '@/logic/dates';
import { WorkingDay } from '@/types';

type Today = {
  bookings: number;
  distanceKm: number;
  earningsBeforeFuel: number;
  expenses: number;
};

export default function Dashboard() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [day, setDay] = useState<WorkingDay | null>(null);
  const [today, setToday] = useState<Today>({ bookings: 0, distanceKm: 0, earningsBeforeFuel: 0, expenses: 0 });

  useFocusEffect(
    useCallback(() => {
      async function load() {
        const openDay = await getOpenDay(db);
        setDay(openDay);
        if (!openDay) return;

        const bookings = await getBookingsForDay(db, openDay.id);
        const feeTotals = await getFeeTotalsForDay(db, openDay.id);
        const expenses = await getExpenseTotals(db, openDay.id);

        let distanceKm = 0;
        let earningsBeforeFuel = 0;
        for (const b of bookings) {
          distanceKm += b.distance_km;
          earningsBeforeFuel += calculateBooking(b, feeTotals[b.id] ?? 0).earnings;
        }
        setToday({
          bookings: bookings.length,
          distanceKm: Math.round(distanceKm * 10) / 10,
          earningsBeforeFuel,
          expenses: expenses.counted,
        });
      }
      load();
    }, [db])
  );

  return (
    <ScrollView style={{ backgroundColor: 'white' }} contentContainerStyle={{ padding: 24, gap: 12 }}>
      {day ? (
        <>
          <Text style={{ fontSize: 22, fontWeight: 'bold' }}>Working day open</Text>
          <Text style={{ fontSize: 16 }}>{dayLabel(day.work_date)}</Text>
          <SummaryRow label="Starting odometer" value={`${day.start_odometer} km`} />
          {day.fuel_price_per_liter != null && (
            <SummaryRow label="Gasoline price" value={`${formatPeso(day.fuel_price_per_liter)} / L`} />
          )}

          <Text style={{ fontSize: 20, fontWeight: 'bold', marginTop: 12 }}>Today so far</Text>
          <SummaryRow label="Bookings" value={String(today.bookings)} />
          <SummaryRow label="Booking distance" value={`${today.distanceKm} km`} />
          <SummaryRow label="Earnings before fuel" value={formatPeso(today.earningsBeforeFuel)} bold />
          <SummaryRow label="Expenses counted" value={formatPeso(today.expenses)} />
          <Text style={{ fontSize: 14, color: '#6b7280' }}>
            Fuel is calculated at the end of the day from the final odometer.
          </Text>

          <View style={{ gap: 12, marginTop: 12 }}>
            <AppButton label="Add Booking" onPress={() => router.push('/add-booking')} />
            <AppButton label="Add Expense" onPress={() => router.push('/add-expense')} />
            <AppButton label="Daily Settlement" onPress={() => router.push('/settlement')} />
          </View>
        </>
      ) : (
        <>
          <Text style={{ fontSize: 22, fontWeight: 'bold' }}>No working day open</Text>
          <Text style={{ fontSize: 16 }}>
            Start a working day with the odometer reading and today's gasoline price.
          </Text>
          <AppButton label="Start Working Day" onPress={() => router.push('/start-day')} />
        </>
      )}

      <View style={{ marginTop: 12 }}>
        <AppButton label="Settings" onPress={() => router.push('/settings')} />
      </View>
    </ScrollView>
  );
}