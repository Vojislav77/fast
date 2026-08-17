## FAST — Intermittent Fasting Tracker

<img width="91" height="21" alt="image" src="https://github.com/user-attachments/assets/94127b3a-3353-4e64-ae05-dbe9d3b43778" /> <img width="79" height="21" alt="image" src="https://github.com/user-attachments/assets/b2419950-12c0-41f0-9ff1-f9d0a1b99689" /> <img width="97" height="21" alt="image" src="https://github.com/user-attachments/assets/05f75b37-0809-42f2-b579-9c6ddbc46f11" />

### v1.1.0 — Fixed: App icon now shows in titlebar and KDE Plasma taskbar


## A beautiful, feature-rich intermittent fasting tracker with system tray support.

<img width="823" height="1229" alt="fast-appimage-1" src="https://github.com/user-attachments/assets/bbc64a04-d9ef-4d4e-9a07-e060e38b6fa8" />

<details>

<summary>All Screenshots</summary>

### WebApp
<img width="542" height="1243" alt="fast-browser-1" src="https://github.com/user-attachments/assets/0fa35e94-5217-478f-80bf-11c0896fcefc" /><img width="502" height="707" alt="fast-browser-2" src="https://github.com/user-attachments/assets/e96fda09-fa7f-4bba-995d-998b93e41849" /><img width="524" height="671" alt="fast-browser-3" src="https://github.com/user-attachments/assets/3507ba6d-df13-43ea-bf67-06bdf823ccf7" /><img width="528" height="398" alt="fast-browser-4" src="https://github.com/user-attachments/assets/984bbb59-ec0c-4242-a5a1-9cf9f85b2a9d" /><img width="529" height="702" alt="fast-browser-5" src="https://github.com/user-attachments/assets/27ee5a20-a723-4e8f-81c0-933fa5c3be31" />

### AppImage
<img width="823" height="1229" alt="fast-appimage-1" src="https://github.com/user-attachments/assets/bbc64a04-d9ef-4d4e-9a07-e060e38b6fa8" /><img width="340" height="312" alt="fast-appimage-2" src="https://github.com/user-attachments/assets/ea421cf9-604c-4601-9f54-ece202621b2a" />

</details>


## Features

- **Fasting Timer** - Multiple protocols (16/8, 18/6, 20/4, OMAD, FLEX)
- **Water Tracker** - Log daily water intake with visual cups
- **Weight Log** - Track weight with mini chart
- **Fast History** - Complete history with edit/delete
- **Streak Counter** - Track your fasting streak
- **System Tray** - Runs in background with quick actions
- **Dark/Light Theme** - Easy on the eyes
- **Notifications** - Reminders for fasting/eating windows
- **Native Linux App** - AppImage for Linux

## Installation

**AppImage (Portable)**
    
    chmod +x FAST-1.1.0.AppImage
    ./FAST-1.1.0.AppImage

**From Source**
    
    git clone https://github.com/yourusername/fast-tracker.git
    cd fast-tracker
    npm install
    npm start

**Keyboard Shortcuts**

| Shortcut | Action |
| --- | --- |
| Alt+Shift+F | Show/Hide app (global) |
| Ctrl+Shift+W | Quick log water |
| Ctrl+Shift+E | Quick log weight |


**System Tray**

Right-click the tray icon to access:

- Show/Hide app
- Quick log water/weight
- View history
- GitHub link
- Quit


**Tech Stack**

- Electron - Desktop framework
- Vanilla JavaScript - No frameworks needed
- CSS Variables - Dark/Light theme
- LocalStorage - Data persistence

**License**

MIT License - see [LICENSE](https://github.com/Vojislav77/fast/blob/main/LICENSE) for details

## What's New in v1.1.0

- **Fixed: App icon in titlebar** — Icon now loads via `fs.readFileSync` + `nativeImage.createFromBuffer` instead of file path, which fixes silent failures on read-only AppImage (squashfs) filesystems
- **Fixed: KDE Plasma taskbar icon** — Auto-installs `.desktop` file and icon to `~/.local/share/` on first launch so Plasma can match the running window to the correct icon
- **Fixed: Broken icon theme directory** — Replaced invalid `0x0` hicolor directory with properly sized icons (16x16 through 512x512)
- **Fixed: Icon packed inside asar** — Moved icon to `extraResources` (outside asar) for reliable filesystem access
- **Added: Debug logging** — Writes diagnostics to `/tmp/fast-tracker-debug.log` for troubleshooting

## What's New in v1.0.0

Initial release with fasting timer, water tracker, weight log, system tray, dark/light theme, and notifications.

**Contributing**
    
    1. Fork the repository
    2. Create a feature branch (git checkout -b feature/amazing-feature)
    3. Commit your changes (git commit -m 'Add amazing feature')
    4. Push to the branch (git push origin feature/amazing-feature)
    5. Open a Pull Request

**Support**

- [Report Issue](https://github.com/Vojislav77/fast/issues)
- [GitHub Repository](https://github.com/Vojislav77)

Made with ❤️ by Vojislav77
