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
import { calculateBooking } from '@/logic/calculations';
import { formatPeso, pesosToCentavos } from '@/logic/money';
import { Booking, BookingFee } from '@/types';

const CATEGORIES = ['SLEX toll', 'RFID', 'Entry fee', 'Parking', 'Other'];

const inputStyle = {
  borderWidth: 1,
  borderColor: '#9ca3af',
  borderRadius: 8,
  padding: 12,
  fontSize: 18,
};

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
      <View style={{ flex: 1, padding: 24, backgroundColor: 'white' }}>
        <Text style={{ fontSize: 18 }}>Booking not found.</Text>
      </View>
    );
  }

  const feesTotal = fees.reduce((sum, f) => sum + f.amount, 0);
  const calc = calculateBooking(booking, feesTotal);

  return (
    <ScrollView
      style={{ backgroundColor: 'white' }}
      contentContainerStyle={{ padding: 24, gap: 10 }}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={{ fontSize: 22, fontWeight: 'bold' }}>
        Booking #{booking.id} · {booking.source === 'LALAMOVE' ? 'Lalamove' : 'Direct'}
      </Text>
      <Text style={{ fontSize: 16 }}>
        {booking.pickup_location} → {booking.dropoff_location}
      </Text>
      <Text style={{ fontSize: 18 }}>Posted payment: {formatPeso(booking.posted_payment)}</Text>

      <Collapsible title="Additional fees" summary={formatPeso(feesTotal)}>
      {fees.length === 0 && <Text style={{ fontSize: 16 }}>No fees yet.</Text>}
      {fees.map((f) => (
        <View key={f.id}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontSize: 16, flex: 1 }}>
              {f.category}
              {f.description ? ` (${f.description})` : ''}
            </Text>
            <Text style={{ fontSize: 16 }}>{formatPeso(f.amount)}</Text>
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

      <View style={{ borderTopWidth: 1, borderColor: '#9ca3af', paddingTop: 8, gap: 4 }}>
        <Text style={{ fontSize: 18 }}>Fees total: {formatPeso(feesTotal)}</Text>
        <Text style={{ fontSize: 20, fontWeight: 'bold' }}>
          Total customer payment: {formatPeso(calc.totalCustomerPayment)}
        </Text>
      </View>
      </Collapsible>

      <Collapsible title="Booking earnings" summary={formatPeso(calc.earnings)}>
      <View style={{ gap: 4 }}>
        <Row label="Total customer payment" value={formatPeso(calc.totalCustomerPayment)} />
        <Row label="Fees we paid up front" value={`- ${formatPeso(calc.fees)}`} />
        <Row
          label={`Commission (${Math.round(booking.commission_rate * 10000) / 100}% of posted)`}
          value={`- ${formatPeso(calc.commission)}`}
        />
        <Row label="Tip (included above)" value={formatPeso(calc.tip)} />
        <Row label="Booking earnings (before fuel)" value={formatPeso(calc.earnings)} bold />
      </View>
      </Collapsible>

      <TripSection booking={booking} editable={editable} onSaved={load} />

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
                  backgroundColor: category === c ? '#1d4ed8' : '#e5e7eb',
                }}
              >
                <Text style={{ color: category === c ? 'white' : 'black', fontSize: 16 }}>{c}</Text>
              </Pressable>
            ))}
          </View>
          <TextInput
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
            placeholder="Amount (₱)"
            style={inputStyle}
          />
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Description (optional)"
            style={inputStyle}
          />
          <AppButton label="Add Fee" onPress={handleAddFee} />
          </Collapsible>

          <View style={{ marginTop: 24, gap: 8 }}>
            <AppButton
              label="Edit Booking"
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

      {error !== '' && <Text style={{ color: '#dc2626', fontSize: 16 }}>{error}</Text>}
    </ScrollView>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  const weight = bold ? 'bold' : 'normal';
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <Text style={{ fontSize: 16, fontWeight: weight, flex: 1 }}>{label}</Text>
      <Text style={{ fontSize: 16, fontWeight: weight }}>{value}</Text>
    </View>
  );
}