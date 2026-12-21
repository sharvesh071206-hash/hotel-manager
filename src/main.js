import { createInitialState, GAME_STATUS, resetLevelState } from './state.js';
import { getLevelConfig } from './levels.js';
import { HotelRenderer } from './renderer.js';
import { OverlayManager } from './ui/overlays.js';
import { createGuest, resetEntityCounters, updateCharacters } from './entities.js';
import { renderGuestQueue, renderRoomPanel } from './ui/panels.js';
import { assignGuestToRoom } from './logic/assignment.js';

class HotelManagerGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.renderer = new HotelRenderer(this.canvas);
    this.state = createInitialState(1);
    this.lastTimestamp = 0;

    this.hudElements = {
      level: document.getElementById('hud-level'),
      score: document.getElementById('hud-score'),
      timer: document.getElementById('hud-timer'),
      satisfaction: document.getElementById('hud-satisfaction'),
      requests: document.getElementById('hud-requests'),
      pauseBtn: document.getElementById('btn-pause'),
    };
    this.roomListEl = document.getElementById('room-list');
    this.guestQueueEl = document.getElementById('guest-queue');
    this.guestCountBadgeEl = document.getElementById('guest-count-badge');
    this.stageHintEl = document.getElementById('stage-hint');

    this.overlays = new OverlayManager(document.getElementById('overlay-root'), {
      onStartLevel: (levelNumber) => this.startLevel(levelNumber),
    });

    this.bindEvents();
    this.renderer.resize();
    this.startLevel(1);
    this.state.status = GAME_STATUS.TITLE;
    this.syncHud();
    this.renderPanels();
    this.overlays.render(this.state);
    requestAnimationFrame((ts) => this.loop(ts));
  }

  bindEvents() {
    window.addEventListener('resize', () => this.renderer.resize());
    this.hudElements.pauseBtn.addEventListener('click', () => this.togglePause());

    this.canvas.addEventListener('click', (e) => this.handleCanvasClick(e));
    this.canvas.addEventListener('dragover', (e) => e.preventDefault());
    this.canvas.addEventListener('drop', (e) => {
      e.preventDefault();
      const guestId = e.dataTransfer.getData('text/plain') || this.state.selectedGuestId;
      const world = this.renderer.screenToWorld(e.clientX, e.clientY);
      const room = this.findRoomAt(world.x, world.y);
      if (guestId && room) {
        this.tryAssignGuest(guestId, room.id);
      }
    });
  }

  findRoomAt(wx, wy) {
    return this.state.rooms.find((r) => {
      const { x, y, w, h } = r.bounds;
      return wx >= x && wx <= x + w && wy >= y && wy <= y + h;
    });
  }

  handleCanvasClick(e) {
    if (this.state.status !== GAME_STATUS.PLAYING) return;
    const world = this.renderer.screenToWorld(e.clientX, e.clientY);

    const clickedGuest = this.state.guests.find(
      (g) => !g.completed && Math.hypot(g.x - world.x, g.y - world.y) <= 22
    );
    if (clickedGuest) {
      this.selectGuest(clickedGuest.id);
      return;
    }

    const clickedRoom = this.findRoomAt(world.x, world.y);
    if (clickedRoom && this.state.selectedGuestId) {
      this.tryAssignGuest(this.state.selectedGuestId, clickedRoom.id);
    }
  }

  tryAssignGuest(guestId, roomId) {
    const result = assignGuestToRoom(this.state, guestId, roomId);
    this.setStageFeedback(result.message, result.ok ? 'success' : 'error');
    this.renderPanels();
  }

  setStageFeedback(message, tone = 'neutral') {
    if (!this.stageHintEl) return;
    this.stageHintEl.textContent = message;
    this.stageHintEl.dataset.tone = tone;
  }

  startLevel(levelNumber) {
    const config = getLevelConfig(levelNumber);
    resetEntityCounters();
    resetLevelState(this.state, config);
    this.state.guests.push(
      createGuest({ slotIndex: 0 }),
      createGuest({ slotIndex: 1 })
    );
    this.syncHud();
    this.renderPanels();
    this.overlays.render(this.state);
  }

  selectGuest(guestId, forceSelect = false) {
    this.state.selectedGuestId =
      !forceSelect && this.state.selectedGuestId === guestId ? null : guestId;
    this.renderPanels();
  }

  renderPanels() {
    renderGuestQueue(this.guestQueueEl, this.guestCountBadgeEl, this.state, (id, force) =>
      this.selectGuest(id, force)
    );
    renderRoomPanel(this.roomListEl, this.state, {
      onSelectRoom: (roomId) => {
        if (this.state.selectedGuestId) {
          this.tryAssignGuest(this.state.selectedGuestId, roomId);
        }
      },
      onAssignGuestToRoom: (guestId, roomId) => this.tryAssignGuest(guestId, roomId),
    });
  }

  togglePause() {
    if (this.state.status === GAME_STATUS.PLAYING) {
      this.state.status = GAME_STATUS.PAUSED;
    } else if (this.state.status === GAME_STATUS.PAUSED) {
      this.state.status = GAME_STATUS.PLAYING;
    }
    this.syncHud();
  }

  update(dt) {
    if (this.state.status !== GAME_STATUS.PLAYING) {
      return;
    }

    this.state.timer.elapsed += dt;
    this.state.timer.remaining = Math.max(0, this.state.timer.remaining - dt);

    updateCharacters(this.state, dt);

    if (this.state.timer.remaining <= 0) {
      this.evaluateEndOfTimer();
    }
  }

  evaluateEndOfTimer() {
    const { completedRequests, targetRequests, minSatisfaction } = this.state.objective;
    const metObjective =
      completedRequests >= targetRequests && this.state.hotelSatisfaction >= minSatisfaction;
    this.state.status = metObjective ? GAME_STATUS.WON : GAME_STATUS.LOST;
  }

  syncHud() {
    const mins = Math.floor(this.state.timer.remaining / 60);
    const secs = Math.floor(this.state.timer.remaining % 60);
    const formattedTime = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    this.hudElements.level.textContent = `Level ${this.state.currentLevel}`;
    this.hudElements.score.textContent = `Score: ${this.state.score}`;
    this.hudElements.timer.textContent = `Time: ${formattedTime}`;
    this.hudElements.satisfaction.textContent = `Satisfaction: ${Math.round(this.state.hotelSatisfaction)}%`;
    this.hudElements.requests.textContent = `Completed: ${this.state.objective.completedRequests} / ${this.state.objective.targetRequests}`;
    this.hudElements.pauseBtn.textContent =
      this.state.status === GAME_STATUS.PAUSED ? 'Resume' : 'Pause';
  }

  loop(timestamp) {
    const dt = this.lastTimestamp ? Math.min((timestamp - this.lastTimestamp) / 1000, 0.1) : 0;
    this.lastTimestamp = timestamp;

    this.update(dt);
    this.syncHud();
    this.renderer.render(this.state);

    requestAnimationFrame((ts) => this.loop(ts));
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.hotelManagerGame = new HotelManagerGame();
});
