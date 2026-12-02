# ProNegosyo AI — Mobile App

React Native + Expo SDK 51 mobile companion to the [kdt-aichatbot](https://github.com/kdt-data-solution/kdt-aichatbot) Laravel admin.

This repo was split out from the kdt-aichatbot monorepo on 2026-06-02. See the original repo for the Laravel backend.

---


The native mobile companion to the Laravel admin. Same backend, same API,
same login. Built for shop owners on-the-go and cashiers running the POS on
phone or tablet.

> **You are new to React.** This README assumes nothing. Each section tells
> you exactly what to type and what to expect.

---

## 1. Install Node + Expo CLI

You only do this once on a new computer.

1. Install **Node.js 20 LTS** from https://nodejs.org. (Verify with `node -v`.)
2. Install the Expo CLI globally:
   ```bash
   npm install -g expo-cli
   ```
3. On your phone, install the free **Expo Go** app
   ([iOS](https://apps.apple.com/app/expo-go/id982107779) /
   [Android](https://play.google.com/store/apps/details?id=host.exp.exponent)).

---

## 2. Point the app at your Laravel backend

The app connects to `https://negosyopro.com` by default. To use a local Laravel server during development, launch Expo with:

```sh
EXPO_PUBLIC_API_URL=http://192.168.1.10:8000 npx expo start
```

Replace `192.168.1.10` with your **computer's LAN IP** (the one your phone can
reach over Wi-Fi). On Windows run `ipconfig` and look for `IPv4 Address`.
Make sure your phone and computer are on the **same Wi-Fi network**.

> On a physical phone, `localhost` means the phone itself. Use a reachable LAN address.
> For an iOS simulator use `http://localhost:8000`; for an Android emulator use
> `http://10.0.2.2:8000`. Release builds use the HTTPS URL from `app.json` and
> ignore the development environment override.

---

## 3. Run the app

From this folder:

```bash
cd mobile
npm install
npm start
```

A QR code appears in the terminal.

- **iPhone**: open the Camera app and point at the QR code → "Open in Expo Go".
- **Android**: open the Expo Go app → "Scan QR code".

The app loads on your phone. Log in with the same email + password you use at
`http://your-laptop:8000/admin/login`.

While `npm start` is running, every save to a `.tsx` file hot-reloads on your
phone in ~1 second — no rebuild needed.

---

## 4. Where everything lives

```
mobile/
├── App.tsx                       Top-level: loads Raleway, mounts AuthProvider.
├── index.ts                      Expo entry point.
├── app.json                      Expo config (app name, icon, API URL).
├── package.json                  Dependencies.
├── tsconfig.json                 TypeScript config (strict mode off — gentler).
├── babel.config.js               Babel preset for Expo + reanimated.
├── assets/                       App icon, splash screen, fonts.
└── src/
    ├── config.ts                 HTTPS API default plus development EXPO_PUBLIC_API_URL override.
    ├── theme/                    Colors, typography (Raleway), spacing.
    ├── api/                      One file per API module:
    │   ├── client.ts             axios instance + setAuthToken().
    │   ├── auth.ts               login() + verifyToken().
    │   ├── dashboard.ts          getDashboardStats().
    │   └── pos.ts                listProducts().
    ├── auth/
    │   ├── storage.ts            Secure storage for the bearer token.
    │   └── AuthContext.tsx       React Context wrapping login / logout.
    ├── hooks/
    │   └── useResponsive.ts      isPhone / isTablet / breakpoint helper.
    ├── components/               Reusable building blocks:
    │   ├── ScreenContainer.tsx   Standard safe-area + background.
    │   ├── Card.tsx              Navy frosted card.
    │   ├── PrimaryButton.tsx     The sky-blue CTA.
    │   └── Stat.tsx              KPI tile (label / value / hint).
    ├── navigation/
    │   ├── RootNavigator.tsx     Picks Auth vs App based on token.
    │   ├── AuthStack.tsx         Just the Login screen.
    │   └── AppDrawer.tsx         Side drawer with every module.
    └── screens/
        ├── LoginScreen.tsx       Email + password sign-in.
        ├── DashboardScreen.tsx   Today's snapshot — pull-to-refresh.
        ├── POSScreen.tsx         ⭐ Responsive — phone tabs, tablet split.
        ├── OrdersScreen.tsx      Recent orders list.
        ├── LiveSellingScreen.tsx Stub for the operator workspace.
        ├── ConversationsScreen.tsx Stub.
        ├── InsightsScreen.tsx    VIP / at-risk / new-this-month tiles.
        └── PlaceholderScreen.tsx Stub used for not-yet-ported modules.
```

---

## 5. The POS screen — responsive design

`src/hooks/useResponsive.ts` returns `isPhone` / `isTablet` based on the
shorter window edge:

| Device                | shorter edge | Layout                              |
|-----------------------|--------------|-------------------------------------|
| iPhone 12 / 14 / 15   | ~390 dp      | **Phone** — tabs to swap catalog ↔ order |
| iPad Mini portrait    | 744 dp       | **Tablet** — two-column split        |
| iPad Pro 12.9 landscape | 1024 dp    | **Tablet** — two-column split        |

Catalog tile columns also auto-scale: 2 cols on phone, 3 on small tablets, 4
on larger tablets, 5 on iPad Pro landscape. Rotation re-flows automatically
because `useResponsive` re-renders on dimension changes.

Customer-facing keyboard handling is built in — tapping a tile while the
software keyboard is up doesn't lose focus or scroll position.

---

## 6. Adding a new screen

1. Create `src/screens/MyNewScreen.tsx`. Look at `OrdersScreen.tsx` for a
   simple list pattern or `DashboardScreen.tsx` for a stats pattern.
2. Add it to the drawer in `src/navigation/AppDrawer.tsx`:
   ```tsx
   <Drawer.Screen name="MyNew" component={MyNewScreen} />
   ```
3. Save. The drawer rebuilds automatically.

---

## 7. Calling a new API endpoint

1. Add a function in a file under `src/api/`, e.g. `src/api/customers.ts`:
   ```ts
   import { api } from './client';
   export async function listCustomers() {
       const res = await api.get('/api/v1/admin/customers');
       return res.data.data;
   }
   ```
2. Call it from a screen with `useEffect` + `useState`. The bearer token is
   already attached for you — no auth wiring per call.

---

## 8. Building for the App Store / Play Store

When you're ready to ship to real stores:

1. Sign up at https://expo.dev (free tier covers small projects).
2. Install EAS CLI: `npm install -g eas-cli`.
3. `eas login`, then `eas build:configure`.
4. Build:
   ```bash
   eas build --platform ios       # needs Apple Developer Program ($99/yr)
   eas build --platform android   # needs Google Play account ($25 one-time)
   ```
5. Submit:
   ```bash
   eas submit --platform ios
   eas submit --platform android
   ```

You don't need a Mac for the build — EAS Build runs on Expo's servers.

---

## 9. What's already wired

✅ Sign in / sign out (against `/api/v1/admin/auth/login`)
✅ Persisted session (token stays after closing the app)
✅ Side drawer with every planned module
✅ Dashboard with real KPI tiles
✅ POS Terminal — responsive grid, tap-to-add, qty +/−, total
✅ Recent orders list with pull-to-refresh
✅ Insights (VIP / at-risk)
✅ Raleway font everywhere
✅ Blue + white palette matching the web admin

## 10. What's next (planned)

- Payment screen wired to the Charge button
- Promo code input on POS
- Live Selling operator workspace ("Maria 25" claim entry)
- Conversations reader
- Payments review queue
- Customers + Suki Loyalty
- Bookings calendar
- Push notifications when new orders / payments arrive

Pull any of these forward by asking for it next.
