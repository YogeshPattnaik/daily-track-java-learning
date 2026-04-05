import React from 'react';
import { Link, useLocation } from 'react-router-dom';

export default function SiteNav() {
  const loc = useLocation();
  const onPlan = loc.pathname === '/';
  const onInterview = loc.pathname.startsWith('/interview-prep');

  return (
    <nav className="site-nav" aria-label="Primary">
      <Link className={`site-nav-link ${onPlan ? 'active' : ''}`} to="/">
        30-day plan
      </Link>
      <span className="site-nav-sep" aria-hidden>
        ·
      </span>
      <Link
        className={`site-nav-link ${onInterview ? 'active' : ''}`}
        to="/interview-prep"
      >
        Interview prep
      </Link>
    </nav>
  );
}
