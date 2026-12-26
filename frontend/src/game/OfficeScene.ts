import Phaser from 'phaser';
import { type Employee } from '../data/companyData';

interface RoomDef {
  id: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  floor: number;
  accent: number;
  type: 'department' | 'ceo' | 'orchestrator' | 'meeting' | 'cafe' | 'gym' | 'server' | 'lounge';
}

interface AgentActor {
  emp: Employee;
  container: Phaser.GameObjects.Container;
  statusDot: Phaser.GameObjects.Arc;
  statusText: Phaser.GameObjects.Text;
  homeX: number;
  homeY: number;
  homeDoorX: number;
  homeDoorY: number;
  x: number;
  y: number;
  waypoints: Array<{ x: number; y: number }>;
  progress: number;
  workSpeed: number;
  waitTimer: number;
  isTyping: boolean;
  animTime: number;
}

const WORLD_W = 1480;
const WORLD_H = 1020;

export class OfficeScene extends Phaser.Scene {
  private employees: Employee[] = [];
  private onSelectEmployee?: (emp: Employee) => void;
  private onPhaseComplete?: () => void;
  private phaseHandoffFired = false;
  private actors = new Map<string, AgentActor>();
  private rooms: RoomDef[] = [];
  private isDragging = false;
  private dragStart = { x: 0, y: 0 };

  constructor() {
    super('OfficeScene');
  }

  init(data: { employees: Employee[]; onSelectEmployee: (emp: Employee) => void; onPhaseComplete?: () => void }) {
    this.employees = data.employees;
    this.onSelectEmployee = data.onSelectEmployee;
    this.onPhaseComplete = data.onPhaseComplete;
  }

  private buildRooms() {
    this.rooms = [
      // Row 1 — Lifestyle & Early Phases
      { id: 'cafe', label: 'CANTEEN & CAFÉ', x: 20, y: 20, w: 340, h: 220, floor: 0xd6bfa0, accent: 0xd97706, type: 'cafe' },
      { id: 'intake', label: 'P1: INTAKE', x: 380, y: 20, w: 340, h: 220, floor: 0xcbd5e1, accent: 0x7c3aed, type: 'department' },
      { id: 'research', label: 'P2: RESEARCH', x: 740, y: 20, w: 340, h: 220, floor: 0xc7d2de, accent: 0x0891b2, type: 'department' },
      { id: 'gym', label: 'OFFICE GYM & FITNESS', x: 1100, y: 20, w: 360, h: 220, floor: 0x9ca3af, accent: 0xe11d48, type: 'gym' },

      // Row 2 — Executive Wing & Architecture
      { id: 'ceo', label: 'CEO SUITE', x: 20, y: 270, w: 340, h: 220, floor: 0xb99c7b, accent: 0x9333ea, type: 'ceo' },
      { id: 'orchestrator', label: 'AI ORCHESTRATOR', x: 380, y: 270, w: 340, h: 220, floor: 0xb8c5d6, accent: 0x0284c7, type: 'orchestrator' },
      { id: 'meeting', label: 'MEETING ROOM', x: 740, y: 270, w: 340, h: 220, floor: 0xd1d5db, accent: 0x059669, type: 'meeting' },
      { id: 'architecture', label: 'P3: ARCHITECTURE', x: 1100, y: 270, w: 360, h: 220, floor: 0xcbd5e1, accent: 0x4f46e5, type: 'department' },

      // Row 3 — Engineering, QA, Docs, Server Room
      { id: 'development', label: 'P4: DEVELOPMENT', x: 20, y: 520, w: 340, h: 220, floor: 0xc4d0dc, accent: 0x059669, type: 'department' },
      { id: 'qa', label: 'P5: QUALITY ASSURANCE', x: 380, y: 520, w: 340, h: 220, floor: 0xcbd5e1, accent: 0xd97706, type: 'department' },
      { id: 'documentation', label: 'P6: DOCUMENTATION', x: 740, y: 520, w: 340, h: 220, floor: 0xc9b091, accent: 0xdb2777, type: 'department' },
      { id: 'server', label: 'SERVER & DATA ROOM', x: 1100, y: 520, w: 360, h: 220, floor: 0x1e293b, accent: 0x38bdf8, type: 'server' },

      // Row 4 — Deployment, Lounge & Maintenance
      { id: 'deployment', label: 'P7: DEPLOYMENT', x: 20, y: 770, w: 460, h: 220, floor: 0xc7d2de, accent: 0x0284c7, type: 'department' },
      { id: 'lounge', label: 'CENTRAL LOUNGE & RECEPTION', x: 500, y: 770, w: 480, h: 220, floor: 0xc6a984, accent: 0x475569, type: 'lounge' },
      { id: 'maintenance', label: 'P8: MAINTENANCE', x: 1000, y: 770, w: 460, h: 220, floor: 0xcbd5e1, accent: 0x9333ea, type: 'department' },
    ];
  }

