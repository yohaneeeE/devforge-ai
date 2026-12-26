import Phaser from 'phaser';
import { DEPARTMENTS, type Employee } from '../data/companyData';

export class OfficeScene extends Phaser.Scene {
  private employees: Employee[] = [];
  private onSelectEmployee?: (emp: Employee) => void;
  private employeeContainers = new Map<string, Phaser.GameObjects.Container>();
  private isDragging = false;
  private dragStart = { x: 0, y: 0 };

  constructor() {
    super('OfficeScene');
  }

  init(data: { employees: Employee[]; onSelectEmployee: (emp: Employee) => void }) {
    this.employees = data.employees;
    this.onSelectEmployee = data.onSelectEmployee;
  }

  create() {
    this.cameras.main.setBackgroundColor('#070b14');
    this.drawOfficeFloor();
    this.drawSpecialRooms();
    this.drawDepartmentRooms();
    this.setupCameraControls();
  }

  private drawOfficeFloor() {
    const g = this.add.graphics();
    g.lineStyle(1, 0x162036, 0.55);
    for (let x = 0; x <= 1400; x += 40) {
      g.lineBetween(x, 0, x, 920);
    }
    for (let y = 0; y <= 920; y += 40) {
      g.lineBetween(0, y, 1400, y);
    }
  }

  private drawRoom(x: number, y: number, w: number, h: number, title: string, color: number) {
    const g = this.add.graphics();
    g.fillStyle(0x0f172a, 0.92);
    g.fillRoundedRect(x, y, w, h, 12);
    g.lineStyle(2, color, 0.85);
    g.strokeRoundedRect(x, y, w, h, 12);

    this.add.text(x + 12, y + 10, title, {
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#e2e8f0',
      fontFamily: 'Inter, sans-serif',
    });
  }

  private drawSpecialRooms() {
    this.drawRoom(30, 20, 260, 110, '👑 CEO OFFICE', 0xa78bfa);
    this.drawRoom(310, 20, 320, 110, '🤖 AI ORCHESTRATOR CENTER', 0x22d3ee);
    this.drawRoom(650, 20, 240, 110, '🤝 MEETING ROOM', 0x34d399);
    this.drawRoom(910, 20, 220, 110, '🖥️ SERVER ROOM', 0x38bdf8);
    this.drawRoom(1150, 20, 220, 110, '☕ BREAK ROOM', 0xfbbf24);
    this.drawRoom(30, 770, 1340, 90, '🏢 RECEPTION AREA & LOBBY', 0x64748b);

    const g = this.add.graphics();
    // Meeting room table
    g.fillStyle(0x1e293b, 1);
    g.fillRoundedRect(700, 62, 140, 44, 14);
    g.lineStyle(1, 0x34d399, 0.5);
    g.strokeRoundedRect(700, 62, 140, 44, 14);

    // Server racks with LEDs
    for (let i = 0; i < 4; i++) {
      const rx = 932 + i * 46;
      g.fillStyle(0x0b1220, 1);
      g.fillRoundedRect(rx, 52, 32, 62, 4);
      g.lineStyle(1, 0x38bdf8, 0.6);
      g.strokeRoundedRect(rx, 52, 32, 62, 4);
      const led = this.add.circle(rx + 10, 66, 3, i % 2 === 0 ? 0x34d399 : 0x22d3ee);
      this.tweens.add({ targets: led, alpha: 0.25, duration: 700 + i * 200, yoyo: true, repeat: -1 });
      this.add.circle(rx + 22, 66, 3, 0x38bdf8);
    }

    // Break room coffee station
    g.fillStyle(0x3f2e21, 1);
    g.fillRoundedRect(1175, 58, 70, 26, 4);
    g.fillStyle(0x94a3b8, 1);
    g.fillRect(1188, 62, 18, 18);
    g.fillStyle(0xfbbf24, 1);
    g.fillCircle(1224, 71, 6);

    // Indoor plants in corners
    const plantCoords = [
      [50, 95], [270, 95], [610, 95], [1345, 95], [55, 815], [1345, 815],
    ];
    plantCoords.forEach(([px, py]) => {
      g.fillStyle(0x7c2d12, 1);
      g.fillCircle(px, py, 8);
      g.fillStyle(0x16a34a, 1);
      g.fillCircle(px - 4, py - 4, 6);
      g.fillCircle(px + 4, py - 4, 6);
      g.fillStyle(0x22c55e, 1);
      g.fillCircle(px, py - 7, 5);
    });
  }

  private drawDepartmentRooms() {
    DEPARTMENTS.forEach((dept, idx) => {
      const col = idx % 4;
      const row = Math.floor(idx / 4);
      const rx = 30 + col * 340;
      const ry = 155 + row * 300;
      this.drawRoom(rx, ry, 320, 275, `P${dept.phase}: ${dept.name.toUpperCase()}`, dept.accentColor);

      const deptEmps = this.employees.filter((e) => e.department === dept.id);
      deptEmps.forEach((emp, eIdx) => {
        const dx = rx + 55 + (eIdx % 3) * 100;
        const dy = ry + 95 + Math.floor(eIdx / 3) * 105;
        this.drawWorkstation(dx, dy, emp);
      });
    });
  }

