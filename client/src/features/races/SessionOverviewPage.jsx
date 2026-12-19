import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ArrowUp, ArrowDown, Minus } from 'lucide-react';
import { apiGet } from '../../lib/api.js';

function formatMovement(gained) {
  if (gained === null || gained === undefined) {
    return <span className="muted">—</span>;
  }
  if (gained > 0) {
    return (
      <span style={{ color: '#22c55e', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
        <ArrowUp size={13} /> {gained}
      </span>
    );
  }
  if (gained < 0) {
    return (
      <span style={{ color: '#ef4444', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
        <ArrowDown size={13} /> {Math.abs(gained)}
      </span>
    );
  }
  return (
    <span className="muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
      <Minus size={13} /> 0
    </span>
  );
}

function formatGap(row) {
  if (row.dsq) return 'DSQ';
  if (row.dns) return 'DNS';
  if (row.dnf) return 'DNF';
  if (row.position === 1) return 'Leader';
  if (row.gapToLeader === null || row.gapToLeader === undefined) return '—';
  if (typeof row.gapToLeader === 'number') return `+${row.gapToLeader.toFixed(3)}s`;
  return String(row.gapToLeader);
}

export function SessionOverviewPage() {
  const { sessionKey } = useParams();

  const overviewQuery = useQuery({
    queryKey: ['session-overview', sessionKey],
    queryFn: () => apiGet(`/sessions/${sessionKey}/overview`),
    staleTime: 5 * 60 * 1000,
  });

  if (overviewQuery.isLoading) {
    return (
      <main className="container">
        <Link to="/" className="muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, textDecoration: 'none' }}>
          <ArrowLeft size={14} /> Back to Discover
        </Link>
        <div className="card" style={{ marginTop: 18, height: 140, opacity: 0.5 }} />
        <div className="card" style={{ marginTop: 16, height: 320, opacity: 0.5 }} />
      </main>
    );
  }

  if (overviewQuery.isError) {
    return (
      <main className="container">
        <Link to="/" className="muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, textDecoration: 'none' }}>
          <ArrowLeft size={14} /> Back to Discover
        </Link>
        <div className="card" style={{ marginTop: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <AlertCircle size={18} color="#f59e0b" />
            <span>{overviewQuery.error.message}</span>
          </div>
          <button className="btn" onClick={() => overviewQuery.refetch()}>
            Retry
          </button>
        </div>
      </main>
    );
  }

  const { session, classification, availability, summary } = overviewQuery.data;

  return (
    <main className="container">
      <Link to="/" className="muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, textDecoration: 'none' }}>
        <ArrowLeft size={14} /> Back to Discover
      </Link>

      <header style={{ marginTop: 14, marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span className="badge badge-race">{session.sessionName}</span>
          {session.year && <span className="muted tabular">{session.year}</span>}
          {session.countryName && <span className="muted">· {session.countryName}</span>}
          {session.circuitShortName && <span className="muted">· {session.circuitShortName}</span>}
        </div>
        <h1 style={{ margin: '8px 0 4px', fontSize: '1.75rem' }}>
          {session.countryName ? `${session.countryName} — ` : ''}
          {session.sessionName} Overview
        </h1>
        <p className="muted tabular" style={{ margin: 0 }}>
          {session.dateStart ? new Date(session.dateStart).toLocaleString() : 'Start time unavailable'}
          {' · '}Session #{session.sessionKey}
        </p>
      </header>

      <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
        <Link to={`/sessions/${session.sessionKey}/replay`} className="btn btn-primary" style={{ textDecoration: 'none' }}>
          Open Replay
        </Link>
        <Link to={`/sessions/${session.sessionKey}/timeline`} className="btn" style={{ textDecoration: 'none' }}>
          Open Race Timeline
        </Link>
        <Link to={`/sessions/${session.sessionKey}/compare`} className="btn" style={{ textDecoration: 'none' }}>
          Compare Drivers
        </Link>
      </div>

      <section className="grid" style={{ marginBottom: 24, gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
        <div className="card">
          <div className="muted">Drivers Listed</div>
          <div className="tabular" style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: 4 }}>
            {availability.drivers === 'available' ? summary.driverCount : '—'}
          </div>
        </div>
        <div className="card">
          <div className="muted">Classified Finishers</div>
          <div className="tabular" style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: 4 }}>
            {availability.results === 'available' ? summary.classifiedCount : '—'}
          </div>
        </div>
        <div className="card">
          <div className="muted">DNFs Recorded</div>
          <div className="tabular" style={{ fontSize: '1.5rem', fontWeight: 700, marginTop: 4 }}>
            {availability.results === 'available' ? summary.dnfCount : '—'}
          </div>
        </div>
        <div className="card">
          <div className="muted">Starting Grid Data</div>
          <div style={{ fontSize: '1rem', fontWeight: 600, marginTop: 10 }}>
            {availability.startingGrid === 'available' ? 'Available' : 'Unavailable'}
          </div>
        </div>
      </section>

      <section className="card" style={{ overflowX: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Final Classification</h2>
          <span className="muted">
            {availability.results === 'available' ? `${classification.length} rows` : 'Not available from source'}
          </span>
        </div>

        {availability.results !== 'available' ? (
          <p className="muted" style={{ margin: 0 }}>
            Official session results are not available for this session from OpenF1.
          </p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                <th style={{ padding: '10px 8px' }}>Pos</th>
                <th style={{ padding: '10px 8px' }}>Driver</th>
                <th style={{ padding: '10px 8px' }}>Team</th>
                <th style={{ padding: '10px 8px' }}>Grid</th>
                <th style={{ padding: '10px 8px' }}>Change</th>
                <th style={{ padding: '10px 8px' }}>Laps</th>
                <th style={{ padding: '10px 8px', textAlign: 'right' }}>Gap / Status</th>
              </tr>
            </thead>
            <tbody className="tabular">
              {classification.map((row) => (
                <tr key={row.driverNumber} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '10px 8px', fontWeight: 600 }}>{row.position ?? '—'}</td>
                  <td style={{ padding: '10px 8px' }}>
                    <span
                      style={{
                        display: 'inline-block',
                        width: 4,
                        height: 14,
                        borderRadius: 2,
                        background: row.driver.teamColour,
                        marginRight: 8,
                        verticalAlign: 'middle',
                      }}
                    />
                    <strong style={{ marginRight: 6 }}>{row.driver.nameAcronym}</strong>
                    <span className="muted">{row.driver.fullName}</span>
                  </td>
                  <td style={{ padding: '10px 8px' }} className="muted">{row.driver.teamName}</td>
                  <td style={{ padding: '10px 8px' }}>{row.gridPosition ?? '—'}</td>
                  <td style={{ padding: '10px 8px' }}>{formatMovement(row.positionsGained)}</td>
                  <td style={{ padding: '10px 8px' }}>{row.numberOfLaps ?? '—'}</td>
                  <td style={{ padding: '10px 8px', textAlign: 'right' }}>{formatGap(row)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}
