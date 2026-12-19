import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { apiGet } from '../../lib/api.js';

function formatSeconds(sec) {
  if (sec === null || sec === undefined) return '—';
  const mins = Math.floor(sec / 60);
  const rem = (sec - mins * 60).toFixed(3).padStart(6, '0');
  return mins > 0 ? `${mins}:${rem}` : `${rem}s`;
}

export function ComparisonPage() {
  const { sessionKey } = useParams();
  const [driverA, setDriverA] = useState('');
  const [driverB, setDriverB] = useState('');
  const [showRolling, setShowRolling] = useState(true);

  const overviewQuery = useQuery({
    queryKey: ['session-overview', sessionKey],
    queryFn: () => apiGet(`/sessions/${sessionKey}/overview`),
    staleTime: 5 * 60 * 1000,
  });

  const drivers = overviewQuery.data?.drivers ?? [];

  // Default to the top two drivers from classification once loaded
  useEffect(() => {
    if (driverA && driverB) return;
    const classified = overviewQuery.data?.classification ?? [];
    if (classified.length >= 2) {
      setDriverA(String(classified[0].driverNumber));
      setDriverB(String(classified[1].driverNumber));
    } else if (drivers.length >= 2) {
      setDriverA(String(drivers[0].driverNumber));
      setDriverB(String(drivers[1].driverNumber));
    }
  }, [overviewQuery.data, drivers, driverA, driverB]);

  const canCompare = Boolean(driverA && driverB && driverA !== driverB);

  const comparisonQuery = useQuery({
    queryKey: ['session-comparison', sessionKey, driverA, driverB],
    queryFn: () => apiGet(`/sessions/${sessionKey}/comparison?drivers=${driverA},${driverB}&window=3`),
    enabled: canCompare,
    staleTime: 5 * 60 * 1000,
  });

  const data = comparisonQuery.data;
  const colorA = data?.driverA?.teamColour && data.driverA.teamColour !== '#6b7280' ? data.driverA.teamColour : '#e10600';
  const colorB =
    data?.driverB?.teamColour && data.driverB.teamColour !== colorA
      ? data.driverB.teamColour
      : '#38bdf8';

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

      <h1 style={{ margin: '12px 0 4px', fontSize: '1.75rem' }}>Driver Pace Comparison</h1>
      <p className="muted" style={{ margin: '0 0 18px' }}>
        Lap-by-lap pace and rolling average over clean laps (excludes null durations, pit-out laps, and incomplete sectors).
      </p>

      <div className="controls-row" style={{ marginTop: 0, alignItems: 'center' }}>
        <select
          className="select"
          aria-label="Driver A"
          value={driverA}
          onChange={(e) => setDriverA(e.target.value)}
        >
          <option value="">Select Driver A</option>
          {drivers.map((d) => (
            <option key={d.driverNumber} value={d.driverNumber}>
              #{d.driverNumber} {d.nameAcronym} — {d.fullName}
            </option>
          ))}
        </select>

        <span className="muted">vs</span>

        <select
          className="select"
          aria-label="Driver B"
          value={driverB}
          onChange={(e) => setDriverB(e.target.value)}
        >
          <option value="">Select Driver B</option>
          {drivers.map((d) => (
            <option key={d.driverNumber} value={d.driverNumber}>
              #{d.driverNumber} {d.nameAcronym} — {d.fullName}
            </option>
          ))}
        </select>

        <button
          className={`btn ${showRolling ? 'btn-primary' : ''}`}
          onClick={() => setShowRolling((prev) => !prev)}
        >
          {showRolling ? '3-Lap Rolling Pace' : 'Raw Clean Laps'}
        </button>
      </div>

      {driverA && driverB && driverA === driverB && (
        <div className="card">
          <p className="muted" style={{ margin: 0 }}>Please select two different drivers to compare.</p>
        </div>
      )}

      {comparisonQuery.isLoading && (
        <div className="card" style={{ height: 320, opacity: 0.5 }} />
      )}

      {comparisonQuery.isError && (
        <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <AlertCircle size={18} color="#f59e0b" />
            <span>{comparisonQuery.error.message}</span>
          </div>
          <button className="btn" onClick={() => comparisonQuery.refetch()}>
            Retry
          </button>
        </div>
      )}

      {data && (
        <>
          <section className="grid" style={{ marginBottom: 20, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
            <div className="card" style={{ borderTop: `3px solid ${colorA}` }}>
              <div className="muted">{data.driverA.nameAcronym} · {data.driverA.teamName}</div>
              <div style={{ fontWeight: 700, fontSize: '1.1rem', marginTop: 2 }}>{data.driverA.fullName}</div>
              <div className="muted tabular" style={{ marginTop: 10 }}>
                Fastest: <strong>{formatSeconds(data.summaryA.fastestLap?.lapDuration)}</strong>
                {data.summaryA.fastestLap ? ` (L${data.summaryA.fastestLap.lapNumber})` : ''}
              </div>
              <div className="muted tabular">
                Avg Clean: <strong>{formatSeconds(data.summaryA.averageCleanPace)}</strong>
              </div>
              <div className="muted tabular" style={{ fontSize: '0.8rem', marginTop: 6 }}>
                {data.summaryA.cleanLaps} clean / {data.summaryA.excludedCount} excluded
              </div>
            </div>

            <div className="card" style={{ borderTop: `3px solid ${colorB}` }}>
              <div className="muted">{data.driverB.nameAcronym} · {data.driverB.teamName}</div>
              <div style={{ fontWeight: 700, fontSize: '1.1rem', marginTop: 2 }}>{data.driverB.fullName}</div>
              <div className="muted tabular" style={{ marginTop: 10 }}>
                Fastest: <strong>{formatSeconds(data.summaryB.fastestLap?.lapDuration)}</strong>
                {data.summaryB.fastestLap ? ` (L${data.summaryB.fastestLap.lapNumber})` : ''}
              </div>
              <div className="muted tabular">
                Avg Clean: <strong>{formatSeconds(data.summaryB.averageCleanPace)}</strong>
              </div>
              <div className="muted tabular" style={{ fontSize: '0.8rem', marginTop: 6 }}>
                {data.summaryB.cleanLaps} clean / {data.summaryB.excludedCount} excluded
              </div>
            </div>
          </section>

          <section className="card" style={{ height: 380 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.series} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#252933" />
                <XAxis dataKey="lapNumber" stroke="#9ca3af" fontSize={12} />
                <YAxis
                  stroke="#9ca3af"
                  fontSize={12}
                  domain={['auto', 'auto']}
                  tickFormatter={(v) => `${v.toFixed(0)}s`}
                />
                <Tooltip
                  contentStyle={{ background: '#14161b', border: '1px solid #252933', borderRadius: 8 }}
                  formatter={(value) => formatSeconds(value)}
                  labelFormatter={(lap) => `Lap ${lap}`}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey={showRolling ? 'driverARolling' : 'driverATime'}
                  name={data.driverA.nameAcronym}
                  stroke={colorA}
                  strokeWidth={2}
                  dot={false}
                  connectNulls
                />
                <Line
                  type="monotone"
                  dataKey={showRolling ? 'driverBRolling' : 'driverBTime'}
                  name={data.driverB.nameAcronym}
                  stroke={colorB}
                  strokeWidth={2}
                  dot={false}
                  connectNulls
                />
              </LineChart>
            </ResponsiveContainer>
          </section>
        </>
      )}
    </main>
  );
}
