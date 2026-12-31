import { useCallback, useState } from 'react';
import { ScrollView, View, Text, StyleSheet, Pressable, RefreshControl } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import BookingAnalytics from '@/components/BookingAnalytics';
import { getOpenDay } from '@/db/workingDays';
import { getBookingsForDay } from '@/db/bookings';
import { getFeeTotalsForDay } from '@/db/bookingFees';
import { getExpenseTotals } from '@/db/expenses';
import { bookingFuelUsed, calculateBooking } from '@/logic/calculations';
import { formatPeso } from '@/logic/money';
import { dayLabel } from '@/logic/dates';
import { WorkingDay } from '@/types';
import { colors, spacing, radius } from '@/theme/colors';

type Today = { bookings: number; tips: number; fuel: number; earningsBeforeFuel: number; expenses: number };

export default function Dashboard() {
  const db = useSQLiteContext();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [day, setDay] = useState<WorkingDay | null>(null);
  const [today, setToday] = useState<Today>({ bookings: 0, tips: 0, fuel: 0, earningsBeforeFuel: 0, expenses: 0 });
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const openDay = await getOpenDay(db);
    setDay(openDay);
    if (!openDay) {
      setToday({ bookings: 0, tips: 0, fuel: 0, earningsBeforeFuel: 0, expenses: 0 });
      return;
    }
    const bookings = await getBookingsForDay(db, openDay.id);
    const feeTotals = await getFeeTotalsForDay(db, openDay.id);
    const expenses = await getExpenseTotals(db, openDay.id);
    let tips = 0;
    let fuel = 0;
    let earningsBeforeFuel = 0;
    for (const booking of bookings) {
      tips += booking.tip;
      fuel += bookingFuelUsed(booking) ?? 0;
      earningsBeforeFuel += calculateBooking(booking, feeTotals[booking.id] ?? 0).earnings;
    }
    setToday({ bookings: bookings.length, tips, fuel, earningsBeforeFuel, expenses: expenses.counted });
  }, [db]);

  useFocusEffect(useCallback(() => { load(); }, [load]));
  const onRefresh = async () => { setRefreshing(true); try { await load(); } finally { setRefreshing(false); } };

  return (
    <ScrollView style={s.screen} contentContainerStyle={[s.content, { paddingTop: insets.top + spacing.lg }]} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}>
      <View style={s.header}>
        <View><Text style={s.eyebrow}>TRIPLE JDC</Text><Text style={s.heading}>Dashboard</Text></View>
        <Pressable style={s.settings} onPress={() => router.push('/settings')}><Text style={s.settingsText}>⚙</Text></Pressable>
      </View>

      {day ? <>
        <View style={s.banner}><View style={s.dot} /><View style={{ flex: 1 }}><Text style={s.bannerTitle}>Working day in progress</Text><Text style={s.muted}>{dayLabel(day.work_date)}</Text></View><Text style={s.active}>ACTIVE</Text></View>
        <View style={s.earnings}>
          <Text style={s.label}>EARNINGS BEFORE FUEL</Text>
          <Text style={s.amount}>{formatPeso(today.earningsBeforeFuel)}</Text>
          <Text style={s.muted}>Based on recorded bookings and tips</Text>
          <View style={s.divider} />
          <View style={s.row}>
            <View><Text style={s.smallLabel}>START ODOMETER</Text><Text style={s.smallValue}>{day.start_odometer.toLocaleString()} km</Text></View>
            <View><Text style={s.smallLabel}>FUEL PRICE</Text><Text style={s.smallValue}>{day.fuel_price_per_liter != null ? formatPeso(day.fuel_price_per_liter) + ' / L' : 'Not set'}</Text></View>
          </View>
        </View>
        <Text style={s.section}>Today's activity</Text>
        <View style={s.grid}>
          <Stat label="Bookings" value={String(today.bookings)} detail="Recorded trips" />
          <Stat label="Tips" value={formatPeso(today.tips)} detail="Included in earnings" />
          <Stat label="Expenses" value={formatPeso(today.expenses)} detail="Counted expenses" />
          <Stat label="Booking fuel" value={formatPeso(today.fuel)} detail="Completed trips" />
        </View>
        <Text style={s.section}>Quick actions</Text>
        <Action label="Add booking" glyph="＋" onPress={() => router.push('/add-booking')} />
        <Action label="Add expense" glyph="−" onPress={() => router.push('/add-expense')} />
        <Action label="Daily settlement" glyph="▣" primary onPress={() => router.push('/settlement')} />
        <Text style={s.footnote}>Each booking carries its own fuel. Driving outside bookings is estimated at day settlement.</Text>
      </> : <View style={s.empty}>
        <Text style={s.emptyIcon}>↗</Text><Text style={s.emptyTitle}>Ready for a new working day?</Text>
        <Text style={s.emptyBody}>Record the starting odometer and today's fuel price to begin tracking trips and earnings.</Text>
        <Pressable style={s.primary} onPress={() => router.push('/start-day')}><Text style={s.primaryText}>Start working day</Text></Pressable>
      </View>}
      <BookingAnalytics />
      <Action label="Check a booking's profit" glyph="₱" onPress={() => router.push('/profit-checker')} />
    </ScrollView>
  );
}