  create() {
    this.cameras.main.setBackgroundColor('#0f172a');
    this.buildRooms();

    // Outer building hallway slab
    const bg = this.add.graphics();
    bg.fillStyle(0xb0b8c4, 1);
    bg.fillRect(0, 0, WORLD_W, WORLD_H);
    bg.lineStyle(1, 0x94a3b8, 0.45);
    for (let x = 0; x <= WORLD_W; x += 28) bg.lineBetween(x, 0, x, WORLD_H);
    for (let y = 0; y <= WORLD_H; y += 28) bg.lineBetween(0, y, WORLD_W, y);
    bg.lineStyle(8, 0xf8fafc, 1);
    bg.strokeRect(4, 4, WORLD_W - 8, WORLD_H - 8);

    this.rooms.forEach((room) => {
      this.drawRoom(room);
      this.drawFurniture(room);
      if (room.type === 'department') {
        this.spawnEmployees(room);
      }
    });

    this.setupCameraControls();
    this.resetCamera();
  }

  private drawRoom(room: RoomDef) {
    const g = this.add.graphics();
    g.setDepth(1);

    // Floor base
    g.fillStyle(room.floor, 1);
    g.fillRect(room.x, room.y, room.w, room.h);

    // Subtle tile / plank lines
    g.lineStyle(1, room.type === 'server' ? 0x334155 : 0x64748b, 0.25);
    const step = 28;
    for (let x = room.x + step; x < room.x + room.w; x += step) {
      g.lineBetween(x, room.y, x, room.y + room.h);
    }
    for (let y = room.y + step; y < room.y + room.h; y += step) {
      g.lineBetween(room.x, y, room.x + room.w, y);
    }

    // Thick architectural white wall + wooden baseboard (top wall)
    g.fillStyle(0xf8fafc, 1);
    g.fillRect(room.x, room.y, room.w, 16);
    g.fillStyle(0x9a6b3e, 1);
    g.fillRect(room.x, room.y + 16, room.w, 5);

    // Room walls border
    g.lineStyle(5, 0xf1f5f9, 1);
    g.strokeRect(room.x, room.y, room.w, room.h);
    g.lineStyle(1.5, 0x334155, 0.85);
    g.strokeRect(room.x - 2, room.y - 2, room.w + 4, room.h + 4);

    // Doorway opening on bottom edge
    const doorX = room.x + room.w / 2 - 22;
    g.fillStyle(room.floor, 1);
    g.fillRect(doorX, room.y + room.h - 4, 44, 10);
    g.fillStyle(0x8b5a2b, 1);
    g.fillRect(doorX + 4, room.y + room.h - 4, 36, 5);

    // Corner potted plants
    this.drawPlant(g, room.x + 22, room.y + 38);
    this.drawPlant(g, room.x + room.w - 22, room.y + room.h - 24);

    // Room label plaque on top wall
    const labelColor = room.type === 'server' ? '#38bdf8' : '#0f172a';
    this.add.text(room.x + room.w / 2, room.y + 9, room.label, {
      fontSize: '10px',
      fontStyle: 'bold',
      color: labelColor,
      fontFamily: 'Inter, monospace',
    }).setOrigin(0.5).setDepth(30);
  }

