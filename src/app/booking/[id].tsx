import { useCallback, useState } from 'react';
import { ScrollView, View, Text, TextInput, Pressable } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import AppButton from '@/components/AppButton';
import Collapsible from '@/components/Collapsible';
import ConfirmButton from '@/components/ConfirmButton';
import TripSection from '@/components/TripSection';
import { deleteBooking, getBookingById } from '@/db/bookings';
import { addFee, deleteFee, getFeesForBooking } from '@/db/bookingFees';
import { getOpenDay } from '@/db/workingDays';
import { bookingNet, calculateBooking } from '@/logic/calculations';
import { formatPeso, pesosToCentavos } from '@/logic/money';
import { colors } from '@/theme/colors';
import { Booking, BookingFee } from '@/types';
import SummaryRow from '@/components/DetailRow';

const CATEGORIES = ['SLEX toll', 'RFID', 'Entry fee', 'Parking', 'Other'];

const inputStyle = {
  minHeight: 52,
  borderWidth: 1,
  borderColor: colors.border,
  borderRadius: 12,
  backgroundColor: colors.surface,
  color: colors.text,
  paddingHorizontal: 16,
  fontSize: 16,
};
const body = { fontSize: 14, color: colors.textSecondary };

export default function BookingDetail() {
  const db = useSQLiteContext();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const bookingId = Number(id);

  const [booking, setBooking] = useState<Booking | null>(null);
  const [fees, setFees] = useState<BookingFee[]>([]);
  const [editable, setEditable] = useState(false);
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const b = await getBookingById(db, bookingId);
    setBooking(b);
    setFees(await getFeesForBooking(db, bookingId));
    const openDay = await getOpenDay(db);
    setEditable(!!b && !!openDay && openDay.id === b.working_day_id);
  }, [db, bookingId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function handleAddFee() {
    const centavos = pesosToCentavos(amount);
    if (centavos === null || centavos <= 0) {
      setError('Enter an amount such as 150 or 150.50.');
      return;
    }
    try {
      await addFee(db, bookingId, category, centavos, description.trim() || null);
      setAmount('');
      setDescription('');
      setError('');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not add the fee.');
    }
  }

  async function handleDeleteFee(feeId: number) {
    try {
      await deleteFee(db, feeId);
      setError('');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not remove the fee.');
    }
  }

  async function handleDeleteBooking() {
    try {
      await deleteBooking(db, bookingId);
      router.replace('/bookings');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not delete the booking.');
    }
  }

  if (!booking) {
    return (
      <View style={{ flex: 1, padding: 24, backgroundColor: colors.background }}>
        <Text style={body}>Booking not found.</Text>
      </View>
    );
  }

  const feesTotal = fees.reduce((sum, f) => sum + f.amount, 0);
  const calc = calculateBooking(booking, feesTotal);
  const net = bookingNet(booking);
  const done = booking.end_odometer !== null;

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
      keyboardShouldPersistTaps="handled"
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ fontSize: 17, fontWeight: '600', color: colors.text }}>Booking #{booking.id}</Text>
        <Text style={{ fontSize: 13, fontWeight: '600', color: done ? colors.success : colors.warning }}>
          {done ? 'Completed' : 'In progress'}
        </Text>
      </View>
      <View style={{ paddingVertical: 20, gap: 4 }}>
        <Text style={body}>{net === null ? 'Earnings before fuel' : 'Net after fuel'}</Text>
        <Text style={{ fontSize: 40, fontWeight: 'bold', color: colors.text }}>{formatPeso(net ?? calc.earnings)}</Text>
        <Text style={body}>
          {booking.pickup_location} to {booking.dropoff_location}, {booking.source === 'LALAMOVE' ? 'Lalamove' : 'Direct'}
        </Text>
      </View>

      <Collapsible title="Additional fees" summary={formatPeso(feesTotal)}>
      {fees.length === 0 && <Text style={body}>No fees yet.</Text>}
      {fees.map((f) => (
        <View key={f.id}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={[body, { flex: 1 }]}>
              {f.category}
              {f.description ? ` (${f.description})` : ''}
            </Text>
            <Text style={{ fontSize: 14, color: colors.text }}>{formatPeso(f.amount)}</Text>
          </View>
          {editable && (
            <ConfirmButton
              label="Remove fee"
              confirmText={`Remove ${f.category} (${formatPeso(f.amount)})?`}
              onConfirm={() => handleDeleteFee(f.id)}
            />
          )}
        </View>
      ))}

      <View style={{ borderTopWidth: 1, borderColor: colors.border, paddingTop: 8, gap: 4 }}>
        <Text style={body}>Fees total: {formatPeso(feesTotal)}</Text>
        <Text style={{ fontSize: 16, fontWeight: 'bold', color: colors.text }}>
          Total customer payment: {formatPeso(calc.totalCustomerPayment)}
        </Text>
      </View>
      </Collapsible>

      <Collapsible title="Booking earnings" summary={formatPeso(calc.earnings)}>
      <View style={{ gap: 4 }}>
        <SummaryRow label="Total customer payment" value={formatPeso(calc.totalCustomerPayment)} />
        <SummaryRow label="Fees we paid up front" value={`- ${formatPeso(calc.fees)}`} />
        <SummaryRow
          label={`Commission (${Math.round(booking.commission_rate * 10000) / 100}% of posted)`}
          value={`- ${formatPeso(calc.commission)}`}
        />
        <SummaryRow label="Tip (included above)" value={formatPeso(calc.tip)} />
        <SummaryRow label="Booking earnings (before fuel)" value={formatPeso(calc.earnings)} bold />
      </View>
      </Collapsible>

      {editable && (
        <>
          <Collapsible title="Add a fee">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {CATEGORIES.map((c) => (
              <Pressable
                key={c}
                onPress={() => setCategory(c)}
                style={{
                  paddingVertical: 8,
                  paddingHorizontal: 14,
                  borderRadius: 20,
                  backgroundColor: category === c ? '#2563EB' : colors.surface,
                }}
              >
                <Text style={{ color: category === c ? colors.white : colors.textSecondary, fontSize: 16 }}>{c}</Text>
              </Pressable>
            ))}
          </View>
          <TextInput
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
            placeholderTextColor={colors.textSecondary}
            placeholder="Amount (₱)"
            style={inputStyle}
          />
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Description (optional)"
            placeholderTextColor={colors.textSecondary}
            style={inputStyle}
          />
          <AppButton label="Add Fee" onPress={handleAddFee} />
          </Collapsible>
        </>
      )}

      <TripSection booking={booking} editable={editable} onSaved={load} />

      {editable && (
        <>
          <View style={{ marginTop: 24, gap: 8 }}>
            <AppButton
              label="Edit Booking"
              variant="secondary"
              onPress={() => router.push({ pathname: '/add-booking', params: { id: booking.id } })}
            />
            
            <ConfirmButton
              label="Delete this booking"
              confirmText={`Delete booking #${booking.id} and its ${fees.length} fee(s)?`}
              onConfirm={handleDeleteBooking}
            />
          </View>
        </>
      )}

      {error !== '' && <Text style={{ color: colors.danger, fontSize: 16 }}>{error}</Text>}
    </ScrollView>
  );
}