# FAST — Intermittent Fasting Tracker

A modern, privacy-focused **Intermittent Fasting, Hydration & Weight Tracker** with a clean Windows 11 desktop look. Runs as a standalone portable Windows `.exe` with system tray and global shortcuts (no installation required) or as an offline-ready web app / PWA.

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Electron](https://img.shields.io/badge/Desktop-Windows%2011%20Portable-564ed4.svg)](electron-builder.json)
[![React + TypeScript](https://img.shields.io/badge/React-TypeScript-229268.svg)](package.json)

## Screenshots

### Light Mode (Default)

![FAST Light Mode](docs/screenshot-light.png)

### Dark Mode

![FAST Dark Mode](docs/screenshot-dark.png)

## Features

- **Windows 11 Desktop Experience** — Clean Fluent-inspired neutral surfaces, custom scrollbars, modern app icon, and instant **Light / Dark** mode toggle.
- **Circular Fasting & Eating Timer** — Precision SVG progress ring with `tabular-nums` digits, live fasting/eating window tracking, physiological stage indicator, **Count down / Count up** toggle, and protocols (`16/8`, `18/6`, `20/4`, `OMAD`, and custom **FLEX**).
- **Water Intake Tracker** — Visual interactive glass grid, configurable daily goal (`1–30` glasses), quick-add buttons (`+250 ml`, `+500 ml`, `+750 ml`), entry editing/deletion, and automatic midnight reset.
- **Weight Log & Trend Chart** — Log daily weight in `kg` or `lbs` with a smooth SVG trend line, delta badge, and inline edit/delete history.
- **7-Day Activity & Fasting History** — Daily fasting bar chart, 7-day stats summary, streak counter, inline session notes, status toggle (`Completed` / `Partial`), duration editor, and **Export CSV** (native Windows Save dialog in the desktop app).
- **System Tray, Shortcuts & Alerts** — Minimizes to the Windows system tray, supports global shortcuts, native desktop notifications, water reminders, and subtle Web Audio milestone chimes.
- **100% Private & Offline** — All fasting logs, hydration entries, weight history, and settings stay strictly local on your device (backwards-compatible with v1 `fast_app_v1` data).

## Running on Windows (Portable — No Installation Required)

1. Double-click **`Start FAST.bat`** in this folder (automatically launches `release/FAST-Portable.exe` if built, or starts Electron locally), or run:
   ```bash
   npm start
   ```

## Building the Standalone Portable `.exe`

To package FAST into a single standalone Windows executable (`release/FAST-Portable.exe`) with the embedded modern icon:

```bash
npm install
npm run build:portable
```

The resulting `release/FAST-Portable.exe` can be copied anywhere or uploaded to GitHub Releases — no installer needed.

## Previous Linux Version (AppImage)

If you are on Linux, the previous **v1.1.0** release is still available as a portable **AppImage** (`FAST-1.1.0.AppImage`) on the [GitHub Releases page](https://github.com/Vojislav77/fast/releases):

```bash
chmod +x FAST-1.1.0.AppImage
./FAST-1.1.0.AppImage
```

## Keyboard Shortcuts (Desktop)

| Shortcut | Action |
| --- | --- |
| `Alt + Shift + F` | Show / Hide FAST window |
| `Ctrl + Shift + W` | Quick log one glass of water (+250 ml) |
| `Ctrl + Shift + E` | Jump to Weight log |

## System Tray

Right-click the tray icon to access:

- Show / Hide FAST
- Quick log water (+250 ml)
- Log weight
- View history
- Quit FAST

## Running as a Web App / PWA

You can also run or deploy the web frontend on its own:

```bash
npm install
npm run dev:vite       # Local dev server at http://localhost:5173
npm run build:renderer # Production static bundle in dist/
```

## Tech Stack

- **Desktop**: Electron 35 + `electron-builder` (Windows x64 Portable `.exe`)
- **Frontend**: React 18, TypeScript, Vite 6, Lucide Icons
- **Storage & Audio**: LocalStorage (backwards-compatible with v1 data), Web Audio API

## What's New in v2.0.0

- Complete Windows 11 Fluent UI redesign with Light & Dark modes and 2-column desktop Overview workspace
- New modern vector & multi-resolution Windows app icon (`icon.ico`, `icon.png`, `tray-icon.png`, `favicon.svg`)
- Standalone Windows 11 portable `.exe` build (`release/FAST-Portable.exe`) + `Start FAST.bat` launcher
- Inline editing for water, weight, and fasting history (replaced browser `prompt`/`confirm` dialogs)
- Added CSV export, session notes, physiological fasting stage indicator, count-up/count-down mode, and Web Audio milestone chimes

## License

MIT License — see [LICENSE](LICENSE) for details.
