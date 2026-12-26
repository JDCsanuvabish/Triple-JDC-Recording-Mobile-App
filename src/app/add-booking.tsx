import { useEffect, useState } from 'react';
import { ScrollView, Text, TextInput, Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import AppButton from '@/components/AppButton';
import { addBooking, getBookingById, updateBooking } from '@/db/bookings';
import { getSettings } from '@/db/settings';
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
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEditing) {
      getSettings(db).then((s) => setCommission(String(Math.round(s.commission_rate * 10000) / 100)));
      return;
    }
    getBookingById(db, Number(editId)).then((b) => {
      if (!b) return;
      setSource(b.source);
      // Direct bookings store 0, so keep the 20% default in case the source is switched.
      if (b.source === 'LALAMOVE') setCommission(String(Math.round(b.commission_rate * 10000) / 100));
      setPayment((b.posted_payment / 100).toFixed(2));
      setPickup(b.pickup_location);
      setDropoff(b.dropoff_location);
      setTip(b.tip > 0 ? (b.tip / 100).toFixed(2) : '');
    });
  }, [db, editId, isEditing]);

  const percent = Number(commission);
  const percentValid = commission.trim() !== '' && percent >= 0 && percent <= 100;
  const posted = pesosToCentavos(payment);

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

    if (source === 'LALAMOVE' && !percentValid) {
      setError('Enter a commission from 0 to 100, such as 20.');
      return;
    }

    const input = {
      source,
      postedPayment,
      pickup: pickup.trim(),
      dropoff: dropoff.trim(),
      tip: tipCentavos,
      commissionRate: source === 'LALAMOVE' ? percent / 100 : 0,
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
          <Text style={{ fontSize: 18 }}>Commission (%)</Text>
          <TextInput value={commission} onChangeText={setCommission} keyboardType="decimal-pad" style={inputStyle} />
          {posted !== null && percentValid && (
            <Text style={{ fontSize: 16, color: '#6b7280' }}>
              Commission: {formatPeso(Math.round((posted * percent) / 100))}
            </Text>
          )}
        </>
      )}

      <Text style={{ fontSize: 18 }}>Pickup location</Text>
      <TextInput value={pickup} onChangeText={setPickup} style={inputStyle} />

      <Text style={{ fontSize: 18 }}>Drop-off location</Text>
      <TextInput value={dropoff} onChangeText={setDropoff} style={inputStyle} />

      <Text style={{ fontSize: 18 }}>Tip (₱, optional)</Text>
      <TextInput value={tip} onChangeText={setTip} keyboardType="decimal-pad" style={inputStyle} />

      {error !== '' && <Text style={{ color: '#dc2626', fontSize: 16 }}>{error}</Text>}

      <AppButton label={isEditing ? 'Save Changes' : 'Save Booking'} onPress={handleSave} />
    </ScrollView>
  );
}