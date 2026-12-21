import { ROOM_STATUS, SERVICE_TYPES } from '../state.js';

const PREFERRED_ROLE = {
  [SERVICE_TYPES.CLEANING]: 'Housekeeping',
  [SERVICE_TYPES.ROOM_SERVICE]: 'Room Service',
  [SERVICE_TYPES.FRESH_TOWELS]: 'Housekeeping',
};

export function findAvailableStaff(state, serviceId) {
  const idle = state.staff.filter((s) => !s.busy);
  if (idle.length === 0) return null;
  const preferred = PREFERRED_ROLE[serviceId];
  return idle.find((s) => s.role === preferred) ?? idle[0];
}

export function dispatchServiceToTarget(state, serviceId, roomId) {
  const room = state.rooms.find((r) => r.id === roomId);
  const service = state.services.find((s) => s.id === serviceId);
  if (!room || !service) {
    return { ok: false, message: 'Select a valid service and room.' };
  }

  const guest = state.guests.find((g) => g.assignedRoomId === room.id && !g.completed);
  if (serviceId !== SERVICE_TYPES.CLEANING && !guest) {
    return {
      ok: false,
      message: `Room #${room.number} has no checked-in guest for ${service.label}.`,
    };
  }

  if (serviceId === SERVICE_TYPES.CLEANING && room.cleanliness >= 95 && room.status !== ROOM_STATUS.NEEDS_CLEANING) {
    return { ok: false, message: `Room #${room.number} is already spotless.` };
  }

  const staffMember = findAvailableStaff(state, serviceId);
  if (!staffMember) {
    return { ok: false, message: 'All staff members are currently busy.' };
  }

  staffMember.busy = true;
  staffMember.activeTask = {
    serviceId,
    serviceLabel: service.label,
    roomId: room.id,
    roomNumber: room.number,
    guestId: guest?.id ?? null,
    duration: service.duration,
    remaining: service.duration,
    arrived: false,
  };
  staffMember.targetX = room.bounds.x + room.bounds.w * 0.35;
  staffMember.targetY = room.bounds.y + room.bounds.h * 0.65;

  return {
    ok: true,
    message: `${staffMember.name} (${staffMember.role}) dispatched to Room #${room.number} for ${service.label}.`,
  };
}

export function updateServices(state, dt, onComplete) {
  for (const member of state.staff) {
    if (!member.busy || !member.activeTask) continue;

    const dist = Math.hypot(member.targetX - member.x, member.targetY - member.y);
    if (!member.activeTask.arrived) {
      if (dist < 6) {
        member.activeTask.arrived = true;
      }
      continue;
    }

    member.activeTask.remaining -= dt;
    if (member.activeTask.remaining <= 0) {
      const task = member.activeTask;
      const room = state.rooms.find((r) => r.id === task.roomId);
      const guest = task.guestId ? state.guests.find((g) => g.id === task.guestId) : null;

      if (room) {
        if (task.serviceId === SERVICE_TYPES.CLEANING) {
          room.cleanliness = 100;
          if (room.status === ROOM_STATUS.NEEDS_CLEANING) {
            room.status = ROOM_STATUS.AVAILABLE;
          }
        }
      }

      if (guest && guest.requestedService === task.serviceId) {
        guest.serviceFulfilled = true;
      }

      member.busy = false;
      member.activeTask = null;
      member.targetX = member.homeX ?? member.x;
      member.targetY = member.homeY ?? member.y;

      onComplete?.({
        staffName: member.name,
        serviceId: task.serviceId,
        serviceLabel: task.serviceLabel,
        roomNumber: task.roomNumber,
        guestId: task.guestId,
      });
    }
  }
}
