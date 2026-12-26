import type { Department, Employee } from '../data/companyData';

interface Props {
  departments: Department[];
  employees: Employee[];
  onSelectEmployee: (emp: Employee) => void;
}

export function IsometricOffice({ departments, employees, onSelectEmployee }: Props) {
  return (
    <div style={{ background: '#0b1020', border: '1px solid #1e293b', borderRadius: '16px', padding: '16px', overflowX: 'auto' }}>
      <svg viewBox="0 0 1100 620" style={{ width: '100%', minWidth: '820px', height: 'auto', display: 'block' }}>
        <defs>
          <pattern id="isoGrid" width="40" height="24" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 40 12 L 20 24 L 0 12 Z" fill="none" stroke="#1e293b" strokeWidth="1" />
          </pattern>
        </defs>

        {/* Isometric Floor */}
        <rect width="1100" height="620" fill="#090d1a" rx="12" />
        <rect width="1100" height="620" fill="url(#isoGrid)" opacity="0.65" />

        {/* CEO Office & AI Orchestrator */}
        <g transform="translate(30, 20)">
          <rect width="480" height="74" rx="10" fill="#131c31" stroke="#a78bfa" strokeWidth="1.5" />
          <text x="16" y="28" fill="#a78bfa" fontSize="13" fontWeight="700">👑 CEO OFFICE (HUMAN PRODUCT OWNER)</text>
          <text x="16" y="50" fill="#94a3b8" fontSize="11">Approvals, Strategy &amp; Slash Commands</text>
        </g>

        <g transform="translate(550, 20)">
          <rect width="520" height="74" rx="10" fill="#131c31" stroke="#22d3ee" strokeWidth="1.5" />
          <text x="16" y="28" fill="#22d3ee" fontSize="13" fontWeight="700">🤖 AI ORCHESTRATOR COMMAND CENTER</text>
          <text x="16" y="50" fill="#94a3b8" fontSize="11">Task Queue · Dependency Graph · Department Handoffs</text>
        </g>

        {/* 8 Isometric Department Rooms (4x2) */}
        {departments.map((dept, idx) => {
          const col = idx % 4;
          const row = Math.floor(idx / 4);
          const x = 30 + col * 265;
          const y = 115 + row * 245;
          const deptEmps = employees.filter((e) => e.department === dept.id);
          const isWorking = deptEmps.some((e) => e.status === 'WORKING');

          return (
            <g key={dept.id} transform={`translate(${x}, ${y})`}>
              {/* Room Floor & Walls */}
              <rect
                width="245"
                height="225"
                rx="12"
                fill="#111827"
                stroke={isWorking ? '#34d399' : '#334155'}
                strokeWidth={isWorking ? 2 : 1.2}
              />
              <rect width="245" height="34" rx="12" fill="#1e293b" />
              <text x="12" y="22" fill="#22d3ee" fontSize="11.5" fontWeight="700">
                P{dept.phase}: {dept.name.replace(' Department', '')}
              </text>

              {/* 5 Isometric Workstations */}
              {deptEmps.map((emp, eIdx) => {
                const ex = 22 + (eIdx % 3) * 72;
                const ey = 58 + Math.floor(eIdx / 3) * 82;
                const working = emp.status === 'WORKING';

                return (
                  <g
                    key={emp.id}
                    transform={`translate(${ex}, ${ey})`}
                    onClick={() => onSelectEmployee(emp)}
                    style={{ cursor: 'pointer' }}
                  >
                    {/* Desk */}
                    <polygon points="0,24 30,10 60,24 30,38" fill="#334155" stroke="#475569" strokeWidth="1" />
                    {/* Monitor */}
                    <rect x="20" y="6" width="20" height="13" rx="2" fill={working ? '#22d3ee' : '#1e293b'} stroke="#64748b" />
                    {/* Character */}
                    <circle cx="30" cy="44" r="10" fill={working ? '#a78bfa' : '#1e293b'} stroke={working ? '#34d399' : '#475569'} strokeWidth="1.5" />
                    <text x="30" y="48" textAnchor="middle" fontSize="11">{emp.name.charAt(0)}</text>
                    <text x="30" y="65" textAnchor="middle" fill="#cbd5e1" fontSize="9.5" fontWeight="600">
                      {emp.name}
                    </text>
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
