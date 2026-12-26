import Phaser from 'phaser';
import { DEPARTMENTS, type Employee } from '../data/companyData';

const TILE_W = 54;
const TILE_H = 27;

interface RoomDef {
  id: string;
  label: string;
  accent: number;
  originX: number;
  originY: number;
  w: number;
  h: number;
  type: 'department' | 'ceo' | 'orchestrator' | 'meeting' | 'cafe' | 'gym' | 'server';
}

interface AgentActor {
  emp: Employee;
  container: Phaser.GameObjects.Container;
  statusDot: Phaser.GameObjects.Arc;
  baseY: number;
  isTyping: boolean;
  animTime: number;
}

export class OfficeScene extends Phaser.Scene {
  private employees: Employee[] = [];
  private onSelectEmployee?: (emp: Employee) => void;
  private actors = new Map<string, AgentActor>();
  private rooms: RoomDef[] = [];
  private isDragging = false;
  private dragStart = { x: 0, y: 0 };

  constructor() {
    super('OfficeScene');
  }

  init(data: { employees: Employee[]; onSelectEmployee: (emp: Employee) => void }) {
    this.employees = data.employees;
    this.onSelectEmployee = data.onSelectEmployee;
  }

  private buildRooms() {
    const colGap = 420;
    const rowGap = 285;
    this.rooms = [
      // Row 0 — Executive & Lifestyle Wing
      { id: 'ceo', label: 'CEO SUITE', accent: 0xa78bfa, originX: 280, originY: 160, w: 6, h: 5, type: 'ceo' },
      { id: 'orchestrator', label: 'AI ORCHESTRATOR', accent: 0x22d3ee, originX: 280 + colGap, originY: 160, w: 6, h: 5, type: 'orchestrator' },
      { id: 'meeting', label: 'MEETING ROOM', accent: 0x34d399, originX: 280 + colGap * 2, originY: 160, w: 6, h: 5, type: 'meeting' },
      { id: 'cafe', label: 'CANTEEN & CAFÉ', accent: 0xfbbf24, originX: 280 + colGap * 3, originY: 160, w: 6, h: 5, type: 'cafe' },
      // Row 1 — Departments P1–P4
      ...DEPARTMENTS.slice(0, 4).map((d, i) => ({
        id: d.id,
        label: `P${d.phase}: ${d.name.toUpperCase()}`,
        accent: d.accentColor,
        originX: 280 + colGap * i,
        originY: 160 + rowGap,
        w: 6,
        h: 5,
        type: 'department' as const,
      })),
      // Row 2 — Departments P5–P8
      ...DEPARTMENTS.slice(4, 8).map((d, i) => ({
        id: d.id,
        label: `P${d.phase}: ${d.name.toUpperCase()}`,
        accent: d.accentColor,
        originX: 280 + colGap * i,
        originY: 160 + rowGap * 2,
        w: 6,
        h: 5,
        type: 'department' as const,
      })),
      // Row 3 — Gym & Server Room
      { id: 'gym', label: 'OFFICE GYM & FITNESS', accent: 0xf43f5e, originX: 280 + colGap * 1, originY: 160 + rowGap * 3, w: 6, h: 5, type: 'gym' },
      { id: 'server', label: 'SERVER & DATA ROOM', accent: 0x38bdf8, originX: 280 + colGap * 2, originY: 160 + rowGap * 3, w: 6, h: 5, type: 'server' },
    ];
  }

  private iso(room: RoomDef, gx: number, gy: number) {
    return {
      x: room.originX + (gx - gy) * (TILE_W / 2),
      y: room.originY + (gx + gy) * (TILE_H / 2),
    };
  }

  private drawIsoDiamond(g: Phaser.GameObjects.Graphics, cx: number, cy: number, w: number, h: number, fill: number, stroke?: number) {
    g.fillStyle(fill, 1);
    g.beginPath();
    g.moveTo(cx, cy - h / 2);
    g.lineTo(cx + w / 2, cy);
    g.lineTo(cx, cy + h / 2);
    g.lineTo(cx - w / 2, cy);
    g.closePath();
    g.fillPath();
    if (stroke !== undefined) {
      g.lineStyle(1, stroke, 0.35);
      g.strokePath();
    }
  }

  create() {
    this.cameras.main.setBackgroundColor('#060911');
    this.buildRooms();

    this.rooms.forEach((room) => {
      this.drawRoomSlab(room);
      this.drawRoomFurniture(room);
      if (room.type === 'department') {
        this.spawnDepartmentEmployees(room);
      }
    });

    this.setupCameraControls();
    this.resetCamera();
  }

