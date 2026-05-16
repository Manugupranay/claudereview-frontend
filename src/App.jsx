import { useState } from 'react'
import './App.css'
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080'

const DEFAULT_CODE = `public class UserController {
    public String getUser(String id) {
        String sql = "SELECT * FROM users WHERE id = " + id;
        try {
            return executeQuery(sql);
        } catch (Exception e) {
            return null;
        }
    }
    
    private String executeQuery(String sql) {
        return "user_data";
    }
}`

function App() {
  const [language, setLanguage] = useState('JAVA')
  const [code, setCode] = useState(DEFAULT_CODE)
  const [context, setContext] = useState('')
  const [isReviewing, setIsReviewing] = useState(false)
  const [review, setReview] = useState(null)
  const [error, setError] = useState(null)

  const handleReview = async () => {
    setIsReviewing(true)
    setReview(null)
    setError(null)

    try {
      const response = await fetch(`${API_URL}/api/v1/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          code,
          context: context.trim() === '' ? null : context.trim(),
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        setError({
          title: data.error?.message || `Request failed (${response.status})`,
          detail: data.error?.code
            ? `Error code: ${data.error.code}`
            : 'Unknown error from review service.',
        })
        return
      }

      setReview(data)
    } catch (err) {
      setError({
        title: 'Network error',
        detail: `Could not reach the review service. Is the backend running on port 8080? (${err.message})`,
      })
    } finally {
      setIsReviewing(false)
    }
  }

  return (
    <div className="app">
      <header className="header">
        <h1>🔍 ClaudeReview</h1>
        <p className="tagline">AI-powered code review · Java &amp; React</p>
      </header>

      <main className="main">
        {/* LEFT PANE — input */}
        <section className="pane pane-input">
          <div className="field">
            <label htmlFor="language">Language</label>
            <select
              id="language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              disabled={isReviewing}
            >
              <option value="JAVA">Java</option>
              <option value="REACT">React / JSX</option>
            </select>
          </div>

          <div className="field field-grow">
            <label htmlFor="code">Code</label>
            <textarea
              id="code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              disabled={isReviewing}
              spellCheck={false}
              placeholder="Paste your code here..."
            />
            <span className="char-count">{code.length} chars</span>
          </div>

          <div className="field">
            <label htmlFor="context">
              Context <span className="optional">(optional)</span>
            </label>
            <input
              id="context"
              type="text"
              value={context}
              onChange={(e) => setContext(e.target.value)}
              disabled={isReviewing}
              placeholder="e.g. REST controller for user lookup"
            />
          </div>

          <button
            className="review-button"
            onClick={handleReview}
            disabled={isReviewing || code.trim().length === 0}
          >
            {isReviewing ? 'Reviewing...' : 'Review Code'}
          </button>
        </section>

        {/* RIGHT PANE — output */}
        <section className="pane pane-output">
          {!review && !error && !isReviewing && (
            <div className="empty-state">
              <p>👈 Paste code and click <strong>Review Code</strong></p>
              <p className="empty-hint">Findings will appear here.</p>
            </div>
          )}

          {isReviewing && (
            <div className="loading-state">
              <div className="spinner" />
              <p>Claude is reviewing your code...</p>
              <p className="loading-hint">Usually 5–25 seconds.</p>
            </div>
          )}

          {error && (
            <div className="error-state">
              <p className="error-title">⚠️ {error.title}</p>
              <p className="error-detail">{error.detail}</p>
            </div>
          )}

{review && (
            <div className="review-results">
              <div className="review-header">
                <div className="review-summary">
                  <h2>Review summary</h2>
                  <p>{review.summary}</p>
                </div>
                <div className="review-meta">
                  <span className="meta-item">
                    <span className="meta-label">Findings</span>
                    <span className="meta-value">{review.findings.length}</span>
                  </span>
                  <span className="meta-item">
                    <span className="meta-label">Latency</span>
                    <span className="meta-value">
                      {(review.metadata.latencyMs / 1000).toFixed(1)}s
                    </span>
                  </span>
                  <span className="meta-item">
                    <span className="meta-label">Tokens</span>
                    <span className="meta-value">
                      {review.metadata.promptTokens}/{review.metadata.completionTokens}
                    </span>
                  </span>
                </div>
              </div>

              <ul className="findings-list">
                {review.findings.map((finding) => (
                  <FindingCard key={finding.id} finding={finding} />
                ))}
              </ul>

              <p className="review-model">
                Reviewed by <code>{review.model}</code> · ID:{' '}
                <code>{review.reviewId}</code>
              </p>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}

export default App
function FindingCard({ finding }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <li className={`finding finding-${finding.severity.toLowerCase()}`}>
      <button
        type="button"
        className="finding-header"
        onClick={() => setExpanded(!expanded)}
      >
        <span className={`severity-badge severity-${finding.severity.toLowerCase()}`}>
          {finding.severity}
        </span>
        <span className="finding-category">{finding.category}</span>
        {finding.lineNumber !== null && (
          <span className="finding-line">Line {finding.lineNumber}</span>
        )}
        <span className={`confidence confidence-${finding.confidence.toLowerCase()}`}>
          {finding.confidence}
        </span>
        <span className="finding-title">{finding.title}</span>
        <span className="finding-toggle">{expanded ? '−' : '+'}</span>
      </button>

      {expanded && (
        <div className="finding-body">
          <div className="finding-section">
            <h4>Description</h4>
            <p>{finding.description}</p>
          </div>
          {finding.suggestion && (
            <div className="finding-section">
              <h4>Suggestion</h4>
              <p>{finding.suggestion}</p>
            </div>
          )}
        </div>
      )}
    </li>
  )
}