function Stat({ label, value, detail }: { label: string; value: string; detail: string }) {
  return <View style={s.stat}><Text style={s.statLabel}>{label}</Text><Text style={s.statValue}>{value}</Text><Text style={s.statDetail}>{detail}</Text></View>;
}
function Action({ label, glyph, onPress, primary = false }: { label: string; glyph: string; onPress: () => void; primary?: boolean }) {
  return <Pressable onPress={onPress} style={({ pressed }) => [s.action, primary && s.actionPrimary, pressed && { opacity: 0.8 }]}><Text style={[s.actionGlyph, primary && s.white]}>{glyph}</Text><Text style={[s.actionText, primary && s.white]}>{label}</Text><Text style={[s.arrow, primary && s.white]}>›</Text></Pressable>;
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: spacing.xl, paddingBottom: 36, gap: spacing.lg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  eyebrow: { color: colors.primary, fontSize: 11, fontWeight: '800', letterSpacing: 2 },
  heading: { color: colors.text, fontSize: 28, fontWeight: '800', marginTop: 3 },
  settings: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  settingsText: { color: colors.text, fontSize: 21 },
  banner: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primaryMuted, borderColor: '#244575', borderWidth: 1, borderRadius: radius.md, padding: 14, gap: 10 },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.success },
  bannerTitle: { color: colors.text, fontSize: 13, fontWeight: '700' },
  muted: { color: colors.textSecondary, fontSize: 12, marginTop: 3 },
  active: { color: '#93C5FD', fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  earnings: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: 20, borderWidth: 1, borderColor: colors.border },
  label: { color: colors.textSecondary, fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  amount: { color: colors.text, fontSize: 32, fontWeight: '800', marginTop: 8 },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 18 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  smallLabel: { color: colors.textSecondary, fontSize: 9, fontWeight: '700', letterSpacing: 0.8 },
  smallValue: { color: colors.text, fontSize: 13, fontWeight: '700', marginTop: 6 },
  section: { color: colors.text, fontSize: 17, fontWeight: '800', marginTop: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stat: { width: '48%', flexGrow: 1, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: 14 },
  statLabel: { color: colors.textSecondary, fontSize: 12, fontWeight: '600' },
  statValue: { color: colors.text, fontSize: 19, fontWeight: '800', marginTop: 13 },
  statDetail: { color: colors.textSecondary, fontSize: 10, marginTop: 4 },
  action: { minHeight: 54, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  actionPrimary: { backgroundColor: colors.primary, borderColor: colors.primary },
  actionGlyph: { color: colors.primary, fontSize: 20, fontWeight: '700', width: 22, textAlign: 'center' },
  actionText: { color: colors.text, fontSize: 14, fontWeight: '700', flex: 1 },
  arrow: { color: colors.textSecondary, fontSize: 25 },
  white: { color: colors.white },
  footnote: { color: colors.textSecondary, fontSize: 11, lineHeight: 17, marginTop: -4 },
  empty: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, padding: 22, alignItems: 'center', marginTop: 22 },
  emptyIcon: { color: '#93C5FD', fontSize: 34, marginBottom: 14 },
  emptyTitle: { color: colors.text, fontSize: 19, fontWeight: '800', textAlign: 'center' },
  emptyBody: { color: colors.textSecondary, fontSize: 13, lineHeight: 20, textAlign: 'center', marginTop: 9, marginBottom: 20 },
  primary: { backgroundColor: colors.primary, paddingVertical: 14, paddingHorizontal: 20, borderRadius: radius.md, alignSelf: 'stretch', alignItems: 'center' },
  primaryText: { color: colors.white, fontWeight: '800', fontSize: 14 },
});
