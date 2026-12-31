import { useCallback, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { getAllBookings } from '@/db/bookings';
import { getOpenDay } from '@/db/workingDays';
import { bookingAnalytics } from '@/logic/analytics';
import { percentText } from '@/logic/calculations';
import { formatPeso } from '@/logic/money';
import { colors, radius } from '@/theme/colors';
import { Booking } from '@/types';

export default function BookingAnalytics() {
  const db = useSQLiteContext();
  const [all, setAll] = useState<Booking[]>([]);
  const [openDayId, setOpenDayId] = useState<number | null>(null);
  const [todayOnly, setTodayOnly] = useState(false);

  useFocusEffect(
    useCallback(() => {
      async function load() {
        setOpenDayId((await getOpenDay(db))?.id ?? null);
        setAll(await getAllBookings(db));
      }
      load();
    }, [db])
  );

  const s = bookingAnalytics(todayOnly ? all.filter((b) => b.working_day_id === openDayId) : all);
  const rows = [
    ['Completed bookings', `${s.completed} of ${s.bookings}`],
    ['Total kilometers', `${Math.round(s.totalKm * 10) / 10} km`],
    ['Estimated fuel consumed', `${s.liters.toFixed(2)} L`],
    ['Estimated fuel expense', formatPeso(s.estimatedFuel)],
    ['Actual fuel expense', s.actualFuel === null ? 'None recorded' : formatPeso(s.actualFuel)],
    ['Average fuel per km', s.fuelPerKm === null ? 'No data' : formatPeso(s.fuelPerKm)],
    ['Total commission', formatPeso(s.commissionTotal)],
    ['Average commission', s.commissionRate === null ? 'No data' : `${percentText(s.commissionRate)}%`],
    ['Net after commission and fuel', formatPeso(s.netEarnings)],
  ];

  return (
    <View style={{ backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.md, padding: 16, gap: 8 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ color: colors.text, fontSize: 17, fontWeight: '800' }}>Booking analytics</Text>
        <Pressable onPress={() => setTodayOnly(!todayOnly)} style={{ padding: 8 }}>
          <Text style={{ color: colors.primary, fontWeight: '700' }}>{todayOnly ? 'Today ⇄' : 'All time ⇄'}</Text>
        </Pressable>
      </View>
      {rows.map(([label, value]) => (
        <View key={label} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
          <Text style={{ color: colors.textSecondary, fontSize: 13, flex: 1 }}>{label}</Text>
          <Text style={{ color: colors.text, fontSize: 13, fontWeight: '700' }}>{value}</Text>
        </View>
      ))}
      <Text style={{ color: colors.textSecondary, fontSize: 11 }}>
        From individual bookings. Fuel and net count completed trips only. Excludes other expenses and unbooked driving.
      </Text>
    </View>
  );
}
