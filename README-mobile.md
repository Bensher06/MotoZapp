## MotoZapp Mobile (React Native / Expo)

This folder contains a React Native (Expo) version of the MotoZapp customer app that mirrors the main flows of the web app:

- **Auth**: Login, Sign Up, Profile Setup (onboarding)
- **Main experience**: Home, Marketplace, Mechanic Finder (placeholder), Service Booking (placeholder), Dashboard
- **Cart**: Simple in-memory cart with total calculation

### How to run

1. Install dependencies:

```bash
cd moto-zapp-mobile
npm install
```

2. Start the Expo dev server:

```bash
npm start
```

3. Open the app on:

- Expo Go on a physical device (scan the QR code), or
- Android Emulator / iOS Simulator.

### Tech stack

- **Expo** (React Native)
- **React Navigation** (stack + bottom tabs)
- **AsyncStorage** for persisting the authenticated user
- **Context API** for auth, cart, and notifications

The screens and flows follow the same structure and naming as the web React app so that it’s easy to add more details or copy business logic between the two.


