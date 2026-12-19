import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, AlertCircle, Play, Pause, RotateCcw } from 'lucide-react';
import { apiGet } from '../../lib/api.js';
import { buildReplayStateAt, formatElapsed } from './replayClock.js';

const SPEEDS = [1, 5, 10, 30, 60];

function formatGapValue(row) {
  if (row.position === 1) return 'Leader';
  if (row.gapToLeader === null || row.gapToLeader === undefined) return '—';
  if (typeof row.gapToLeader === 'number') return `+${row.gapToLeader.toFixed(3)}s`;
  return String(row.gapToLeader);
}

export function ReplayPage() {
  const { sessionKey } = useParams();
  const [searchParams] = useSearchParams();
  const initialAtParam = Number(searchParams.get('at'));
  const hasInitialAt = Number.isFinite(initialAtParam) && initialAtParam > 0;

  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(10);
  const [cursorMs, setCursorMs] = useState(hasInitialAt ? initialAtParam : null);

  const replayQuery = useQuery({
    queryKey: ['session-replay', sessionKey],
    queryFn: () => apiGet(`/sessions/${sessionKey}/replay`),
    staleTime: 5 * 60 * 1000,
  });

  const data = replayQuery.data;
  const startMs = data?.timeRange?.startMs ?? 0;
  const endMs = data?.timeRange?.endMs ?? 0;
  const effectiveMs = cursorMs ?? startMs;

  useEffect(() => {
    if (!isPlaying || !data || endMs <= startMs) return undefined;

    let lastTick = Date.now();
    const id = setInterval(() => {
      const now = Date.now();
      const dt = now - lastTick;
      lastTick = now;

      setCursorMs((prev) => {
        const current = prev ?? startMs;
        const next = current + dt * speed;
        if (next >= endMs) {
          setIsPlaying(false);
          return endMs;
        }
        return next;
      });
    }, 100);

    return () => clearInterval(id);
  }, [isPlaying, speed, data, startMs, endMs]);

  const state = useMemo(() => {
    if (!data) return null;
    return buildReplayStateAt({
      targetMs: Math.min(Math.max(effectiveMs, startMs), endMs),
      drivers: data.drivers,
      positionsByDriver: data.positionsByDriver,
      intervalsByDriver: data.intervalsByDriver,
      startingGrid: data.startingGrid,
      events: data.events,
    });
  }, [data, effectiveMs, startMs, endMs]);

  if (replayQuery.isLoading) {
    return (
      <main className="container">
        <Link to={`/sessions/${sessionKey}`} className="muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, textDecoration: 'none' }}>
          <ArrowLeft size={14} /> Back to Session Overview
        </Link>
        <div className="card" style={{ marginTop: 18, height: 120, opacity: 0.5 }} />
        <div className="card" style={{ marginTop: 16, height: 380, opacity: 0.5 }} />
      </main>
    );
  }

  if (replayQuery.isError) {
    return (
      <main className="container">
        <Link to={`/sessions/${sessionKey}`} className="muted" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, textDecoration: 'none' }}>
          <ArrowLeft size={14} /> Back to Session Overview
        </Link>
        <div className="card" style={{ marginTop: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <AlertCircle size={18} color="#f59e0b" />
            <span>{replayQuery.error.message}</span>
          </div>
          <button className="btn" onClick={() => replayQuery.refetch()}>
            Retry
          </button>
        </div>
      </main>
    );
  }

  const clampedEffective = Math.min(Math.max(effectiveMs, startMs), endMs);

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

      <h1 style={{ margin: '12px 0 4px', fontSize: '1.75rem' }}>Race Replay Timing Tower</h1>
      <p className="muted" style={{ margin: '0 0 18px' }}>
        Deterministic state reconstruction via binary search over OpenF1 position and interval streams.
      </p>

      <section className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 14 }}>
          <button
            className="btn btn-primary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            onClick={() => {
              if (clampedEffective >= endMs) setCursorMs(startMs);
              setIsPlaying((p) => !p);
            }}
            disabled={endMs <= startMs}
          >
            {isPlaying ? <Pause size={15} /> : <Play size={15} />}
            {isPlaying ? 'Pause' : 'Play'}
          </button>

          <button
            className="btn"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            onClick={() => {
              setIsPlaying(false);
              setCursorMs(startMs);
            }}
          >
            <RotateCcw size={14} /> Reset
          </button>

          <select
            className="select tabular"
            aria-label="Playback speed"
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
          >
            {SPEEDS.map((s) => (
              <option key={s} value={s}>
                {s}x speed
              </option>
            ))}
          </select>

          <span className="muted tabular" style={{ marginLeft: 'auto' }}>
            {formatElapsed(clampedEffective - startMs)} / {formatElapsed(endMs - startMs)}
          </span>
        </div>

        <input
          type="range"
          aria-label="Replay timeline scrubber"
          min={startMs}
          max={Math.max(startMs + 1, endMs)}
          value={clampedEffective}
          onChange={(e) => setCursorMs(Number(e.target.value))}
          style={{ width: '100%', accentColor: 'var(--accent)' }}
        />

        <div className="muted tabular" style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontSize: '0.8rem' }}>
          <span>{new Date(clampedEffective).toLocaleTimeString()}</span>
          <span>{state?.activeEventCount ?? 0} events elapsed</span>
        </div>
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(260px, 1fr)', gap: 16, alignItems: 'start' }}>
        <section className="card" style={{ overflowX: 'auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h2 style={{ margin: 0, fontSize: '1.1rem' }}>Timing Tower</h2>
            <span className="muted" style={{ fontSize: '0.8rem' }}>
              Positions: {data.availability.positions} · Intervals: {data.availability.intervals}
            </span>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                <th style={{ padding: '8px 6px' }}>Pos</th>
                <th style={{ padding: '8px 6px' }}>Driver</th>
                <th style={{ padding: '8px 6px' }}>Grid</th>
                <th style={{ padding: '8px 6px' }}>Diff</th>
                <th style={{ padding: '8px 6px', textAlign: 'right' }}>Gap</th>
              </tr>
            </thead>
            <tbody className="tabular">
              {(state?.standings ?? []).map((row) => (
                <tr key={row.driverNumber} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '8px 6px', fontWeight: 700 }}>{row.position ?? '—'}</td>
                  <td style={{ padding: '8px 6px' }}>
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
                    <span className="muted" style={{ fontSize: '0.82rem' }}>{row.driver.teamName}</span>
                  </td>
                  <td style={{ padding: '8px 6px' }} className="muted">{row.gridPosition ?? '—'}</td>
                  <td style={{ padding: '8px 6px', color: row.positionsGained > 0 ? '#22c55e' : row.positionsGained < 0 ? '#ef4444' : 'var(--text-muted)' }}>
                    {row.positionsGained === null ? '—' : row.positionsGained > 0 ? `+${row.positionsGained}` : row.positionsGained}
                  </td>
                  <td style={{ padding: '8px 6px', textAlign: 'right' }}>{formatGapValue(row)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="card">
          <h2 style={{ margin: '0 0 12px', fontSize: '1.1rem' }}>Recent Events</h2>
          {(state?.recentEvents ?? []).length === 0 ? (
            <p className="muted" style={{ margin: 0 }}>
              No events have occurred yet at this timestamp.
            </p>
          ) : (
            <div style={{ display: 'grid', gap: 10 }}>
              {state.recentEvents.map((ev) => (
                <article key={ev.id} style={{ borderBottom: '1px solid var(--border)', paddingBottom: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <strong style={{ fontSize: '0.88rem' }}>{ev.title}</strong>
                    <span className="muted tabular" style={{ fontSize: '0.75rem' }}>
                      {new Date(ev.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  <p className="muted" style={{ margin: '3px 0 0', fontSize: '0.8rem' }}>{ev.description}</p>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