  private drawWorkstation(x: number, y: number, emp: Employee) {
    const desk = this.add.graphics();
    desk.fillStyle(0x1e293b, 1);
    desk.fillRoundedRect(x - 28, y - 16, 56, 28, 5);
    desk.fillStyle(emp.status === 'WORKING' ? 0x22d3ee : 0x334155, 1);
    desk.fillRect(x - 10, y - 14, 20, 12);

    const container = this.add.container(x, y + 18);
    const body = this.add.graphics();
    body.fillStyle(emp.outfitColor, 1);
    body.fillRoundedRect(-9, -4, 18, 16, 4);
    body.fillStyle(emp.skinColor, 1);
    body.fillCircle(0, -11, 8);
    body.fillStyle(emp.hairColor, 1);
    body.fillRect(-7, -19, 14, 6);

    const label = this.add.text(0, 16, emp.name, {
      fontSize: '10px',
      color: '#cbd5e1',
      fontFamily: 'Inter, sans-serif',
    }).setOrigin(0.5, 0);

    const statusDot = this.add.circle(11, -16, 4, emp.status === 'WORKING' ? 0x34d399 : 0x64748b);

    container.add([body, label, statusDot]);
    container.setSize(36, 46);
    container.setInteractive({ useHandCursor: true });
    container.on('pointerdown', () => {
      this.onSelectEmployee?.(emp);
    });

    this.employeeContainers.set(emp.id, container);
  }

  public syncEmployees(updated: Employee[]) {
    this.employees = updated;
    updated.forEach((emp) => {
      const container = this.employeeContainers.get(emp.id);
      if (!container) return;
      const dot = container.list[2] as Phaser.GameObjects.Arc | undefined;
      if (dot) {
        dot.setFillStyle(emp.status === 'WORKING' ? 0x34d399 : emp.status === 'THINKING' ? 0xfbbf24 : 0x64748b);
      }

      // Remove existing activity tween before updating
      this.tweens.killTweensOf(container);
      const baseY = container.getData('baseY') as number | undefined;
      if (baseY !== undefined) {
        container.y = baseY;
      } else {
        container.setData('baseY', container.y);
      }

      // Speech bubble for active employees
      const existingBubble = container.getData('bubble') as Phaser.GameObjects.Container | undefined;
      if (existingBubble) {
        existingBubble.destroy();
        container.setData('bubble', undefined);
      }

      if (emp.status === 'WORKING' || emp.status === 'THINKING') {
        const bubble = this.add.container(0, -34);
        const shortText = (emp.currentTask || 'Working...').slice(0, 16) + ((emp.currentTask || '').length > 16 ? '…' : '');
        const txt = this.add.text(0, 0, shortText, {
          fontSize: '8px',
          color: '#0f172a',
          fontFamily: 'Inter, sans-serif',
          fontStyle: 'bold',
        }).setOrigin(0.5);
        const bg = this.add.graphics();
        bg.fillStyle(emp.status === 'WORKING' ? 0x67e8f9 : 0xfde68a, 0.96);
        bg.fillRoundedRect(-txt.width / 2 - 5, -txt.height / 2 - 3, txt.width + 10, txt.height + 6, 4);
        bubble.add([bg, txt]);
        container.add(bubble);
        container.setData('bubble', bubble);

        this.tweens.add({
          targets: container,
          y: (container.getData('baseY') as number) - 3,
          duration: 420,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
    });
  }

  public zoomBy(delta: number) {
    const cam = this.cameras.main;
    cam.setZoom(Phaser.Math.Clamp(cam.zoom + delta, 0.5, 2.0));
  }

  public resetCamera() {
    const cam = this.cameras.main;
    const worldW = 1400;
    const worldH = 880;
    const scaleX = cam.width / worldW;
    const scaleY = cam.height / worldH;
    const fitZoom = Phaser.Math.Clamp(Math.min(scaleX, scaleY) * 0.94, 0.25, 1.2);
    cam.setZoom(fitZoom);
    cam.centerOn(worldW / 2, worldH / 2);
  }

  private setupCameraControls() {
    this.resetCamera();
    this.scale.on('resize', () => {
      this.resetCamera();
    });

    this.input.on('wheel', (_p: unknown, _g: unknown, _dx: number, dy: number) => {
      this.zoomBy(dy > 0 ? -0.1 : 0.1);
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer, currentlyOver: Phaser.GameObjects.GameObject[]) => {
      if (currentlyOver.length === 0 || pointer.rightButtonDown()) {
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
