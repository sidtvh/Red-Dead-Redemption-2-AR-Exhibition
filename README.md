# The Last Frontier — a Red Dead Redemption 2 WebAR Exhibition

An audio-first, museum-style WebAR experience that introduces **Red Dead Redemption 2** and the **1899 American Wild West** to a visitor who has never played a video game.

- **Zero build.** A-Frame 1.5.0 + MindAR Image Tracking 1.2.5 from CDNs, relative paths only, no bundler, no paid APIs. Runs on GitHub Pages, Netlify or any static host.
- **No media files.** Every sound is synthesized live with the **Web Audio API**. Every model is built in **Three.js**, and every image is painted onto **high-DPI `<canvas>` textures**. The only assets are the poster image and its MindAR tracking file.
- **Testable without a poster.** The **3D Poster Preview Mode** has orbit controls and a *Simulate Target Lost / Found* toggle.

---

## The visitor's journey

| Act | What happens | Built with |
| :-- | :-- | :-- |
| **I — "Can you guess where you are?"** | A dark, film-grained screen. The visitor presses **Enter the Frontier (Enable Sound)**. Six sound layers fade in one by one: wind in the pines, galloping hooves, a steam-train whistle, a campfire, a saloon piano with crowd murmur, and one distant revolver shot. Tapping a clue pill brings that sound forward and shows a one-line hint. **Reveal Where You Are** (or an automatic countdown that waits while the visitor is still exploring) stamps *"America, 1899"* on screen and opens the camera or the 3D Preview. | Web Audio synth, analyser-driven ink waveform, CSS reveal |
| **II — "You must be new around here…"** | When the poster is found, saloon doors covering it swing open, pine flats pop up, and a sun-ray halo and dust appear. A procedural **Sheriff** walks out onto a boardwalk. He wears a Stetson and a duster coat, carries a swinging lantern, and has a glowing brass star. He speaks in a typewriter dialogue banner with "voice" blips, then tips his hat. **Explore the Frontier** starts Act III. | Three.js models, canvas banner, spurs and boot-step Foley |
| **III — Four landmark stations** | Four pause-menu tiles appear at **+0.36H, +0.12H, −0.12H, −0.36H** on a zig-zag trail. Tapping one plays its sound effect and opens a floating **Spatial AR Panel** in the 3D scene. The panel has an animated duotone vignette, three tabs (*The West · The Game · Why It Matters*) and a handwritten note from Arthur's journal. The **Discovery Tracker** stamps each chapter, and the Sheriff says farewell at 4 / 4. | Canvas textures on planes, uv-mapped buttons, raycasting |

### The stations

1. **The Saloon & Living Town** (`+0.36H`). Diorama: bar counter, back-bar bottles, swinging batwing doors and a glowing whiskey bottle. Panel: *"A Living, Breathing World"*, covering frontier towns, NPC routines and reactive weather and mud.
2. **The Outlaw's Revolver** (`+0.12H`). Diorama: a single-action revolver turning on a velvet cushion, with a cylinder that indexes. Panel: *"Outlaws at the End of an Era"*, covering Arthur Morgan and the Van der Linde gang. **◎ Dead Eye** slows time to 22 %, grades the camera feed and the scene amber-red, adds a heartbeat and a muffled mix, and raises a fence of bottles. The visitor taps the bottles to paint `✕` marks. After three marks the bottles are shot and shatter, a ricochet sounds, and time snaps back. If the visitor doesn't tap, the marks are painted automatically after a few seconds.
3. **The Wolf & the Deer** (`−0.12H`). Diorama: a split-honor forest with a golden stag and a red-eyed wolf. Panel: *"The Honor System — Every Choice Matters"*, with an animated honor meter.
4. **The Campfire & Legacy** (`−0.36H`). Diorama: stone ring, crackling flames, a point light, rising embers and Dutch's ledger on a crate. Panel: *"Why Millions Call It a Masterpiece"*, with a stats grid driven by `assets/config.json`.

---

## Project structure

```text
rdr2arposter/
├── index.html            # A-Frame + MindAR scene, Act I overlay, HUD, Discovery Tracker
├── styles.css            # Catalogue × pause-menu styling, responsive, reduced-motion aware
├── app.js                # Audio synth, layout engine, procedural models, panels, raycasting, tracking
├── README.md
├── assets/
│   ├── config.json       # Paths, station layout, audio settings, editable fact figures
│   ├── poster.jpg        # The tracked poster (any vertical aspect ratio)
│   └── targets.mind      # MindAR target compiled from poster.jpg
└── scripts/
    └── inspect_poster.py # Prints poster size, H and every station coordinate
```

**Cleanup from the previous version:** delete `assets/videos/` (all three `.mp4` files and its README), `assets/models/` (the `.glb` files are no longer loaded), `assets/wolf_deer.jpg` and `scripts/generate_placeholder_poster.py`. Nothing references them any more, and the full-screen cinema modal is gone.

---

## Run it locally

Camera access needs **HTTPS or `localhost`**.

