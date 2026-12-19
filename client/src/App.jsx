import { Routes, Route, Link } from 'react-router-dom';
import { DiscoverPage } from './features/discover/DiscoverPage.jsx';
import { SessionOverviewPage } from './features/races/SessionOverviewPage.jsx';
import { TimelinePage } from './features/timeline/TimelinePage.jsx';
import { ComparisonPage } from './features/comparison/ComparisonPage.jsx';
import { ReplayPage } from './features/replay/ReplayPage.jsx';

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
        <Route path="/sessions/:sessionKey/compare" element={<ComparisonPage />} />
        <Route path="/sessions/:sessionKey/replay" element={<ReplayPage />} />
      </Routes>
    </>
  );
}