  private drawRoomSlab(room: RoomDef) {
    const g = this.add.graphics();
    g.setDepth(room.originY - 500);

    // Isometric floor tiles
    for (let gx = 0; gx < room.w; gx++) {
      for (let gy = 0; gy < room.h; gy++) {
        const p = this.iso(room, gx, gy);
        const checker = (gx + gy) % 2 === 0;
        const color = checker ? 0x162032 : 0x111a2b;
        this.drawIsoDiamond(g, p.x, p.y, TILE_W, TILE_H, color, 0x334155);
      }
    }

    // Back-left & back-right extruded walls
    const wallH = 44;
    const p0 = this.iso(room, 0, 0);
    const pL = this.iso(room, 0, room.h);
    const pR = this.iso(room, room.w, 0);

    g.fillStyle(0x131d33, 1);
    g.beginPath();
    g.moveTo(p0.x, p0.y);
    g.lineTo(pL.x, pL.y);
    g.lineTo(pL.x, pL.y - wallH);
    g.lineTo(p0.x, p0.y - wallH);
    g.closePath();
    g.fillPath();
    g.lineStyle(2, room.accent, 0.75);
    g.lineBetween(p0.x, p0.y - wallH + 3, pL.x, pL.y - wallH + 3);

    g.fillStyle(0x182540, 1);
    g.beginPath();
    g.moveTo(p0.x, p0.y);
    g.lineTo(pR.x, pR.y);
    g.lineTo(pR.x, pR.y - wallH);
    g.lineTo(p0.x, p0.y - wallH);
    g.closePath();
    g.fillPath();
    g.lineStyle(2, room.accent, 0.85);
    g.lineBetween(p0.x, p0.y - wallH + 3, pR.x, pR.y - wallH + 3);

    // Floating room sign
    const accentHex = `#${room.accent.toString(16).padStart(6, '0')}`;
    this.add.text(room.originX, room.originY - 62, room.label, {
      fontSize: '12px',
      fontStyle: 'bold',
      color: accentHex,
      backgroundColor: '#090e1acc',
      padding: { x: 8, y: 3 },
      fontFamily: 'Inter, monospace',
    }).setOrigin(0.5).setDepth(room.originY + 900);
  }

  private drawRoomFurniture(room: RoomDef) {
    const g = this.add.graphics();
    g.setDepth(room.originY);

    if (room.type === 'cafe') {
      const bar = this.iso(room, 1.5, 1.2);
      g.fillStyle(0x78350f, 1);
      g.fillRoundedRect(bar.x - 42, bar.y - 16, 84, 20, 4);
      g.fillStyle(0xfbbf24, 1);
      g.fillRect(bar.x - 26, bar.y - 26, 18, 12);
      [
        this.iso(room, 3.8, 2.5),
        this.iso(room, 2.2, 3.4),
      ].forEach((t) => {
        g.fillStyle(0x92400e, 1);
        g.fillEllipse(t.x, t.y, 34, 18);
      });
    } else if (room.type === 'gym') {
      [this.iso(room, 1.5, 2), this.iso(room, 3, 2), this.iso(room, 4.5, 2)].forEach((m) => {
        g.fillStyle(0x1f2937, 1);
        g.fillRoundedRect(m.x - 16, m.y - 8, 32, 16, 3);
        g.fillStyle(0xf43f5e, 1);
        g.fillRect(m.x - 10, m.y - 22, 20, 12);
      });
      const bench = this.iso(room, 3, 3.8);
      g.fillStyle(0x334155, 1);
      g.fillRoundedRect(bench.x - 22, bench.y - 8, 44, 12, 3);
    } else if (room.type === 'server') {
      for (let i = 0; i < 4; i++) {
        const sp = this.iso(room, 1 + i * 1.2, 1.5);
        g.fillStyle(0x0f172a, 1);
        g.fillRoundedRect(sp.x - 10, sp.y - 36, 20, 38, 3);
        const led = this.add.circle(sp.x, sp.y - 26, 2.5, i % 2 === 0 ? 0x34d399 : 0x38bdf8).setDepth(room.originY + 20);
        this.tweens.add({ targets: led, alpha: 0.2, duration: 600 + i * 150, yoyo: true, repeat: -1 });
      }
    } else if (room.type === 'meeting') {
      const mp = this.iso(room, 3, 2.5);
      g.fillStyle(0x334155, 1);
      g.fillEllipse(mp.x, mp.y, 96, 44);
      g.lineStyle(2, 0x34d399, 0.5);
      g.strokeEllipse(mp.x, mp.y, 96, 44);
    } else {
      // Desk monitor cluster for CEO / Orchestrator / Departments
      const spots = [
        [1.2, 1.2], [3.2, 1.2], [4.8, 1.2], [2, 3], [4, 3],
      ];
      const count = room.type === 'department' ? 5 : 2;
      for (let i = 0; i < count; i++) {
        const [gx, gy] = spots[i];
        const p = this.iso(room, gx, gy);
        this.drawIsoDiamond(g, p.x, p.y - 4, 38, 18, 0x475569, 0x64748b);
        g.fillStyle(0x0f172a, 1);
        g.fillRect(p.x - 8, p.y - 22, 16, 12);
        const glow = this.add.rectangle(p.x, p.y - 16, 13, 9, room.accent, 0.85).setDepth(room.originY + 10);
        this.tweens.add({ targets: glow, alpha: 0.5, duration: 900 + i * 160, yoyo: true, repeat: -1 });
      }
    }
  }

