import Phaser from 'phaser';
import { DEPARTMENTS, type Employee } from '../data/companyData';

const TILE_W = 72;
const TILE_H = 36;
const GRID_W = 14;
const GRID_H = 12;

interface WorkstationDef {
  gx: number;
  gy: number;
  seatGx: number;
  seatGy: number;
  empIndex: number;
}

interface AgentActor {
  emp: Employee;
  gx: number;
  gy: number;
  container: Phaser.GameObjects.Container;
  shadow: Phaser.GameObjects.Ellipse;
  statusDot: Phaser.GameObjects.Arc;
  bubble?: Phaser.GameObjects.Container;
  path: Array<{ gx: number; gy: number }>;
  isWalking: boolean;
  isTyping: boolean;
  homeGx: number;
  homeGy: number;
  animTime: number;
}

export class OfficeScene extends Phaser.Scene {
  private allEmployees: Employee[] = [];
  private employees: Employee[] = [];
  private activeDeptId = 'development';
  private onSelectEmployee?: (emp: Employee) => void;
  private actors = new Map<string, AgentActor>();
  private selectedId: string | null = null;
  private originX = 0;
  private originY = 0;
  private blocked = new Set<string>();
  private isDragging = false;
  private dragStart = { x: 0, y: 0 };

  // Flagship isometric department: Development (5 workstations + walkable corridor)
  private workstations: WorkstationDef[] = [
    { gx: 3, gy: 3, seatGx: 3, seatGy: 4, empIndex: 0 },
    { gx: 6, gy: 3, seatGx: 6, seatGy: 4, empIndex: 1 },
    { gx: 9, gy: 3, seatGx: 9, seatGy: 4, empIndex: 2 },
    { gx: 4, gy: 7, seatGx: 4, seatGy: 8, empIndex: 3 },
    { gx: 8, gy: 7, seatGx: 8, seatGy: 8, empIndex: 4 },
  ];

  constructor() {
    super('OfficeScene');
  }

  init(data: { employees: Employee[]; onSelectEmployee: (emp: Employee) => void; departmentId?: string }) {
    this.allEmployees = data.employees;
    this.activeDeptId = data.departmentId ?? this.activeDeptId ?? 'development';
    const deptEmps = this.allEmployees.filter((e) => e.department === this.activeDeptId).slice(0, 5);
    this.employees = deptEmps.length > 0 ? deptEmps : this.allEmployees.slice(0, 5);
    this.onSelectEmployee = data.onSelectEmployee;
  }

  public switchDepartment(deptId: string) {
    if (this.activeDeptId === deptId) return;
    this.activeDeptId = deptId;
    this.selectedId = null;
    this.actors.clear();
    this.scene.restart({
      employees: this.allEmployees,
      onSelectEmployee: this.onSelectEmployee,
      departmentId: deptId,
    });
  }

  private isoToScreen(gx: number, gy: number) {
    return {
      x: this.originX + (gx - gy) * (TILE_W / 2),
      y: this.originY + (gx + gy) * (TILE_H / 2),
    };
  }

  private screenToIso(sx: number, sy: number) {
    const dx = sx - this.originX;
    const dy = sy - this.originY;
    const gx = (dx / (TILE_W / 2) + dy / (TILE_H / 2)) / 2;
    const gy = (dy / (TILE_H / 2) - dx / (TILE_W / 2)) / 2;
    return { gx: Math.floor(gx), gy: Math.floor(gy) };
  }

  create() {
    this.cameras.main.setBackgroundColor('#070b14');
    this.originX = 640;
    this.originY = 170;

    this.buildCollisionMap();
    this.drawFloorSlab();
    this.drawWallsAndGlass();
    this.drawWorkstations();
    this.drawDecorations();
    this.spawnAgents();
    this.setupCameraControls();
    this.setupFloorClickWalk();

    const dept = DEPARTMENTS.find((d) => d.id === this.activeDeptId);
    const title = dept ? `P${dept.phase}: ${dept.name.toUpperCase()} DEPARTMENT — ISOMETRIC FLOOR` : 'ISOMETRIC FLOOR';
    const accentHex = dept ? `#${dept.accentColor.toString(16).padStart(6, '0')}` : '#67e8f9';

    // Subtle header badge inside world
    this.add.text(this.originX, 46, title, {
      fontSize: '14px',
      fontStyle: 'bold',
      color: accentHex,
      fontFamily: 'Inter, monospace',
    }).setOrigin(0.5).setDepth(2000);

    this.add.text(this.originX, 66, 'Click an employee to select • Click any open floor tile to walk them there • Drag to pan • Scroll to zoom', {
      fontSize: '10px',
      color: '#94a3b8',
      fontFamily: 'Inter, sans-serif',
    }).setOrigin(0.5).setDepth(2000);
  }

