import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { api, type CompareRequest } from './api';
import { RateChart } from './components/RateChart';

const CATEGORIES = [
  { id: 'mortgages', label: 'Mortgages' },
  { id: 'savings', label: 'Savings' },
  { id: 'exchange', label: 'FX Rates' },
] as const;

type Category = (typeof CATEGORIES)[number]['id'];

export default function App() {
  const [category, setCategory] = useState<Category>('mortgages');
  const [amount, setAmount] = useState('200000');
  const [ltv, setLtv] = useState('75');
  const [termYears, setTermYears] = useState('5');
  const [preference, setPreference] = useState(
    'Looking to remortgage, prefer payment certainty',
  );
  const [question, setQuestion] = useState(
    'Should I go for a fixed or variable rate mortgage right now?',
  );
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [model, setModel] = useState<string | null>(null);

  const productsQuery = useQuery({
    queryKey: ['products', category],
    queryFn: () => api.getProducts(category),
  });

  const compareMutation = useMutation({
    mutationFn: (body: CompareRequest) => api.compare(body),
    onSuccess: (res) => {
      setAnalysis(res.analysis);
      setModel(res.model ?? null);
    },
  });

  const recommendMutation = useMutation({
    mutationFn: () => api.getRecommendations(question, category),
    onSuccess: (res) => {
      setAnalysis(res.recommendation);
      setModel(res.model ?? null);
    },
  });

  const products = productsQuery.data;
  const analysisLoading = compareMutation.isPending || recommendMutation.isPending;
  const error =
    productsQuery.error?.message ??
    compareMutation.error?.message ??
    recommendMutation.error?.message ??
    null;

  const handleCompare = () => {
    compareMutation.mutate({
      category,
      amount: Number(amount) || undefined,
      ltv: Number(ltv) || undefined,
      termYears: Number(termYears) || undefined,
      preference,
    });
  };

  const sourceBadge =
    products?.source === 'fallback' ? (
      <span className="badge fallback">Fallback data</span>
    ) : (
      <span className="badge live">Live</span>
    );

  return (
    <div className="app">
      <header className="header">
        <h1>UK Finance Compare</h1>
        <p>
          NestJS API + React dashboard. Live Bank of England rates, FX data, and
          Gemini-powered insights.
        </p>
      </header>

      <nav className="tabs">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`tab ${category === c.id ? 'active' : ''}`}
            onClick={() => setCategory(c.id)}
          >
            {c.label}
          </button>
        ))}
      </nav>

      <div className="grid">
        <main>
          <section className="card">
            <h2>
              Current rates
              {products && sourceBadge}
            </h2>
            {productsQuery.isLoading && <p className="loading">Loading market data…</p>}
            {error && !productsQuery.isLoading && <p className="error">{error}</p>}
            {!productsQuery.isLoading && products && (
              <>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Rate</th>
                        <th>As of</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.products.map((p) => (
                        <tr key={p.id}>
                          <td>{p.name}</td>
                          <td>
                            <span className="rate">
                              {p.rate.toFixed(2)}
                              {p.unit === '%' ? '%' : ` ${p.unit}`}
                            </span>
                          </td>
                          <td>{p.date || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {products.warning && (
                  <p className="source-note">⚠ {products.warning}</p>
                )}
                <p className="source-note">
                  Source: {products.source} · Updated {products.fetchedAt}
                </p>
              </>
            )}
          </section>

          {products?.history && Object.keys(products.history).length > 0 && (
            <section className="card" style={{ marginTop: '1.5rem' }}>
              <h2>Rate trends</h2>
              <RateChart history={products.history} />
            </section>
          )}

          <section className="card insights" style={{ marginTop: '1.5rem' }}>
            <h2>
              AI insights
              {model && <span className="badge">{model}</span>}
            </h2>
            {analysisLoading && <p className="loading">Generating analysis…</p>}
            {!analysisLoading && analysis && (
              <div className="markdown">
                <ReactMarkdown>{analysis}</ReactMarkdown>
              </div>
            )}
            {!analysisLoading && !analysis && (
              <p className="loading">
                Use the form to compare products or get a recommendation.
              </p>
            )}
          </section>
        </main>

        <aside className="card">
          <h2>Your criteria</h2>
          <div className="form-grid">
            <div>
              <label htmlFor="question">Ask AI</label>
              <textarea
                id="question"
                rows={3}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
              />
            </div>
            {category !== 'exchange' && (
              <>
                <div className="form-row">
                  <div>
                    <label htmlFor="amount">Amount (£)</label>
                    <input
                      id="amount"
                      type="number"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="ltv">LTV (%)</label>
                    <input
                      id="ltv"
                      type="number"
                      value={ltv}
                      onChange={(e) => setLtv(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="term">Term (years)</label>
                  <input
                    id="term"
                    type="number"
                    value={termYears}
                    onChange={(e) => setTermYears(e.target.value)}
                  />
                </div>
              </>
            )}
            <div>
              <label htmlFor="pref">Notes / preferences</label>
              <textarea
                id="pref"
                rows={2}
                value={preference}
                onChange={(e) => setPreference(e.target.value)}
              />
            </div>
            <button
              type="button"
              className="btn-primary"
              disabled={analysisLoading}
              onClick={handleCompare}
            >
              Compare with AI
            </button>
            <button
              type="button"
              className="btn-secondary"
              disabled={analysisLoading}
              onClick={() => recommendMutation.mutate()}
            >
              Get recommendation
            </button>
          </div>
        </aside>
      </div>

      <p className="source-note" style={{ marginTop: '2rem' }}>
        Educational tool only — not financial advice. Rates from Bank of England &
        exchangerate.host.
      </p>
    </div>
  );
}
