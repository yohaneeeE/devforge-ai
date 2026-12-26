export type EmployeeState =
  | 'IDLE'
  | 'WALKING'
  | 'WORKING'
  | 'THINKING'
  | 'REVIEWING'
  | 'MEETING'
  | 'WAITING'
  | 'BLOCKED'
  | 'COMPLETED'
  | 'OFFLINE';

export interface Employee {
  id: string;
  name: string;
  role: string;
  department: string;
  skinColor: number;
  hairColor: number;
  outfitColor: number;
  skills: string[];
  status: EmployeeState;
  currentTask: string;
}

export interface Department {
  id: string;
  phase: number;
  name: string;
  label: string;
  accentColor: number;
  deliverables: string[];
}

export const DEPARTMENTS: Department[] = [
  { id: 'intake', phase: 1, name: 'Intake', label: 'Business Requirements', accentColor: 0xa78bfa, deliverables: ['requirements.md', 'project-scope.md', 'acceptance-criteria.md'] },
  { id: 'research', phase: 2, name: 'Research', label: 'Technical Research', accentColor: 0x22d3ee, deliverables: ['technical-analysis.md', 'technology-stack.md', 'feasibility-report.md'] },
  { id: 'architecture', phase: 3, name: 'Architecture', label: 'System Design', accentColor: 0x818cf8, deliverables: ['architecture.md', 'database-schema.md', 'api-specification.md'] },
  { id: 'development', phase: 4, name: 'Development', label: 'Software Engineering', accentColor: 0x34d399, deliverables: ['src/', 'migrations/', 'unit-tests/'] },
  { id: 'qa', phase: 5, name: 'QA', label: 'Quality Engineering', accentColor: 0xfbbf24, deliverables: ['qa-report.md', 'bug-report.md', 'test-results.md'] },
  { id: 'documentation', phase: 6, name: 'Documentation', label: 'Technical Docs', accentColor: 0xf472b6, deliverables: ['README.md', 'user-manual.md', 'api-documentation.md'] },
  { id: 'deployment', phase: 7, name: 'Deployment', label: 'DevOps & Release', accentColor: 0x38bdf8, deliverables: ['release-report.md', 'deployment-verification.md', 'rollback-plan.md'] },
  { id: 'maintenance', phase: 8, name: 'Maintenance', label: 'Application Support', accentColor: 0xc084fc, deliverables: ['maintenance-report.md', 'issue-tracker.md', 'improvement-plan.md'] },
];

const ROSTER: Record<string, [string, string][]> = {
  intake: [
    ['Atlas', 'Interviewer'],
    ['Nova', 'Business Analyst'],
    ['Echo', 'Requirements Reviewer'],
    ['Pixel', 'Scope Planner'],
    ['Orion', 'Stakeholder Liaison'],
  ],
  research: [
    ['Sage', 'Technical Researcher'],
    ['Nexus', 'System Analyst'],
    ['Logic', 'Feasibility Analyst'],
    ['Scout', 'Technology Researcher'],
    ['Quill', 'Research Reporter'],
  ],
  architecture: [
    ['Titan', 'System Architect'],
    ['Canvas', 'UI/UX Designer'],
    ['Schema', 'Database Architect'],
    ['Bridge', 'API Designer'],
    ['Blueprint', 'Development Planner'],
  ],
  development: [
    ['Forge', 'Lead Developer'],
    ['PixelDev', 'Frontend Developer'],
    ['Core', 'Backend Developer'],
    ['Vault', 'Database Developer'],
    ['Synapse', 'AI Integration Developer'],
  ],
  qa: [
    ['Sentinel', 'QA Lead'],
    ['Check', 'Functional Tester'],
    ['Link', 'Integration Tester'],
    ['Vista', 'UI Tester'],
    ['Replay', 'Regression Tester'],
  ],
  documentation: [
    ['Scribe', 'Technical Writer'],
    ['Guide', 'User Manual Writer'],
    ['Endpoint', 'API Writer'],
    ['Chronicle', 'Project Reporter'],
    ['Editor', 'Documentation Reviewer'],
  ],
  deployment: [
    ['Launch', 'Release Manager'],
    ['Docker', 'DevOps Engineer'],
    ['Cloud', 'Hosting Engineer'],
    ['Pulse', 'Deployment Tester'],
    ['Restore', 'Rollback Coordinator'],
  ],
  maintenance: [
    ['Watcher', 'Monitoring Agent'],
    ['Support', 'Support Analyst'],
    ['Patch', 'Maintenance Developer'],
    ['Speed', 'Performance Analyst'],
    ['Future', 'Improvement Planner'],
  ],
};

const SKINS = [0xf5cba7, 0xe0ac69, 0xc68642, 0x8d5524, 0xfad7a0];
const HAIRS = [0x1c1917, 0x451a03, 0x78350f, 0x312e81, 0x4c1d95];

export const EMPLOYEES: Employee[] = DEPARTMENTS.flatMap((dept, dIdx) =>
  ROSTER[dept.id].map(([name, role], rIdx) => {
    const idx = dIdx * 5 + rIdx;
    return {
      id: `EMP-${String(idx + 1).padStart(2, '0')}`,
      name,
      role,
      department: dept.id,
      skinColor: SKINS[(idx + rIdx) % SKINS.length],
      hairColor: HAIRS[(idx * 2 + rIdx) % HAIRS.length],
      outfitColor: dept.accentColor,
      skills: [role, dept.label],
      status: 'IDLE',
      currentTask: 'Awaiting Orchestrator assignment',
    };
  })
);
