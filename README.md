# Arise

A to-do list and routine planner for iOS and Android. Adding, completing, editing and deleting tasks each take a tap or two, and routines let you plan a 7–90 day goal and follow your progress on a calendar heatmap.

<p align="center">
  <img src="docs/screenshots/today-dark.png" width="220" alt="Today screen in dark mode" />
  <img src="docs/screenshots/routine-progress-dark.png" width="220" alt="Routine progress with calendar heatmap" />
  <img src="docs/screenshots/today-light.png" width="220" alt="Today screen in light mode" />
</p>

## Features

### Tasks
- **Quick add**: tap **+**, type a title and press Enter or **Add**. Due date and priority are optional.
- **Complete**: tap the circle. It pops, the title is crossed out, and the task moves into a Completed section you can collapse. Tap again to mark it not done.
- **Edit**: tap a task to change its title, due date or priority. Changes save immediately.
- **Delete**: swipe left, or long-press for the actions menu. An **Undo** message appears for five seconds; there are no confirmation pop-ups.
- **Today** and **All Tasks** views, with a progress ring showing done out of total.

### Routines
- Choose a length (7, 14, 21, 30, 60 or 90 days, or any number up to 365) and a start date.
- **Same every day**, or **different by weekday** (repeats every week), on the days you pick.
- **Copy a day to other days**: “Copy Monday to…” one or more days, adding to or replacing what's there, and untick tasks you don't want copied. Copies are independent, so you only edit what's different.
- Routine tasks appear in **Today** next to your one-off tasks.

### Progress
- **Calendar heatmap** across the whole routine: darker means more done that day.
- Current and best **streak**, overall **completion**, and **per-task consistency** so you can see which habit slips.
- This week's days as small **rings** on the Today screen.

<p align="center">
  <img src="docs/screenshots/routines-light.png" width="220" alt="Routines list" />
  <img src="docs/screenshots/copy-day.png" width="220" alt="Copy a day's tasks to other days" />
</p>

### Everywhere
- Light, dark or automatic appearance.
- Everything is saved on the device and still there when you reopen the app.
- Accessible labels, large touch targets, haptic feedback and smooth animations.

## Install on Android

Download the latest `.apk` from [Releases](https://github.com/MuhammedAslam-S/Arise/releases) on your phone and open it. Android will ask you to allow installs from your browser or file manager the first time.

New releases are built by GitHub Actions: push a tag such as `v1.0.1`, or run the **Android APK** workflow from the Actions tab with a version, and the APK is attached to a new release.

## Getting started

Requirements: [Node.js](https://nodejs.org) 20 or newer, and the **Expo Go** app on your phone ([iOS](https://apps.apple.com/app/expo-go/id982107779) / [Android](https://play.google.com/store/apps/details?id=host.exp.exponent)).

```bash
git clone https://github.com/MuhammedAslam-S/Arise.git
cd Arise
npm install
npx expo start
```

Scan the QR code with your phone's camera (iOS) or the Expo Go app (Android). In the terminal you can also press `i` for the iOS simulator, `a` for an Android emulator, or `w` for a browser preview.

| Script | What it does |
| --- | --- |
| `npm start` | Start the development server |
| `npm run typecheck` | Check TypeScript types |
| `npm run lint` | Run ESLint |

## Tech stack

[Expo](https://expo.dev) SDK 58 · React Native · TypeScript · Reanimated · Gesture Handler · AsyncStorage · react-native-svg

## Project structure

```
App.tsx              Navigation, tabs and task actions
src/
  store/             App state (reducer + on-device storage), types, routine calculations
  screens/           Tasks, Routines, Routine progress, Routine editor, Routine form
  sheets/            Quick add, Edit task, Actions menu, Routine task, Copy day
  components/        Task row, checkbox, bottom sheet, toast, heatmap and charts, UI basics
  utils/             Date helpers
docs/screenshots/    Images used in this README
```

## License

[MIT](LICENSE) © 2026 Muhammed Aslam S
