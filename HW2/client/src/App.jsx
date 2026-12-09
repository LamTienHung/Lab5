import { useAppState } from './context/hooks.js';
import { useWebMcpRegistry } from './hooks/useWebMcpRegistry.js';
import McpStatus from './components/McpStatus.jsx';
import LoginButton from './components/LoginButton.jsx';
import ThemeToggle from './components/ThemeToggle.jsx';
import EvidenceTable from './components/EvidenceTable.jsx';
import TimelineCompare from './components/TimelineCompare.jsx';
import AppealComposer from './components/AppealComposer.jsx';
import AppealDrafts from './components/AppealDrafts.jsx';
import AgentActivityLog from './components/AgentActivityLog.jsx';

// HW2 — Dual-interface: cùng một app phục vụ NGƯỜI (UI) và AI AGENT (3 tool WebMCP)
export default function App() {
  const { theme, user, authReady } = useAppState();

  // Đăng ký 3 tool; tool ghi chỉ khi đã đăng nhập
  useWebMcpRegistry(Boolean(user));

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1 className="app-title">
          <span aria-hidden="true">#</span>JusticeForHimassTanVuu
          <span className="app-title__sub"> · Evidence & Appeal Copilot</span>
        </h1>

        <McpStatus />

        <div className="app-header__actions">
          <LoginButton user={user} authReady={authReady} />
          <ThemeToggle theme={theme} />
        </div>
      </header>

      <main className="workspace">
        <div className="workspace__col">
          <EvidenceTable />
          <TimelineCompare />
        </div>

        <div className="workspace__col">
          <AppealComposer />
          <AppealDrafts />
          <AgentActivityLog />
        </div>
      </main>
    </div>
  );
}