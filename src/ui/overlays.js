import { GAME_STATUS } from '../state.js';

function getHotelIllustrationSvg() {
  return `
    <svg class="hotel-illustration" viewBox="0 0 320 170" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Grand Hotel Illustration">
      <defs>
        <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#1b3356"/>
          <stop offset="100%" stop-color="#0f1c30"/>
        </linearGradient>
        <linearGradient id="brassGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#e5c176"/>
          <stop offset="100%" stop-color="#c6933a"/>
        </linearGradient>
      </defs>
      <rect width="320" height="170" rx="12" fill="url(#skyGrad)"/>
      <circle cx="268" cy="36" r="14" fill="#f3ead8" opacity="0.88"/>
      <circle cx="274" cy="33" r="12" fill="#182e4e"/>
      <rect x="0" y="142" width="320" height="28" fill="#0b1524"/>
      <rect x="64" y="42" width="192" height="100" rx="6" fill="#20395b" stroke="#d4a853" stroke-width="1.5"/>
      <rect x="56" y="34" width="208" height="12" rx="4" fill="url(#brassGrad)"/>
      <rect x="116" y="18" width="88" height="18" rx="4" fill="#13253e" stroke="#d4a853" stroke-width="1.2"/>
      <text x="160" y="30" text-anchor="middle" fill="#e5c176" font-size="9" font-weight="700" letter-spacing="1.2">GRAND HOTEL</text>
      <!-- Windows -->
      <rect x="82" y="58" width="26" height="24" rx="3" fill="#f5d58c" opacity="0.9"/>
      <rect x="122" y="58" width="26" height="24" rx="3" fill="#f5d58c" opacity="0.72"/>
      <rect x="172" y="58" width="26" height="24" rx="3" fill="#3aa9a4" opacity="0.45"/>
      <rect x="212" y="58" width="26" height="24" rx="3" fill="#f5d58c" opacity="0.9"/>
      <rect x="82" y="92" width="26" height="24" rx="3" fill="#3aa9a4" opacity="0.45"/>
      <rect x="122" y="92" width="26" height="24" rx="3" fill="#f5d58c" opacity="0.88"/>
      <rect x="172" y="92" width="26" height="24" rx="3" fill="#f5d58c" opacity="0.9"/>
      <rect x="212" y="92" width="26" height="24" rx="3" fill="#3aa9a4" opacity="0.5"/>
      <!-- Entrance Canopy & Doors -->
      <rect x="136" y="114" width="48" height="28" rx="3" fill="#0f1c30" stroke="#d4a853" stroke-width="1.2"/>
      <rect x="128" y="109" width="64" height="8" rx="3" fill="#2d8a86" stroke="#d4a853" stroke-width="1"/>
      <line x1="160" y1="117" x2="160" y2="142" stroke="#d4a853" stroke-width="1"/>
    </svg>
  `;
}

export class OverlayManager {
  constructor(rootEl, callbacks) {
    this.rootEl = rootEl;
    this.callbacks = callbacks;
    this.showControls = false;
  }

  render(state) {
    if (this.showControls) {
      this.rootEl.classList.remove('hidden');
      this.renderHowToPlay(state);
      return;
    }

    if (state.status === GAME_STATUS.PLAYING) {
      this.rootEl.classList.add('hidden');
      this.rootEl.innerHTML = '';
      return;
    }

    this.rootEl.classList.remove('hidden');

    if (state.status === GAME_STATUS.TITLE) {
      this.renderTitleScreen(state);
    } else if (state.status === GAME_STATUS.PAUSED) {
      this.renderPauseScreen(state);
    } else if (state.status === GAME_STATUS.WON) {
      this.renderWinScreen(state);
    } else if (state.status === GAME_STATUS.LOST) {
      this.renderLoseScreen(state);
    }
  }

