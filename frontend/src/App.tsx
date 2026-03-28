import React, { useState, useCallback, useMemo } from 'react';
import './App.css';

// ─── Types ────────────────────────────────────────────────────────────────────

type Category = 'internship' | 'full_time' | 'research' | 'fellowship' | 'scholarship';
type Urgency = 'P1' | 'P2' | 'P3';

interface TriageResult {
  category: Category;
  urgency: Urgency;
  urgency_reason: string;
  summary: string;
  draft_response: string;
}

interface QueueItem extends TriageResult {
  id: string;
  ticket: string;
  timestamp: Date;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const EXAMPLES = [
  {
    label: 'Google STEP',
    ticket:
      "Google STEP Internship — Student Training in Engineering Program. 12-week paid internship for first and second-year undergrads pursuing CS or related degrees. Work on real Google products alongside full-time engineers. $7,000–$9,000/month depending on location. Applications open now, deadline rolling but closes fast. Apply at careers.google.com.",
  },
  {
    label: 'NSF REU',
    ticket:
      'NSF Research Experiences for Undergraduates (REU) — Computational Neuroscience. 10-week summer research program at Johns Hopkins University. Work directly with faculty on funded neuroscience and AI research. $600/week stipend + housing provided. Open to US citizens and permanent residents. Deadline: February 1st.',
  },
  {
    label: 'Fulbright Grant',
    ticket:
      'Fulbright U.S. Student Program — Study/Research Award. Funded academic year abroad for recent grads and graduate students. Covers tuition, living stipend, health insurance, and travel. Highly competitive (~20% acceptance). Must be a U.S. citizen. Campus deadline typically in October for the following academic year.',
  },
  {
    label: 'PM Internship',
    ticket:
      'Product Manager Intern — Series B fintech startup (San Francisco, hybrid). Work on user acquisition and onboarding flows. 12 weeks, $45/hr. Requires strong analytical skills and some SQL. No prior PM experience required — we hire for potential. Rolling applications, but we\'re moving quickly. Send resume to recruiting@company.com.',
  },
  {
    label: 'MIT Media Lab',
    ticket:
      'MIT Media Lab — Undergraduate Research Assistant. Join the Fluid Interfaces group researching AI-augmented cognition tools. Part-time during semester (10–15 hrs/week), paid $18/hr. Faculty supervisor: Prof. Pattie Maes. Ideal for CS or cognitive science students passionate about HCI. Email a 1-page research statement to apply.',
  },
  {
    label: 'Gates Scholarship',
    ticket:
      "Gates Millennium Scholars Program — Full scholarship for outstanding minority students with significant financial need. Covers full cost of attendance for undergrad and graduate study in any field. Must have a minimum 3.3 GPA and demonstrate leadership. Extremely competitive — less than 1% acceptance. Deadline: January 15th. Do not miss this.",
  },
];

const CATEGORY_LABELS: Record<Category, string> = {
  internship:  'Internship',
  full_time:   'Full-Time',
  research:    'Research',
  fellowship:  'Fellowship',
  scholarship: 'Scholarship',
};

const CATEGORY_COLORS: Record<Category, string> = {
  internship:  '#6366f1',
  full_time:   '#10b981',
  research:    '#a855f7',
  fellowship:  '#f59e0b',
  scholarship: '#3b82f6',
};

const URGENCY_COLORS: Record<Urgency, string> = {
  P1: '#ef4444',
  P2: '#f59e0b',
  P3: '#22c55e',
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function genId() {
  return `OPP-${Date.now().toString(36).toUpperCase().slice(-5)}`;
}

function fmtTime(d: Date) {
  return d.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function App() {
  const [ticket, setTicket] = useState('');
  const [result, setResult] = useState<TriageResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [copied, setCopied] = useState(false);
  const [filterCat, setFilterCat] = useState('all');
  const [filterUrg, setFilterUrg] = useState('all');

  const handleTriage = useCallback(async () => {
    if (!ticket.trim() || loading) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch('/api/triage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ticket: ticket.trim() }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Request failed' }));
        throw new Error(err.error || `HTTP ${res.status}`);
      }
      setResult(await res.json());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, [ticket, loading]);

  const handleAddToQueue = useCallback(() => {
    if (!result || !ticket.trim()) return;
    setQueue(prev => [
      { ...result, id: genId(), ticket: ticket.trim(), timestamp: new Date() },
      ...prev,
    ]);
  }, [result, ticket]);

  const handleCopy = useCallback(() => {
    if (!result) return;
    navigator.clipboard.writeText(result.draft_response).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [result]);

  const filteredQueue = useMemo(
    () =>
      queue.filter(
        item =>
          (filterCat === 'all' || item.category === filterCat) &&
          (filterUrg === 'all' || item.urgency === filterUrg),
      ),
    [queue, filterCat, filterUrg],
  );

  const p1Count = queue.filter(i => i.urgency === 'P1').length;
  const p2Count = queue.filter(i => i.urgency === 'P2').length;

  return (
    <div className="app">
      {/* ── Header ── */}
      <header className="app-header">
        <div className="header-brand">
          <div className="brand-icon">
            <svg viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="14" cy="14" r="11" stroke="#10b981" strokeWidth="1.5" fill="none" />
              <path d="M9 14 L13 18 L20 10" stroke="#10b981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="brand-text">
            <span className="brand-name">PATHFINDER</span>
            <span className="brand-sub">CAREER OPPORTUNITY PIPELINE</span>
          </div>
        </div>

        <div className="header-stats">
          <div className="h-stat">
            <span className="h-val">{queue.length}</span>
            <span className="h-lbl">TRACKED</span>
          </div>
          <div className="h-divider" />
          <div className="h-stat">
            <span className="h-val" style={{ color: URGENCY_COLORS.P1 }}>
              {p1Count}
            </span>
            <span className="h-lbl" style={{ color: URGENCY_COLORS.P1 }}>
              APPLY NOW
            </span>
          </div>
          <div className="h-stat">
            <span className="h-val" style={{ color: URGENCY_COLORS.P2 }}>
              {p2Count}
            </span>
            <span className="h-lbl" style={{ color: URGENCY_COLORS.P2 }}>
              ACT SOON
            </span>
          </div>
        </div>
      </header>

      {/* ── Main ── */}
      <div className="app-main">
        {/* LEFT: Input panel */}
        <div className="panel">
          <div className="panel-header">
            <span className="p-label">OPPORTUNITY INPUT</span>
            <span className="p-badge">{ticket.length} CHARS</span>
          </div>

          <div className="examples-row">
            {EXAMPLES.map((ex, i) => (
              <button
                key={i}
                className="ex-btn"
                onClick={() => {
                  setTicket(ex.ticket);
                  setResult(null);
                  setError(null);
                }}
              >
                {ex.label}
              </button>
            ))}
          </div>

          <textarea
            className="ticket-area"
            value={ticket}
            onChange={e => setTicket(e.target.value)}
            placeholder="Paste a job listing, fellowship description, research posting, or scholarship here…&#10;&#10;⌘+Enter to analyze"
            onKeyDown={e => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') handleTriage();
            }}
          />

          <button
            className={`triage-btn${loading ? ' is-loading' : ''}`}
            onClick={handleTriage}
            disabled={!ticket.trim() || loading}
          >
            {loading ? (
              <>
                <span className="loading-dots">
                  <i />
                  <i />
                  <i />
                </span>
                ANALYZING OPPORTUNITY…
              </>
            ) : (
              <>▶&nbsp;&nbsp;ANALYZE OPPORTUNITY</>
            )}
          </button>
        </div>

        {/* RIGHT: Results panel */}
        <div className="panel results-panel">
          <div className="panel-header">
            <span className="p-label">ANALYSIS RESULTS</span>
            {loading && <span className="p-badge is-scanning">SCANNING</span>}
            {result && !loading && <span className="p-badge is-done">COMPLETE</span>}
          </div>

          <div className="results-body">
            {!result && !loading && !error && (
              <div className="results-empty">
                <div className="empty-glyph">◈</div>
                <p>Paste an opportunity to get your career-aligned analysis</p>
              </div>
            )}

            {loading && (
              <div className="results-loading">
                <div className="scan-beam" />
                <div className="skel" style={{ width: '65%', height: 22 }} />
                <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
                  <div className="skel" style={{ width: 120, height: 36 }} />
                  <div className="skel" style={{ width: 80, height: 36 }} />
                </div>
                <div className="skel" style={{ width: '100%', height: 52, marginTop: 6 }} />
                <div className="skel" style={{ width: '100%', height: 180, marginTop: 14 }} />
              </div>
            )}

            {error && !loading && (
              <div className="results-error">
                <span className="error-icon">⚠</span>
                {error}
              </div>
            )}

            {result && !loading && (
              <div className="results-content">
                <div className="result-summary">{result.summary}</div>

                <div className="badges-row">
                  <span
                    className="cat-badge"
                    style={{
                      color: CATEGORY_COLORS[result.category],
                      borderColor: CATEGORY_COLORS[result.category] + '55',
                      background: CATEGORY_COLORS[result.category] + '18',
                    }}
                  >
                    {CATEGORY_LABELS[result.category].toUpperCase()}
                  </span>

                  <span
                    className={`urg-badge urg-${result.urgency.toLowerCase()}`}
                    style={{
                      color: URGENCY_COLORS[result.urgency],
                      borderColor: URGENCY_COLORS[result.urgency] + '80',
                      background: URGENCY_COLORS[result.urgency] + '18',
                    }}
                  >
                    {result.urgency}
                  </span>
                </div>

                <div className="urg-reason">
                  <span className="dim-lbl">PRIORITY NOTE: </span>
                  {result.urgency_reason}
                </div>

                <div className="draft-box">
                  <div className="draft-top">
                    <span className="dim-lbl">WHY APPLY + NEXT STEPS</span>
                    <div className="draft-actions">
                      <button className="act-btn" onClick={handleCopy}>
                        {copied ? '✓ COPIED' : '⎘ COPY'}
                      </button>
                      <button className="act-btn primary" onClick={handleAddToQueue}>
                        + TRACK OPPORTUNITY
                      </button>
                    </div>
                  </div>
                  <div className="draft-text">{result.draft_response}</div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Queue ── */}
      <div className="queue-section">
        <div className="queue-top">
          <span className="p-label">OPPORTUNITY TRACKER</span>
          <div className="filters">
            <span className="dim-lbl">FILTER:</span>

            {['all', ...Object.keys(CATEGORY_LABELS)].map(f => (
              <button
                key={f}
                className={`f-chip${filterCat === f ? ' active' : ''}`}
                style={
                  filterCat === f && f !== 'all'
                    ? {
                        color: CATEGORY_COLORS[f as Category],
                        borderColor: CATEGORY_COLORS[f as Category],
                        background: CATEGORY_COLORS[f as Category] + '18',
                      }
                    : {}
                }
                onClick={() => setFilterCat(f)}
              >
                {f === 'all' ? 'ALL' : CATEGORY_LABELS[f as Category].toUpperCase()}
              </button>
            ))}

            <span className="f-div">│</span>

            {['all', 'P1', 'P2', 'P3'].map(u => (
              <button
                key={u}
                className={`f-chip${filterUrg === u ? ' active' : ''}`}
                style={
                  filterUrg === u && u !== 'all'
                    ? {
                        color: URGENCY_COLORS[u as Urgency],
                        borderColor: URGENCY_COLORS[u as Urgency],
                        background: URGENCY_COLORS[u as Urgency] + '18',
                      }
                    : {}
                }
                onClick={() => setFilterUrg(u)}
              >
                {u === 'all' ? 'ALL' : u}
              </button>
            ))}
          </div>
        </div>

        {filteredQueue.length === 0 ? (
          <div className="queue-empty">
            {queue.length === 0
              ? 'No opportunities tracked yet — analyze one and click "Track Opportunity"'
              : 'No opportunities match current filters'}
          </div>
        ) : (
          <div className="queue-scroll">
            <table className="q-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>TIME</th>
                  <th>PRIORITY</th>
                  <th>TYPE</th>
                  <th>SUMMARY</th>
                  <th>PRIORITY NOTE</th>
                </tr>
              </thead>
              <tbody>
                {filteredQueue.map(item => (
                  <tr key={item.id} className={`q-row p-${item.urgency.toLowerCase()}`}>
                    <td className="mono green">{item.id}</td>
                    <td className="mono muted">{fmtTime(item.timestamp)}</td>
                    <td>
                      <span
                        className={`urg-badge small urg-${item.urgency.toLowerCase()}`}
                        style={{
                          color: URGENCY_COLORS[item.urgency],
                          borderColor: URGENCY_COLORS[item.urgency] + '80',
                          background: URGENCY_COLORS[item.urgency] + '18',
                        }}
                      >
                        {item.urgency}
                      </span>
                    </td>
                    <td style={{ color: CATEGORY_COLORS[item.category], fontSize: 12 }}>
                      ● {CATEGORY_LABELS[item.category]}
                    </td>
                    <td className="sum-cell">{item.summary}</td>
                    <td className="rea-cell">{item.urgency_reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
