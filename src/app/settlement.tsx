import { ComponentRef, useCallback, useRef, useState } from 'react';
import { captureRef } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import { ScrollView, View } from 'react-native';
import { Text, TextInput } from '@/components/Themed';
import { colors } from '@/theme/colors';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import AppButton from '@/components/AppButton';
import ConfirmButton from '@/components/ConfirmButton';
import SummaryRow from '@/components/SummaryRow';
import { finalizeWorkingDay, getDayById, getOpenDay } from '@/db/workingDays';
import { getBookingsForDay } from '@/db/bookings';
import { getFeeTotalsForDay } from '@/db/bookingFees';
import { getExpenseTotals } from '@/db/expenses';
import { calculateSettlement } from '@/logic/settlement';
import { formatPeso, pesosToCentavos } from '@/logic/money';
import { Booking, WorkingDay } from '@/types';

const heading = { fontSize: 20, fontWeight: 'bold' as const, marginTop: 16 };

export default function Settlement() {
  const db = useSQLiteContext();
  const router = useRouter();
  const { dayId } = useLocalSearchParams<{ dayId?: string }>();

  const [day, setDay] = useState<WorkingDay | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [feeTotals, setFeeTotals] = useState<Record<number, number>>({});
  const [expenses, setExpenses] = useState({ counted: 0, recordOnly: 0 });
  const [finalOdo, setFinalOdo] = useState('');
  const [fuelPrice, setFuelPrice] = useState('');
  const [error, setError] = useState('');
  const reportRef = useRef<ComponentRef<typeof View>>(null);

  useFocusEffect(
    useCallback(() => {
      async function load() {
        const d = dayId ? await getDayById(db, Number(dayId)) : await getOpenDay(db);
        setDay(d);
        if (d) {
          setBookings(await getBookingsForDay(db, d.id));
          setFeeTotals(await getFeeTotalsForDay(db, d.id));
          setExpenses(await getExpenseTotals(db, d.id));
          if (d.end_odometer !== null) setFinalOdo(String(d.end_odometer));
          if (d.fuel_price_per_liter !== null) setFuelPrice((d.fuel_price_per_liter / 100).toFixed(2));
        }
        setLoaded(true);
      }
      load();
    }, [db, dayId])
  );

  if (!loaded) return null;

  if (!day) {
    return (
      <View style={{ flex: 1, padding: 24, backgroundColor: colors.background }}>
        <Text style={{ fontSize: 18 }}>There is no working day to settle. Start one from the Dashboard.</Text>
      </View>
    );
  }

  const isFinalized = day.status === 'FINALIZED';
  const odo = Number(finalOdo.replace(/,/g, ''));
  const odoValid = finalOdo.trim() !== '' && Number.isFinite(odo) && odo >= day.start_odometer;
  const price = isFinalized ? day.fuel_price_per_liter : pesosToCentavos(fuelPrice);
  const priceValid = price !== null && price > 0;
  const s =
    odoValid && priceValid
      ? calculateSettlement({ ...day, fuel_price_per_liter: price }, odo, bookings, feeTotals, expenses)
      : null;
  const missingFuelInfo = !day.fuel_efficiency_km_per_l || (isFinalized && !day.fuel_price_per_liter);

  async function handleFinalize() {
    if (!day || !odoValid || price === null || price <= 0) return;
    try {
      await finalizeWorkingDay(db, day.id, odo, price);
      router.replace({ pathname: '/settlement', params: { dayId: day.id } });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not finalize the day.');
    }
  }

  async function handleSaveImage() {
    try {
      const uri = await captureRef(reportRef, { format: 'png', result: 'tmpfile' });
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Save or send settlement' });
    } catch {
      setError('Could not create the image.');
    }
  }

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ paddingBottom: 24 }}
      keyboardShouldPersistTaps="handled"
    >
      {/* Everything inside this View appears in the PNG. */}
      <View ref={reportRef} collapsable={false} style={{ padding: 24, gap: 8, backgroundColor: colors.background }}>
      <Text style={{ fontSize: 22, fontWeight: 'bold' }}>
        {isFinalized ? 'Finalized settlement' : 'Daily settlement'} · {day.work_date}
      </Text>

      {missingFuelInfo && (
        <Text style={{ color: colors.danger, fontSize: 16 }}>
          This day has no fuel price or efficiency saved, so fuel cannot be calculated.
        </Text>
      )}

      <Text style={heading}>Odometer</Text>
      <SummaryRow label="Starting odometer" value={`${day.start_odometer} km`} />
      {isFinalized ? (
        <SummaryRow label="Final odometer" value={`${day.end_odometer} km`} />
      ) : (
        <>
          <Text style={{ fontSize: 16 }}>Final odometer (km)</Text>
          <TextInput
            value={finalOdo}
            onChangeText={(t) => {
              setFinalOdo(t);
              setError('');
            }}
            keyboardType="numeric"
            placeholder={`at least ${day.start_odometer}`}
            style={{ borderWidth: 1, borderColor: '#9ca3af', borderRadius: 8, padding: 12, fontSize: 20 }}
          />
          {finalOdo.trim() !== '' && !odoValid && (
            <Text style={{ color: colors.danger, fontSize: 16 }}>
              Enter a number that is not lower than the starting odometer ({day.start_odometer}).
            </Text>
          )}
          <Text style={{ fontSize: 16 }}>Gasoline price (₱ per liter)</Text>
          <TextInput
            value={fuelPrice}
            onChangeText={(t) => {
              setFuelPrice(t);
              setError('');
            }}
            keyboardType="decimal-pad"
            placeholder="Needed to finalize, e.g. 65.50"
            style={{ borderWidth: 1, borderColor: '#9ca3af', borderRadius: 8, padding: 12, fontSize: 20 }}
          />
        </>
      )}

      {s && (
        <>
          <Text style={heading}>Bookings</Text>
          <SummaryRow label="Bookings completed" value={String(s.bookingCount)} />
          <SummaryRow label="Original booking payments" value={formatPeso(s.postedTotal)} />
          <SummaryRow label="Additional fees" value={formatPeso(s.feesTotal)} />
          <SummaryRow label="Tips" value={formatPeso(s.tipsTotal)} />
          <SummaryRow label="Total customer payments (gross)" value={formatPeso(s.totalCustomerPayments)} bold />

          <Text style={heading}>Before fuel</Text>
          <SummaryRow label="Fees we paid up front" value={`- ${formatPeso(s.feesTotal)}`} />
          <SummaryRow label="Lalamove commission" value={`- ${formatPeso(s.commissionTotal)}`} />
          <SummaryRow label="Earnings before fuel" value={formatPeso(s.earningsBeforeFuel)} bold />

          <Text style={heading}>Fuel</Text>
          <SummaryRow label="Total distance" value={`${s.distanceKm} km`} />
          <SummaryRow label="Gasoline price" value={`${formatPeso(s.fuelPricePerLiter)} / L`} />
          <SummaryRow label="Vehicle efficiency" value={`${s.kmPerLiter} km/L`} />
          <SummaryRow label="Fuel from bookings" value={formatPeso(s.bookingFuel)} />
          <SummaryRow label={`Driving outside bookings (${s.unbookedKm} km, est.)`} value={formatPeso(s.unbookedFuel)} />
          <SummaryRow label="Estimated liters used" value={`${s.liters.toFixed(2)} L`} />
          <SummaryRow label="Total fuel expense" value={`- ${formatPeso(s.fuelExpense)}`} />
          <SummaryRow
            label="Gas cost per km (estimate)"
            value={s.fuelCostPerKm === null ? 'No distance' : `${formatPeso(s.fuelCostPerKm)} / km`}
            bold
          />
          {s.receiptCostPerKm !== null && (
            <SummaryRow label="Gas receipts per km" value={`${formatPeso(s.receiptCostPerKm)} / km`} />
          )}
          <SummaryRow label="Net earnings after fuel" value={formatPeso(s.netAfterFuel)} bold />

          <Text style={heading}>Other expenses</Text>
          <SummaryRow label="Other operating expenses" value={`- ${formatPeso(s.otherExpenses)}`} />
          <SummaryRow label="Final net earnings" value={formatPeso(s.finalNet)} bold />
          <SummaryRow label="Gas receipts (record only, not deducted)" value={formatPeso(s.gasReceipts)} muted />
        </>
      )}

      </View>

      <View style={{ paddingHorizontal: 24, gap: 8 }}>
      {isFinalized &&
        bookings.map((b) => (
          <AppButton
            key={b.id}
            label={`View booking #${b.id}`}
            onPress={() => router.push({ pathname: '/booking/[id]', params: { id: b.id } })}
          />
        ))}
      {isFinalized && s && <AppButton label="Save as PNG" onPress={handleSaveImage} />}

      {error !== '' && <Text style={{ color: colors.danger, fontSize: 16 }}>{error}</Text>}

      {!isFinalized && (
        <View style={{ marginTop: 24, gap: 8 }}>
          {s && s.incompleteCount > 0 && (
            <Text style={{ color: colors.danger, fontSize: 16 }}>
              {s.incompleteCount} booking(s) still need an ending odometer before you can finalize.
            </Text>
          )}
          {s && s.incompleteCount === 0 ? (
            <ConfirmButton
              label="Finalize working day"
              yesLabel="Yes, finalize"
              confirmText="Finalize this day? Bookings, fees and expenses can no longer be changed."
              onConfirm={handleFinalize}
            />
          ) : (
            <AppButton label="Finalize working day" onPress={() => {}} disabled />
          )}
        </View>
      )}
      </View>
    </ScrollView>
  );
}