import React from 'react';
import { useNavigate } from 'react-router-dom';
import { INTERVIEW_TOPICS } from '../data/interviewPlan';
import ThemeToggle from '../components/ThemeToggle';
import SiteNav from '../components/SiteNav';
import '../App.css';

export default function InterviewPrep() {
  const navigate = useNavigate();

  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <div className="header-left">
            <div className="logo">☕</div>
            <div>
              <h1 className="header-title">Interview preparation</h1>
              <p className="header-sub">
                Topic-wise Q&amp;A · same style as the day-by-day plan
              </p>
            </div>
          </div>
          <div className="header-right">
            <SiteNav />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="main">
        <div className="days-grid interview-prep-grid">
          {INTERVIEW_TOPICS.map((topic) => (
            <div
              key={topic.id}
              className="day-card upcoming interview-topic-card"
              style={{ '--week-color': topic.color }}
              role="button"
              tabIndex={0}
              onClick={() => navigate(`/interview-prep/${topic.id}`)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  navigate(`/interview-prep/${topic.id}`);
                }
              }}
            >
              <div className="day-card-header">
                <div className="day-number-wrap">
                  <span className="day-number interview-topic-index">
                    {topic.file.replace('.md', '')}
                  </span>
                </div>
                <div className="day-status-icon">📋</div>
              </div>
              <h3 className="day-title">{topic.title}</h3>
              <p className="day-goal interview-topic-blurb">{topic.blurb}</p>
              <div className="card-open-hint">
                <span>Open questions →</span>
              </div>
            </div>
          ))}
        </div>
      </main>

      <footer className="footer">
        <p>
          ☕ Interview prep tracks ·{' '}
          <span className="footer-accent">expand each question to reveal the answer</span>
        </p>
      </footer>
    </div>
  );
}
