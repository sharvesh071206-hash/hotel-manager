# Hotel Manager

A polished 2D Canvas hospitality strategy game built with vanilla HTML, CSS, and ES-module JavaScript.

## Game Objective

Manage your hotel lobby, rooms, and staff to welcome arriving guests, match them to suitable rooms, and fulfill their changing service requests before time runs out:

- **Level 1 — Grand Lobby Opening**: A relaxed 3-room introduction with an interactive 4-step guided tutorial. Complete **5 requests** while keeping hotel satisfaction at **50% or higher** to unlock Level 2.
- **Level 2 — Peak Season Rush**: A larger 6-room hotel with tighter request deadlines, faster guest arrivals, and **shifting corridor geometry** between rounds. Complete **10 requests** with at least **65% satisfaction** before the countdown ends.

## Controls

- **Select or Drag Guests**: Click a guest card in **Guest Requests** (or click a guest in the lobby) and click an **Available** room on the floor plan or **Rooms** list—or drag a guest card directly onto a room.
- **Dispatch Services**: Select **Room Cleaning**, **Room Service**, or **Fresh Towels** under **Services & Staff**, then click the target room (or select a checked-in guest first and click the service).
- **Pause / Resume**: Click **Pause** in the top HUD or press `Esc`.

## Opening & Running the Project

Because the game uses native ES modules (`<script type="module">`), serve the folder over a local HTTP server rather than opening `index.html` directly via `file://`:

```bash
# Option 1: Python
python -m http.server 8000

# Option 2: Node.js
npx serve .
```

Then open `http://localhost:8000` (or the port printed by `serve`) in your browser.
