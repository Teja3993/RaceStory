import { Routes, Route, Link, useParams } from 'react-router-dom';
import { DiscoverPage } from './features/discover/DiscoverPage.jsx';

function SessionPlaceholder() {
  const { sessionKey } = useParams();
  return (
    <main className="container">
      <Link to="/" className="muted">← Back to Discover</Link>
      <h1 style={{ marginTop: 12 }}>Session #{sessionKey}</h1>
      <p className="muted">Overview & classification arrives in Stage 7.</p>
    </main>
  );
}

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
        <Route path="/sessions/:sessionKey" element={<SessionPlaceholder />} />
      </Routes>
    </>
  );
}