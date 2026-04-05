import React, { useState } from 'react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { useTheme } from '../context/ThemeContext';

export function CodeBlock({ language, code }) {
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
          type="button"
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

export function toHeadingId(input) {
  const flat = (node) => {
    if (typeof node === 'string') return node;
    if (Array.isArray(node)) return node.map(flat).join('');
    if (node && node.props) return flat(node.props.children);
    return '';
  };
  return flat(input)
    .replace(/[^\w\s]/g, ' ')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function extractHeadings(markdown) {
  const lines = markdown.split('\n');
  const headings = [];
  lines.forEach((line) => {
    const match = line.match(/^(#{1,3})\s+(.+)/);
    if (match) {
      const level = match[1].length;
      const display = match[2]
        .replace(/[*_`~]/g, '')
        .replace(/^[^\w\s]+\s*/, '')
        .trim();
      const id = toHeadingId(match[2].replace(/[*_`~]/g, '').trim());
      if (id) headings.push({ level, text: display, id });
    }
  });
  return headings;
}

export function buildMarkdownComponents() {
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

    li({ children }) {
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
