import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Trash2, LogOut, BookmarkPlus } from 'lucide-react';
import { apiGet, apiPost, apiDelete } from '../../lib/api.js';

export function AnalysesPage() {
  const qc = useQueryClient();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');

  const [title, setTitle] = useState('');
  const [meetingKey, setMeetingKey] = useState('1219');
  const [sessionKey, setSessionKey] = useState('9161');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');

  const meQuery = useQuery({
    queryKey: ['auth-me'],
    queryFn: () => apiGet('/auth/me'),
    retry: false,
  });

  const user = meQuery.data?.user ?? null;

  const listQuery = useQuery({
    queryKey: ['saved-analyses'],
    queryFn: () => apiGet('/analyses'),
    enabled: Boolean(user),
  });

  async function handleAuthSubmit(e) {
    e.preventDefault();
    setAuthError('');
    try {
      const path = mode === 'login' ? '/auth/login' : '/auth/register';
      const payload = mode === 'login' ? { email, password } : { email, displayName, password };
      await apiPost(path, payload);
      setPassword('');
      await qc.invalidateQueries({ queryKey: ['auth-me'] });
      await qc.invalidateQueries({ queryKey: ['saved-analyses'] });
    } catch (err) {
      setAuthError(err.message);
    }
  }

  async function handleLogout() {
    await apiPost('/auth/logout', {});
    qc.setQueryData(['auth-me'], null);
    qc.removeQueries({ queryKey: ['saved-analyses'] });
  }

  async function handleCreate(e) {
    e.preventDefault();
    setFormError('');
    try {
      await apiPost('/analyses', {
        meetingKey: Number(meetingKey),
        sessionKey: Number(sessionKey),
        title,
        notes,
      });
      setTitle('');
      setNotes('');
      await qc.invalidateQueries({ queryKey: ['saved-analyses'] });
    } catch (err) {
      setFormError(err.message);
    }
  }

  async function handleDelete(id) {
    await apiDelete(`/analyses/${id}`);
    await qc.invalidateQueries({ queryKey: ['saved-analyses'] });
  }

  if (!user) {
    return (
      <main className="container" style={{ maxWidth: 460 }}>
        <h1 style={{ margin: '0 0 6px', fontSize: '1.65rem' }}>
          {mode === 'login' ? 'Sign in to RaceStory' : 'Create an account'}
        </h1>
        <p className="muted" style={{ margin: '0 0 20px' }}>
          Save personal race notes and comparisons tied privately to your account.
        </p>

        <form className="card" onSubmit={handleAuthSubmit} style={{ display: 'grid', gap: 12 }}>
          {mode === 'register' && (
            <input
              className="input"
              placeholder="Display name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
            />
          )}
          <input
            className="input"
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            className="input"
            type="password"
            placeholder="Password (8+ characters)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {authError && <p style={{ margin: 0, color: '#f87171', fontSize: '0.86rem' }}>{authError}</p>}
          <button type="submit" className="btn btn-primary">
            {mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login');
              setAuthError('');
            }}
          >
            {mode === 'login' ? 'Need an account? Register' : 'Already have an account? Sign in'}
          </button>
        </form>
      </main>
    );
  }

  const items = listQuery.data?.data ?? [];

  return (
    <main className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ margin: '0 0 4px', fontSize: '1.75rem' }}>Saved Analyses</h1>
          <p className="muted" style={{ margin: 0 }}>Signed in as {user.displayName} ({user.email})</p>
        </div>
        <button className="btn" onClick={handleLogout} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <LogOut size={14} /> Sign Out
        </button>
      </div>

      <form className="card" onSubmit={handleCreate} style={{ marginTop: 20, marginBottom: 24, display: 'grid', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <BookmarkPlus size={16} color="#e10600" />
          <strong>New Race Note</strong>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input
            className="input"
            placeholder="Title (e.g., Singapore 2023 late stint)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <input
            className="input tabular"
            style={{ maxWidth: 140 }}
            type="number"
            placeholder="Meeting Key"
            value={meetingKey}
            onChange={(e) => setMeetingKey(e.target.value)}
            required
          />
          <input
            className="input tabular"
            style={{ maxWidth: 140 }}
            type="number"
            placeholder="Session Key"
            value={sessionKey}
            onChange={(e) => setSessionKey(e.target.value)}
            required
          />
        </div>
        <textarea
          className="input"
          rows={3}
          placeholder="Observations, pit strategy notes, key laps..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
        {formError && <p style={{ margin: 0, color: '#f87171', fontSize: '0.86rem' }}>{formError}</p>}
        <div>
          <button type="submit" className="btn btn-primary">Save Note</button>
        </div>
      </form>

      {items.length === 0 ? (
        <div className="card">
          <p className="muted" style={{ margin: 0 }}>No saved analyses yet. Create your first race note above.</p>
        </div>
      ) : (
        <div className="grid">
          {items.map((item) => (
            <article key={item._id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                <strong>{item.title}</strong>
                <button
                  className="btn"
                  aria-label="Delete analysis"
                  style={{ padding: '4px 8px' }}
                  onClick={() => handleDelete(item._id)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
              <p className="muted" style={{ margin: 0, fontSize: '0.88rem' }}>{item.notes || 'No notes added.'}</p>
              <div className="muted tabular" style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem' }}>
                <span>Session #{item.sessionKey}</span>
                <Link to={`/sessions/${item.sessionKey}`} style={{ color: '#ff6b66', textDecoration: 'none' }}>
                  Open session →
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
