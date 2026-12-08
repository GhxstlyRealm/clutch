# CLUTCH 3.4

A first-person 3D arcade energy-tag game that runs in the browser. Valorant-inspired movement, sensitivity and presentation, set in an original Mediterranean courtyard map ("Solace").

**Play:** https://ghxstlyrealm.github.io/clutch/

## Features
- Custom WebGL2 renderer: real-time sun shadows, lighting, generated textures, no downloads
- Practice against a bot (Easy / Normal / Hard) or play a friend online
- Private online rooms with 6-character codes or invite links (`?room=CODE`), peer-to-peer over WebRTC
- Valorant-matched sensitivity: enter your Valorant sens and PC DPI; measure any device's DPI and it is converted automatically (same cm/360)
- Mobile and tablet: touch joystick, drag-to-aim, on-screen buttons you can move and resize, adjustable aim assist (touch players only)
- Accounts with usernames, friends (requests, online status, one-tap invites) and a career with every match, a round-by-round timeline and highlighted rounds
- Rebindable keys and mouse buttons on PC (two binds per action)
- Wallbangs: bullets pierce wood easily and stone only at thin points such as building corners; each weapon has its own penetration power
- First to 13 rounds, 100 health + 50 shield, four primaries (Vanta rifle, Wasp SMG, Scatter shotgun, Lance marksman), Spark sidearm and Glide thruster; match point and overtime (win by two, sudden death at 15-15)

## Online play notes
Matchmaking uses the free public PeerJS broker, then players connect directly. Most home and mobile networks connect fine. Very strict networks (some schools, offices, carrier-grade NAT) block direct connections: add a TURN relay in **Settings › Network** on both devices (a free tier is available from providers such as Metered or Cloudflare Calls).

## Project layout
- `index.html`: the built game (this is what GitHub Pages serves)
- `src/`: source modules (`engine`, `textures`, `map`, `models`, `game`, `ai`, `audio`, `render`, `sens`, `binds`, `touch`, `net`, `cloud`, `career`, `social`, `ui`) and `template.html`
- `build.py`: concatenates `src/` into `index.html` (`python3 build.py`)

## Accounts setup (Firebase, free)
Accounts, friends and cloud careers use Firebase Authentication and Cloud Firestore on the free Spark plan.
Until `FIREBASE_CONFIG` in `src/cloud.js` is filled in, the game keeps a local profile and a career saved on each device.
1. Create a project at console.firebase.google.com (Analytics not needed).
2. Build > Authentication > Get started > enable **Email/Password**. Usernames are mapped to internal addresses; no real emails are used.
3. Build > Firestore Database > Create database (production mode, a nearby region).
4. Firestore > Rules: paste `firestore.rules` from this repo and Publish.
5. Project settings > Your apps > Web (</>): register an app and copy the `firebaseConfig` object into `FIREBASE_CONFIG`, then run `python3 build.py`.
The web config is not a secret; access is controlled by the rules.