  private buildCollisionMap() {
    this.blocked.clear();
    // Desks block their tiles
    this.workstations.forEach((ws) => {
      this.blocked.add(`${ws.gx},${ws.gy}`);
    });
    // Plants & server rack
    this.blocked.add('1,1');
    this.blocked.add('12,1');
    this.blocked.add('1,10');
    this.blocked.add('12,10');
    this.blocked.add('11,2');
  }

  private drawIsoDiamond(g: Phaser.GameObjects.Graphics, cx: number, cy: number, w: number, h: number, fill: number, alpha = 1, stroke?: number) {
    g.fillStyle(fill, alpha);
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

  private drawFloorSlab() {
    const floor = this.add.graphics();
    floor.setDepth(-100);

    // Extruded platform thickness (bottom edges)
    const bottomLeft = this.isoToScreen(0, GRID_H);
    const bottomCorner = this.isoToScreen(GRID_W, GRID_H);
    const bottomRight = this.isoToScreen(GRID_W, 0);
    const depth = 22;

    floor.fillStyle(0x0b1220, 1);
    floor.beginPath();
    floor.moveTo(bottomLeft.x, bottomLeft.y);
    floor.lineTo(bottomCorner.x, bottomCorner.y);
    floor.lineTo(bottomCorner.x, bottomCorner.y + depth);
    floor.lineTo(bottomLeft.x, bottomLeft.y + depth);
    floor.closePath();
    floor.fillPath();

    floor.fillStyle(0x0f172a, 1);
    floor.beginPath();
    floor.moveTo(bottomCorner.x, bottomCorner.y);
    floor.lineTo(bottomRight.x, bottomRight.y);
    floor.lineTo(bottomRight.x, bottomRight.y + depth);
    floor.lineTo(bottomCorner.x, bottomCorner.y + depth);
    floor.closePath();
    floor.fillPath();

    // Tiled isometric floor
    for (let gx = 0; gx < GRID_W; gx++) {
      for (let gy = 0; gy < GRID_H; gy++) {
        const p = this.isoToScreen(gx, gy);
        const isCorridor = gy === 5 || gy === 6;
        const checker = (gx + gy) % 2 === 0;
        const color = isCorridor
          ? (checker ? 0x1e293b : 0x182234)
          : (checker ? 0x162032 : 0x111a2b);
        this.drawIsoDiamond(floor, p.x, p.y, TILE_W, TILE_H, color, 1, 0x334155);
      }
    }
  }

  private drawWallsAndGlass() {
    const wallH = 92;
    const g = this.add.graphics();
    g.setDepth(-50);

    // Back-left wall (along gx=0)
    const p0 = this.isoToScreen(0, 0);
    const pL = this.isoToScreen(0, GRID_H);
    g.fillStyle(0x131d33, 1);
    g.beginPath();
    g.moveTo(p0.x, p0.y);
    g.lineTo(pL.x, pL.y);
    g.lineTo(pL.x, pL.y - wallH);
    g.lineTo(p0.x, p0.y - wallH);
    g.closePath();
    g.fillPath();
    g.lineStyle(2, 0x34d399, 0.5);
    g.lineBetween(p0.x, p0.y - wallH + 6, pL.x, pL.y - wallH + 6);

    // Back-right wall (along gy=0)
    const pR = this.isoToScreen(GRID_W, 0);
    g.fillStyle(0x182540, 1);
    g.beginPath();
    g.moveTo(p0.x, p0.y);
    g.lineTo(pR.x, pR.y);
    g.lineTo(pR.x, pR.y - wallH);
    g.lineTo(p0.x, p0.y - wallH);
    g.closePath();
    g.fillPath();
    g.lineStyle(2, 0x22d3ee, 0.55);
    g.lineBetween(p0.x, p0.y - wallH + 6, pR.x, pR.y - wallH + 6);

    // Glass partition along corridor edge
    const glassA = this.isoToScreen(2, 5.5);
    const glassB = this.isoToScreen(5.2, 5.5);
    g.fillStyle(0x22d3ee, 0.14);
    g.beginPath();
    g.moveTo(glassA.x, glassA.y);
    g.lineTo(glassB.x, glassB.y);
    g.lineTo(glassB.x, glassB.y - 34);
    g.lineTo(glassA.x, glassA.y - 34);
    g.closePath();
    g.fillPath();
    g.lineStyle(1, 0x67e8f9, 0.65);
    g.strokePath();
  }

  private drawWorkstations() {
    this.workstations.forEach((ws) => {
      const p = this.isoToScreen(ws.gx, ws.gy);
      const container = this.add.container(p.x, p.y);
      container.setDepth(ws.gx + ws.gy + 0.2);

      // Soft ground shadow
      const shadow = this.add.ellipse(0, 6, 62, 26, 0x000000, 0.42);
      container.add(shadow);

      // Desk top (3D extruded)
      const desk = this.add.graphics();
      this.drawIsoDiamond(desk, 0, -14, 58, 28, 0x475569, 1, 0x64748b);
      desk.fillStyle(0x334155, 1);
      desk.beginPath();
      desk.moveTo(-29, -14);
      desk.lineTo(0, 0);
      desk.lineTo(0, 8);
      desk.lineTo(-29, -6);
      desk.closePath();
      desk.fillPath();
      desk.fillStyle(0x1e293b, 1);
      desk.beginPath();
      desk.moveTo(29, -14);
      desk.lineTo(0, 0);
      desk.lineTo(0, 8);
      desk.lineTo(29, -6);
      desk.closePath();
      desk.fillPath();

      // Desk legs
      desk.lineStyle(3, 0x0f172a, 1);
      desk.lineBetween(-22, -2, -22, 10);
      desk.lineBetween(22, -2, 22, 10);

      // Dual angled monitor with glowing screen
      desk.fillStyle(0x0f172a, 1);
      desk.fillRect(-14, -36, 26, 18);
      const screenGlow = this.add.rectangle(-1, -27, 22, 14, 0x22d3ee, 0.85);
      this.tweens.add({ targets: screenGlow, alpha: 0.55, duration: 900 + ws.empIndex * 180, yoyo: true, repeat: -1 });
      desk.fillStyle(0x94a3b8, 1);
      desk.fillRect(-3, -18, 6, 5);

      container.add([desk, screenGlow]);
    });
  }

  private drawDecorations() {
    const plantSpots = [
      { gx: 1, gy: 1 },
      { gx: 12, gy: 1 },
      { gx: 1, gy: 10 },
      { gx: 12, gy: 10 },
    ];
    plantSpots.forEach(({ gx, gy }) => {
      const p = this.isoToScreen(gx, gy);
      const c = this.add.container(p.x, p.y).setDepth(gx + gy + 0.1);
      const g = this.add.graphics();
      g.fillStyle(0x000000, 0.35);
      g.fillEllipse(0, 4, 24, 10);
      g.fillStyle(0x9a3412, 1);
      g.fillRoundedRect(-8, -10, 16, 14, 3);
      g.fillStyle(0x15803d, 1);
      g.fillCircle(-6, -18, 8);
      g.fillCircle(6, -18, 8);
      g.fillStyle(0x22c55e, 1);
      g.fillCircle(0, -24, 9);
      c.add(g);
    });

    // Server rack at (11, 2)
    const sp = this.isoToScreen(11, 2);
    const sc = this.add.container(sp.x, sp.y).setDepth(13.1);
    const sg = this.add.graphics();
    sg.fillStyle(0x000000, 0.45);
    sg.fillEllipse(0, 6, 40, 16);
    sg.fillStyle(0x0f172a, 1);
    sg.fillRoundedRect(-14, -52, 28, 54, 4);
    sg.lineStyle(1, 0x38bdf8, 0.7);
    sg.strokeRoundedRect(-14, -52, 28, 54, 4);
    const led1 = this.add.circle(-6, -38, 2.5, 0x34d399);
    const led2 = this.add.circle(4, -38, 2.5, 0x22d3ee);
    this.tweens.add({ targets: [led1, led2], alpha: 0.2, duration: 600, yoyo: true, repeat: -1 });
    sc.add([sg, led1, led2]);
  }

  private spawnAgents() {
    this.employees.forEach((emp, i) => {
      const ws = this.workstations[i % this.workstations.length];
      const p = this.isoToScreen(ws.seatGx, ws.seatGy);

      const container = this.add.container(p.x, p.y);
      container.setDepth(ws.seatGx + ws.seatGy + 0.5);

      const shadow = this.add.ellipse(0, 4, 24, 10, 0x000000, 0.48);

      // Detailed pixel-art human character sprite
      const sprite = this.add.graphics();
      // Legs
      sprite.fillStyle(0x0f172a, 1);
      sprite.fillRect(-6, -8, 5, 11);
      sprite.fillRect(1, -8, 5, 11);
      // Torso / outfit
      sprite.fillStyle(emp.outfitColor, 1);
      sprite.fillRoundedRect(-8, -24, 16, 17, 4);
      // Arms
      sprite.fillStyle(emp.outfitColor, 0.9);
      sprite.fillRect(-11, -22, 4, 12);
      sprite.fillRect(7, -22, 4, 12);
      // Hands
      sprite.fillStyle(emp.skinColor, 1);
      sprite.fillRect(-11, -11, 4, 3);
      sprite.fillRect(7, -11, 4, 3);
      // Head
      sprite.fillStyle(emp.skinColor, 1);
      sprite.fillRoundedRect(-7, -37, 14, 14, 5);
      // Eyes
      sprite.fillStyle(0x0f172a, 1);
      sprite.fillRect(-4, -31, 2, 2);
      sprite.fillRect(2, -31, 2, 2);
      // Hair
      sprite.fillStyle(emp.hairColor, 1);
      sprite.fillRoundedRect(-8, -40, 16, 7, 3);

      const label = this.add.text(0, 10, emp.name, {
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#e2e8f0',
        backgroundColor: '#0f172acc',
        padding: { x: 4, y: 1 },
        fontFamily: 'Inter, sans-serif',
      }).setOrigin(0.5, 0);

      const statusDot = this.add.circle(10, -38, 4, emp.status === 'WORKING' ? 0x34d399 : 0x64748b);

      container.add([shadow, sprite, label, statusDot]);
      container.setSize(34, 52);
      container.setInteractive({ useHandCursor: true });
      container.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        pointer.event.stopPropagation();
        this.selectedId = emp.id;
        this.onSelectEmployee?.(emp);
      });

      this.actors.set(emp.id, {
        emp,
        gx: ws.seatGx,
        gy: ws.seatGy,
        container,
        shadow,
        statusDot,
        path: [],
        isWalking: false,
        isTyping: emp.status === 'WORKING',
        homeGx: ws.seatGx,
        homeGy: ws.seatGy,
        animTime: i * 0.7,
      });
    });
  }

  private setupFloorClickWalk() {
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (this.isDragging) return;
      if (!this.selectedId) return;
      const actor = this.actors.get(this.selectedId);
      if (!actor) return;

      const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
      const tile = this.screenToIso(worldPoint.x, worldPoint.y);
      if (tile.gx < 0 || tile.gx >= GRID_W || tile.gy < 0 || tile.gy >= GRID_H) return;
      if (this.blocked.has(`${tile.gx},${tile.gy}`)) return;

      const path = this.findPath(Math.round(actor.gx), Math.round(actor.gy), tile.gx, tile.gy);
      if (path.length > 0) {
        actor.path = path;
        actor.isWalking = true;
      }
    });
  }

  private findPath(sx: number, sy: number, tx: number, ty: number): Array<{ gx: number; gy: number }> {
    const queue: Array<{ gx: number; gy: number }> = [{ gx: sx, gy: sy }];
    const cameFrom = new Map<string, string | null>();
    cameFrom.set(`${sx},${sy}`, null);
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];

    while (queue.length > 0) {
      const cur = queue.shift()!;
      if (cur.gx === tx && cur.gy === ty) break;
      for (const [dx, dy] of dirs) {
        const nx = cur.gx + dx;
        const ny = cur.gy + dy;
        const key = `${nx},${ny}`;
        if (nx < 0 || nx >= GRID_W || ny < 0 || ny >= GRID_H) continue;
        if (this.blocked.has(key) || cameFrom.has(key)) continue;
        cameFrom.set(key, `${cur.gx},${cur.gy}`);
        queue.push({ gx: nx, gy: ny });
      }
    }

    const goalKey = `${tx},${ty}`;
    if (!cameFrom.has(goalKey)) return [];
    const path: Array<{ gx: number; gy: number }> = [];
    let cur: string | null = goalKey;
    while (cur && cur !== `${sx},${sy}`) {
      const [x, y] = cur.split(',').map(Number);
      path.unshift({ gx: x, gy: y });
      cur = cameFrom.get(cur) ?? null;
    }
    return path;
  }

  update(_time: number, delta: number) {
    const dt = delta / 1000;
    this.actors.forEach((actor) => {
      actor.animTime += dt;

      if (actor.isWalking && actor.path.length > 0) {
        const target = actor.path[0];
        const dx = target.gx - actor.gx;
        const dy = target.gy - actor.gy;
        const dist = Math.hypot(dx, dy);
        const speed = 2.6;
        if (dist < speed * dt) {
          actor.gx = target.gx;
          actor.gy = target.gy;
          actor.path.shift();
          if (actor.path.length === 0) actor.isWalking = false;
        } else {
          actor.gx += (dx / dist) * speed * dt;
          actor.gy += (dy / dist) * speed * dt;
        }
        const p = this.isoToScreen(actor.gx, actor.gy);
        actor.container.setPosition(p.x, p.y - Math.abs(Math.sin(actor.animTime * 12)) * 5);
        actor.container.setDepth(actor.gx + actor.gy + 0.5);
      } else {
        const p = this.isoToScreen(actor.gx, actor.gy);
        const bob = actor.isTyping ? Math.sin(actor.animTime * 10) * 1.8 : Math.sin(actor.animTime * 2.2) * 0.8;
        actor.container.setPosition(p.x, p.y + bob);
        actor.container.setDepth(actor.gx + actor.gy + 0.5);
      }
    });
  }

  public syncEmployees(updated: Employee[]) {
    this.allEmployees = updated;
    this.actors.forEach((actor, id) => {
      const next = updated.find((e) => e.id === id);
      if (!next) return;
      actor.emp = next;
      actor.isTyping = next.status === 'WORKING';
      actor.statusDot.setFillStyle(next.status === 'WORKING' ? 0x34d399 : next.status === 'THINKING' ? 0xfbbf24 : 0x64748b);
    });
  }

  public zoomBy(delta: number) {
    const cam = this.cameras.main;
    cam.setZoom(Phaser.Math.Clamp(cam.zoom + delta, 0.45, 2.2));
  }

  public resetCamera() {
    const cam = this.cameras.main;
    const fitZoom = Phaser.Math.Clamp(Math.min(cam.width / 1180, cam.height / 660), 0.45, 1.35);
    cam.setZoom(fitZoom);
    cam.centerOn(this.originX, 370);
  }

  private setupCameraControls() {
    this.resetCamera();
    this.scale.on('resize', () => this.resetCamera());

    this.input.on('wheel', (_p: unknown, _g: unknown, _dx: number, dy: number) => {
      this.zoomBy(dy > 0 ? -0.1 : 0.1);
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (over.length === 0 || pointer.rightButtonDown()) {
        this.isDragging = false;
        this.dragStart = { x: pointer.x, y: pointer.y };
      }
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!pointer.isDown) return;
      const dx = pointer.x - this.dragStart.x;
      const dy = pointer.y - this.dragStart.y;
      if (Math.hypot(dx, dy) > 4) this.isDragging = true;
      if (!this.isDragging) return;
      const cam = this.cameras.main;
      cam.scrollX -= dx / cam.zoom;
      cam.scrollY -= dy / cam.zoom;
      this.dragStart = { x: pointer.x, y: pointer.y };
    });
  }
}
