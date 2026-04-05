import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  INTERVIEW_TOPICS,
  getTopicById,
  getTopicIndex,
} from '../data/interviewPlan';
import {
  parseInterviewMarkdown,
  flattenTocEntries,
} from '../utils/parseInterviewMarkdown';
import { buildMarkdownComponents } from '../utils/markdownComponents';
import ThemeToggle from '../components/ThemeToggle';
import SiteNav from '../components/SiteNav';
import './DayDetail.css';
import './InterviewDetail.css';

export default function InterviewDetail() {
  const { topicId } = useParams();
  const navigate = useNavigate();
  const topic = getTopicById(topicId);
  const topicIndex = getTopicIndex(topicId);

  const [rawMd, setRawMd] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tocOpen, setTocOpen] = useState(true);

  const accent = topic?.color || '#f97316';

  const parsed = useMemo(
    () => (rawMd ? parseInterviewMarkdown(rawMd) : { h1: '', groups: [] }),
    [rawMd],
  );

  const tocEntries = useMemo(
    () => flattenTocEntries(parsed.groups),
    [parsed.groups],
  );

  const renderBlocks = useMemo(() => {
    let i = 0;
    return parsed.groups.map((group) => ({
      sectionTitle: group.sectionTitle,
      items: group.items.map((item) => ({
        ...item,
        id: tocEntries[i++].id,
      })),
    }));
  }, [parsed.groups, tocEntries]);

  const components = useMemo(() => buildMarkdownComponents(), []);

  useEffect(() => {
    if (!topic) {
      setLoading(false);
      setError('Topic not found');
      return;
    }
    setLoading(true);
    setError(null);
    const path = `/interview-prep/${topic.file}`;
    fetch(path)
      .then((r) => {
        if (!r.ok) throw new Error('Could not load topic');
        return r.text();
      })
      .then((text) => {
        setRawMd(text);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [topic]);

  const scrollToQuestion = useCallback((id) => {
    const el = document.getElementById(id);
    if (el) {
      const details = el.querySelector('details');
      if (details) details.open = true;
      const navHeight = 120;
      const top = el.getBoundingClientRect().top + window.scrollY - navHeight;
      window.scrollTo({ top, behavior: 'smooth' });
    }
  }, []);

  const prevTopic = topicIndex > 0 ? INTERVIEW_TOPICS[topicIndex - 1] : null;
  const nextTopic =
    topicIndex >= 0 && topicIndex < INTERVIEW_TOPICS.length - 1
      ? INTERVIEW_TOPICS[topicIndex + 1]
      : null;

  if (loading) {
    return (
      <div className="detail-loading interview-detail-loading" style={{ '--wc': accent }}>
        <div className="loading-spinner" />
        <p>Loading interview prep…</p>
      </div>
    );
  }

  if (error || !topic) {
    return (
      <div className="detail-error">
        <div className="error-icon">⚠️</div>
        <h2>Could not load this topic</h2>
        <p>{error || 'Unknown topic'}</p>
        <button
          type="button"
          className="back-btn"
          onClick={() => navigate('/interview-prep')}
        >
          ← Back to interview prep
        </button>
      </div>
    );
  }

  return (
    <div className="detail-root interview-detail-root" style={{ '--wc': accent }}>
      <nav className="detail-nav interview-detail-topnav">
        <button
          type="button"
          className="back-btn"
          onClick={() => navigate('/interview-prep')}
        >
          ← Interview prep
        </button>
        <div className="detail-nav-center interview-detail-navcenter">
          <span className="nav-day-label">Topic</span>
          <span className="nav-sep">·</span>
          <span className="nav-title">
            {(parsed.h1 || topic.title).slice(0, 80)}
            {(parsed.h1 || topic.title).length > 80 ? '…' : ''}
          </span>
        </div>
        <div className="detail-nav-right interview-detail-navright">
          <SiteNav />
          <ThemeToggle />
        </div>
      </nav>

      <div className="detail-layout">
        <aside className="detail-sidebar">
          <div className="sidebar-sticky">
            <div className="sidebar-day-card">
              <div className="sdc-week">Interview preparation</div>
              <div className="sdc-day-num interview-sidebar-icon">📋</div>
              <div className="sdc-title">{topic.title}</div>
              <p className="interview-sidebar-blurb">{topic.blurb}</p>
            </div>

            {tocEntries.length > 0 && (
              <div className="toc-card interview-toc-card">
                <button
                  type="button"
                  className="toc-toggle"
                  onClick={() => setTocOpen((o) => !o)}
                >
                  <span>Questions</span>
                  <span className="toc-arrow">{tocOpen ? '▲' : '▼'}</span>
                </button>
                {tocOpen && (
                  <nav className="toc-list interview-toc-list">
                    {tocEntries.map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        className="toc-item toc-h3"
                        onClick={() => scrollToQuestion(entry.id)}
                      >
                        {entry.title}
                      </button>
                    ))}
                  </nav>
                )}
              </div>
            )}

            <div className="sidebar-nav-btns">
              {prevTopic && (
                <button
                  type="button"
                  className="day-nav-btn"
                  onClick={() =>
                    navigate(`/interview-prep/${prevTopic.id}`)
                  }
                >
                  ← {prevTopic.title}
                </button>
              )}
              {nextTopic && (
                <button
                  type="button"
                  className="day-nav-btn next-day interview-topic-next"
                  onClick={() =>
                    navigate(`/interview-prep/${nextTopic.id}`)
                  }
                >
                  {nextTopic.title} →
                </button>
              )}
            </div>
          </div>
        </aside>

        <main className="detail-main interview-detail-main">
          <div className="interview-detail-hero md-content">
            <h1 className="md-h1 interview-page-h1">{parsed.h1 || topic.title}</h1>
            <p className="interview-hero-hint">
              Expand a question to reveal the answer.
            </p>
          </div>

          <div className="interview-acc-root">
            {renderBlocks.map((group, gi) => (
              <section key={gi} className="interview-group">
                {group.sectionTitle && (
                  <h2 className="interview-section-heading">
                    {group.sectionTitle}
                  </h2>
                )}
                {group.items.map((item) => (
                  <div
                    key={item.id}
                    id={item.id}
                    className="interview-acc-wrap"
                  >
                    <details className="interview-acc">
                      <summary className="interview-acc-summary">
                        <span className="interview-acc-chevron" aria-hidden>
                          ▶
                        </span>
                        <span className="interview-acc-title">{item.title}</span>
                      </summary>
                      <div className="interview-acc-panel md-content">
                        <ReactMarkdown
                          remarkPlugins={[remarkGfm]}
                          components={components}
                        >
                          {item.body}
                        </ReactMarkdown>
                      </div>
                    </details>
                  </div>
                ))}
              </section>
            ))}
          </div>

          <div className="detail-bottom-nav">
            {prevTopic && (
              <button
                type="button"
                className="bottom-nav-btn"
                onClick={() =>
                  navigate(`/interview-prep/${prevTopic.id}`)
                }
              >
                ← {prevTopic.title}
              </button>
            )}
            <div className="bottom-nav-spacer" />
            {nextTopic && (
              <button
                type="button"
                className="bottom-nav-btn next interview-bottom-next"
                onClick={() =>
                  navigate(`/interview-prep/${nextTopic.id}`)
                }
              >
                {nextTopic.title} →
              </button>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
