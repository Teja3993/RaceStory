import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, AlertCircle, Flag, Wrench, Repeat, Layers } from 'lucide-react';
import { apiGet } from '../../lib/api.js';

const FILTERS = [
  { id: 'all', label: 'All Events' },
  { id: 'race_control', label: 'Race Control' },
  { id: 'pit', label: 'Pit Stops' },
  { id: 'overtake', label: 'Overtakes' },
  { id: 'stint', label: 'Stints' },
];

function EventIcon({ type }) {
  if (type === 'race_control') return <Flag size={15} color="#f59e0b" />;
  if (type === 'pit') return <Wrench size={15} color="#60a5fa" />;
  if (type === 'overtake') return <Repeat size={15} color="#22c55e" />;
  return <Layers size={15} color="#a78bfa" />;
}

export function TimelinePage() {
  const { sessionKey } = useParams();
  const [typeFilter, setTypeFilter] = useState('all');

  const timelineQuery = useQuery({
    queryKey: ['session-timeline', sessionKey, typeFilter],
    queryFn: () => apiGet(`/sessions/${sessionKey}/timeline?type=${typeFilter}`),
    staleTime: 5 * 60 * 1000,
  });

  return (
    <main className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <Link
          to={`/sessions/${sessionKey}`}
          className="muted"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, textDecoration: 'none' }}
        >
          <ArrowLeft size={14} /> Back to Session Overview
        </Link>
        <span className="muted tabular">Session #{sessionKey}</span>
      </div>

      <h1 style={{ margin: '12px 0 4px', fontSize: '1.75rem' }}>Race Story Timeline</h1>
      <p className="muted" style={{ margin: '0 0 18px' }}>
        Unified chronological stream of race control, pit stops, overtakes, and tyre stints.
      </p>

      <div className="controls-row" style={{ marginTop: 0 }}>
        {FILTERS.map((f) => (
          <button
            key={f.id}
            className={`btn ${typeFilter === f.id ? 'btn-primary' : ''}`}
            onClick={() => setTypeFilter(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {timelineQuery.isLoading && (
        <div style={{ display: 'grid', gap: 10 }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="card" style={{ height: 74, opacity: 0.5 }} />
          ))}
        </div>
      )}

      {timelineQuery.isError && (
        <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <AlertCircle size={18} color="#f59e0b" />
            <span>{timelineQuery.error.message}</span>
          </div>
          <button className="btn" onClick={() => timelineQuery.refetch()}>
            Retry
          </button>
        </div>
      )}

      {timelineQuery.data && timelineQuery.data.events.length === 0 && (
        <div className="card">
          <p className="muted" style={{ margin: 0 }}>
            No timeline events found for this filter.
          </p>
        </div>
      )}

      {timelineQuery.data && timelineQuery.data.events.length > 0 && (
        <div style={{ display: 'grid', gap: 10 }}>
          <p className="muted tabular" style={{ margin: '0 0 4px' }}>
            Showing {timelineQuery.data.count} events
          </p>
          {timelineQuery.data.events.map((ev) => (
            <article key={ev.id} className="card" style={{ padding: '14px 18px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <EventIcon type={ev.type} />
                  <strong>{ev.title}</strong>
                  {ev.lapNumber !== null && <span className="badge badge-race tabular">Lap {ev.lapNumber}</span>}
                </div>
                <span className="muted tabular" style={{ fontSize: '0.82rem' }}>
                  {new Date(ev.timestamp).toLocaleTimeString()}
                </span>
              </div>
              <p className="muted" style={{ margin: '6px 0 0' }}>{ev.description}</p>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
