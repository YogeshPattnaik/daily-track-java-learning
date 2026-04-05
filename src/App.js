import React, { useState } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import { DAYS, WEEKS, getDateForDay, getTodaysDayNumber } from './data/learningPlan';
import DayDetail from './pages/DayDetail';
import InterviewPrep from './pages/InterviewPrep';
import InterviewDetail from './pages/InterviewDetail';
import ThemeToggle from './components/ThemeToggle';
import SiteNav from './components/SiteNav';
import './App.css';

const STORAGE_KEY = 'java-learning-tracker-v1';

export function loadProgress() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : {};
  } catch {
    return {};
  }
}

export function saveProgress(progress) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
}

function getDifficultyColor(d) {
  if (d === 'easy') return 'var(--green)';
  if (d === 'medium') return 'var(--yellow)';
  return 'var(--red)';
}

function getWeekColor(weekNum) {
  const colors = { 1: '#f97316', 2: '#8b5cf6', 3: '#06b6d4', 4: '#10b981' };
  return colors[weekNum] || '#f97316';
}

function Tracker() {
  const navigate = useNavigate();
  const [progress] = useState(loadProgress);
  const [activeWeek, setActiveWeek] = useState('all');
  const todayDay = getTodaysDayNumber();

  const completedCount = Object.values(progress).filter(v => v === 'completed').length;
  const extendedCount = Object.values(progress).filter(v => v === 'extended').length;
  const progressPercent = Math.round((completedCount / 30) * 100);

  const filteredDays = activeWeek === 'all' ? DAYS : DAYS.filter(d => d.week === activeWeek);

  const getDayStatus = (day) => {
    if (progress[day.day] === 'completed') return 'completed';
    if (progress[day.day] === 'extended') return 'extended';
    if (day.day === todayDay) return 'today';
    if (day.day < todayDay) return 'missed';
    return 'upcoming';
  };

  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <div className="header-left">
            <div className="logo">☕</div>
            <div>
              <h1 className="header-title">Java Learning Tracker</h1>
              <p className="header-sub">30-day Spring Boot journey · Apr 4 → May 3, 2026</p>
            </div>
          </div>
          <div className="header-right">
            <SiteNav />
            <div className="header-stats">
              <div className="stat-item">
                <span className="stat-num green-stat">{completedCount}</span>
                <span className="stat-label">Done</span>
              </div>
              <div className="stat-item">
                <span className="stat-num yellow-stat">{extendedCount}</span>
                <span className="stat-label">Extended</span>
              </div>
              <div className="stat-item">
                <span className="stat-num accent-stat">{30 - completedCount}</span>
                <span className="stat-label">Remaining</span>
              </div>
            </div>
            <ThemeToggle />
          </div>
        </div>

        <div className="progress-bar-wrap">
          <div className="progress-bar-track">
            <div className="progress-bar-fill" style={{ width: `${progressPercent}%` }} />
          </div>
          <span className="progress-label">{progressPercent}% complete</span>
        </div>
      </header>

      <main className="main">
        <div className="week-tabs">
          <button
            className={`week-tab ${activeWeek === 'all' ? 'active' : ''}`}
            onClick={() => setActiveWeek('all')}
          >
            All 30 Days
          </button>
          {WEEKS.map(w => (
            <button
              key={w.week}
              className={`week-tab ${activeWeek === w.week ? 'active' : ''}`}
              style={activeWeek === w.week ? { borderColor: w.color, color: w.color } : {}}
              onClick={() => setActiveWeek(w.week)}
            >
              Week {w.week}: {w.title}
            </button>
          ))}
        </div>

        <div className="days-grid">
          {filteredDays.map(day => {
            const status = getDayStatus(day);
            const weekColor = getWeekColor(day.week);

            return (
              <div
                key={day.day}
                className={`day-card ${status}`}
                style={{ '--week-color': weekColor }}
                onClick={() => navigate(`/day/${day.day}`)}
              >
                <div className="day-card-header">
                  <div className="day-number-wrap">
                    <span className="day-number">Day {day.day}</span>
                    <span
                      className="difficulty-badge"
                      style={{ color: getDifficultyColor(day.difficulty) }}
                    >
                      {day.difficulty}
                    </span>
                  </div>
                  <div className="day-status-icon">
                    {status === 'completed' && '✅'}
                    {status === 'extended' && '⏰'}
                    {status === 'today' && '🔥'}
                    {status === 'missed' && '⚠️'}
                    {status === 'upcoming' && '🔒'}
                  </div>
                </div>

                <h3 className="day-title">{day.title}</h3>
                <p className="day-goal">{day.goal}</p>
                <div className="day-meta">
                  <span className="day-date">{getDateForDay(day.day)}</span>
                  <span className="day-hours">⏱ {day.hours}h</span>
                </div>

                <div className="card-open-hint">
                  <span>View Full Plan →</span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="legend">
          <div className="legend-item"><span>✅</span> Completed</div>
          <div className="legend-item"><span>🔥</span> Today</div>
          <div className="legend-item"><span>⚠️</span> Missed</div>
          <div className="legend-item"><span>⏰</span> Extended</div>
          <div className="legend-item"><span>🔒</span> Upcoming</div>
        </div>
      </main>

      <footer className="footer">
        <p>☕ Built for Yogesh's 30-day Java Spring Boot journey · <span className="footer-accent">Keep building, keep shipping!</span></p>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Tracker />} />
      <Route path="/day/:dayNum" element={<DayDetail />} />
      <Route path="/interview-prep" element={<InterviewPrep />} />
      <Route path="/interview-prep/:topicId" element={<InterviewDetail />} />
    </Routes>
  );
}
