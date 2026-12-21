import { ROOM_STATUS, SERVICE_TYPES } from '../state.js';

const SERVICE_LABELS = {
  [SERVICE_TYPES.CLEANING]: 'Room Cleaning',
  [SERVICE_TYPES.ROOM_SERVICE]: 'Room Service',
  [SERVICE_TYPES.FRESH_TOWELS]: 'Fresh Towels',
};

const PRIORITY_META = {
  normal: { label: 'Normal', cls: 'prio-normal' },
  high: { label: 'High', cls: 'prio-high' },
  urgent: { label: 'Urgent', cls: 'prio-urgent' },
};

export function renderGuestQueue(queueEl, countBadgeEl, state, onSelectGuest, onQuickService) {
  if (!queueEl) return;
  const activeGuests = state.guests.filter((g) => !g.completed);
  if (countBadgeEl) {
    countBadgeEl.textContent = String(activeGuests.length);
  }

  if (activeGuests.length === 0) {
    queueEl.innerHTML = '<p class="empty-hint">No active guest requests.</p>';
    return;
  }

  queueEl.innerHTML = activeGuests
    .map((guest) => {
      const prio = PRIORITY_META[guest.priority] ?? PRIORITY_META.normal;
      const sat = Math.max(0, Math.min(100, Math.round(guest.satisfaction)));
      const satColor = sat >= 70 ? 'var(--success-500)' : sat >= 45 ? 'var(--brass-500)' : 'var(--danger-500)';
      const isSelected = state.selectedGuestId === guest.id;
      const isUpdated = guest.demandHighlightTimer > 0;
      const serviceText = guest.requestedService
        ? `${SERVICE_LABELS[guest.requestedService] ?? guest.requestedService}${guest.serviceFulfilled ? ' ✓' : ''}`
        : 'No extra service';
      const roomLine = guest.assignedRoomId
        ? `Room #${guest.assignedRoomId}`
        : `Needs ${guest.preferredType} (Cap ${guest.partySize})`;

      return `
        <div
          class="guest-card ${isSelected ? 'selected' : ''} ${isUpdated ? 'updated' : ''}"
          data-guest-id="${guest.id}"
          draggable="${guest.assignedRoomId ? 'false' : 'true'}"
          role="button"
          tabindex="0"
        >
          <div class="guest-card-top">
            <strong class="guest-name">${guest.name}</strong>
            <span class="priority-pill ${prio.cls}">${isUpdated ? 'Updated' : prio.label}</span>
          </div>
          <div class="guest-needs">
            <span class="need-tag">${roomLine}</span>
            <span class="service-tag ${guest.serviceFulfilled ? 'done' : ''}">${serviceText}</span>
          </div>
          <div class="sat-row">
            <span class="sat-label">Satisfaction · ⏳ ${Math.ceil(guest.requestRemaining ?? 0)}s</span>
            <span class="sat-val">${sat}%</span>
          </div>
          <div class="sat-track">
            <div class="sat-fill" style="width:${sat}%; background:${satColor};"></div>
          </div>
          ${
            guest.assignedRoomId && guest.requestedService && !guest.serviceFulfilled
              ? `<button type="button" class="btn btn-secondary btn-compact quick-svc-btn" data-guest-id="${guest.id}" data-room-id="${guest.assignedRoomId}" data-service-id="${guest.requestedService}">Send ${SERVICE_LABELS[guest.requestedService] ?? 'Service'}</button>`
              : ''
          }
        </div>
      `;
    })
    .join('');

  queueEl.querySelectorAll('.quick-svc-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      onQuickService?.(btn.dataset.serviceId, btn.dataset.roomId);
    });
  });

  queueEl.querySelectorAll('.guest-card').forEach((card) => {
    const guestId = card.dataset.guestId;
    card.addEventListener('click', () => onSelectGuest(guestId));
    card.addEventListener('dragstart', (e) => {
      e.dataTransfer.setData('text/plain', guestId);
      onSelectGuest(guestId, true);
    });
  });
}

const ROOM_STATUS_META = {
  [ROOM_STATUS.AVAILABLE]: { label: 'Available', cls: 'status-available' },
  [ROOM_STATUS.OCCUPIED]: { label: 'Occupied', cls: 'status-occupied' },
  [ROOM_STATUS.NEEDS_CLEANING]: { label: 'Needs Cleaning', cls: 'status-dirty' },
  [ROOM_STATUS.RESERVED]: { label: 'Reserved', cls: 'status-reserved' },
};

export function renderRoomPanel(roomListEl, state, callbacks = {}) {
  if (!roomListEl) return;

  roomListEl.innerHTML = state.rooms
    .map((room) => {
      const meta = ROOM_STATUS_META[room.status] ?? ROOM_STATUS_META[ROOM_STATUS.AVAILABLE];
      const cleanPct = Math.round(room.cleanliness ?? 100);
      const featuresText = (room.features || []).join(' · ');

      return `
        <div class="room-card ${meta.cls}" data-room-id="${room.id}" role="button" tabindex="0">
          <div class="room-card-top">
            <span class="room-number">Room ${room.number}</span>
            <span class="status-pill ${meta.cls}">${meta.label}</span>
          </div>
          <div class="room-meta">
            <span>${room.type}</span>
            <span>· Cap ${room.capacity}</span>
            <span>· Clean ${cleanPct}%</span>
          </div>
          <div class="room-features">${featuresText}</div>
        </div>
      `;
    })
    .join('');

  roomListEl.querySelectorAll('.room-card').forEach((card) => {
    const roomId = card.dataset.roomId;
    card.addEventListener('click', () => callbacks.onSelectRoom?.(roomId));
    card.addEventListener('dragover', (e) => {
      e.preventDefault();
      card.classList.add('drag-over');
    });
    card.addEventListener('dragleave', () => {
      card.classList.remove('drag-over');
    });
    card.addEventListener('drop', (e) => {
      e.preventDefault();
      card.classList.remove('drag-over');
      const guestId = e.dataTransfer.getData('text/plain') || state.selectedGuestId;
      if (guestId) {
        callbacks.onAssignGuestToRoom?.(guestId, roomId);
      }
    });
  });
}

export function renderServicePanel(serviceListEl, state, selectedServiceId, onSelectService) {
  if (!serviceListEl) return;

  const serviceButtons = state.services
    .map((svc) => {
      const active = selectedServiceId === svc.id;
      return `
        <button
          type="button"
          class="service-btn ${active ? 'active' : ''}"
          data-service-id="${svc.id}"
        >
          <span>${svc.label}</span>
          <span class="service-time">${svc.duration}s</span>
        </button>
      `;
    })
    .join('');

  const staffRows = state.staff
    .map((member) => {
      const statusText = member.busy && member.activeTask
        ? `${member.activeTask.serviceLabel} (#${member.activeTask.roomNumber})`
        : 'Available';
      return `
        <div class="staff-row ${member.busy ? 'busy' : 'idle'}">
          <div>
            <strong>${member.name}</strong>
            <span class="staff-role">${member.role}</span>
          </div>
          <span class="staff-status">${statusText}</span>
        </div>
      `;
    })
    .join('');

  serviceListEl.innerHTML = `
    <div class="service-actions">${serviceButtons}</div>
    <div class="staff-roster">${staffRows}</div>
  `;

  serviceListEl.querySelectorAll('.service-btn').forEach((btn) => {
    btn.addEventListener('click', () => onSelectService(btn.dataset.serviceId));
  });
}
