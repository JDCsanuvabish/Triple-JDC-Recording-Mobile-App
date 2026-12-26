import { useEffect, useState } from 'react';
import { ScrollView, Text, TextInput, Pressable, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import SummaryRow from '@/components/SummaryRow';
import { getSettings } from '@/db/settings';
import { getOpenDay } from '@/db/workingDays';
import { checkTrip } from '@/logic/profitability';
import { formatPeso } from '@/logic/money';

const inputStyle = { borderWidth: 1, borderColor: '#9ca3af', borderRadius: 8, padding: 12, fontSize: 18 };

const VERDICTS = {
  WORTH_IT: { text: 'Worth accepting', color: '#15803d' },
  THIN: { text: 'Profitable, but below your target', color: '#b45309' },
  LOSS: { text: 'Not worth it: you would not make money', color: '#dc2626' },
};

function Field(props: { label: string; value: string; onChange: (t: string) => void; numeric?: boolean }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontSize: 16 }}>{props.label}</Text>
      <TextInput
        value={props.value}
        onChangeText={props.onChange}
        keyboardType={props.numeric ? 'decimal-pad' : 'default'}
        style={inputStyle}
      />
    </View>
  );
}

// Blank or invalid text gives NaN.
const toNumber = (t: string) => (t.trim() === '' ? NaN : Number(t.replace(/,/g, '')));

export default function ProfitChecker() {
  const db = useSQLiteContext();
  const [source, setSource] = useState<'LALAMOVE' | 'DIRECT'>('LALAMOVE');
  const [form, setForm] = useState({
    pickup: '', dropoff: '', destination: '', payment: '', commission: '20', toPickupKm: '0',
    tripKm: '', returnKm: '', otherCosts: '0', kmPerLiter: '', price: '', minimum: '0',
  });
  const set = (key: keyof typeof form) => (value: string) => setForm((f) => ({ ...f, [key]: value }));

  useEffect(() => {
    async function load() {
      const settings = await getSettings(db);
      const day = await getOpenDay(db);
      setForm((f) => ({
        ...f,
        commission: String(Math.round(settings.commission_rate * 10000) / 100),
        kmPerLiter: settings.fuel_efficiency_km_per_l ? String(settings.fuel_efficiency_km_per_l) : '',
        price: day?.fuel_price_per_liter ? (day.fuel_price_per_liter / 100).toFixed(2) : '',
      }));
    }
    load();
  }, [db]);

  const n = {
    payment: toNumber(form.payment),
    commission: source === 'LALAMOVE' ? toNumber(form.commission) : 0,
    toPickupKm: toNumber(form.toPickupKm),
    tripKm: toNumber(form.tripKm),
    returnKm: toNumber(form.returnKm),
    otherCosts: toNumber(form.otherCosts),
    kmPerLiter: toNumber(form.kmPerLiter),
    price: toNumber(form.price),
    minimum: toNumber(form.minimum),
  };
  const ready =
    Object.values(n).every((v) => Number.isFinite(v) && v >= 0) &&
    n.payment > 0 && n.tripKm > 0 && n.kmPerLiter > 0 && n.price > 0 && n.commission <= 100;

  const result = ready
    ? checkTrip({
        payment: Math.round(n.payment * 100),
        commissionRate: n.commission / 100,
        otherCosts: Math.round(n.otherCosts * 100),
        toPickupKm: n.toPickupKm,
        tripKm: n.tripKm,
        returnKm: n.returnKm,
        kmPerLiter: n.kmPerLiter,
        pricePerLiter: Math.round(n.price * 100),
        minimumProfit: Math.round(n.minimum * 100),
      })
    : null;

  return (
    <ScrollView
      style={{ backgroundColor: 'white' }}
      contentContainerStyle={{ padding: 24, gap: 12 }}
      keyboardShouldPersistTaps="handled"
    >
      <View style={{ flexDirection: 'row', gap: 12 }}>
        {(['LALAMOVE', 'DIRECT'] as const).map((s) => (
          <Pressable
            key={s}
            onPress={() => setSource(s)}
            style={{ flex: 1, padding: 12, borderRadius: 8, alignItems: 'center', backgroundColor: source === s ? '#1d4ed8' : '#e5e7eb' }}
          >
            <Text style={{ color: source === s ? 'white' : 'black', fontSize: 16 }}>
              {s === 'LALAMOVE' ? 'Lalamove' : 'Direct'}
            </Text>
          </Pressable>
        ))}
      </View>
      <Field label="Pickup point" value={form.pickup} onChange={set('pickup')} />
      <Field label="Drop-off point" value={form.dropoff} onChange={set('dropoff')} />
      <Field label="Return destination (where you go after)" value={form.destination} onChange={set('destination')} />
      <Field label="Payment (₱)" value={form.payment} onChange={set('payment')} numeric />
      {source === 'LALAMOVE' && (
        <Field label="Commission (%)" value={form.commission} onChange={set('commission')} numeric />
      )}
      <Field label="Distance to pickup (km)" value={form.toPickupKm} onChange={set('toPickupKm')} numeric />
      <Field label="Pickup to drop-off (km)" value={form.tripKm} onChange={set('tripKm')} numeric />
      <Field label="Drop-off to return destination (km)" value={form.returnKm} onChange={set('returnKm')} numeric />
      <Field label="Tolls, parking and other costs (₱)" value={form.otherCosts} onChange={set('otherCosts')} numeric />
      <Field label="Gas price (₱ per liter)" value={form.price} onChange={set('price')} numeric />
      <Field label="Fuel efficiency (km per liter)" value={form.kmPerLiter} onChange={set('kmPerLiter')} numeric />
      <Field label="Minimum profit you want (₱)" value={form.minimum} onChange={set('minimum')} numeric />

      {result ? (
        <View style={{ marginTop: 12, gap: 8 }}>
          <Text style={{ fontSize: 22, fontWeight: 'bold', color: VERDICTS[result.verdict].color }}>
            {VERDICTS[result.verdict].text}
          </Text>
          <Text style={{ fontSize: 16 }}>
            {form.pickup || 'Pickup'} → {form.dropoff || 'Drop-off'} → {form.destination || 'Return destination'}
          </Text>
          <SummaryRow label="Total distance" value={`${Math.round(result.totalKm * 10) / 10} km`} />
          <SummaryRow label="Commission" value={`- ${formatPeso(result.commission)}`} />
          <SummaryRow label="Estimated fuel, including return" value={`- ${formatPeso(result.fuelCost)}`} />
          <SummaryRow label="Other costs" value={`- ${formatPeso(Math.round(n.otherCosts * 100))}`} />
          <SummaryRow label="Estimated profit" value={formatPeso(result.profit)} bold />
          {result.minimumPayment !== null && (
            <SummaryRow label="Lowest payment to accept" value={formatPeso(result.minimumPayment)} />
          )}
        </View>
      ) : (
        <Text style={{ fontSize: 16, color: '#6b7280' }}>
          Fill in the payment, distances, gas price and fuel efficiency to see the result. Use 0 where there is none.
        </Text>
      )}
    </ScrollView>
  );
}