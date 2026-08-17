# The Loo Yard

Offline **portable toilet hire** tycoon for Windows PC (or any browser).

Run a gravel yard: buy cabins, crew the wash bay, and hire them to tradie sites, markets, festivals, and farm weddings. Keep tanks pumped, graffiti off, and wear down — or go bankrupt.

- **Offline** — no install, no account, no internet
- **Original** — not affiliated with any real loo company
- Double-click the launcher

## Play

1. Double-click **`Launch-The-Loo-Yard-PC.bat`**
   - Opens Edge or Chrome in app mode
2. Or open **`www/index.html`** in a modern browser

## Play on Android

Sideload the debug APK after a Gradle build (same WebView host as Shardfall / Tryline):

```
sync-assets.bat
cd android
gradlew.bat assembleDebug
```

APK: `releases/The-Loo-Yard-debug.apk` (also at `android/app/build/outputs/apk/debug/app-debug.apk`)  
Package: `com.dglogan42.looyard.debug`  
Min SDK 24 · Target SDK 34 · JDK 17

Back: closes the week report, then returns to the title, then exits. Progress still saves in the WebView (`looyard_v1`).

Progress saves in the browser (`localStorage`, key `looyard_v1`).

The old one-file prototype is still at `portaloo_sim.html`.

## How to play

| Action | What it does |
|--------|----------------|
| **Take job** | Needs ready cabins + truck space (4 per truck). Hire is paid **every week** the cabins are out |
| **Wash dirty** | Cleaners wash 2 each. Enzyme doses wash more and shave wear |
| **Scrub graffiti** | $80 per tagged cabin, needs a cleaner |
| **Pump tanks** | $45 per cabin that came back heavy |
| **Repair** | Technician + $150 per broken cabin |
| **Service fleet** | $55 per yard cabin, drops wear (techs help) |
| **Advance week** | Wages, upkeep, jobs progress, weather, new board. Key `N` |

Season goal: **week 26**, **$28,000**, **reputation 72**. You can keep the yard open after.

## Cabins

| Type | Cost | Notes |
|------|------|--------|
| Standard | $1,200 | Blue workhorse |
| Deluxe | $2,400 | Hi-vis. Pays more, wears slower |
| Luxury Suite | $4,800 | Weddings / council days. Best pay |

## Project layout

```
portaloo sim/
├── Launch-The-Loo-Yard-PC.bat
├── sync-assets.bat
├── www/                       # game (PC + Android assets)
│   ├── index.html
│   ├── css/style.css
│   ├── img/icon.jpg
│   └── js/
├── android/                   # WebView host
├── portaloo_sim.html          # original one-file prototype
├── README.md
└── LICENSE
```

## Requirements

- Windows recommended for the `.bat` launcher
- Microsoft Edge or Google Chrome (or any modern browser)
- No Node/npm install required

## Stack

Static HTML, CSS, and JavaScript. No build step. CSS cabin models, no image pack.

## License

Original source and docs are under the **MIT License** — see [LICENSE](LICENSE).
