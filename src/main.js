import { createInitialState, GAME_STATUS, resetLevelState } from './state.js';
import { getLevelConfig } from './levels.js';
import { HotelRenderer } from './renderer.js';
import { OverlayManager } from './ui/overlays.js';
import { createGuest, resetEntityCounters, updateCharacters } from './entities.js';
import { renderGuestQueue, renderRoomPanel } from './ui/panels.js';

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
    renderRoomPanel(this.roomListEl, this.state);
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
