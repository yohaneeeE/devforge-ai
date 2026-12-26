import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { OfficeScene } from '../game/OfficeScene';
import type { Employee } from '../data/companyData';

interface Props {
  employees: Employee[];
  onSelectEmployee: (emp: Employee) => void;
  onPhaseComplete?: () => void;
}

export function PhaserOffice({ employees, onSelectEmployee, onPhaseComplete }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<OfficeScene | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const scene = new OfficeScene();
    sceneRef.current = scene;

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: containerRef.current,
      width: 1120,
      height: 620,
      backgroundColor: '#0f172a',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      scene: [scene],
    });

    game.scene.start('OfficeScene', { employees, onSelectEmployee, onPhaseComplete });

    return () => {
      game.destroy(true);
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.syncEmployees(employees);
  }, [employees]);

  return (
    <div style={{ border: '1px solid #1e293b', borderRadius: '14px', overflow: 'hidden', background: '#0f172a', position: 'relative' }}>
      <div style={{ position: 'absolute', top: 10, right: 10, zIndex: 10, display: 'flex', gap: '6px' }}>
        <button className="btn" style={{ padding: '6px 10px' }} onClick={() => sceneRef.current?.zoomBy(0.15)}>+</button>
        <button className="btn" style={{ padding: '6px 10px' }} onClick={() => sceneRef.current?.zoomBy(-0.15)}>-</button>
        <button className="btn cyan" style={{ padding: '6px 10px' }} onClick={() => sceneRef.current?.resetCamera()}>Full Campus</button>
      </div>
      <div ref={containerRef} style={{ width: '100%', height: '650px' }} />
    </div>
  );
}
