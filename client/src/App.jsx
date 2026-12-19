import { Routes, Route, Link } from 'react-router-dom';
import { DiscoverPage } from './features/discover/DiscoverPage.jsx';
import { SessionOverviewPage } from './features/races/SessionOverviewPage.jsx';
import { TimelinePage } from './features/timeline/TimelinePage.jsx';
import { ComparisonPage } from './features/comparison/ComparisonPage.jsx';
import { ReplayPage } from './features/replay/ReplayPage.jsx';
import { AnalysesPage } from './features/analyses/AnalysesPage.jsx';

export default function App() {
  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand">
          Race<span>Story</span>
        </Link>
        <nav style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <Link to="/" className="muted" style={{ textDecoration: 'none' }}>Discover</Link>
          <Link to="/analyses" className="muted" style={{ textDecoration: 'none' }}>Saved Notes</Link>
        </nav>
      </header>
      <Routes>
        <Route path="/" element={<DiscoverPage />} />
        <Route path="/analyses" element={<AnalysesPage />} />
        <Route path="/sessions/:sessionKey" element={<SessionOverviewPage />} />
        <Route path="/sessions/:sessionKey/timeline" element={<TimelinePage />} />
        <Route path="/sessions/:sessionKey/compare" element={<ComparisonPage />} />
        <Route path="/sessions/:sessionKey/replay" element={<ReplayPage />} />
      </Routes>
    </>
  );
}
