# RideTrace — Mobile Application (Expo + TypeScript)

The **RideTrace Mobile App** is a single, role-based mobile application (Rider & Guardian) built with **React Native**, **Expo (SDK 58)**, and **TypeScript**, featuring a clean Light Mode interface connected to **Firebase Realtime Database**.

## Key Screens

1. **Sign In & Role Selection (`SignInScreen.tsx`):** Rider (Owner) and Guardian sign-in with automatic bike matching by verified `owner_email` or Guardian invite code.
2. **Rider Home Dashboard (`HomeScreen.tsx`):** Live 4G/online status, Ride Safety Score ring, 2x2 real-time telemetry grid (Speed, Lean Angle, Engine Temp, Backup Battery), Plug-and-Play Add-on status (Handlebar Monitor & Emission Module), and quick GPS link.
3. **Live Map (`LiveMapScreen.tsx`):** Full-bleed Google Map (`react-native-maps`) with live motorcycle location marker, route polyline, floating speed/lean pill, recenter button, and live trip sharing.
4. **Trips & Analytics (`TripsScreen.tsx`):** Weekly riding distance, average safety score, and recent ride cards with detected events.
5. **Emission Pre-Check (`EmissionScreen.tsx`):** Guided idle test with CO, HC, CO₂, and Smoke Opacity threshold progress bars, BME280 ambient temperature/humidity, and Pass/Borderline/Fail pre-test verdict.
6. **Guardians & Privacy (`ProfileGuardiansScreen.tsx`):** Scannable Guardian Invite QR code, monospace invite code, live Firebase Guardian list with Add & Revoke controls, and SMS Crash Fallback toggle.
7. **Crash Countdown Modal (`CrashAlertModal.tsx`):** 30-second countdown overlay triggered when `crash_state: true` is detected, with **"I'm OK — Cancel Alert"** and **"Send Emergency SOS Now"** actions.

## Getting Started

```bash
cd code/ridetrace_app
npm install
cp .env.example .env
# Add your EXPO_PUBLIC_FIREBASE_DATABASE_URL inside .env
npx expo start --tunnel
```

Scan the QR code using the **Expo Go** app on Android or iOS.
