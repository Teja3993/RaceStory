import { Routes, Route, Link } from 'react-router-dom';
import { DiscoverPage } from './features/discover/DiscoverPage.jsx';
import { SessionOverviewPage } from './features/races/SessionOverviewPage.jsx';
import { TimelinePage } from './features/timeline/TimelinePage.jsx';

export default function App() {
  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand">
          Race<span>Story</span>
        </Link>
        <span className="muted">Independent OpenF1 Explorer</span>
      </header>
      <Routes>
        <Route path="/" element={<DiscoverPage />} />
        <Route path="/sessions/:sessionKey" element={<SessionOverviewPage />} />
        <Route path="/sessions/:sessionKey/timeline" element={<TimelinePage />} />
      </Routes>
    </>
  );
}
