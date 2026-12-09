import { useAppState } from './context/hooks.js';
import LoginButton from './components/LoginButton.jsx';
import ThemeToggle from './components/ThemeToggle.jsx';
import CaseTimeline from './components/CaseTimeline.jsx';
import ReelFeed from './components/ReelFeed.jsx';

// Layout dọc 100dvh: header → timeline → filter → feed (feed chiếm phần còn lại, scroll-snap bên trong)
export default function App() {
  const { theme, user, authReady, caseInfo } = useAppState();

  return (
    <div className="app-shell">
      <header className="app-bar">
        <h1 className="app-bar__title">
          <span aria-hidden="true">#</span>JusticeForHimassTanVuu
          <span className="visually-hidden"> — Telemetry Reels</span>
        </h1>

        <div className="app-bar__actions">
          <LoginButton user={user} authReady={authReady} />
          <ThemeToggle theme={theme} />
        </div>
      </header>

      <CaseTimeline caseInfo={caseInfo} />

      <ReelFeed />
    </div>
  );
}