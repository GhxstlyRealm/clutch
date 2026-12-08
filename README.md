# CLUTCH 3.3

A first-person 3D arcade energy-tag game that runs in the browser. Valorant-inspired movement, sensitivity and presentation, set in an original Mediterranean courtyard map ("Solace").

**Play:** https://ghxstlyrealm.github.io/clutch/

## Features
- Custom WebGL2 renderer: real-time sun shadows, lighting, generated textures, no downloads
- Practice against a bot (Easy / Normal / Hard) or play a friend online
- Private online rooms with 6-character codes or invite links (`?room=CODE`), peer-to-peer over WebRTC
- Valorant-matched sensitivity: enter your Valorant sens and PC DPI; measure any device's DPI and it is converted automatically (same cm/360)
- Mobile and tablet: touch joystick, drag-to-aim, on-screen buttons you can move and resize, adjustable aim assist (touch players only)
- Rebindable keys and mouse buttons on PC (two binds per action)
- Wallbangs: bullets pierce wood easily and stone only at thin points such as building corners; each weapon has its own penetration power
- First to 13 rounds, 100 health + 50 shield, four primaries (Vanta rifle, Wasp SMG, Scatter shotgun, Lance marksman), Spark sidearm and Glide thruster; match point and overtime (win by two, sudden death at 15-15)

## Online play notes
Matchmaking uses the free public PeerJS broker, then players connect directly. Most home and mobile networks connect fine. Very strict networks (some schools, offices, carrier-grade NAT) block direct connections: add a TURN relay in **Settings › Network** on both devices (a free tier is available from providers such as Metered or Cloudflare Calls).

## Project layout
- `index.html`: the built game (this is what GitHub Pages serves)
- `src/`: source modules (`engine`, `textures`, `map`, `models`, `game`, `ai`, `audio`, `render`, `sens`, `binds`, `touch`, `net`, `ui`) and `template.html`
- `build.py`: concatenates `src/` into `index.html` (`python3 build.py`)
