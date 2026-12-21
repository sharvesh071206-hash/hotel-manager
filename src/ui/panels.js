import { ROOM_STATUS } from '../state.js';

const ROOM_STATUS_META = {
  [ROOM_STATUS.AVAILABLE]: { label: 'Available', cls: 'status-available' },
  [ROOM_STATUS.OCCUPIED]: { label: 'Occupied', cls: 'status-occupied' },
  [ROOM_STATUS.NEEDS_CLEANING]: { label: 'Needs Cleaning', cls: 'status-dirty' },
  [ROOM_STATUS.RESERVED]: { label: 'Reserved', cls: 'status-reserved' },
};

export function renderRoomPanel(roomListEl, state) {
  if (!roomListEl) return;

  roomListEl.innerHTML = state.rooms
    .map((room) => {
      const meta = ROOM_STATUS_META[room.status] ?? ROOM_STATUS_META[ROOM_STATUS.AVAILABLE];
      const cleanPct = Math.round(room.cleanliness ?? 100);
      const featuresText = (room.features || []).join(' · ');

      return `
        <div class="room-card ${meta.cls}" data-room-id="${room.id}">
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
}
