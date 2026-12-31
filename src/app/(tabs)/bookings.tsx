import { useCallback, useState } from 'react';
import { View, Text, FlatList, Pressable } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import AppButton from '@/components/AppButton';
import { getOpenDay } from '@/db/workingDays';
import { getBookingsForDay } from '@/db/bookings';
import { getFeeTotalsForDay } from '@/db/bookingFees';
import { formatPeso } from '@/logic/money';
import { Booking, WorkingDay } from '@/types';
import { bookingNet, calculateBooking } from '@/logic/calculations';

export default function Bookings() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [day, setDay] = useState<WorkingDay | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [feeTotals, setFeeTotals] = useState<Record<number, number>>({});

  useFocusEffect(
    useCallback(() => {
      async function load() {
        const openDay = await getOpenDay(db);
        setDay(openDay);
        if (openDay) {
          setBookings(await getBookingsForDay(db, openDay.id));
          setFeeTotals(await getFeeTotalsForDay(db, openDay.id));
        } else {
          setBookings([]);
          setFeeTotals({});
        }
      }
      load();
    }, [db])
  );

  if (!day) {
    return (
      <View style={{ flex: 1, padding: 24, backgroundColor: 'white' }}>
        <Text style={{ fontSize: 18 }}>Start a working day from the Dashboard to add bookings.</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, padding: 24, gap: 16, backgroundColor: 'white' }}>
      <AppButton label="Add Booking" onPress={() => router.push('/add-booking')} />
      <FlatList
        data={bookings}
        keyExtractor={(b) => String(b.id)}
        ListEmptyComponent={<Text style={{ fontSize: 16 }}>No bookings yet today.</Text>}
        renderItem={({ item }) => {
          const fees = feeTotals[item.id] ?? 0;
          const calc = calculateBooking(item, fees);
          return (
            <Pressable
              onPress={() => router.push({ pathname: '/booking/[id]', params: { id: item.id } })}
              style={{ paddingVertical: 12, borderBottomWidth: 1, borderColor: '#e5e7eb' }}
            >
              <Text style={{ fontSize: 18, fontWeight: 'bold' }}>
                #{item.id} · {item.source === 'LALAMOVE' ? 'Lalamove' : 'Direct'} · {formatPeso(item.posted_payment)}
              </Text>
              <Text style={{ fontSize: 16 }}>
                {item.pickup_location} → {item.dropoff_location}
              </Text>
              <Text style={{ fontSize: 16 }}>
                Commission {formatPeso(calc.commission)} · Fees {formatPeso(fees)} · Tip {formatPeso(item.tip)} · Total {formatPeso(calc.totalCustomerPayment)}
              </Text>
              <Text style={{ fontSize: 16, fontWeight: 'bold' }}>Earnings before fuel {formatPeso(calc.earnings)}</Text>
              <Text style={{ fontSize: 16, color: item.end_odometer === null ? '#b45309' : '#15803d' }}>
                {item.end_odometer !== null
                  ? `Completed · ${item.distance_km} km · Net after fuel ${formatPeso(bookingNet(item) ?? 0)}`
                  : item.start_odometer === null
                    ? 'No odometer data'
                    : 'In progress · tap to enter the ending odometer'}
              </Text>
            </Pressable>
          );
        }}
      />
    </View>
  );
}