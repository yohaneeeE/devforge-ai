import { useEffect, useState } from 'react';
import { Activity, Building2, CheckCircle2, FileText, FolderKanban, LayoutGrid, Settings, Terminal, Users } from 'lucide-react';
import { DEPARTMENTS, EMPLOYEES, type Employee } from './data/companyData';
import { PhaserOffice } from './components/PhaserOffice';

type Page = 'office' | 'command' | 'projects' | 'directory' | 'tasks' | 'workflow' | 'docs' | 'logs' | 'settings';

export function App() {
  const [page, setPage] = useState<Page>('office');
  const [employees, setEmployees] = useState<Employee[]>(() => {
    try {
      const saved = localStorage.getItem('devforge_employees');
      return saved ? JSON.parse(saved) : EMPLOYEES;
    } catch {
      return EMPLOYEES;
    }
  });
  const [selectedEmp, setSelectedEmp] = useState<Employee | null>(null);
  const [commandInput, setCommandInput] = useState('');
  const [activePhase, setActivePhase] = useState<number>(() => {
    const saved = Number(localStorage.getItem('devforge_phase'));
    return saved >= 1 && saved <= 8 ? saved : 1;
  });
  const [logs, setLogs] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('devforge_logs');
      return saved ? JSON.parse(saved) : ['[Orchestrator] DevForge AI initialized. 8 departments, 40 employees ready.'];
    } catch {
      return ['[Orchestrator] DevForge AI initialized. 8 departments, 40 employees ready.'];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('devforge_employees', JSON.stringify(employees));
      localStorage.setItem('devforge_phase', String(activePhase));
      localStorage.setItem('devforge_logs', JSON.stringify(logs.slice(0, 50)));
    } catch {
      // ignore storage quota errors
    }
  }, [employees, activePhase, logs]);
  const [search, setSearch] = useState('');
  const [wsConnected, setWsConnected] = useState(false);

  const apiUrl = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:8000';
  const wsUrl = (import.meta.env.VITE_WS_URL as string | undefined) ?? 'ws://localhost:8000/ws/office';

  useEffect(() => {
    let closed = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let ws: WebSocket | null = null;

    const connect = () => {
      if (closed) return;
      ws = new WebSocket(wsUrl);
      ws.onopen = () => {
        setWsConnected(true);
        setLogs(prev => ['[WebSocket] Connected to DevForge AI backend.', ...prev.slice(0, 49)]);
      };
      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.event === 'department.phase_started' && msg.summary) {
            setLogs(prev => [`[Orchestrator:${msg.mode}] Phase ${msg.phase} — ${msg.summary}`, ...prev.slice(0, 49)]);
          }
        } catch {
          // ignore non-JSON frames
        }
      };
      ws.onclose = () => {
        setWsConnected(false);
        if (!closed) {
          timer = setTimeout(connect, 5000);
        }
      };
      ws.onerror = () => setWsConnected(false);
    };

    connect();
    return () => {
      closed = true;
      if (timer) clearTimeout(timer);
      ws?.close();
    };
  }, [wsUrl]);

  const runCommand = async (raw: string) => {
    const cmd = raw.trim();
    if (!cmd) return;
    const phaseMap: Record<string, number> = {
      '/intake': 1, '/research': 2, '/design': 3, '/build': 4,
      '/qa': 5, '/docs': 6, '/deploy': 7, '/maintain': 8,
    };
    const nextPhase = phaseMap[cmd.toLowerCase()];
    if (nextPhase) {
      setActivePhase(nextPhase);
      const dept = DEPARTMENTS[nextPhase - 1];
      setEmployees(prev => prev.map(e =>
        e.department === dept.id
          ? { ...e, status: 'WORKING', currentTask: `Executing Phase ${dept.phase}: ${dept.label}` }
          : e
      ));
      setLogs(prev => [`[CEO -> Orchestrator] ${cmd} | Activated ${dept.name} (5 employees)`, ...prev]);
    } else {
      setLogs(prev => [`[CEO] ${cmd}`, ...prev]);
    }
    setCommandInput('');

    // Forward to FastAPI backend when available
    try {
      const res = await fetch(`${apiUrl}/api/v1/orchestrator/command`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command: cmd }),
      });
      if (res.ok) {
        const data = await res.json();
        if (!wsConnected && data.summary) {
          setLogs(prev => [`[Orchestrator:${data.mode}] Phase ${data.phase ?? activePhase} — ${data.summary}`, ...prev.slice(0, 49)]);
        }
      } else {
        setLogs(prev => [`[Error] Backend returned HTTP ${res.status} for "${cmd}".`, ...prev.slice(0, 49)]);
      }
    } catch (err) {
      setLogs(prev => [`[Offline] Could not reach backend (${err instanceof Error ? err.message : 'network error'}).`, ...prev.slice(0, 49)]);
    }
  };

  const handleAutoHandoff = () => {
    const phaseCommands = ['/intake', '/research', '/design', '/build', '/qa', '/docs', '/deploy', '/maintain'];
    setActivePhase((curr) => {
      if (curr < 8) {
        const nextCmd = phaseCommands[curr];
        setLogs(prev => [`[Auto-Handoff] Phase ${curr} completed (100%) → handing off to ${nextCmd}`, ...prev.slice(0, 49)]);
        setTimeout(() => runCommand(nextCmd), 0);
      }
      return curr;
    });
  };

  const navItems: { id: Page; label: string; icon: typeof Building2 }[] = [
    { id: 'office', label: 'Virtual Office', icon: Building2 },
    { id: 'command', label: 'Command Center', icon: Terminal },
    { id: 'directory', label: '40 Employees', icon: Users },
    { id: 'workflow', label: '8-Phase Pipeline', icon: LayoutGrid },
    { id: 'tasks', label: 'Task Board', icon: CheckCircle2 },
    { id: 'projects', label: 'Projects', icon: FolderKanban },
    { id: 'docs', label: 'Document Center', icon: FileText },
    { id: 'logs', label: 'Activity Logs', icon: Activity },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">DevForge <span>AI</span></div>
        {navItems.map(item => {
          const Icon = item.icon;
          return (
            <button key={item.id} className={`nav-btn ${page === item.id ? 'active' : ''}`} onClick={() => setPage(item.id)}>
              <Icon size={16} /> {item.label}
            </button>
          );
        })}
      </aside>

      <main className="main">
        <div className="topbar">
          <h2>{navItems.find(n => n.id === page)?.label}</h2>
          <div style={{ display: 'flex', gap: '8px' }}>
            <span className="pill">{wsConnected ? '🟢 Live Backend' : '🟡 Local Mode'}</span>
            <span className="pill">CEO: Human</span>
            <span className="pill">Phase {activePhase}/8: {DEPARTMENTS[activePhase - 1].name}</span>
          </div>
        </div>

        {page === 'office' && (
          <>
            <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <strong style={{ color: 'var(--purple)' }}>CEO Office &amp; AI Orchestrator Command Center</strong>
                <div style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>Click any employee workstation below to inspect their profile, skills, and current task.</div>
              </div>
              <button className="btn cyan" onClick={() => runCommand(`/intake`)}>Start Phase 1 (/intake)</button>
            </div>

            <PhaserOffice
              employees={employees}
              onSelectEmployee={setSelectedEmp}
              onPhaseComplete={handleAutoHandoff}
            />

            {selectedEmp && (
              <div className="card" style={{ marginTop: '18px', borderColor: 'var(--cyan)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3>{selectedEmp.name} ({selectedEmp.id}) — {selectedEmp.role}</h3>
                  <button className="btn" onClick={() => setSelectedEmp(null)}>Close</button>
                </div>
                <p style={{ color: 'var(--muted)', marginTop: '8px', fontSize: '0.9rem' }}>
                  Status: <strong style={{ color: 'var(--cyan)' }}>{selectedEmp.status}</strong> &bull; Task: {selectedEmp.currentTask}
                </p>
                {selectedEmp.skills && selectedEmp.skills.length > 0 && (
                  <p style={{ color: 'var(--muted)', marginTop: '6px', fontSize: '0.84rem' }}>
                    Skills: {selectedEmp.skills.join(', ')}
                  </p>
                )}
              </div>
            )}
          </>
        )}

        {page === 'command' && (
          <div className="card">
            <div className="cmd-bar">
              <input value={commandInput} onChange={e => setCommandInput(e.target.value)} placeholder="Type CEO command (/intake, /research, /design, /build, /qa, /docs, /deploy, /maintain)..." onKeyDown={e => e.key === 'Enter' && runCommand(commandInput)} />
              <button className="btn cyan" onClick={() => runCommand(commandInput)}>Execute</button>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '12px' }}>
              {['/intake', '/research', '/design', '/build', '/qa', '/docs', '/deploy', '/maintain'].map(c => (
                <button key={c} className="btn" onClick={() => runCommand(c)}>{c}</button>
              ))}
            </div>
          </div>
        )}

        {page === 'directory' && (
          <div className="card">
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search 40 employees by name or role..." style={{ width: '100%', marginBottom: '14px' }} />
            <table>
              <thead><tr><th>ID</th><th>Employee</th><th>Role</th><th>Department</th><th>Status</th></tr></thead>
              <tbody>
                {employees.filter(e => e.name.toLowerCase().includes(search.toLowerCase()) || e.role.toLowerCase().includes(search.toLowerCase())).map(e => (
                  <tr key={e.id}><td>{e.id}</td><td>{e.name}</td><td>{e.role}</td><td>{e.department}</td><td>{e.status}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {page === 'workflow' && (
          <div className="card">
            <table>
              <thead><tr><th>Phase</th><th>Department</th><th>Deliverables</th><th>Status</th></tr></thead>
              <tbody>
                {DEPARTMENTS.map(d => (
                  <tr key={d.id}>
                    <td>Phase {d.phase}</td><td><strong>{d.name}</strong></td><td>{d.deliverables.join(', ')}</td>
                    <td style={{ color: d.phase === activePhase ? 'var(--cyan)' : d.phase < activePhase ? 'var(--green)' : 'var(--muted)' }}>
                      {d.phase === activePhase ? 'Active' : d.phase < activePhase ? 'Completed' : 'Pending'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {page === 'tasks' && (
          <div className="card">
            <h3 style={{ marginBottom: '12px' }}>Live Task Board</h3>
            <table>
              <thead><tr><th>Employee</th><th>Department</th><th>Current Task</th><th>Status</th></tr></thead>
              <tbody>
                {employees.filter(e => e.status === 'WORKING').length === 0 ? (
                  <tr><td colSpan={4} style={{ color: 'var(--muted)' }}>All 40 employees are currently IDLE. Run a CEO command in Command Center to assign tasks!</td></tr>
                ) : (
                  employees.filter(e => e.status === 'WORKING').map(e => (
                    <tr key={e.id}><td>{e.name} ({e.id})</td><td>{e.department}</td><td>{e.currentTask}</td><td style={{ color: 'var(--green)' }}>WORKING</td></tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {page === 'projects' && (
          <div className="card">
            <h3 style={{ marginBottom: '8px' }}>Active Project: DevForge AI Platform</h3>
            <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>
              Phase <strong>{activePhase}/8</strong> ({DEPARTMENTS[activePhase - 1].name}) &bull; Active Employees: <strong>{employees.filter(e => e.status === 'WORKING').length}</strong> / 40
            </p>
            <div style={{ marginTop: '12px', height: '10px', background: '#1e293b', borderRadius: '999px', overflow: 'hidden' }}>
              <div style={{ width: `${(activePhase / 8) * 100}%`, height: '100%', background: 'linear-gradient(90deg, #a78bfa, #22d3ee)' }} />
            </div>
          </div>
        )}

        {page === 'docs' && (
          <div className="card">
            <h3 style={{ marginBottom: '12px' }}>Document Center — Deliverables</h3>
            <table>
              <thead><tr><th>Phase</th><th>Department</th><th>Deliverable</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {DEPARTMENTS.flatMap(d => d.deliverables.map(file => {
                  const isReady = d.phase < activePhase;
                  const downloadDoc = () => {
                    const phaseLogs = logs.filter(l => l.includes(`Phase ${d.phase}`) || l.includes(d.name)).join('\n');
                    const content = `# ${d.name} — ${file}\n\nPhase: ${d.phase}/8 (${d.label})\nStatus: ${isReady ? 'Ready' : d.phase === activePhase ? 'In Progress' : 'Pending'}\n\n## Recent Activity & AI Output\n${phaseLogs || 'No AI logs recorded yet.'}\n`;
                    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = file.replace(/\/$/, '') + (file.endsWith('/') ? 'summary.md' : '');
                    a.click();
                    URL.revokeObjectURL(url);
                  };
                  return (
                    <tr key={`${d.id}-${file}`}>
                      <td>P{d.phase}</td>
                      <td>{d.name}</td>
                      <td><code>{file}</code></td>
                      <td style={{ color: isReady ? 'var(--green)' : d.phase === activePhase ? 'var(--cyan)' : 'var(--muted)' }}>
                        {isReady ? 'Ready' : d.phase === activePhase ? 'In Progress' : 'Pending'}
                      </td>
                      <td>
                        <button className={`btn ${isReady ? 'cyan' : ''}`} style={{ padding: '4px 10px', fontSize: '0.75rem' }} onClick={downloadDoc}>
                          {isReady ? 'Open / Download' : 'Preview'}
                        </button>
                      </td>
                    </tr>
                  );
                }))}
              </tbody>
            </table>
          </div>
        )}

        {page === 'settings' && (
          <div className="card">
            <h3 style={{ marginBottom: '12px' }}>System &amp; Connection Settings</h3>
            <p style={{ fontSize: '0.9rem', marginBottom: '6px' }}>Backend API: <code>{apiUrl}</code></p>
            <p style={{ fontSize: '0.9rem', marginBottom: '6px' }}>WebSocket URL: <code>{wsUrl}</code></p>
            <p style={{ fontSize: '0.9rem' }}>Connection Status: <strong>{wsConnected ? '🟢 Live Backend' : '🟡 Local Mode (auto-reconnecting every 5s)'}</strong></p>
          </div>
        )}

        {page === 'logs' && (
          <div className="card">
            {logs.map((l, i) => <div key={i} style={{ padding: '6px 0', borderBottom: '1px solid var(--border)', fontSize: '0.86rem' }}>{l}</div>)}
          </div>
        )}
      </main>
    </div>
  );
}

export default App;