  private spawnDepartmentEmployees(room: RoomDef) {
    const deptEmps = this.employees.filter((e) => e.department === room.id).slice(0, 5);
    const spots = [
      [1.2, 1.8], [3.2, 1.8], [4.8, 1.8], [2, 3.6], [4, 3.6],
    ];
    deptEmps.forEach((emp, i) => {
      const [gx, gy] = spots[i % spots.length];
      const p = this.iso(room, gx, gy);
      const container = this.add.container(p.x, p.y).setDepth(room.originY + gy * 10 + 100);

      const shadow = this.add.ellipse(0, 4, 18, 7, 0x000000, 0.45);
      const sprite = this.add.graphics();
      sprite.fillStyle(0x0f172a, 1);
      sprite.fillRect(-4, -5, 3, 7);
      sprite.fillRect(1, -5, 3, 7);
      sprite.fillStyle(emp.outfitColor, 1);
      sprite.fillRoundedRect(-6, -16, 12, 12, 3);
      sprite.fillStyle(emp.skinColor, 1);
      sprite.fillRoundedRect(-5, -26, 10, 10, 4);
      sprite.fillStyle(emp.hairColor, 1);
      sprite.fillRoundedRect(-6, -28, 12, 5, 2);

      const label = this.add.text(0, 7, emp.name, {
        fontSize: '8px',
        color: '#e2e8f0',
        backgroundColor: '#0f172acc',
        padding: { x: 2, y: 1 },
        fontFamily: 'Inter, sans-serif',
      }).setOrigin(0.5, 0);

      const statusDot = this.add.circle(7, -26, 3, emp.status === 'WORKING' ? 0x34d399 : 0x64748b);
      container.add([shadow, sprite, label, statusDot]);
      container.setSize(24, 36);
      container.setInteractive({ useHandCursor: true });
      container.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        pointer.event.stopPropagation();
        this.onSelectEmployee?.(emp);
      });

      this.actors.set(emp.id, {
        emp,
        container,
        statusDot,
        baseY: p.y,
        isTyping: emp.status === 'WORKING',
        animTime: i * 0.6,
      });
    });
  }

  update(_time: number, delta: number) {
    const dt = delta / 1000;
    this.actors.forEach((actor) => {
      actor.animTime += dt;
      const bob = actor.isTyping ? Math.sin(actor.animTime * 10) * 1.6 : Math.sin(actor.animTime * 2) * 0.7;
      actor.container.y = actor.baseY + bob;
    });
  }

  public syncEmployees(updated: Employee[]) {
    this.actors.forEach((actor, id) => {
      const next = updated.find((e) => e.id === id);
      if (!next) return;
      actor.emp = next;
      actor.isTyping = next.status === 'WORKING';
      actor.statusDot.setFillStyle(next.status === 'WORKING' ? 0x34d399 : next.status === 'THINKING' ? 0xfbbf24 : 0x64748b);
    });
  }

  public focusRoom(roomId: string) {
    const room = this.rooms.find((r) => r.id === roomId);
    if (!room) return;
    this.cameras.main.pan(room.originX, room.originY + 35, 450, 'Power2');
    this.cameras.main.zoomTo(1.15, 450, 'Power2');
  }

  public zoomBy(delta: number) {
    const cam = this.cameras.main;
    cam.setZoom(Phaser.Math.Clamp(cam.zoom + delta, 0.35, 2.0));
  }

  public resetCamera() {
    const cam = this.cameras.main;
    const fitZoom = Phaser.Math.Clamp(Math.min(cam.width / 1760, cam.height / 1180), 0.38, 1.0);
    cam.setZoom(fitZoom);
    cam.centerOn(910, 610);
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
