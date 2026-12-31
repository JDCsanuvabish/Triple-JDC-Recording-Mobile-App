import { useEffect, useState } from 'react';
import { ScrollView, Text, TextInput, Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import AppButton from '@/components/AppButton';
import { addBooking, getBookingById, updateBooking } from '@/db/bookings';
import { getSettings } from '@/db/settings';
import { getOpenDay } from '@/db/workingDays';
import { percentText, resolveCommission } from '@/logic/calculations';
import { formatPeso, pesosToCentavos } from '@/logic/money';

const inputStyle = {
  borderWidth: 1,
  borderColor: '#9ca3af',
  borderRadius: 8,
  padding: 12,
  fontSize: 18,
};

export default function AddBooking() {
  const db = useSQLiteContext();
  const router = useRouter();
  const { id: editId } = useLocalSearchParams<{ id?: string }>();
  const isEditing = editId !== undefined;

  const [source, setSource] = useState<'LALAMOVE' | 'DIRECT'>('LALAMOVE');
  const [payment, setPayment] = useState('');
  const [pickup, setPickup] = useState('');
  const [dropoff, setDropoff] = useState('');
  const [tip, setTip] = useState('');
  const [commission, setCommission] = useState('20');
  const [mode, setMode] = useState<'PERCENT' | 'MANUAL'>('PERCENT');
  const [fee, setFee] = useState('');
  const [startOdo, setStartOdo] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      const defaultRate = (await getSettings(db)).commission_rate;
      setCommission(percentText(defaultRate));
      if (!isEditing) {
        // Suggest the latest reading of the day. The driver should check it.
        const day = await getOpenDay(db);
        if (!day) return;
        const row = await db.getFirstAsync<{ last: number | null }>(
          'SELECT MAX(COALESCE(end_odometer, start_odometer)) AS last FROM bookings WHERE working_day_id = ?',
          day.id
        );
        setStartOdo(String(row?.last ?? day.start_odometer));
        return;
      }
      const b = await getBookingById(db, Number(editId));
      if (!b) return;
      setSource(b.source);
      // Direct bookings store 0, so keep the default in case the source is switched.
      if (b.source === 'LALAMOVE') {
        setMode(b.commission_mode);
        setCommission(percentText(b.commission_rate));
        setFee((b.commission_fee / 100).toFixed(2));
      }
      setStartOdo(b.start_odometer === null ? '' : String(b.start_odometer));
      setPayment((b.posted_payment / 100).toFixed(2));
      setPickup(b.pickup_location);
      setDropoff(b.dropoff_location);
      setTip(b.tip > 0 ? (b.tip / 100).toFixed(2) : '');
    }
    load();
  }, [db, editId, isEditing]);

  // Only the selected mode decides the fee. null means the input is not usable yet.
  const posted = pesosToCentavos(payment);
  const percent = commission.trim() === '' ? NaN : Number(commission);
  const manualFee = pesosToCentavos(fee);
  let preview: { rate: number; fee: number } | null = null;
  if (posted !== null && posted > 0 && !(mode === 'MANUAL' && manualFee === null)) {
    try {
      preview = resolveCommission('LALAMOVE', posted, mode, percent / 100, manualFee ?? 0);
    } catch {
      preview = null;
    }
  }

  async function handleSave() {
    const postedPayment = pesosToCentavos(payment);
    const tipCentavos = tip.trim() === '' ? 0 : pesosToCentavos(tip);

    if (postedPayment === null || postedPayment <= 0) {
      setError('Enter a payment amount such as 1250 or 1250.50.');
      return;
    }
    if (!pickup.trim() || !dropoff.trim()) {
      setError('Enter both the pickup and drop-off locations.');
      return;
    }
    if (tipCentavos === null) {
      setError('Enter the tip as an amount such as 50, or leave it blank.');
      return;
    }

    if (source === 'LALAMOVE' && !preview) {
      setError(
        mode === 'PERCENT'
          ? 'Enter a commission from 0 to 100, such as 20.'
          : 'Enter the commission fee, from 0 up to the booking amount.'
      );
      return;
    }
    const startOdometer = Number(startOdo.replace(/,/g, ''));
    if (startOdo.trim() === '' || !Number.isFinite(startOdometer) || startOdometer < 0) {
      setError('Enter the starting odometer reading for this booking.');
      return;
    }

    const input = {
      source,
      postedPayment,
      pickup: pickup.trim(),
      dropoff: dropoff.trim(),
      tip: tipCentavos,
      startOdometer,
      commissionMode: mode,
      commissionRate: mode === 'PERCENT' ? percent / 100 : 0,
      commissionFee: mode === 'MANUAL' ? manualFee ?? 0 : 0,
    };

    try {
      if (isEditing) {
        await updateBooking(db, Number(editId), input);
        router.back();
      } else {
        const id = await addBooking(db, input);
        router.replace({ pathname: '/booking/[id]', params: { id } });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save the booking.');
    }
  }

  return (
    <ScrollView
      style={{ backgroundColor: 'white' }}
      contentContainerStyle={{ padding: 24, gap: 12 }}
      keyboardShouldPersistTaps="handled"
    >
      {isEditing && <Text style={{ fontSize: 20, fontWeight: 'bold' }}>Editing booking #{editId}</Text>}

      <Text style={{ fontSize: 18 }}>Booking source</Text>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        {(['LALAMOVE', 'DIRECT'] as const).map((s) => (
          <Pressable
            key={s}
            onPress={() => setSource(s)}
            style={{
              flex: 1,
              padding: 12,
              borderRadius: 8,
              alignItems: 'center',
              backgroundColor: source === s ? '#1d4ed8' : '#e5e7eb',
            }}
          >
            <Text style={{ color: source === s ? 'white' : 'black', fontSize: 16 }}>
              {s === 'LALAMOVE' ? 'Lalamove' : 'Direct'}
            </Text>
          </Pressable>
        ))}
      </View>

      <Text style={{ fontSize: 18 }}>Posted payment (₱)</Text>
      <TextInput value={payment} onChangeText={setPayment} keyboardType="decimal-pad" style={inputStyle} />

      {source === 'LALAMOVE' && (
        <>
          <Text style={{ fontSize: 18 }}>Commission input</Text>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            {(['PERCENT', 'MANUAL'] as const).map((m) => (
              <Pressable
                key={m}
                onPress={() => setMode(m)}
                style={{ flex: 1, padding: 12, borderRadius: 8, alignItems: 'center', backgroundColor: mode === m ? '#1d4ed8' : '#e5e7eb' }}
              >
                <Text style={{ color: mode === m ? 'white' : 'black', fontSize: 16 }}>
                  {m === 'PERCENT' ? 'Percentage' : 'Manual fee'}
                </Text>
              </Pressable>
            ))}
          </View>
          <Text style={{ fontSize: 18 }}>{mode === 'PERCENT' ? 'Commission (%)' : 'Commission fee deducted (₱)'}</Text>
          <TextInput
            value={mode === 'PERCENT' ? commission : fee}
            onChangeText={mode === 'PERCENT' ? setCommission : setFee}
            keyboardType="decimal-pad"
            style={inputStyle}
          />
          {preview && (
            <Text style={{ fontSize: 16, color: '#6b7280' }}>
              Fee {formatPeso(preview.fee)} ({percentText(preview.rate)}%) · Remaining {formatPeso((posted ?? 0) - preview.fee)}
            </Text>
          )}
        </>
      )}

      <Text style={{ fontSize: 18 }}>Starting odometer (km)</Text>
      <TextInput value={startOdo} onChangeText={setStartOdo} keyboardType="decimal-pad" style={inputStyle} />

      <Text style={{ fontSize: 18 }}>Pickup location</Text>
      <TextInput value={pickup} onChangeText={setPickup} style={inputStyle} />

      <Text style={{ fontSize: 18 }}>Drop-off location</Text>
      <TextInput value={dropoff} onChangeText={setDropoff} style={inputStyle} />

      

      {error !== '' && <Text style={{ color: '#dc2626', fontSize: 16 }}>{error}</Text>}

      <AppButton label={isEditing ? 'Save Changes' : 'Save Booking'} onPress={handleSave} />
    </ScrollView>
  );
}