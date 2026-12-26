import { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { OfficeScene } from '../game/OfficeScene';
import { DEPARTMENTS, type Employee } from '../data/companyData';

interface Props {
  employees: Employee[];
  onSelectEmployee: (emp: Employee) => void;
}

export function PhaserOffice({ employees, onSelectEmployee }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<OfficeScene | null>(null);
  const [activeDept, setActiveDept] = useState('development');

  useEffect(() => {
    if (!containerRef.current) return;
    const scene = new OfficeScene();
    sceneRef.current = scene;

    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: containerRef.current,
      width: 1120,
      height: 620,
      backgroundColor: '#070b14',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      scene: [scene],
    });

    game.scene.start('OfficeScene', { employees, onSelectEmployee, departmentId: activeDept });

    return () => {
      game.destroy(true);
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.syncEmployees(employees);
  }, [employees]);

  const handleSelectDept = (deptId: string) => {
    setActiveDept(deptId);
    sceneRef.current?.switchDepartment(deptId);
  };

  return (
    <div style={{ border: '1px solid #1e293b', borderRadius: '14px', overflow: 'hidden', background: '#070b14' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', padding: '10px 12px', borderBottom: '1px solid #1e293b', background: '#0b1220' }}>
        {DEPARTMENTS.map((dept) => (
          <button
            key={dept.id}
            className={`btn ${activeDept === dept.id ? 'cyan' : ''}`}
            style={{ padding: '5px 10px', fontSize: '0.78rem' }}
            onClick={() => handleSelectDept(dept.id)}
          >
            P{dept.phase}: {dept.name}
          </button>
        ))}
      </div>
      <div style={{ position: 'relative' }}>
        <div style={{ position: 'absolute', top: 10, right: 10, zIndex: 10, display: 'flex', gap: '6px' }}>
          <button className="btn" style={{ padding: '6px 10px' }} onClick={() => sceneRef.current?.zoomBy(0.15)}>+</button>
          <button className="btn" style={{ padding: '6px 10px' }} onClick={() => sceneRef.current?.zoomBy(-0.15)}>-</button>
          <button className="btn cyan" style={{ padding: '6px 10px' }} onClick={() => sceneRef.current?.resetCamera()}>Reset</button>
        </div>
        <div ref={containerRef} style={{ width: '100%', height: '580px' }} />
      </div>
    </div>
  );
}
