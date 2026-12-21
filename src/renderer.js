import { getLevelConfig } from './levels.js';
import { ROOM_STATUS } from './state.js';

/**
 * Canvas renderer for Hotel Manager.
 * Uses a virtual coordinate space (760x480) scaled cleanly to fit any viewport.
 */
export class HotelRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 760;
    this.height = 480;
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
  }

  resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = Math.max(320, Math.floor(rect.width));
    this.height = Math.max(240, Math.floor(rect.height));
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  computeViewport(virtualW, virtualH) {
    const pad = 14;
    const availW = Math.max(200, this.width - pad * 2);
    const availH = Math.max(160, this.height - pad * 2);
    this.scale = Math.min(availW / virtualW, availH / virtualH);
    this.offsetX = (this.width - virtualW * this.scale) / 2;
    this.offsetY = (this.height - virtualH * this.scale) / 2;
  }

  screenToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: (sx - this.offsetX) / this.scale,
      y: (sy - this.offsetY) / this.scale,
    };
  }

  render(state) {
    const { ctx, width, height } = this;
    const levelConfig = getLevelConfig(state.currentLevel);
    const floorplan = state.floorplan ?? levelConfig.floorplan;
    const vw = floorplan?.virtualWidth ?? 760;
    const vh = floorplan?.virtualHeight ?? 480;

    ctx.clearRect(0, 0, width, height);

    // Backdrop
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, '#14253e');
    bgGrad.addColorStop(1, '#0c1626');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    this.computeViewport(vw, vh);

    ctx.save();
    ctx.translate(this.offsetX, this.offsetY);
    ctx.scale(this.scale, this.scale);

    this.drawHotelShell(vw, vh);
    if (floorplan) {
      this.drawHallway(floorplan.hallway);
      this.drawLobby(floorplan.lobby);
      this.drawServiceArea(floorplan.serviceArea);
      this.drawRooms(state.rooms);
      this.drawWallsAndDoors(floorplan.walls, floorplan.doors);
    }

    this.drawGuests(state.guests, state.selectedGuestId);
    this.drawStaff(state.staff, state.selectedStaffId);
    this.drawEffects(state.effects);

    ctx.restore();
  }

  drawHotelShell(vw, vh) {
    const { ctx } = this;
    ctx.fillStyle = '#182b47';
    ctx.strokeStyle = 'rgba(212, 168, 83, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(16, 16, vw - 32, vh - 32, 14);
    ctx.fill();
    ctx.stroke();
  }

  drawHallway(hallway) {
    const { ctx } = this;
    ctx.fillStyle = '#20385a';
    ctx.fillRect(hallway.x, hallway.y, hallway.w, hallway.h);

    // Teal & brass carpet runner
    ctx.fillStyle = '#246664';
    ctx.fillRect(hallway.x + 14, hallway.y + 18, hallway.w - 28, hallway.h - 36);
    ctx.strokeStyle = 'rgba(212, 168, 83, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(hallway.x + 14, hallway.y + 18, hallway.w - 28, hallway.h - 36);

    ctx.fillStyle = 'rgba(251, 247, 239, 0.45)';
    ctx.font = '600 10px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('CORRIDOR', hallway.x + hallway.w - 18, hallway.y + 13);
  }

  drawLobby(lobby) {
    const { ctx } = this;
    ctx.fillStyle = '#243c5e';
    ctx.strokeStyle = 'rgba(212, 168, 83, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(lobby.x, lobby.y, lobby.w, lobby.h, 10);
    ctx.fill();
    ctx.stroke();

    // Checkered warm cream & navy lobby tile accent
    ctx.fillStyle = 'rgba(251, 247, 239, 0.05)';
    for (let x = lobby.x + 12; x < lobby.x + lobby.w - 24; x += 28) {
      for (let y = lobby.y + 28; y < lobby.y + lobby.h - 24; y += 28) {
        if (((x + y) / 28) % 2 === 0) {
          ctx.fillRect(x, y, 24, 24);
        }
      }
    }

    // Reception desk
    ctx.fillStyle = '#3c2a21';
    ctx.strokeStyle = '#d4a853';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(lobby.x + 22, lobby.y + 34, 130, 32, 6);
    ctx.fill();
    ctx.stroke();

    // Brass bell on desk
    ctx.fillStyle = '#e5c176';
    ctx.beginPath();
    ctx.arc(lobby.x + 132, lobby.y + 50, 5, 0, Math.PI * 2);
    ctx.fill();

    // Waiting lounge sofa
    ctx.fillStyle = '#2d8a86';
    ctx.beginPath();
    ctx.roundRect(lobby.x + 240, lobby.y + 108, 120, 30, 8);
    ctx.fill();

    ctx.fillStyle = '#e5c176';
    ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(lobby.label.toUpperCase(), lobby.x + 14, lobby.y + 20);
  }

  drawServiceArea(area) {
    const { ctx } = this;
    ctx.fillStyle = '#1b344d';
    ctx.strokeStyle = 'rgba(58, 169, 164, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(area.x, area.y, area.w, area.h, 10);
    ctx.fill();
    ctx.stroke();

    // Linen & room-service counter
    ctx.fillStyle = '#2c4a6b';
    ctx.strokeStyle = 'rgba(251, 247, 239, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(area.x + 20, area.y + 42, area.w - 40, 28, 6);
    ctx.fill();
    ctx.stroke();

    // Supply cart icon
    ctx.fillStyle = '#d4a853';
    ctx.beginPath();
    ctx.roundRect(area.x + 28, area.y + 98, 46, 26, 5);
    ctx.fill();

    ctx.fillStyle = '#3aa9a4';
    ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(area.label.toUpperCase(), area.x + 14, area.y + 20);
  }

  drawRooms(rooms) {
    const { ctx } = this;
    const statusStyles = {
      [ROOM_STATUS.AVAILABLE]: {
        border: '#4ca97a',
        badgeBg: 'rgba(76, 169, 122, 0.22)',
        badgeText: '#8ce3b5',
        label: 'AVAILABLE',
      },
      [ROOM_STATUS.OCCUPIED]: {
        border: '#d4a853',
        badgeBg: 'rgba(212, 168, 83, 0.22)',
        badgeText: '#f3d488',
        label: 'OCCUPIED',
      },
      [ROOM_STATUS.NEEDS_CLEANING]: {
        border: '#d96b6b',
        badgeBg: 'rgba(217, 107, 107, 0.24)',
        badgeText: '#ffb3b3',
        label: 'CLEANING',
      },
      [ROOM_STATUS.RESERVED]: {
        border: '#8c9ce8',
        badgeBg: 'rgba(140, 156, 232, 0.22)',
        badgeText: '#c7d1ff',
        label: 'RESERVED',
      },
    };

    for (const room of rooms) {
      const { x, y, w, h } = room.bounds;
      const st = statusStyles[room.status] ?? statusStyles[ROOM_STATUS.AVAILABLE];

      ctx.fillStyle = '#233b5c';
      ctx.strokeStyle = st.border;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 8);
      ctx.fill();
      ctx.stroke();

      // Cozy bed & rug furniture
      ctx.fillStyle = 'rgba(58, 169, 164, 0.2)';
      ctx.fillRect(x + 10, y + h - 34, w - 20, 22);

      ctx.fillStyle = '#fbf7ef';
      ctx.beginPath();
      ctx.roundRect(x + 12, y + 32, 38, 22, 4);
      ctx.fill();
      ctx.fillStyle = '#2d8a86';
      ctx.fillRect(x + 12, y + 40, 38, 14);

      // Room number + type
      ctx.fillStyle = '#e5c176';
      ctx.font = '700 11.5px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`#${room.number} ${room.type}`, x + 10, y + 18);

      // Status pill
      ctx.fillStyle = st.badgeBg;
      ctx.beginPath();
      ctx.roundRect(x + w - 72, y + 7, 64, 15, 4);
      ctx.fill();
      ctx.fillStyle = st.badgeText;
      ctx.font = '700 8px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(st.label, x + w - 40, y + 17);

      // Capacity & Cleanliness summary
      ctx.fillStyle = '#c9c1b2';
      ctx.font = '600 9.5px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`Cap ${room.capacity} · ${Math.round(room.cleanliness ?? 100)}% clean`, x + 56, y + 46);
    }
  }

  drawWallsAndDoors(walls = [], doors = []) {
    const { ctx } = this;
    ctx.fillStyle = '#0f1c30';
    for (const wall of walls) {
      ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
    }

    ctx.fillStyle = '#e5c176';
    for (const door of doors) {
      ctx.fillRect(door.x, door.y, door.w, door.h);
    }
  }

  drawGuests(guests = [], selectedGuestId = null) {
    const { ctx } = this;
    for (const guest of guests) {
      const isSelected = guest.id === selectedGuestId;
      ctx.save();
      ctx.translate(guest.x, guest.y);

      // Floor shadow for contrast
      ctx.fillStyle = 'rgba(5, 11, 20, 0.5)';
      ctx.beginPath();
      ctx.ellipse(0, 14, 12, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      if (isSelected) {
        ctx.strokeStyle = '#e5c176';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 19, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Suitcase
      ctx.fillStyle = '#8b5e34';
      ctx.strokeStyle = '#fbf7ef';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(9, 2, 8, 10, 2);
      ctx.fill();
      ctx.stroke();

      // Body
      ctx.fillStyle = guest.palette.coat;
      ctx.strokeStyle = '#0c1626';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-9, -2, 18, 15, 6);
      ctx.fill();
      ctx.stroke();

      // Head
      ctx.fillStyle = '#f6dcc4';
      ctx.beginPath();
      ctx.arc(0, -9, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Label pill
      const firstName = guest.name.split(' ')[0];
      ctx.fillStyle = 'rgba(12, 22, 38, 0.86)';
      ctx.beginPath();
      ctx.roundRect(-24, -31, 48, 14, 4);
      ctx.fill();
      ctx.fillStyle = '#fbf7ef';
      ctx.font = '600 9px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(firstName, 0, -21);

      ctx.restore();
    }
  }

  drawStaff(staff = [], selectedStaffId = null) {
    const { ctx } = this;
    const roleColors = {
      Housekeeping: { uniform: '#3aa9a4', badge: '🧹' },
      Concierge: { uniform: '#d4a853', badge: '🛎' },
      'Room Service': { uniform: '#fbf7ef', badge: '🍽' },
    };

    for (const member of staff) {
      const style = roleColors[member.role] ?? { uniform: '#3aa9a4', badge: '★' };
      const isSelected = member.id === selectedStaffId;
      ctx.save();
      ctx.translate(member.x, member.y);

      ctx.fillStyle = 'rgba(5, 11, 20, 0.5)';
      ctx.beginPath();
      ctx.ellipse(0, 14, 12, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      if (isSelected) {
        ctx.strokeStyle = '#3aa9a4';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 19, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Uniform torso
      ctx.fillStyle = style.uniform;
      ctx.strokeStyle = '#0c1626';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-9, -2, 18, 15, 5);
      ctx.fill();
      ctx.stroke();

      // Head + cap
      ctx.fillStyle = '#f3d4b8';
      ctx.beginPath();
      ctx.arc(0, -9, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#172a46';
      ctx.fillRect(-7, -16, 14, 4);

      // Role pill
      ctx.fillStyle = 'rgba(17, 32, 54, 0.9)';
      ctx.beginPath();
      ctx.roundRect(-28, 17, 56, 14, 4);
      ctx.fill();
      ctx.fillStyle = '#e5c176';
      ctx.font = '700 8.5px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(member.role.toUpperCase(), 0, 27);

      ctx.restore();
    }
  }

  drawEffects(effects = []) {
    const { ctx } = this;
    for (const fx of effects) {
      const t = Math.min(1, fx.age / fx.duration);
      const alpha = 1 - t;
      ctx.save();
      ctx.globalAlpha = alpha;

      if (fx.ringColor) {
        ctx.strokeStyle = fx.ringColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(fx.x, fx.y + 10, 12 + t * 24, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (fx.text) {
        ctx.fillStyle = fx.color;
        ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(fx.text, fx.x, fx.y);
      }

      ctx.restore();
    }
  }
}
