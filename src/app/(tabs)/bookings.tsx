import { useCallback, useState } from 'react';
import { View, Text, FlatList, Pressable } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AppButton from '@/components/AppButton';
import Card from '@/components/Card';
import { colors } from '@/theme/colors';
import { getOpenDay } from '@/db/workingDays';
import { getBookingsForDay } from '@/db/bookings';
import { getFeeTotalsForDay } from '@/db/bookingFees';
import { formatPeso } from '@/logic/money';
import { Booking, WorkingDay } from '@/types';
import { bookingNet, calculateBooking } from '@/logic/calculations';

const muted = { fontSize: 14, color: colors.textSecondary };

export default function Bookings() {
  const db = useSQLiteContext();
  const router = useRouter();
  const insets = useSafeAreaInsets();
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

  const screen = { flex: 1, padding: 20, paddingTop: insets.top + 16, gap: 16, backgroundColor: colors.background };

  if (!day) {
    return (
      <View style={screen}>
        <Text style={muted}>Start a working day from the Dashboard to add bookings.</Text>
      </View>
    );
  }

  return (
    <View style={screen}>
      <AppButton label="Add Booking" onPress={() => router.push('/add-booking')} />
      <FlatList
        data={bookings}
        keyExtractor={(b) => String(b.id)}
        contentContainerStyle={{ gap: 12, paddingBottom: 24 }}
        ListEmptyComponent={<Text style={muted}>No bookings yet today.</Text>}
        renderItem={({ item }) => {
          const calc = calculateBooking(item, feeTotals[item.id] ?? 0);
          const net = bookingNet(item);
          return (
            <Pressable onPress={() => router.push({ pathname: '/booking/[id]', params: { id: item.id } })}>
              <Card>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text style={muted}>
                    #{item.id} · {item.source === 'LALAMOVE' ? 'Lalamove' : 'Direct'}
                  </Text>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: net === null ? colors.warning : colors.success }}>
                    {net === null ? 'In progress' : 'Completed'}
                  </Text>
                </View>
                <Text style={{ fontSize: 28, fontWeight: 'bold', color: colors.text }}>
                  {formatPeso(net ?? calc.earnings)}
                </Text>
                <Text style={muted}>{net === null ? 'Earnings before fuel' : 'Net after fuel'}</Text>
                <Text style={{ fontSize: 15, color: colors.text }}>
                  {item.pickup_location} → {item.dropoff_location}
                </Text>
              </Card>
            </Pressable>
          );
        }}
      />
    </View>
  );
}