  private drawPlant(g: Phaser.GameObjects.Graphics, x: number, y: number) {
    g.fillStyle(0x000000, 0.22);
    g.fillEllipse(x, y + 7, 20, 8);
    g.fillStyle(0x9a3412, 1);
    g.fillRect(x - 6, y, 12, 9);
    g.fillStyle(0x166534, 1);
    g.fillCircle(x - 5, y - 4, 7);
    g.fillCircle(x + 5, y - 4, 7);
    g.fillStyle(0x22c55e, 1);
    g.fillCircle(x, y - 8, 7);
  }

  private drawDesk(g: Phaser.GameObjects.Graphics, x: number, y: number, screenColor: number) {
    // Shadow
    g.fillStyle(0x000000, 0.18);
    g.fillRoundedRect(x - 24, y - 8, 52, 26, 4);
    // Desk surface
    g.fillStyle(0x64748b, 1);
    g.fillRect(x - 24, y - 12, 48, 22);
    g.lineStyle(1.5, 0x1e293b, 0.9);
    g.strokeRect(x - 24, y - 12, 48, 22);
    // Monitor
    g.fillStyle(0x1e293b, 1);
    g.fillRect(x - 10, y - 22, 20, 14);
    g.fillStyle(screenColor, 1);
    g.fillRect(x - 8, y - 20, 16, 10);
    // Keyboard
    g.fillStyle(0xe2e8f0, 1);
    g.fillRect(x - 9, y + 1, 18, 4);
    // Swivel chair
    g.fillStyle(0x334155, 1);
    g.fillRoundedRect(x - 8, y + 11, 16, 11, 4);
    g.lineStyle(1, 0x0f172a, 0.9);
    g.strokeRoundedRect(x - 8, y + 11, 16, 11, 4);
  }

  private drawFurniture(room: RoomDef) {
    const g = this.add.graphics();
    g.setDepth(4);

    if (room.type === 'cafe') {
      // Food & espresso bar
      g.fillStyle(0x78350f, 1);
      g.fillRect(room.x + 40, room.y + 38, 220, 32);
      g.fillStyle(0xfef3c7, 1);
      g.fillRect(room.x + 50, room.y + 42, 200, 16);
      g.fillStyle(0x475569, 1);
      g.fillRect(room.x + 270, room.y + 36, 36, 40); // fridge
      // Dining tables
      [100, 220].forEach((tx) => {
        g.fillStyle(0x92400e, 1);
        g.fillRoundedRect(room.x + tx - 28, room.y + 122, 56, 36, 6);
        g.lineStyle(1.5, 0x451a03, 0.8);
        g.strokeRoundedRect(room.x + tx - 28, room.y + 122, 56, 36, 6);
      });
    } else if (room.type === 'gym') {
      // Rubber mat
      g.fillStyle(0x4b5563, 1);
      g.fillRect(room.x + 30, room.y + 98, 290, 90);
      // Treadmills
      [60, 120, 180].forEach((tx) => {
        g.fillStyle(0x1f2937, 1);
        g.fillRect(room.x + tx, room.y + 40, 34, 52);
        g.fillStyle(0xe11d48, 1);
        g.fillRect(room.x + tx + 4, room.y + 42, 26, 8);
      });
      // Punching bags & dumbbells
      [250, 295].forEach((px) => {
        g.fillStyle(0x111827, 1);
        g.fillCircle(room.x + px, room.y + 68, 14);
      });
    } else if (room.type === 'server') {
      for (let i = 0; i < 4; i++) {
        const sx = room.x + 48 + i * 74;
        g.fillStyle(0x0f172a, 1);
        g.fillRect(sx, room.y + 42, 46, 98);
        g.lineStyle(1.5, 0x38bdf8, 0.7);
        g.strokeRect(sx, room.y + 42, 46, 98);
        const led = this.add.circle(sx + 14, room.y + 58, 3, i % 2 === 0 ? 0x34d399 : 0x38bdf8).setDepth(10);
        this.tweens.add({ targets: led, alpha: 0.2, duration: 550 + i * 160, yoyo: true, repeat: -1 });
      }
      this.drawDesk(g, room.x + 180, room.y + 172, 0x38bdf8);
    } else if (room.type === 'meeting') {
      g.fillStyle(0x78553a, 1);
      g.fillRoundedRect(room.x + 70, room.y + 82, 200, 74, 14);
      g.lineStyle(2, 0x3f2718, 0.85);
      g.strokeRoundedRect(room.x + 70, room.y + 82, 200, 74, 14);
      // Whiteboard
      g.fillStyle(0xffffff, 1);
      g.fillRect(room.x + 95, room.y + 28, 150, 20);
      g.lineStyle(1.5, 0x475569, 1);
      g.strokeRect(room.x + 95, room.y + 28, 150, 20);
    } else if (room.type === 'ceo' || room.type === 'lounge') {
      if (room.type === 'ceo') {
        this.drawDesk(g, room.x + 170, room.y + 78, 0xa78bfa);
      }
      // Sofas
      g.fillStyle(0x475569, 1);
      g.fillRoundedRect(room.x + room.w / 2 - 60, room.y + 126, 120, 36, 8);
      g.lineStyle(1.5, 0x1e293b, 0.9);
      g.strokeRoundedRect(room.x + room.w / 2 - 60, room.y + 126, 120, 36, 8);
    } else if (room.type === 'orchestrator') {
      this.drawDesk(g, room.x + 100, room.y + 80, 0x22d3ee);
      this.drawDesk(g, room.x + 240, room.y + 80, 0x38bdf8);
      this.drawDesk(g, room.x + 170, room.y + 150, 0x34d399);
    } else {
      // 5 desks for department rooms
      const spots = this.getDepartmentSpots(room);
      spots.forEach(([dx, dy]) => this.drawDesk(g, dx, dy, room.accent));
    }
  }

