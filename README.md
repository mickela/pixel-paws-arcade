# 🐾 PixelPaws Arcade — Desktop Dog Companion & Minigame Overlay

> A frameless, transparent 2D desktop pet game and interactive minigame arcade built with **Electron**, **HTML5 Canvas**, and **Web Audio API**. Watch pixel-art pups walk directly on top of your desktop windows, react to system events, and play minigames!

---

## 🌟 Killer Features

- **🖼️ Frameless / Transparent Window**:
  - Operates directly over your desktop screen with zero borders or window background (`transparent: true`, `alwaysOnTop: true`).
  - Dynamic **mouse click-through** (`setIgnoreMouseEvents`) lets click events pass through transparent regions to underlying desktop apps while capturing interactions on the pet and UI controls.

- **🐶 4 Desktop Dog Breeds**:
  - **Cyber Pup**: Classic cyan-purple neon pup with floppy ears & wagging tail.
  - **Golden Retriever**: Warm gold retriever with floppy ears and fluffy tail.
  - **Shiba Inu**: Classic orange & white Shiba Inu with pointed ears & curled tail.
  - **Siberian Husky**: Slate-black coat with white face mask & piercing ice-blue eyes!

- **📌 System Tray Menu**:
  - Native OS menu bar icon (macOS Dark/Light mode template image compatible).
  - Quick action menu to feed bone treats 🦴, toggle laser mode 🚨, launch minigames 🎮, switch dog breeds 🎨, view badges 🏆, and reset pup position 🎯.

- **⚡ Real-World System Event Integration**:
  - **Battery Status Monitor**: Detects low laptop battery (<20%) to trigger an automatic napping state with floating `zZz` particles.
  - **Clipboard Observer**: Detects text copied to clipboard, spawning excited jumping animations and speech bubble notifications (`"Copied text!"`).

- **🧭 Movable & Snapable HUD Dock**:
  - **Free Drag-and-Drop**: Drag the `⋮⋮` handle to place the HUD anywhere on screen.
  - **Position Snap (`📍 Pos`)**: One-click snap to **Bottom**, **Top**, **Left**, or **Right** screen edges.
  - **Close & Re-open (`✖`)**: Hide the dock anytime; a floating `🐶` button or system tray trigger brings it back instantly.

- **🎮 3 Desktop Minigames**:
  - **Laser Blitz**: Click rapid laser targets across your desktop with score combos.
  - **Treat Catcher**: Catch falling bone treats dropping from the top of your screen.
  - **Glitch Dodge**: Dodge falling system glitches while collecting glowing data orbs.

- **🎵 Procedural Web Audio API Sound**:
  - Custom Web Audio API synthesizer generating puppy barks ("Woof! Arf!"), treat crunching, laser zaps, score chimes, and achievement fanfare with zero external audio assets.

- **💾 Local Persistence & Badges**:
  - Automatically saves high scores, pet level/XP, hunger/happiness meters, and unlocked achievement badges directly to disk (`pixel_paws_save.json`).

---

## 🚀 Quick Start

### Prerequisites
- [Node.js](https://nodejs.org/) (v16+ recommended)
- npm or yarn

### Installation & Run

1. Clone or navigate to the project directory:
   ```bash
   git clone https://github.com/mickela/pixel-paws-arcade.git
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start PixelPaws Arcade:
   ```bash
   npm start
   ```

---

## 🛠️ Project Structure

```
pixel-paws-arcade/
├── package.json               # Dependencies & npm scripts
├── main.js                    # Electron main process (transparent window, tray, clipboard observer, IPC)
├── preload.js                 # ContextBridge exposing secure system APIs
├── LICENSE                    # MIT License
├── README.md                  # Project documentation
├── scripts/
│   └── generate_dog_icons.js  # Script generating macOS template tray icon & app icon PNGs
└── src/
    ├── index.html             # Main transparent canvas overlay & glass HUD dock
    ├── styles/
    │   └── main.css           # Glassmorphism design system & dock animation styling
    ├── game/
    │   ├── audio.js           # Web Audio API spatial synthesizer & puppy barks generator
    │   ├── storage.js         # Local disk persistence & achievement tracker
    │   ├── pet.js             # Companion AI state machine & 60 FPS pixel dog renderers
    │   ├── minigames.js       # Laser Blitz, Treat Catcher, Glitch Dodge minigame engine
    │   └── engine.js          # HTML5 Canvas loop, hit testing & particle engine
    └── ui/
        └── hud.js             # Movable HUD dock controller & modal managers
```

---

## 📜 License

This project is licensed under the [MIT License](LICENSE).