  renderHowToPlay(state) {
    this.rootEl.innerHTML = `
      <div class="modal-card controls-modal">
        <div class="modal-header">
          <span class="hud-pill">How to Play</span>
          <h2>Simple 3-Step Guide</h2>
        </div>
        <ul class="controls-list">
          <li><strong>1. Pick a Guest:</strong> Click any guest card in <em>Guest Requests</em> (or click them in the lobby).</li>
          <li><strong>2. Assign a Room:</strong> Click any green <em>Available</em> room that fits their party size (or drag the guest card onto the room).</li>
          <li><strong>3. Send Staff:</strong> Click the <strong>Send Service</strong> button right on their card—or pick a service on the right and click their room.</li>
          <li><strong>Goal:</strong> Complete the target number of requests while keeping guest satisfaction above the minimum!</li>
        </ul>
        <div class="modal-actions">
          <button id="btn-close-controls" type="button" class="btn btn-primary">${state.status === GAME_STATUS.TITLE ? 'Back to Title' : 'Back to Game'}</button>
        </div>
      </div>
    `;
    this.rootEl.querySelector('#btn-close-controls').addEventListener('click', () => {
      this.showControls = false;
      this.callbacks.onCloseHelp?.();
      this.render(state);
    });
  }

  renderPauseScreen(state) {
    this.rootEl.innerHTML = `
      <div class="modal-card state-modal">
        <div class="modal-header">
          <span class="hud-pill">Paused</span>
          <h2>Level ${state.currentLevel} Paused</h2>
        </div>
        <p class="game-desc">Take a breather. Your guests and staff are waiting.</p>
        <div class="state-stats">
          <div class="stat-box"><span>Score</span><strong>${state.score}</strong></div>
          <div class="stat-box"><span>Satisfaction</span><strong>${Math.round(state.hotelSatisfaction)}%</strong></div>
          <div class="stat-box"><span>Completed</span><strong>${state.objective.completedRequests} / ${state.objective.targetRequests}</strong></div>
        </div>
        <div class="modal-actions">
          <button id="btn-resume" type="button" class="btn btn-primary">Resume</button>
          <button id="btn-restart" type="button" class="btn btn-secondary">Restart Level</button>
          <button id="btn-title" type="button" class="btn btn-ghost">Title Screen</button>
        </div>
      </div>
    `;
    this.rootEl.querySelector('#btn-resume').addEventListener('click', () => this.callbacks.onResume?.());
    this.rootEl.querySelector('#btn-restart').addEventListener('click', () => this.callbacks.onRestart?.());
    this.rootEl.querySelector('#btn-title').addEventListener('click', () => this.callbacks.onTitle?.());
  }

  renderWinScreen(state) {
    const hasNext = state.currentLevel < 2;
    this.rootEl.innerHTML = `
      <div class="modal-card state-modal">
        <div class="modal-header">
          <span class="hud-pill">Level Complete</span>
          <h2>Outstanding Hospitality!</h2>
        </div>
        <p class="game-desc">
          You completed Level ${state.currentLevel} with ${Math.round(state.hotelSatisfaction)}% guest satisfaction.
          ${hasNext ? 'Level 2 is now unlocked!' : 'You mastered the Peak Season Rush!'}
        </p>
        <div class="state-stats">
          <div class="stat-box"><span>Final Score</span><strong>${state.score}</strong></div>
          <div class="stat-box"><span>Satisfaction</span><strong>${Math.round(state.hotelSatisfaction)}%</strong></div>
          <div class="stat-box"><span>Requests</span><strong>${state.objective.completedRequests} / ${state.objective.targetRequests}</strong></div>
        </div>
        <div class="modal-actions">
          ${hasNext ? '<button id="btn-next-level" type="button" class="btn btn-primary">Play Level 2</button>' : ''}
          <button id="btn-restart" type="button" class="btn btn-secondary">Replay Level</button>
          <button id="btn-title" type="button" class="btn btn-ghost">Title Screen</button>
        </div>
      </div>
    `;
    this.rootEl.querySelector('#btn-next-level')?.addEventListener('click', () =>
      this.callbacks.onStartLevel?.(state.currentLevel + 1)
    );
    this.rootEl.querySelector('#btn-restart').addEventListener('click', () => this.callbacks.onRestart?.());
    this.rootEl.querySelector('#btn-title').addEventListener('click', () => this.callbacks.onTitle?.());
  }

