import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { DAYS, getDateForDay, getTodaysDayNumber } from '../data/learningPlan';
import { loadProgress, saveProgress } from '../App';
import { useTheme } from '../context/ThemeContext';
import ThemeToggle from '../components/ThemeToggle';
import './DayDetail.css';

const WEEK_COLORS = { 1: '#f97316', 2: '#8b5cf6', 3: '#06b6d4', 4: '#10b981' };

// ─── Standalone CodeBlock with per-block copy state ──────────────────────────
function CodeBlock({ language, code }) {
  const [copied, setCopied] = useState(false);
  const { theme } = useTheme();

  const handleCopy = () => {
    navigator.clipboard.writeText(code).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const lang = language || 'text';
  const syntaxStyle = theme === 'dark' ? vscDarkPlus : oneLight;

  return (
    <div className="code-block-wrap">
      <div className="code-block-header">
        <span className="code-lang-badge">{lang}</span>
        <button
          className={`code-copy-btn ${copied ? 'copied' : ''}`}
          onClick={handleCopy}
        >
          {copied ? '✓ Copied!' : '⎘ Copy'}
        </button>
      </div>
      <SyntaxHighlighter
        style={syntaxStyle}
        language={lang}
        PreTag="div"
        showLineNumbers={code.split('\n').length > 4}
        wrapLongLines={false}
        customStyle={{
          margin: 0,
          borderRadius: '0 0 10px 10px',
          fontSize: '0.855rem',
          lineHeight: '1.6',
          padding: '16px 20px',
        }}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
}

// ─── Shared ID generator — used by both TOC extractor and heading renderers ───
// Strips emojis/symbols, lowercases, collapses spaces to hyphens.
function toHeadingId(input) {
  // Flatten React children arrays to plain text
  const flat = (node) => {
    if (typeof node === 'string') return node;
    if (Array.isArray(node)) return node.map(flat).join('');
    if (node && node.props) return flat(node.props.children);
    return '';
  };
  return flat(input)
    .replace(/[^\w\s]/g, ' ') // emoji / punctuation → space (keeps a-z 0-9 _)
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-') // whitespace → single hyphen
    .replace(/-{2,}/g, '-') // collapse consecutive hyphens
    .replace(/^-+|-+$/g, ''); // trim leading/trailing hyphens
}

// ─── Extract headings from raw markdown for TOC ───────────────────────────────
function extractHeadings(markdown) {
  const lines = markdown.split('\n');
  const headings = [];
  lines.forEach((line) => {
    const match = line.match(/^(#{1,3})\s+(.+)/);
    if (match) {
      const level = match[1].length;
      // Strip inline markdown formatting for display text
      const display = match[2]
        .replace(/[*_`~]/g, '')
        .replace(/^[^\w\s]+\s*/, '')
        .trim();
      // ID must use the same function as the heading renderers
      const id = toHeadingId(match[2].replace(/[*_`~]/g, '').trim());
      if (id) headings.push({ level, text: display, id });
    }
  });
  return headings;
}

// ─── Custom markdown component map ───────────────────────────────────────────
function buildComponents() {
  return {
    code({ node, inline, className, children }) {
      const match = /language-(\w+)/.exec(className || '');
      const codeString = String(children).replace(/\n$/, '');

      if (!inline && match) {
        return <CodeBlock language={match[1]} code={codeString} />;
      }
      if (!inline && !match && codeString.includes('\n')) {
        return <CodeBlock language="text" code={codeString} />;
      }
      return <code className="inline-code">{children}</code>;
    },

    table({ children }) {
      return (
        <div className="md-table-scroll">
          <table className="md-table">{children}</table>
        </div>
      );
    },
    thead({ children }) {
      return <thead className="md-thead">{children}</thead>;
    },
    tbody({ children }) {
      return <tbody>{children}</tbody>;
    },
    tr({ children }) {
      return <tr className="md-tr">{children}</tr>;
    },
    th({ children }) {
      return <th className="md-th">{children}</th>;
    },
    td({ children }) {
      return <td className="md-td">{children}</td>;
    },

    a({ href, children }) {
      return (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="md-link"
        >
          {children}
          <span className="link-icon">↗</span>
        </a>
      );
    },

    blockquote({ children }) {
      return <blockquote className="md-blockquote">{children}</blockquote>;
    },

    h1({ children }) {
      const id = toHeadingId(children);
      return (
        <h1 id={id} className="md-h1">
          {children}
        </h1>
      );
    },
    h2({ children }) {
      const id = toHeadingId(children);
      return (
        <h2 id={id} className="md-h2">
          {children}
        </h2>
      );
    },
    h3({ children }) {
      const id = toHeadingId(children);
      return (
        <h3 id={id} className="md-h3">
          {children}
        </h3>
      );
    },

    input({ type, checked }) {
      if (type === 'checkbox') {
        return (
          <input
            type="checkbox"
            defaultChecked={checked}
            className="md-checkbox"
            readOnly
          />
        );
      }
      return null;
    },

    li({ children, ordered, index }) {
      return <li className="md-li">{children}</li>;
    },

    ul({ children }) {
      return <ul className="md-ul">{children}</ul>;
    },
    ol({ children }) {
      return <ol className="md-ol">{children}</ol>;
    },

    hr() {
      return <hr className="md-hr" />;
    },

    p({ children }) {
      return <p className="md-p">{children}</p>;
    },

    strong({ children }) {
      return <strong className="md-strong">{children}</strong>;
    },
    em({ children }) {
      return <em className="md-em">{children}</em>;
    },
  };
}

// ─── Main DayDetail component ─────────────────────────────────────────────────
export default function DayDetail() {
  const { dayNum } = useParams();
  const navigate = useNavigate();
  const dayNumber = parseInt(dayNum, 10);

  const [markdown, setMarkdown] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [progress, setProgress] = useState(loadProgress);
  const [tocOpen, setTocOpen] = useState(true);
  const [activeHeading, setActiveHeading] = useState('');

  const todayDay = getTodaysDayNumber();
  const dayData = DAYS.find((d) => d.day === dayNumber);
  const weekColor = WEEK_COLORS[dayData?.week] || '#f97316';

  const status =
    progress[dayNumber] === 'completed'
      ? 'completed'
      : progress[dayNumber] === 'extended'
        ? 'extended'
        : dayNumber === todayDay
          ? 'today'
          : dayNumber < todayDay
            ? 'missed'
            : 'upcoming';

  const headings = useMemo(
    () => (markdown ? extractHeadings(markdown) : []),
    [markdown],
  );
  const components = useMemo(() => buildComponents(), []);

  // Fetch markdown from Express API
  useEffect(() => {
    setLoading(true);
    setError(null);
    // fetch(`/api/day/${dayNumber}`)
    //   .then((r) => r.json())
    //   .then((data) => {
    //     if (data.error) throw new Error(data.error);
    //     setMarkdown(data.content);
    //     setLoading(false);
    //   })
    //   .catch((err) => {
    //     setError(err.message);
    //     setLoading(false);
    //   });

    fetch(`/java-learning/day-${dayNumber}.md`)
      .then((r) => {
        if (!r.ok) throw new Error(`Day ${dayNumber} not found`);
        return r.text();
      })
      .then((content) => {
        setMarkdown(content);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [dayNumber]);

  // Save progress whenever it changes
  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  // Track active heading while scrolling
  useEffect(() => {
    if (!headings.length) return;
    const handler = () => {
      const allHeadings = document.querySelectorAll(
        '.md-content h1, .md-content h2, .md-content h3',
      );
      let current = '';
      allHeadings.forEach((el) => {
        if (el.getBoundingClientRect().top <= 120) {
          current = el.id;
        }
      });
      setActiveHeading(current);
    };
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, [headings]);

  const toggleComplete = useCallback(() => {
    setProgress((prev) => {
      const updated = { ...prev };
      if (updated[dayNumber] === 'completed') {
        delete updated[dayNumber];
      } else {
        updated[dayNumber] = 'completed';
        if (updated[dayNumber] === 'extended') delete updated[dayNumber];
      }
      return updated;
    });
  }, [dayNumber]);

  const toggleExtend = useCallback(() => {
    setProgress((prev) => ({
      ...prev,
      [dayNumber]: prev[dayNumber] === 'extended' ? undefined : 'extended',
    }));
  }, [dayNumber]);

  const scrollToHeading = (id) => {
    const el = document.getElementById(id);
    if (el) {
      const navHeight = 57 + 16; // sticky nav ~57px + a little breathing room
      const top = el.getBoundingClientRect().top + window.scrollY - navHeight;
      window.scrollTo({ top, behavior: 'smooth' });
    }
  };

  const statusLabel = {
    completed: { text: '✅ Completed', cls: 'badge-completed' },
    today: { text: "🔥 Today's Plan", cls: 'badge-today' },
    extended: { text: '⏰ Extended', cls: 'badge-extended' },
    missed: { text: '⚠️ Missed', cls: 'badge-missed' },
    upcoming: { text: '🔒 Upcoming', cls: 'badge-upcoming' },
  }[status];

  if (loading) {
    return (
      <div className="detail-loading">
        <div
          className="loading-spinner"
          style={{ borderTopColor: weekColor }}
        />
        <p>Loading Day {dayNumber}...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="detail-error">
        <div className="error-icon">⚠️</div>
        <h2>Couldn't load Day {dayNumber}</h2>
        <p>{error}</p>
        <p className="error-hint">
          Make sure the API server is running: <code>npm run server</code>
        </p>
        <button className="back-btn" onClick={() => navigate('/')}>
          ← Back to Tracker
        </button>
      </div>
    );
  }

  return (
    <div className="detail-root">
      {/* ── Top Navigation Bar ── */}
      <nav className="detail-nav" style={{ '--wc': weekColor }}>
        <button className="back-btn" onClick={() => navigate('/')}>
          ← Back to Tracker
        </button>
        <div className="detail-nav-center">
          <span className="nav-day-label">Day {dayNumber}</span>
          <span className="nav-sep">·</span>
          <span className="nav-title">{dayData?.title}</span>
        </div>
        <div className="detail-nav-right">
          <ThemeToggle />
          <span className={`status-badge ${statusLabel.cls}`}>
            {statusLabel.text}
          </span>
        </div>
      </nav>

      <div className="detail-layout">
        {/* ── Left Sidebar — TOC ── */}
        <aside className="detail-sidebar">
          <div className="sidebar-sticky">
            {/* Day Info Card */}
            <div className="sidebar-day-card" style={{ '--wc': weekColor }}>
              <div className="sdc-week">
                Week {dayData?.week} ·{' '}
                {
                  ['', 'Java Core', 'Spring Boot', 'Database', 'Advanced'][
                    dayData?.week
                  ]
                }
              </div>
              <div className="sdc-day-num">Day {dayNumber}</div>
              <div className="sdc-title">{dayData?.title}</div>
              <div className="sdc-meta">
                <span>📅 {getDateForDay(dayNumber)}</span>
                <span>⏱ {dayData?.hours}h</span>
              </div>
              <div className="sdc-actions">
                <button
                  className={`sdc-btn complete-btn ${status === 'completed' ? 'active' : ''}`}
                  onClick={toggleComplete}
                >
                  {status === 'completed'
                    ? '✅ Mark Incomplete'
                    : '✅ Mark Complete'}
                </button>
                {status !== 'completed' && (
                  <button
                    className={`sdc-btn extend-btn ${status === 'extended' ? 'active' : ''}`}
                    onClick={toggleExtend}
                  >
                    {status === 'extended'
                      ? '⏰ Remove Extension'
                      : '⏰ Extend Day'}
                  </button>
                )}
              </div>
              {status === 'extended' && (
                <div className="sdc-extended-note">
                  📌 Day extended — keep going!
                </div>
              )}
            </div>

            {/* Table of Contents */}
            {headings.length > 0 && (
              <div className="toc-card" style={{ '--toc-active': weekColor }}>
                <button
                  className="toc-toggle"
                  onClick={() => setTocOpen((o) => !o)}
                >
                  <span>📋 Contents</span>
                  <span className="toc-arrow">{tocOpen ? '▲' : '▼'}</span>
                </button>
                {tocOpen && (
                  <nav className="toc-list">
                    {headings.map((h, i) => (
                      <button
                        key={i}
                        className={`toc-item toc-h${h.level} ${activeHeading === h.id ? 'toc-active' : ''}`}
                        onClick={() => scrollToHeading(h.id)}
                      >
                        {h.text}
                      </button>
                    ))}
                  </nav>
                )}
              </div>
            )}

            {/* Day navigation */}
            <div className="sidebar-nav-btns">
              {dayNumber > 1 && (
                <button
                  className="day-nav-btn"
                  onClick={() => navigate(`/day/${dayNumber - 1}`)}
                >
                  ← Day {dayNumber - 1}
                </button>
              )}
              {dayNumber < 30 && (
                <button
                  className="day-nav-btn next-day"
                  style={{ color: weekColor, borderColor: weekColor }}
                  onClick={() => navigate(`/day/${dayNumber + 1}`)}
                >
                  Day {dayNumber + 1} →
                </button>
              )}
            </div>
          </div>
        </aside>

        {/* ── Main Content ── */}
        <main className="detail-main">
          <div className="md-content">
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
              {markdown}
            </ReactMarkdown>
          </div>

          {/* Bottom nav */}
          <div className="detail-bottom-nav">
            {dayNumber > 1 && (
              <button
                className="bottom-nav-btn"
                onClick={() => navigate(`/day/${dayNumber - 1}`)}
              >
                ← Day {dayNumber - 1}:{' '}
                {DAYS.find((d) => d.day === dayNumber - 1)?.title}
              </button>
            )}
            <div className="bottom-nav-spacer" />
            {dayNumber < 30 && (
              <button
                className="bottom-nav-btn next"
                style={{ borderColor: weekColor, color: weekColor }}
                onClick={() => navigate(`/day/${dayNumber + 1}`)}
              >
                Day {dayNumber + 1}:{' '}
                {DAYS.find((d) => d.day === dayNumber + 1)?.title} →
              </button>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