  private getDepartmentSpots(room: RoomDef): Array<[number, number]> {
    const cx = room.x + room.w / 2;
    return [
      [cx - 95, room.y + 72],
      [cx, room.y + 72],
      [cx + 95, room.y + 72],
      [cx - 56, room.y + 150],
      [cx + 56, room.y + 150],
    ];
  }

  private spawnEmployees(room: RoomDef) {
    const deptEmps = this.employees.filter((e) => e.department === room.id).slice(0, 5);
    const spots = this.getDepartmentSpots(room);

    deptEmps.forEach((emp, i) => {
      const [dx, dy] = spots[i % spots.length];
      const py = dy + 16;
      const container = this.add.container(dx, py).setDepth(20);

      // Outlined retro pixel-art human character
      const sprite = this.add.graphics();
      sprite.fillStyle(0x000000, 0.28);
      sprite.fillEllipse(0, 8, 16, 6);
      // Legs
      sprite.fillStyle(0x1e293b, 1);
      sprite.fillRect(-5, 0, 4, 7);
      sprite.fillRect(1, 0, 4, 7);
      // Body
      sprite.fillStyle(emp.outfitColor, 1);
      sprite.fillRoundedRect(-6, -12, 12, 13, 3);
      sprite.lineStyle(1, 0x0f172a, 0.9);
      sprite.strokeRoundedRect(-6, -12, 12, 13, 3);
      // Head
      sprite.fillStyle(emp.skinColor, 1);
      sprite.fillRoundedRect(-6, -24, 12, 12, 4);
      sprite.lineStyle(1, 0x0f172a, 0.9);
      sprite.strokeRoundedRect(-6, -24, 12, 12, 4);
      // Eyes
      sprite.fillStyle(0x0f172a, 1);
      sprite.fillRect(-3, -18, 2, 2);
      sprite.fillRect(1, -18, 2, 2);
      // Hair
      sprite.fillStyle(emp.hairColor, 1);
      sprite.fillRoundedRect(-6, -26, 12, 5, 2);

      const label = this.add.text(0, 10, emp.name, {
        fontSize: '8px',
        fontStyle: 'bold',
        color: '#f8fafc',
        backgroundColor: '#0f172acc',
        padding: { x: 2, y: 1 },
        fontFamily: 'Inter, sans-serif',
      }).setOrigin(0.5, 0);

      const statusDot = this.add.circle(7, -24, 3, emp.status === 'WORKING' ? 0x22c55e : 0x94a3b8);
      const statusText = this.add.text(0, -39, emp.status, {
        fontSize: '7px',
        fontStyle: 'bold',
        color: emp.status === 'WORKING' ? '#86efac' : '#cbd5e1',
        backgroundColor: emp.status === 'WORKING' ? '#14532ddd' : '#1e293bdd',
        padding: { x: 3, y: 1 },
        fontFamily: 'Inter, monospace',
      }).setOrigin(0.5, 0.5);

      container.add([sprite, label, statusDot, statusText]);
      container.setSize(24, 42);
      container.setInteractive({ useHandCursor: true });
      container.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        pointer.event.stopPropagation();
        this.onSelectEmployee?.(emp);
      });

      const homeDoorX = room.x + room.w / 2;
      const homeDoorY = room.y + room.h + 10;
      const workSpeed = 2.8 + ((i * 1.7 + room.x * 0.01) % 6.2);

      this.actors.set(emp.id, {
        emp,
        container,
        statusDot,
        statusText,
        homeX: dx,
        homeY: py,
        homeDoorX,
        homeDoorY,
        x: dx,
        y: py,
        waypoints: [],
        progress: emp.status === 'WORKING' ? 5 : 0,
        workSpeed,
        waitTimer: 1 + (i * 1.3) + Math.random() * 4,
        isTyping: emp.status === 'WORKING',
        animTime: i * 0.5,
      });
    });
  }

  private pickRoamTarget(actor: AgentActor) {
    // 45% chance to stroll via doorways to a shared lifestyle room, 55% chance to roam nearby
    const roll = Math.random();
    if (roll < 0.45) {
      const hangoutRooms = ['cafe', 'gym', 'lounge', 'meeting'];
      const chosenId = hangoutRooms[Math.floor(Math.random() * hangoutRooms.length)];
      const room = this.rooms.find((r) => r.id === chosenId);
      if (room) {
        const destDoorX = room.x + room.w / 2;
        const destDoorY = room.y + room.h + 10;
        actor.waypoints = [
          { x: actor.homeDoorX, y: actor.homeDoorY },
          { x: destDoorX, y: destDoorY },
          { x: room.x + 65 + Math.random() * (room.w - 130), y: room.y + 85 + Math.random() * (room.h - 125) },
        ];
        return;
      }
    }
    actor.waypoints = [
      { x: actor.homeX + (Math.random() - 0.5) * 60, y: actor.homeY + (Math.random() - 0.5) * 32 },
    ];
  }

  update(_time: number, delta: number) {
    const dt = delta / 1000;
    this.actors.forEach((actor) => {
      actor.animTime += dt;

      if (actor.isTyping) {
        const distHome = Math.hypot(actor.homeX - actor.x, actor.homeY - actor.y);
        if (distHome > 4 && actor.waypoints.length === 0) {
          actor.waypoints = [
            { x: actor.homeDoorX, y: actor.homeDoorY },
            { x: actor.homeX, y: actor.homeY },
          ];
        }
      }

      if (actor.waypoints.length > 0) {
        const next = actor.waypoints[0];
        const dx = next.x - actor.x;
        const dy = next.y - actor.y;
        const dist = Math.hypot(dx, dy);
        const speed = actor.isTyping ? 105 : 58;

        if (dist > 4) {
          actor.x += (dx / dist) * speed * dt;
          actor.y += (dy / dist) * speed * dt;
          const stepBob = Math.abs(Math.sin(actor.animTime * 11)) * 3.5;
          actor.container.setPosition(actor.x, actor.y - stepBob);
        } else {
          actor.x = next.x;
          actor.y = next.y;
          actor.waypoints.shift();
        }
      } else {
        const idleBob = actor.isTyping ? Math.sin(actor.animTime * 11) * 1.5 : Math.sin(actor.animTime * 2) * 0.6;
        actor.container.setPosition(actor.x, actor.y + idleBob);

        if (actor.isTyping) {
          if (actor.progress < 100) {
            actor.progress = Math.min(100, actor.progress + dt * actor.workSpeed);
          }
          const pct = Math.round(actor.progress);
          actor.statusText.setText(pct >= 100 ? 'DONE • 100%' : `WORKING • ${pct}%`);
        } else {
          actor.waitTimer -= dt;
          if (actor.waitTimer <= 0) {
            this.pickRoamTarget(actor);
            actor.waitTimer = 4 + Math.random() * 5;
          }
        }
      }
    });

    // Trigger autonomous department handoff when all active employees hit 100%
    let typingCount = 0;
    let doneCount = 0;
    this.actors.forEach((a) => {
      if (a.isTyping) {
        typingCount++;
        if (a.progress >= 100) doneCount++;
      }
    });
    if (typingCount > 0 && doneCount === typingCount && !this.phaseHandoffFired) {
      this.phaseHandoffFired = true;
      this.onPhaseComplete?.();
    } else if (typingCount > 0 && doneCount < typingCount) {
      this.phaseHandoffFired = false;
    }
  }

  public syncEmployees(updated: Employee[]) {
    this.actors.forEach((actor, id) => {
      const next = updated.find((e) => e.id === id);
      if (!next) return;
      const wasTyping = actor.isTyping;
      actor.emp = next;
      actor.isTyping = next.status === 'WORKING';
      if (actor.isTyping && !wasTyping) {
        actor.progress = 1;
        actor.waypoints = [
          { x: actor.homeDoorX, y: actor.homeDoorY },
          { x: actor.homeX, y: actor.homeY },
        ];
      }
      actor.statusDot.setFillStyle(next.status === 'WORKING' ? 0x22c55e : next.status === 'THINKING' ? 0xf59e0b : 0x94a3b8);
      actor.statusText.setText(next.status === 'WORKING' ? `WORKING • ${Math.round(actor.progress)}%` : next.status);
      actor.statusText.setColor(next.status === 'WORKING' ? '#86efac' : next.status === 'THINKING' ? '#fde68a' : '#cbd5e1');
      actor.statusText.setBackgroundColor(next.status === 'WORKING' ? '#14532ddd' : next.status === 'THINKING' ? '#78350fdd' : '#1e293bdd');
    });
  }

  public focusRoom(roomId: string) {
    const room = this.rooms.find((r) => r.id === roomId);
    if (!room) return;
    this.cameras.main.pan(room.x + room.w / 2, room.y + room.h / 2, 450, 'Power2');
    this.cameras.main.zoomTo(1.25, 450, 'Power2');
  }

  public zoomBy(delta: number) {
    const cam = this.cameras.main;
    cam.setZoom(Phaser.Math.Clamp(cam.zoom + delta, 0.45, 2.2));
  }

  public resetCamera() {
    const cam = this.cameras.main;
    const fitZoom = Phaser.Math.Clamp(Math.min(cam.width / WORLD_W, cam.height / WORLD_H) * 0.96, 0.4, 1.15);
    cam.setZoom(fitZoom);
    cam.centerOn(WORLD_W / 2, WORLD_H / 2);
  }

  private setupCameraControls() {
    this.scale.on('resize', () => this.resetCamera());
    this.input.on('wheel', (_p: unknown, _g: unknown, _dx: number, dy: number) => {
      this.zoomBy(dy > 0 ? -0.1 : 0.1);
    });
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (over.length === 0 || pointer.rightButtonDown()) {
        this.isDragging = true;
        this.dragStart = { x: pointer.x, y: pointer.y };
      }
    });
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!this.isDragging || !pointer.isDown) return;
      const cam = this.cameras.main;
      cam.scrollX -= (pointer.x - this.dragStart.x) / cam.zoom;
      cam.scrollY -= (pointer.y - this.dragStart.y) / cam.zoom;
      this.dragStart = { x: pointer.x, y: pointer.y };
    });
    this.input.on('pointerup', () => {
      this.isDragging = false;
    });
  }
}
