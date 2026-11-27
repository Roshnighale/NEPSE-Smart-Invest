import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { marketApi } from '../../api/marketApi';
import { DatasetNotice, PriceChange, SampleBadge } from './MarketBits';
import { formatAmount, formatNumber, formatPct, formatTradeDate } from '../../utils/format';

/*
 * "Daily educational market summary" for the Home page.
 * Built from the LAST DAY STORED in the dataset — clearly labelled, never "live".
 * Renders nothing if there is no price data at all.
 */
export default function MarketSummary() {
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    let cancelled = false;
    marketApi
      .getSummary()
      .then((data) => !cancelled && setSummary(data))
      .catch(() => !cancelled && setSummary({ available: false }));
    return () => {
      cancelled = true;
    };
  }, []);

  if (!summary || !summary.available) return null;

  return (
    <section className="section section--soft">
      <div className="container">
        <div className="section__header">
          <span className="section__eyebrow">Educational market summary</span>
          <h2>Market snapshot — {formatTradeDate(summary.date)}</h2>
          <p>From the most recent day stored in the platform’s historical dataset. This is not live market data.</p>
        </div>

        <div className="summary-stats">
          <div>
            <strong>{summary.companiesTraded}</strong>
            <span>Companies traded</span>
          </div>
          <div>
            <strong className="text-gain">▲ {summary.advancing}</strong>
            <span>Advancing</span>
          </div>
          <div>
            <strong className="text-loss">▼ {summary.declining}</strong>
            <span>Declining</span>
          </div>
          <div>
            <strong>{formatPct(summary.averageChangePct)}</strong>
            <span>Average change</span>
          </div>
          <div>
            <strong>{formatAmount(summary.totalTurnover)}</strong>
            <span>Total turnover</span>
          </div>
        </div>

        <div className="grid grid--3 summary-lists">
          <MoverList title="Top gainers" rows={summary.topGainers} empty="No company rose on this day." />
          <MoverList title="Top losers" rows={summary.topLosers} empty="No company fell on this day." />
          <MoverList title="Most active (by turnover)" rows={summary.mostActive} showTurnover />
        </div>

        <DatasetNotice datasets={summary.datasets} compact />
        <p className="text-center" style={{ marginTop: 'var(--sp-4)' }}>
          <Link to="/companies" className="btn btn--primary">
            Explore all companies
          </Link>
        </p>
      </div>
    </section>
  );
}

function MoverList({ title, rows, empty, showTurnover = false }) {
  return (
    <div className="card mover-list">
      <h3>{title}</h3>
      {rows.length === 0 ? (
        <p className="text-muted">{empty}</p>
      ) : (
        <ol>
          {rows.map((r) => (
            <li key={r.symbol}>
              <Link to={`/companies/${r.symbol}`}>
                <span className="mover-list__symbol">
                  {r.symbol} {r.isSample && <SampleBadge />}
                </span>
                <span className="mover-list__price">{formatNumber(r.close, 1)}</span>
                <span className="mover-list__change">
                  {showTurnover ? formatAmount(r.turnover) : <PriceChange changePct={r.changePct} showAmount={false} />}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
