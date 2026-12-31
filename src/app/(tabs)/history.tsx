import { useCallback, useState } from 'react';
import { ScrollView, View, Text, Pressable } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import SummaryRow from '@/components/SummaryRow';
import ConfirmButton from '@/components/ConfirmButton';
import { deleteWorkingDay } from '@/db/workingDays';
import { getFinalizedSummaries } from '@/db/reports';
import { DaySummary, groupSummaries } from '@/logic/reports';
import { formatPeso } from '@/logic/money';
import { dayLabel } from '@/logic/dates';

type Mode = 'day' | 'week' | 'month';

const MODES: { key: Mode; label: string }[] = [
  { key: 'day', label: 'Daily' },
  { key: 'week', label: 'Weekly' },
  { key: 'month', label: 'Monthly' },
];

const card = {
  padding: 16,
  borderRadius: 12,
  borderWidth: 1,
  borderColor: '#e5e7eb',
  gap: 6,
};

export default function History() {
  const db = useSQLiteContext();
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('day');
  const [summaries, setSummaries] = useState<DaySummary[]>([]);

  useFocusEffect(
    useCallback(() => {
      getFinalizedSummaries(db).then(setSummaries);
    }, [db])
  );

  async function handleDelete(dayId: number) {
    await deleteWorkingDay(db, dayId);
    setSummaries(await getFinalizedSummaries(db));
  }

  const skipped = summaries.filter((s) => !s.settlement).length;
  const periods = mode === 'day' ? [] : groupSummaries(summaries, mode);

  return (
    <ScrollView style={{ backgroundColor: 'white' }} contentContainerStyle={{ padding: 24, gap: 12 }}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {MODES.map((m) => (
          <Pressable
            key={m.key}
            onPress={() => setMode(m.key)}
            style={{
              flex: 1,
              padding: 10,
              borderRadius: 8,
              alignItems: 'center',
              backgroundColor: mode === m.key ? '#1d4ed8' : '#e5e7eb',
            }}
          >
            <Text style={{ color: mode === m.key ? 'white' : 'black', fontSize: 16 }}>{m.label}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={{ fontSize: 14, color: '#6b7280' }}>Only finalized working days are included.</Text>
      {summaries.length === 0 && <Text style={{ fontSize: 16 }}>No finalized days yet.</Text>}
      {mode !== 'day' && skipped > 0 && (
        <Text style={{ fontSize: 14, color: '#dc2626' }}>
          {skipped} day(s) were left out because they have no fuel price saved.
        </Text>
      )}

      {mode === 'day' &&
        summaries.map(({ day, settlement: s }) => (
          <View key={day.id} style={card}>
          <Pressable
            style={{ gap: 6 }}
            onPress={() => router.push({ pathname: '/settlement', params: { dayId: day.id } })}
          >
            <Text style={{ fontSize: 18, fontWeight: 'bold' }}>{dayLabel(day.work_date)}</Text>
            {s ? (
              <>
                <Text style={{ fontSize: 16 }}>
                  {s.bookingCount} booking(s) · {s.distanceKm} km
                  {s.fuelCostPerKm === null ? '' : ` · Gas ${formatPeso(s.fuelCostPerKm)}/km`}
                </Text>
                <SummaryRow label="Final net earnings" value={formatPeso(s.finalNet)} bold />
              </>
            ) : (
              <Text style={{ fontSize: 16, color: '#dc2626' }}>Cannot calculate (no fuel price saved)</Text>
            )}
          </Pressable>
          <ConfirmButton
            label="Delete this day"
            confirmText={`Delete ${dayLabel(day.work_date)}? Its bookings, fees and expenses will be removed permanently.`}
            onConfirm={() => handleDelete(day.id)}
          />
          </View>
        ))}

      {mode !== 'day' &&
        periods.map((p) => (
          <View key={p.key} style={card}>
            <Text style={{ fontSize: 18, fontWeight: 'bold' }}>{p.label}</Text>
            <Text style={{ fontSize: 16 }}>
              {p.days} day(s) · {p.bookingCount} booking(s) · {Math.round(p.distanceKm * 10) / 10} km
            </Text>
            <SummaryRow label="Total customer payments" value={formatPeso(p.totalCustomerPayments)} />
            <SummaryRow label="Lalamove commission" value={`- ${formatPeso(p.commissionTotal)}`} />
            <SummaryRow label="Earnings before fuel" value={formatPeso(p.earningsBeforeFuel)} />
            <SummaryRow label="Estimated fuel" value={`- ${formatPeso(p.fuelExpense)}`} />
            <SummaryRow label="Net earnings after fuel" value={formatPeso(p.netAfterFuel)} />
            <SummaryRow label="Other expenses" value={`- ${formatPeso(p.otherExpenses)}`} />
            <SummaryRow label="Final net earnings" value={formatPeso(p.finalNet)} bold />
          </View>
        ))}
    </ScrollView>
  );
}