```bash
# from the project folder
python3 -m http.server 8080
# desktop: open http://localhost:8080
```

To test the camera on a phone, use an HTTPS tunnel or deploy, because phones refuse camera access over plain `http://` LAN addresses:

```bash
npx localtunnel --port 8080        # or: ngrok http 8080 / cloudflared tunnel --url http://localhost:8080
```

### Testing and grading without a poster

| URL | Behaviour |
| :-- | :-- |
| `/` | Full experience. Choose **Live AR** or **3D Preview** on the first screen. |
| `/?mode=preview` | Act I with **3D Preview** pre-selected. |
| `/?mode=preview&skipIntro=1` | Jumps straight into the 3D Preview. Audio unlocks on the first tap. |
| `/?mode=ar&skipIntro=1` | Jumps straight into the live camera. |

In the preview, **drag** to orbit, use the **wheel** or **pinch** to zoom, and **tap** to interact. A tap is any press that moves less than 12 px and lasts less than 0.7 s, so drags never trigger stations. **Simulate Target Lost / Found** fires the same handlers as MindAR's `targetLost` / `targetFound`:

- the exhibit hides,
- the "trail went cold" banner appears,
- typing pauses,
- an active Dead Eye is cancelled.

Everything resumes exactly where it left off.

In Live AR, if the poster hasn't been found after 25 s, a **3D Preview** button appears in the HUD. If the camera fails, the app falls back to the preview automatically.

For console debugging, `window.FRONTIER` exposes `appState`, `Flow`, `audio` and `applyPosterLayout`. For example, `FRONTIER.Flow.openStation('revolver')`.

---

## Poster, aspect ratio and tracking

At startup `app.js` reads `naturalHeight / naturalWidth` from `assets/poster.jpg` and sets **width = 1.0, height = H**. Every placement is a fraction of H: the frame, door covers, stations, boardwalk, Sheriff, Dead Eye fence and preview plane. If the poster is too short for four tiles, the tiles shrink so they never overlap. Run `python scripts/inspect_poster.py` to print the exact coordinates.

**Swapping the poster:**

1. Replace `assets/poster.jpg`.
2. Open the free [MindAR Image Target Compiler](https://hiukim.github.io/mind-ar-js-doc/tools/compile) and drop in the poster.
3. Press **Start**, then **Download compiled**.
4. Save the file as `assets/targets.mind`.

If `targets.mind` is missing, Live AR shows a "Telegraph Dispatch" with these steps and a button to open the preview.

To move the stations, edit `layout.stationY` (fractions of H) and `layout.stationX` (fractions of width, centre = 0) in `assets/config.json`.

---

## How it works (for the write-up)

- **Audio engine (`FrontierAudio`)**
  - Signal chain: six layer busses → focus gains → master → Dead Eye low-pass → compressor.
  - A convolver reverb uses a generated impulse. A feedback delay acts as the "canyon echo".
  - A 50 ms look-ahead scheduler places the gallop pattern, Poisson-timed fire crackles, a swung ragtime progression (C–F–A7–D7–G7), murmur "syllables" through formant band-passes, whistle blasts (a four-note chord with a pressure bend) and distant shots.
  - Dead Eye scales the scheduler's tempo and pitch, so the soundscape itself slows down.
- **Spatial panels.**
  - Panels are children of the tracked poster, so they move with tracking.
  - Each frame they are solved to sit between the poster and the camera, face the viewer, and fill a readable share of the screen.
  - They fly out of their station tile when opened and back into it when closed.
  - Buttons and tabs are hit-tested from the raycast's `uv` coordinates on the canvas.
  - Body text is set in Courier Prime and shrinks to fit. A screen-reader live region mirrors all banner and panel text.
- **Rendering.** Canvas textures are drawn at 2–3× device pixel ratio and redrawn once web fonts load. The animated vignette is a separate, smaller texture refreshed at 30 fps, so the large panel texture only re-uploads when a tab or hover changes.

### Facts used on the Legacy card

The figures live in `assets/config.json → facts`, so they can be updated without touching code.

- **Sales: 89 million+.** Take-Two reported this figure for the quarter ending September 30, 2026. The brief's "65 million" is out of date. Take-Two reported 61 million by December 2023 and 79 million by November 2025.
- **Awards: 175+ Game of the Year awards.**
- **Development: more than eight years.**
- **Cast: 1,200 actors.** This is a Guinness World Record for the largest cast in a video game.
- **Release: October 26, 2018.**

Red Dead Redemption 2 and its characters belong to Rockstar Games / Take-Two Interactive. This project is a non-commercial educational exhibit. The tracked poster is the only official artwork it uses, and every model, sound and illustration is original and generated at runtime.

---

## Browser notes

- **iOS Safari 15+ and Android Chrome.** The first button press unlocks Web Audio. In Live AR it also requests the camera early, so the permission prompt appears before the reveal.
- **Silent switch.** On iPhone, the ringer/silent switch can mute Web Audio. Ask visitors to switch it off or use headphones.
- **Reduced motion.** `prefers-reduced-motion` shortens the CSS animations.
