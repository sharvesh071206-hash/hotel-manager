import { ROOM_STATUS } from '../state.js';

const TYPE_RANK = {
  Standard: 1,
  Deluxe: 2,
  Suite: 3,
};

export function validateRoomAssignment(guest, room) {
  if (!guest || !room) {
    return { ok: false, message: 'Select both a guest and a room.' };
  }

  if (guest.assignedRoomId) {
    return { ok: false, message: `${guest.name} is already assigned to Room #${guest.assignedRoomId}.` };
  }

  if (room.status === ROOM_STATUS.NEEDS_CLEANING) {
    return { ok: false, message: `Room #${room.number} needs cleaning before check-in.` };
  }

  if (room.status !== ROOM_STATUS.AVAILABLE) {
    return { ok: false, message: `Room #${room.number} is currently ${room.status}.` };
  }

  if (room.capacity < guest.partySize) {
    return {
      ok: false,
      message: `Room #${room.number} holds ${room.capacity}, but ${guest.name}'s party needs ${guest.partySize}.`,
    };
  }

  const roomRank = TYPE_RANK[room.type] ?? 1;
  const prefRank = TYPE_RANK[guest.preferredType] ?? 1;
  if (roomRank < prefRank) {
    return {
      ok: false,
      message: `${guest.name} requested a ${guest.preferredType} (or higher), not ${room.type}.`,
    };
  }

  const isUpgrade = roomRank > prefRank;
  return {
    ok: true,
    isUpgrade,
    message: isUpgrade
      ? `Upgraded ${guest.name} to Room #${room.number} (${room.type})!`
      : `Assigned ${guest.name} to Room #${room.number}.`,
  };
}

export function assignGuestToRoom(state, guestId, roomId) {
  const guest = state.guests.find((g) => g.id === guestId);
  const room = state.rooms.find((r) => r.id === roomId);
  const check = validateRoomAssignment(guest, room);

  if (!check.ok) {
    return check;
  }

  room.status = ROOM_STATUS.OCCUPIED;
  room.occupiedBy = guest.id;
  guest.assignedRoomId = room.id;
  guest.status = 'walking';
  guest.targetX = room.bounds.x + room.bounds.w * 0.65;
  guest.targetY = room.bounds.y + room.bounds.h * 0.62;
  state.selectedGuestId = null;

  return check;
}