  renderLoseScreen(state) {
    const reason =
      state.hotelSatisfaction <= 15
        ? 'Guest satisfaction dropped too low.'
        : 'Time ran out before all required requests were completed.';
    this.rootEl.innerHTML = `
      <div class="modal-card state-modal">
        <div class="modal-header">
          <span class="hud-pill">Shift Ended</span>
          <h2>Better Luck Next Shift</h2>
        </div>
        <p class="game-desc">${reason}</p>
        <div class="state-stats">
          <div class="stat-box"><span>Score</span><strong>${state.score}</strong></div>
          <div class="stat-box"><span>Satisfaction</span><strong>${Math.round(state.hotelSatisfaction)}%</strong></div>
          <div class="stat-box"><span>Completed</span><strong>${state.objective.completedRequests} / ${state.objective.targetRequests}</strong></div>
        </div>
        <div class="modal-actions">
          <button id="btn-restart" type="button" class="btn btn-primary">Restart Level</button>
          <button id="btn-title" type="button" class="btn btn-ghost">Title Screen</button>
        </div>
      </div>
    `;
    this.rootEl.querySelector('#btn-restart').addEventListener('click', () => this.callbacks.onRestart?.());
    this.rootEl.querySelector('#btn-title').addEventListener('click', () => this.callbacks.onTitle?.());
  }

  renderTitleScreen(state) {
    const level2Unlocked = state.unlockedLevels.includes(2);

    this.rootEl.innerHTML = `
      <div class="modal-card title-card">
        <div class="title-grid">
          <div class="title-copy">
            <span class="hud-pill">Hospitality Strategy</span>
            <h1 class="game-title">Hotel Manager</h1>
            <p class="game-desc">
              Welcome guests, assign the right rooms, coordinate your staff, and keep every stay
              seamless under pressure.
            </p>
            <div class="level-select">
              <button id="btn-play-l1" type="button" class="level-card available">
                <span class="level-tag">Level 1</span>
                <strong>Grand Lobby Opening</strong>
                <span class="level-status">Available</span>
              </button>
              <button id="btn-play-l2" type="button" class="level-card ${level2Unlocked ? 'available' : 'locked'}" ${level2Unlocked ? '' : 'disabled'}>
                <span class="level-tag">Level 2</span>
                <strong>Peak Season Rush</strong>
                <span class="level-status">${level2Unlocked ? 'Available' : '🔒 Complete Level 1'}</span>
              </button>
            </div>
            <div class="modal-actions">
              <button id="btn-play-main" type="button" class="btn btn-primary">Play Level 1</button>
              <button id="btn-controls" type="button" class="btn btn-ghost">How to Play</button>
            </div>
          </div>
          <div class="title-art">
            ${getHotelIllustrationSvg()}
          </div>
        </div>
      </div>
    `;

    this.rootEl.querySelector('#btn-play-main').addEventListener('click', () => {
      this.callbacks.onStartLevel(1);
    });
    this.rootEl.querySelector('#btn-play-l1').addEventListener('click', () => {
      this.callbacks.onStartLevel(1);
    });
    const l2Btn = this.rootEl.querySelector('#btn-play-l2');
    if (level2Unlocked) {
      l2Btn.addEventListener('click', () => this.callbacks.onStartLevel(2));
    }
    this.rootEl.querySelector('#btn-controls').addEventListener('click', () => {
      this.showControls = true;
      this.renderTitleScreen(state);
    });
  }
}
