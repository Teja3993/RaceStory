import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Search, Flag, Calendar, AlertCircle } from 'lucide-react';
import { apiGet } from '../../lib/api.js';

const YEARS = [2026, 2025, 2024, 2023];

function formatDateRange(start, end) {
  if (!start) return 'Date unavailable';
  const s = new Date(start);
  const opts = { month: 'short', day: 'numeric' };
  const startText = s.toLocaleDateString(undefined, opts);
  if (!end) return startText;
  const e = new Date(end);
  return `${startText} – ${e.toLocaleDateString(undefined, opts)}`;
}

export function DiscoverPage() {
  const navigate = useNavigate();
  const [year, setYear] = useState(2025);
  const [search, setSearch] = useState('');
  const [selectedMeeting, setSelectedMeeting] = useState(null);

  const meetingsQuery = useQuery({
    queryKey: ['meetings', year],
    queryFn: () => apiGet(`/meetings?year=${year}`),
    staleTime: 5 * 60 * 1000,
  });

  const sessionsQuery = useQuery({
    queryKey: ['sessions', selectedMeeting?.meetingKey],
    queryFn: () => apiGet(`/meetings/${selectedMeeting.meetingKey}/sessions`),
    enabled: Boolean(selectedMeeting?.meetingKey),
    staleTime: 5 * 60 * 1000,
  });

  const filteredMeetings = useMemo(() => {
    const list = meetingsQuery.data?.data ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return list;
    return list.filter(
      (m) =>
        m.meetingName.toLowerCase().includes(term) ||
        (m.countryName || '').toLowerCase().includes(term) ||
        (m.circuitShortName || '').toLowerCase().includes(term),
    );
  }, [meetingsQuery.data, search]);

  return (
    <main className="container">
      <h1 style={{ margin: '0 0 6px', fontSize: '1.75rem' }}>Discover Grands Prix</h1>
      <p className="muted" style={{ margin: 0 }}>
        Explore historical Formula 1 race weekends powered by OpenF1 (2023–2026).
      </p>

      <div className="controls-row">
        <select
          className="select tabular"
          aria-label="Season year"
          value={year}
          onChange={(e) => {
            setYear(Number(e.target.value));
            setSelectedMeeting(null);
          }}
        >
          {YEARS.map((y) => (
            <option key={y} value={y}>
              {y} Season
            </option>
          ))}
        </select>

        <div style={{ position: 'relative', flex: 1, minWidth: 220, display: 'flex' }}>
          <Search
            size={16}
            style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }}
          />
          <input
            className="input"
            style={{ paddingLeft: 36 }}
            type="search"
            placeholder="Search Grand Prix, country or circuit..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {selectedMeeting && (
        <section className="card" style={{ marginBottom: 24, borderColor: 'var(--accent)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <div>
              <h2 style={{ margin: '0 0 4px', fontSize: '1.2rem' }}>{selectedMeeting.meetingName}</h2>
              <p className="muted" style={{ margin: 0 }}>
                {selectedMeeting.circuitShortName || selectedMeeting.countryName} · Choose a session
              </p>
            </div>
            <button className="btn" onClick={() => setSelectedMeeting(null)}>
              Close
            </button>
          </div>

          {sessionsQuery.isLoading && <p className="muted">Loading sessions...</p>}
          {sessionsQuery.isError && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12 }}>
              <AlertCircle size={16} color="#f59e0b" />
              <span className="muted">{sessionsQuery.error.message}</span>
              <button className="btn" onClick={() => sessionsQuery.refetch()}>
                Retry
              </button>
            </div>
          )}

          {sessionsQuery.data && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 14 }}>
              {sessionsQuery.data.data.length === 0 ? (
                <p className="muted" style={{ margin: 0 }}>No sessions available for this meeting yet.</p>
              ) : (
                sessionsQuery.data.data.map((s) => {
                  const isRace = s.sessionKey === sessionsQuery.data.defaultSessionKey;
                  return (
                    <button
                      key={s.sessionKey}
                      className={`btn ${isRace ? 'btn-primary' : ''}`}
                      onClick={() => navigate(`/sessions/${s.sessionKey}`)}
                    >
                      {s.sessionName}
                    </button>
                  );
                })
              )}
            </div>
          )}
        </section>
      )}

      {meetingsQuery.isLoading && (
        <div className="grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card" style={{ height: 112, opacity: 0.5 }} />
          ))}
        </div>
      )}

      {meetingsQuery.isError && (
        <div className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <AlertCircle size={18} color="#f59e0b" />
            <span>{meetingsQuery.error.message}</span>
          </div>
          <button className="btn" onClick={() => meetingsQuery.refetch()}>
            Retry
          </button>
        </div>
      )}

      {!meetingsQuery.isLoading && !meetingsQuery.isError && filteredMeetings.length === 0 && (
        <div className="card">
          <p className="muted" style={{ margin: 0 }}>No historical sessions found for this selection.</p>
        </div>
      )}

      {!meetingsQuery.isLoading && !meetingsQuery.isError && filteredMeetings.length > 0 && (
        <div className="grid">
          {filteredMeetings.map((m) => (
            <button
              key={m.meetingKey}
              className="card card-clickable"
              onClick={() => setSelectedMeeting(m)}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
                <span className="muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Flag size={14} /> {m.countryName || 'Unknown'}
                </span>
                {m.isCancelled && <span className="badge badge-cancelled">Cancelled</span>}
              </div>
              <div style={{ fontWeight: 600, fontSize: '1.05rem', marginBottom: 6 }}>{m.meetingName}</div>
              <div className="muted tabular" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Calendar size={14} /> {formatDateRange(m.dateStart, m.dateEnd)}
                {m.circuitShortName ? ` · ${m.circuitShortName}` : ''}
              </div>
            </button>
          ))}
        </div>
      )}
    </main>
  );
}
