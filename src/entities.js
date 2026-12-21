/**
 * Guest and staff entity factories and movement helpers.
 */

const GUEST_NAMES = [
  'Elena Vance',
  'Marcus Chen',
  'Sofia Rossi',
  'Liam Patel',
  'Amara Okafor',
  'Noah Lindqvist',
  'Chloe Dubois',
  'Julian Reyes',
];

const GUEST_PALETTES = [
  { coat: '#e5c176', accent: '#2d8a86' },
  { coat: '#5ab4ac', accent: '#fbf7ef' },
  { coat: '#e08b67', accent: '#172a46' },
  { coat: '#8ea8d8', accent: '#e5c176' },
];

let nextGuestSeq = 1;

export function resetEntityCounters() {
  nextGuestSeq = 1;
}

export function createGuest(overrides = {}) {
  const idx = (nextGuestSeq - 1) % GUEST_NAMES.length;
  const palette = GUEST_PALETTES[(nextGuestSeq - 1) % GUEST_PALETTES.length];
  const id = `guest-${nextGuestSeq++}`;

  const slotIndex = overrides.slotIndex ?? 0;
  const targetX = 110 + (slotIndex % 4) * 72;
  const targetY = 382;
  const priorities = ['normal', 'high', 'urgent'];
  const services = ['fresh_towels', 'room_service', 'cleaning'];
  const deadline = overrides.requestDeadline ?? 60;

  return {
    id,
    name: overrides.name ?? GUEST_NAMES[idx],
    partySize: overrides.partySize ?? ((idx % 3) + 1),
    preferredType: overrides.preferredType ?? ['Standard', 'Deluxe', 'Suite'][idx % 3],
    requestedService: overrides.requestedService ?? services[idx % services.length],
    serviceFulfilled: false,
    priority: overrides.priority ?? priorities[idx % priorities.length],
    requestDeadline: deadline,
    requestRemaining: deadline,
    satisfaction: overrides.satisfaction ?? 84,
    assignedRoomId: null,
    x: overrides.x ?? 70,
    y: overrides.y ?? 428,
    targetX,
    targetY,
    speed: 92,
    palette,
    status: 'waiting', // 'waiting' | 'walking' | 'checked_in'
    ...overrides,
  };
}

export function moveCharacterToward(entity, dt) {
  const dx = entity.targetX - entity.x;
  const dy = entity.targetY - entity.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 2) {
    entity.x = entity.targetX;
    entity.y = entity.targetY;
    return true;
  }
  const step = Math.min(dist, (entity.speed || 100) * dt);
  entity.x += (dx / dist) * step;
  entity.y += (dy / dist) * step;
  return false;
}

export function updateCharacters(state, dt) {
  for (const guest of state.guests) {
    const arrived = moveCharacterToward(guest, dt);
    if (arrived && guest.status === 'walking' && guest.assignedRoomId) {
      guest.status = 'checked_in';
    }
  }

  for (const member of state.staff) {
    if (typeof member.targetX !== 'number') {
      member.targetX = member.x;
      member.targetY = member.y;
    }
    if (!member.homeX) {
      member.homeX = member.x;
      member.homeY = member.y;
    }
    member.speed = member.speed || 125;
    moveCharacterToward(member, dt);
  }
}
