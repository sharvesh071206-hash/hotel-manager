import { ROOM_STATUS } from '../state.js';

const PRIORITY_DECAY = {
  normal: 0.75,
  high: 1.15,
  urgent: 1.65,
};

export function awardRoomAssignment(state, guestId, isUpgrade = false) {
  const guest = state.guests.find((g) => g.id === guestId);
  if (!guest) return;

  const satGain = isUpgrade ? 14 : 10;
  const pts = isUpgrade ? 140 : 100;
  guest.satisfaction = Math.min(100, guest.satisfaction + satGain);
  state.score += pts;
  recomputeHotelSatisfaction(state);
}

export function awardServiceCompletion(state, completed) {
  const guest = completed.guestId
    ? state.guests.find((g) => g.id === completed.guestId)
    : null;

  if (guest) {
    guest.satisfaction = Math.min(100, guest.satisfaction + 14);
    state.score += 150;
    state.objective.completedRequests += 1;

    if (guest.assignedRoomId && guest.serviceFulfilled) {
      guest.completed = true;
      const room = state.rooms.find((r) => r.id === guest.assignedRoomId);
      if (room) {
        room.status = ROOM_STATUS.NEEDS_CLEANING;
        room.cleanliness = Math.max(40, room.cleanliness - 35);
        room.occupiedBy = null;
      }
    }
  } else {
    // General room cleaning completed
    state.score += 80;
  }

  recomputeHotelSatisfaction(state);
}

export function updateSatisfactionDecay(state, dt) {
  const levelMult = state.currentLevel === 2 ? 1.35 : 1.0;

  for (const guest of state.guests) {
    if (guest.completed) continue;
    if (typeof guest.requestRemaining === 'number') {
      guest.requestRemaining = Math.max(0, guest.requestRemaining - dt);
    }
    const deadlineExpired = guest.requestRemaining <= 0;
    const rate = ((PRIORITY_DECAY[guest.priority] ?? 0.8) + (deadlineExpired ? 1.4 : 0)) * levelMult;
    guest.satisfaction = Math.max(0, guest.satisfaction - rate * dt);
  }

  recomputeHotelSatisfaction(state);
}

export function recomputeHotelSatisfaction(state) {
  const tracked = state.guests.filter((g) => !g.completed);
  if (tracked.length === 0) return;
  const sum = tracked.reduce((acc, g) => acc + g.satisfaction, 0);
  state.hotelSatisfaction = Math.round(sum / tracked.length);
}
