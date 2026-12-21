const TUTORIAL_STEPS = [
  {
    id: 'select_guest',
    title: 'Step 1 of 4 · Select a Guest',
    text: 'Click a guest card in Guest Requests to view their room needs and select them.',
    highlightSelector: '#guest-panel',
  },
  {
    id: 'assign_room',
    title: 'Step 2 of 4 · Assign a Room',
    text: 'Click an Available room on the Hotel Floor Plan (or Rooms list) that fits their party and room type.',
    highlightSelector: '.canvas-stage',
  },
  {
    id: 'read_request',
    title: 'Step 3 of 4 · Read Their Request',
    text: 'Notice the service tag on their card (Room Cleaning, Room Service, or Fresh Towels).',
    highlightSelector: '#guest-panel',
    hasNextButton: true,
  },
  {
    id: 'arrange_service',
    title: 'Step 4 of 4 · Arrange a Service',
    text: 'Pick the matching service under Services & Staff, then click their occupied room to dispatch staff.',
    highlightSelector: '#service-list',
  },
];

export class TutorialManager {
  constructor(bannerEl, onUpdate) {
    this.bannerEl = bannerEl;
    this.onUpdate = onUpdate;
    this.currentHighlightEl = null;
  }

  clearHighlight() {
    if (this.currentHighlightEl) {
      this.currentHighlightEl.classList.remove('tutorial-highlight');
      this.currentHighlightEl = null;
    }
  }

  render(state) {
    this.clearHighlight();

    if (!this.bannerEl || !state.tutorial?.active || state.tutorial.completed) {
      this.bannerEl?.classList.add('hidden');
      return;
    }

    const step = TUTORIAL_STEPS[state.tutorial.stepIndex];
    if (!step) {
      state.tutorial.completed = true;
      state.tutorial.active = false;
      this.bannerEl.classList.add('hidden');
      return;
    }

    this.bannerEl.classList.remove('hidden');
    this.bannerEl.innerHTML = `
      <div class="tutorial-copy">
        <strong class="tutorial-title">${step.title}</strong>
        <span class="tutorial-text">${step.text}</span>
      </div>
      <div class="tutorial-actions">
        ${step.hasNextButton ? '<button id="btn-tut-next" type="button" class="btn btn-primary btn-compact">Got it</button>' : ''}
        <button id="btn-tut-skip" type="button" class="btn btn-ghost btn-compact">Skip</button>
      </div>
    `;

    const target = document.querySelector(step.highlightSelector);
    if (target) {
      target.classList.add('tutorial-highlight');
      this.currentHighlightEl = target;
    }

    this.bannerEl.querySelector('#btn-tut-next')?.addEventListener('click', () => {
      this.advance(state);
    });
    this.bannerEl.querySelector('#btn-tut-skip')?.addEventListener('click', () => {
      state.tutorial.active = false;
      state.tutorial.completed = true;
      this.render(state);
    });
  }

  handleAction(state, actionType) {
    if (!state.tutorial?.active || state.tutorial.completed) return;
    const step = TUTORIAL_STEPS[state.tutorial.stepIndex];
    if (!step) return;

    const matches =
      (step.id === 'select_guest' && actionType === 'select_guest') ||
      (step.id === 'assign_room' && actionType === 'assign_room') ||
      (step.id === 'read_request' && actionType === 'select_service') ||
      (step.id === 'arrange_service' && actionType === 'dispatch_service');

    if (matches) {
      this.advance(state);
    }
  }

  advance(state) {
    state.tutorial.stepIndex += 1;
    if (state.tutorial.stepIndex >= TUTORIAL_STEPS.length) {
      state.tutorial.active = false;
      state.tutorial.completed = true;
    }
    this.render(state);
    this.onUpdate?.();
  }
}
