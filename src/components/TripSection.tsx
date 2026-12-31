import { useEffect, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { useSQLiteContext } from 'expo-sqlite';
import AppButton from '@/components/AppButton';
import Collapsible from '@/components/Collapsible';
import SummaryRow from '@/components/SummaryRow';
import { completeBooking } from '@/db/bookings';
import { getSettings } from '@/db/settings';
import { getDayById } from '@/db/workingDays';
import { bookingFuelUsed, bookingNet, calculateTripFuel, percentText } from '@/logic/calculations';
import { formatPeso, pesosToCentavos } from '@/logic/money';
import { Booking } from '@/types';

const inputStyle = { borderWidth: 1, borderColor: '#9ca3af', borderRadius: 8, padding: 12, fontSize: 18 };
const heading = { fontSize: 20, fontWeight: 'bold' as const, marginTop: 16 };

type Props = { booking: Booking; editable: boolean; onSaved: () => void };

export default function TripSection({ booking: b, editable, onSaved }: Props) {
  const db = useSQLiteContext();
  const [end, setEnd] = useState('');
  const [efficiency, setEfficiency] = useState('');
  const [price, setPrice] = useState('');
  const [actual, setActual] = useState('');
  const [tip, setTip] = useState('');
  const [error, setError] = useState('');

  // Saved values first, then the day's values, then the settings defaults.
  useEffect(() => {
    async function load() {
      const settings = await getSettings(db);
      const day = await getDayById(db, b.working_day_id);
      const km = b.fuel_efficiency_km_per_l ?? day?.fuel_efficiency_km_per_l ?? settings.fuel_efficiency_km_per_l;
      const p = b.fuel_price_per_liter ?? day?.fuel_price_per_liter ?? settings.fuel_price_per_liter;
      setEnd(b.end_odometer === null ? '' : String(b.end_odometer));
      setEfficiency(km ? String(km) : '');
      setPrice(p ? (p / 100).toFixed(2) : '');
      setTip(b.tip > 0 ? (b.tip / 100).toFixed(2) : '');
      setActual(b.actual_fuel_expense === null ? '' : (b.actual_fuel_expense / 100).toFixed(2));
    }
    load();
  }, [db, b]);

  async function handleComplete() {
    const endOdometer = Number(end.replace(/,/g, ''));
    const kmPerLiter = Number(efficiency);
    const pricePerLiter = pesosToCentavos(price);
    const actualFuel = actual.trim() === '' ? null : pesosToCentavos(actual);
    const tipCentavos = tip.trim() === '' ? 0 : pesosToCentavos(tip);
    if (b.start_odometer === null) return;
    if (tipCentavos === null) return setError('Enter the tip as an amount, or leave it blank.');
    if (end.trim() === '') return setError('Enter the ending odometer reading.');
    if (pricePerLiter === null) return setError('Enter the fuel price per liter, such as 60.');
    if (actual.trim() !== '' && actualFuel === null) return setError('Enter the actual fuel as an amount, or leave it blank.');
    try {
      calculateTripFuel(b.start_odometer, endOdometer, kmPerLiter, pricePerLiter); // validates
      await completeBooking(db, b.id, { endOdometer, kmPerLiter, pricePerLiter, actualFuel, tip: tipCentavos });
      setError('');
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not complete the trip.');
    }
  }

  const done = b.end_odometer !== null;
  const net = bookingNet(b);

  return (
    <View>
      <Collapsible title="Trip information" summary={done ? `${b.distance_km} km` : 'In progress'}>
      <SummaryRow label="Status" value={done ? 'Completed' : b.start_odometer === null ? 'No odometer data' : 'In progress'} />
      <SummaryRow label="Starting odometer" value={b.start_odometer === null ? 'Not recorded' : `${b.start_odometer} km`} />
      <SummaryRow label="Ending odometer" value={done ? `${b.end_odometer} km` : 'Not yet'} />
      <SummaryRow label="Distance traveled" value={done ? `${b.distance_km} km` : 'Not yet'} />
      </Collapsible>

      {done && (
        <Collapsible title="Fuel information" summary={formatPeso(bookingFuelUsed(b) ?? 0)}>
          <SummaryRow label="Fuel efficiency" value={`${b.fuel_efficiency_km_per_l} km/L`} />
          <SummaryRow label="Fuel price" value={`${formatPeso(b.fuel_price_per_liter ?? 0)} / L`} />
          <SummaryRow label="Estimated fuel consumed" value={`${(b.fuel_liters ?? 0).toFixed(2)} L`} />
          <SummaryRow label="Estimated fuel expense" value={formatPeso(b.fuel_expense ?? 0)} />
          <SummaryRow label="Fuel expense per km" value={b.fuel_expense_per_km === null ? 'No distance' : `${formatPeso(b.fuel_expense_per_km)} / km`} />
          <SummaryRow label="Actual fuel expense" value={b.actual_fuel_expense === null ? 'Not entered' : formatPeso(b.actual_fuel_expense)} />
        </Collapsible>
      )}

      <Collapsible title="Commission" summary={formatPeso(b.commission_fee)}>
      <SummaryRow label="Input mode" value={b.source === 'DIRECT' ? 'None (Direct)' : b.commission_mode === 'MANUAL' ? 'Manual fee' : 'Percentage'} />
      <SummaryRow label="Booking amount" value={formatPeso(b.posted_payment)} />
      <SummaryRow label="Commission fee" value={formatPeso(b.commission_fee)} />
      <SummaryRow label="Actual percentage" value={`${percentText(b.posted_payment > 0 ? b.commission_fee / b.posted_payment : 0)}%`} />
      <SummaryRow label="Net after commission" value={formatPeso(b.posted_payment - b.commission_fee)} />
      </Collapsible>

      <Collapsible title="Profitability" summary={net === null ? 'Pending' : formatPeso(net)}>
      {net === null ? (
        <Text style={{ fontSize: 16 }}>Available once the ending odometer is entered.</Text>
      ) : (
        <>
          <SummaryRow label="Booking amount" value={formatPeso(b.posted_payment)} />
          {b.tip > 0 && <SummaryRow label="Tip" value={`+ ${formatPeso(b.tip)}`} />}
          <SummaryRow label="Commission" value={`- ${formatPeso(b.commission_fee)}`} />
          <SummaryRow label={b.actual_fuel_expense === null ? 'Fuel (estimated)' : 'Fuel (actual)'} value={`- ${formatPeso(bookingFuelUsed(b) ?? 0)}`} />
          <SummaryRow label="Net booking earnings" value={formatPeso(net)} bold />
        </>
      )}
      </Collapsible>

      {editable && b.start_odometer !== null && (
        <View style={{ gap: 8 }}>
          <Text style={heading}>{done ? 'Update trip' : 'Complete trip'}</Text>
          <Text>Ending odometer (km)</Text>
          <TextInput value={end} onChangeText={setEnd} keyboardType="decimal-pad" style={inputStyle} />
          <Text>Fuel efficiency (km per liter)</Text>
          <TextInput value={efficiency} onChangeText={setEfficiency} keyboardType="decimal-pad" style={inputStyle} />
          <Text>Fuel price (₱ per liter)</Text>
          <TextInput value={price} onChangeText={setPrice} keyboardType="decimal-pad" style={inputStyle} />
          <Text>Actual fuel expense (₱, optional)</Text>
          <TextInput value={actual} onChangeText={setActual} keyboardType="decimal-pad" style={inputStyle} />
          <Text>Tip from customer (₱, optional)</Text>
          <TextInput value={tip} onChangeText={setTip} keyboardType="decimal-pad" style={inputStyle} />
          {error !== '' && <Text style={{ color: '#dc2626', fontSize: 16 }}>{error}</Text>}
          <AppButton label={done ? 'Save trip changes' : 'Complete trip'} onPress={handleComplete} />
        </View>
      )}
    </View>
  );
}