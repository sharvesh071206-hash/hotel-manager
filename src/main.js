import { createInitialState, GAME_STATUS, resetLevelState } from './state.js';
import { getLevelConfig } from './levels.js';
import { HotelRenderer } from './renderer.js';
import { OverlayManager } from './ui/overlays.js';
import { TutorialManager } from './ui/tutorial.js';
import { createGuest, resetEntityCounters, updateCharacters } from './entities.js';
import { renderGuestQueue, renderRoomPanel, renderServicePanel } from './ui/panels.js';
import { assignGuestToRoom } from './logic/assignment.js';
import { dispatchServiceToTarget, updateServices } from './logic/services.js';
import { updateChangingDemands } from './logic/demands.js';
import {
  awardRoomAssignment,
  awardServiceCompletion,
  updateSatisfactionDecay,
} from './logic/scoring.js';
import { SoundEffects, spawnEffect, updateEffects } from './feedback.js';

class HotelManagerGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.renderer = new HotelRenderer(this.canvas);
    this.sfx = new SoundEffects();
    this.state = createInitialState(1);
    this.lastTimestamp = 0;

    this.hudElements = {
      level: document.getElementById('hud-level'),
      score: document.getElementById('hud-score'),
      timer: document.getElementById('hud-timer'),
      timerBox: document.getElementById('hud-timer-box'),
      satisfaction: document.getElementById('hud-satisfaction'),
      satisfactionBar: document.getElementById('hud-satisfaction-bar'),
      requests: document.getElementById('hud-requests'),
      requestsBar: document.getElementById('hud-requests-bar'),
      helpBtn: document.getElementById('btn-help'),
      pauseBtn: document.getElementById('btn-pause'),
    };
    this.roomListEl = document.getElementById('room-list');
    this.serviceListEl = document.getElementById('service-list');
    this.guestQueueEl = document.getElementById('guest-queue');
    this.guestCountBadgeEl = document.getElementById('guest-count-badge');
    this.stageHintEl = document.getElementById('stage-hint');
    this.objectivePillEl = document.getElementById('objective-pill');
    this.toastBannerEl = document.getElementById('toast-banner');
    this.toastTimeoutId = null;
    this.selectedServiceId = null;

    this.overlays = new OverlayManager(document.getElementById('overlay-root'), {
      onStartLevel: (levelNumber) => this.startLevel(levelNumber),
      onResume: () => this.togglePause(),
      onRestart: () => this.startLevel(this.state.currentLevel),
      onTitle: () => this.returnToTitle(),
      onCloseHelp: () => {
        if (this.wasPlayingBeforeHelp) {
          this.wasPlayingBeforeHelp = false;
          this.state.status = GAME_STATUS.PLAYING;
        }
      },
    });
    this.tutorial = new TutorialManager(document.getElementById('tutorial-banner'));

    this.bindEvents();
    this.renderer.resize();
    this.startLevel(1);
    this.state.status = GAME_STATUS.TITLE;
    this.syncHud();
    this.renderPanels();
    this.tutorial.render(this.state);
    this.overlays.render(this.state);
    requestAnimationFrame((ts) => this.loop(ts));
  }

  bindEvents() {
    window.addEventListener('resize', () => this.renderer.resize());
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.togglePause();
      }
    });
    this.hudElements.pauseBtn.addEventListener('click', () => this.togglePause());
    this.hudElements.helpBtn?.addEventListener('click', () => {
      if (this.state.status === GAME_STATUS.PLAYING) {
        this.wasPlayingBeforeHelp = true;
        this.state.status = GAME_STATUS.PAUSED;
      }
      this.overlays.showControls = true;
      this.overlays.render(this.state);
    });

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
    if (clickedRoom) {
      this.handleRoomInteraction(clickedRoom.id);
    }
  }

  handleRoomInteraction(roomId) {
    if (this.selectedServiceId) {
      const res = dispatchServiceToTarget(this.state, this.selectedServiceId, roomId);
      this.setStageFeedback(res.message, res.ok ? 'success' : 'error');
      if (res.ok) {
        this.selectedServiceId = null;
        this.tutorial.handleAction(this.state, 'dispatch_service');
      }
      this.renderPanels();
      return;
    }

    if (this.state.selectedGuestId) {
      this.tryAssignGuest(this.state.selectedGuestId, roomId);
    }
  }

  selectService(serviceId) {
    // If a guest with an assigned room is already selected, dispatch immediately
    const selectedGuest = this.state.guests.find((g) => g.id === this.state.selectedGuestId);
    if (selectedGuest?.assignedRoomId) {
      const res = dispatchServiceToTarget(this.state, serviceId, selectedGuest.assignedRoomId);
      this.setStageFeedback(res.message, res.ok ? 'success' : 'error');
      if (res.ok) {
        this.tutorial.handleAction(this.state, 'dispatch_service');
      }
      this.renderPanels();
      return;
    }

    this.selectedServiceId = this.selectedServiceId === serviceId ? null : serviceId;
    if (this.selectedServiceId) {
      this.state.selectedGuestId = null;
      this.setStageFeedback('Click a room to dispatch the selected service.', 'neutral');
      this.tutorial.handleAction(this.state, 'select_service');
    }
    this.renderPanels();
  }

  tryAssignGuest(guestId, roomId) {
    const result = assignGuestToRoom(this.state, guestId, roomId);
    const room = this.state.rooms.find((r) => r.id === roomId);
    if (result.ok) {
      awardRoomAssignment(this.state, guestId, result.isUpgrade);
      this.sfx.assign();
      if (room) {
        spawnEffect(this.state, {
          x: room.bounds.x + room.bounds.w / 2,
          y: room.bounds.y + 18,
          text: result.isUpgrade ? '+140 Upgrade!' : '+100 Checked In',
          color: '#8ce3b5',
          ringColor: '#4ca97a',
        });
      }
      this.tutorial.handleAction(this.state, 'assign_room');
    } else {
      this.sfx.error();
    }
    this.setStageFeedback(result.message, result.ok ? 'success' : 'error');
    this.renderPanels();
  }

  setStageFeedback(message, tone = 'neutral') {
    if (!this.stageHintEl) return;
    this.stageHintEl.textContent = message;
    this.stageHintEl.dataset.tone = tone;
  }

  showToast(message) {
    if (!this.toastBannerEl) return;
    this.toastBannerEl.textContent = message;
    this.toastBannerEl.classList.remove('hidden');
    clearTimeout(this.toastTimeoutId);
    this.toastTimeoutId = setTimeout(() => {
      this.toastBannerEl.classList.add('hidden');
    }, 4200);
  }

  startLevel(levelNumber) {
    const config = getLevelConfig(levelNumber);
    resetEntityCounters();
    resetLevelState(this.state, config);
    this.selectedServiceId = null;
    this.toastBannerEl?.classList.add('hidden');
    this.setStageFeedback('Select a guest or room to begin', 'neutral');
    this.nextSpawnIn = config.spawnIntervalSeconds ?? 14;
    this.lowTimeWarned = false;
    const initialCount = config.initialGuestCount ?? 2;
    for (let i = 0; i < initialCount; i++) {
      this.spawnGuest(i);
    }
    this.syncHud();
    this.renderPanels();
    this.tutorial.render(this.state);
    this.overlays.render(this.state);
  }

  returnToTitle() {
    this.state.status = GAME_STATUS.TITLE;
    this.tutorial.clearHighlight();
    this.toastBannerEl?.classList.add('hidden');
    this.syncHud();
    this.overlays.render(this.state);
  }

  spawnGuest(slotOverride = null) {
    const config = getLevelConfig(this.state.currentLevel);
    const active = this.state.guests.filter((g) => !g.completed);
    if (active.length >= (config.maxConcurrentGuests ?? 3)) return;

    const slotIndex = slotOverride ?? active.length;
    const deadline = this.state.currentLevel === 2 ? 36 : 65;
    const guest = createGuest({
      slotIndex,
      requestDeadline: deadline,
      priority: this.state.currentLevel === 1 ? 'normal' : undefined,
    });
    this.state.guests.push(guest);
    if (this.state.status === GAME_STATUS.PLAYING) {
      this.sfx.arrival();
      spawnEffect(this.state, {
        x: guest.targetX,
        y: guest.targetY - 16,
        text: 'New Guest!',
        color: '#e5c176',
        ringColor: '#d4a853',
      });
    }
    this.renderPanels();
  }

  selectGuest(guestId, forceSelect = false) {
    this.state.selectedGuestId =
      !forceSelect && this.state.selectedGuestId === guestId ? null : guestId;
    if (this.state.selectedGuestId) {
      this.tutorial.handleAction(this.state, 'select_guest');
    }
    this.renderPanels();
  }

  renderPanels() {
    renderGuestQueue(
      this.guestQueueEl,
      this.guestCountBadgeEl,
      this.state,
      (id, force) => this.selectGuest(id, force),
      (serviceId, roomId) => {
        const res = dispatchServiceToTarget(this.state, serviceId, roomId);
        this.setStageFeedback(res.message, res.ok ? 'success' : 'error');
        if (res.ok) {
          this.tutorial.handleAction(this.state, 'dispatch_service');
        } else {
          this.sfx.error();
        }
        this.renderPanels();
      }
    );
    renderRoomPanel(this.roomListEl, this.state, {
      onSelectRoom: (roomId) => this.handleRoomInteraction(roomId),
      onAssignGuestToRoom: (guestId, roomId) => this.tryAssignGuest(guestId, roomId),
    });
    renderServicePanel(this.serviceListEl, this.state, this.selectedServiceId, (svcId) =>
      this.selectService(svcId)
    );
  }

  togglePause() {
    if (this.state.status === GAME_STATUS.PLAYING) {
      this.state.status = GAME_STATUS.PAUSED;
    } else if (this.state.status === GAME_STATUS.PAUSED) {
      this.state.status = GAME_STATUS.PLAYING;
    } else {
      return;
    }
    this.syncHud();
    this.overlays.render(this.state);
  }

  update(dt) {
    if (this.state.status !== GAME_STATUS.PLAYING) {
      return;
    }

    this.state.timer.elapsed += dt;
    this.state.timer.remaining = Math.max(0, this.state.timer.remaining - dt);

    const config = getLevelConfig(this.state.currentLevel);
    this.nextSpawnIn -= dt;
    if (this.nextSpawnIn <= 0) {
      this.nextSpawnIn = config.spawnIntervalSeconds ?? 14;
      this.spawnGuest();
    }

    updateCharacters(this.state, dt);
    updateServices(this.state, dt, (completed) => {
      awardServiceCompletion(this.state, completed);
      this.sfx.complete();
      const room = this.state.rooms.find((r) => r.number === completed.roomNumber);
      if (room) {
        spawnEffect(this.state, {
          x: room.bounds.x + room.bounds.w / 2,
          y: room.bounds.y + 18,
          text: completed.guestId ? '+150 · +14% Sat' : '+80 Cleaned!',
          color: '#e5c176',
          ringColor: '#3aa9a4',
        });
      }
      this.setStageFeedback(
        `${completed.serviceLabel} completed in Room #${completed.roomNumber}!`,
        'success'
      );
      this.renderPanels();
    });
    updateSatisfactionDecay(this.state, dt);
    updateChangingDemands(this.state, dt, (notice, guest) => {
      this.sfx.demandChange();
      if (guest) {
        spawnEffect(this.state, {
          x: guest.x,
          y: guest.y - 24,
          text: 'New Request!',
          color: '#3aa9a4',
        });
      }
      this.showToast(notice);
      this.renderPanels();
    });
    updateEffects(this.state, dt);

    this.checkProgression();
    this.updateLayoutShift(dt, config);

    if (!this.lowTimeWarned && this.state.timer.remaining <= 25 && this.state.timer.remaining > 0) {
      this.lowTimeWarned = true;
      this.showToast('⚠ Time is running low — 25 seconds remaining!');
    }

    if (this.state.timer.remaining <= 0) {
      this.evaluateEndOfTimer();
    }
  }

  updateLayoutShift(dt, config) {
    if (!config.shiftIntervalSeconds || !config.layoutVariants?.length || !this.state.floorplan) {
      return;
    }

    this.state.layoutShift.nextShiftAt -= dt;
    if (this.state.layoutShift.nextShiftAt > 0) return;

    this.state.layoutShift.nextShiftAt = config.shiftIntervalSeconds;
    this.state.layoutShift.round += 1;
    const variant =
      config.layoutVariants[this.state.layoutShift.round % config.layoutVariants.length];

    this.state.floorplan.hallway = { ...variant.hallway };
    this.state.floorplan.walls = variant.walls.map((w) => ({ ...w }));
    this.state.floorplan.doors = variant.doors.map((d) => ({ ...d }));
    this.showToast(`Round ${this.state.layoutShift.round + 1}: Corridor walls & room doors shifted!`);
  }

  checkProgression() {
    const { completedRequests, targetRequests, minSatisfaction } = this.state.objective;
    if (completedRequests >= targetRequests && this.state.hotelSatisfaction >= minSatisfaction) {
      this.winCurrentLevel();
      return;
    }

    if (this.state.hotelSatisfaction <= 15) {
      this.state.status = GAME_STATUS.LOST;
      this.overlays.render(this.state);
    }
  }

  winCurrentLevel() {
    this.state.status = GAME_STATUS.WON;
    const nextLevel = this.state.currentLevel + 1;
    if (nextLevel <= 2 && !this.state.unlockedLevels.includes(nextLevel)) {
      this.state.unlockedLevels.push(nextLevel);
    }
    this.overlays.render(this.state);
  }

  evaluateEndOfTimer() {
    const { completedRequests, targetRequests, minSatisfaction } = this.state.objective;
    const metObjective =
      completedRequests >= targetRequests && this.state.hotelSatisfaction >= minSatisfaction;
    if (metObjective) {
      this.winCurrentLevel();
    } else {
      this.state.status = GAME_STATUS.LOST;
      this.overlays.render(this.state);
    }
  }

  syncHud() {
    const mins = Math.floor(this.state.timer.remaining / 60);
    const secs = Math.floor(this.state.timer.remaining % 60);
    const formattedTime = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    const satPct = Math.max(0, Math.min(100, Math.round(this.state.hotelSatisfaction)));
    const { completedRequests, targetRequests } = this.state.objective;
    const reqPct = targetRequests > 0 ? Math.min(100, (completedRequests / targetRequests) * 100) : 0;

    this.hudElements.level.textContent = `Level ${this.state.currentLevel}`;
    this.hudElements.score.textContent = `${this.state.score}`;
    this.hudElements.timer.textContent = formattedTime;
    this.hudElements.timerBox?.classList.toggle('low-time', this.state.timer.remaining <= 25 && this.state.timer.remaining > 0);
    this.hudElements.satisfaction.textContent = `${satPct}%`;
    if (this.hudElements.satisfactionBar) {
      this.hudElements.satisfactionBar.style.width = `${satPct}%`;
      this.hudElements.satisfactionBar.style.background =
        satPct >= 70 ? 'var(--success-500)' : satPct >= 45 ? 'var(--brass-500)' : 'var(--danger-500)';
    }
    this.hudElements.requests.textContent = `${completedRequests} / ${targetRequests}`;
    if (this.hudElements.requestsBar) {
      this.hudElements.requestsBar.style.width = `${reqPct}%`;
    }
    if (this.objectivePillEl) {
      const remaining = Math.max(0, targetRequests - completedRequests);
      this.objectivePillEl.textContent =
        remaining === 0
          ? `Objective met! Keep Sat ≥ ${this.state.objective.minSatisfaction}%`
          : `${remaining} request${remaining === 1 ? '' : 's'} left · Min Sat ${this.state.objective.minSatisfaction}%`;
    }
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
