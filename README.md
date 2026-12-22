# Triple JDC Trucking Recorder

Triple JDC Trucking Recorder is a mobile-first Expo application for recording a truck's daily operations. It helps drivers and operators track working days, Lalamove and direct bookings, booking fees, operating expenses, odometer readings, fuel costs, and daily or period earnings.

The app uses a local SQLite database, so records are available on the device without an account or internet connection.

## Features

- Start and finalize one working day at a time
- Record starting and final odometer readings
- Save today's gasoline price and configure vehicle fuel efficiency
- Create, edit, and remove Lalamove or direct bookings
- Track pickup and drop-off locations, distance, payment, and booking-specific fees
- Record operating expenses and optional gas receipts
- Calculate booking earnings, estimated fuel usage, and final net earnings
- Review finalized days and grouped weekly or monthly reports
- Store all monetary values accurately in centavos

## Daily workflow

1. Open **Dashboard** and start a working day.
2. Enter the starting odometer reading and current gasoline price per liter.
3. Add bookings and any SLEX toll, RFID, entry, parking, or other reimbursable fees.
4. Add operating expenses such as allowances, food, parking, or miscellaneous costs.
5. Record the final odometer reading and review the settlement.
6. Finalize the working day. Finalized records cannot be changed through the app.

The settlement calculation includes:

- Customer payment totals
- Booking fees paid upfront
- Lalamove commission
- Earnings before fuel
- Fuel usage based on odometer distance and vehicle efficiency
- Other operating expenses
- Final net earnings

Gas receipts can be saved for reference, but they are not deducted a second time from earnings.

## Tech stack

- Expo SDK 58
- React Native 0.88
- React 19
- Expo Router
- Expo SQLite
- TypeScript
- EAS Build

## Requirements

- Node.js
- npm
- Expo CLI through `npx`
- Android Studio and an Android emulator, Xcode and an iOS simulator, or Expo Go

## Getting started

Install dependencies:

```bash
npm install
```

Start the Expo development server:

```bash
npx expo start
```

Then open the app through Expo Go, a development build, or a platform simulator.

For a specific platform:

```bash
npx expo start --android
npx expo start --ios
npx expo start --web
```

## Validation

Run the available lint and TypeScript checks before submitting changes:

```bash
npm run lint
npx tsc --noEmit
```

## Project structure

```text
src/
  app/          Expo Router screens and layouts
  components/   Reusable interface components
  db/           SQLite schema, migrations, and data access
  logic/        Calculations, formatting, reports, and categories
  types/        Shared TypeScript types
assets/         App icons and splash artwork
```

## EAS builds

The project includes an `eas.json` configuration with development, preview, and production build profiles.

```bash
npx eas-cli@latest build --profile development
npx eas-cli@latest build --profile preview
npx eas-cli@latest build --profile production
```

The preview profile creates an internal Android APK. The production profile uses remote app version management and automatic version incrementing.

## Data storage

Data is stored locally through Expo SQLite in tables for working days, bookings, booking fees, expenses, and settings. Database migrations are applied automatically when the app starts.

Uninstalling the app or clearing its local storage removes its recorded data. Export or backup functionality is not included in the current version.
