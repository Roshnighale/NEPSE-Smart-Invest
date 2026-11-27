import Icon from '../common/Icon';
import { formatTradeDate, formatPct, formatNumber } from '../../utils/format';

/*
 * Small market-data components used on several pages.
 */

/** "SAMPLE" badge for fictional companies / generated data. */
export function SampleBadge() {
  return (
    <span className="badge badge--gold" title="Fictional company with generated sample data — not a real NEPSE listing">
      Sample
    </span>
  );
}

/** Coloured price change with an arrow (colour is never the only signal). */
export function PriceChange({ change, changePct, showAmount = true }) {
  if (changePct === null || changePct === undefined) return <span className="text-muted">—</span>;
  const dir = changePct > 0 ? 'up' : changePct < 0 ? 'down' : 'flat';
  const arrow = dir === 'up' ? '▲' : dir === 'down' ? '▼' : '■';
  return (
    <span className={`price-change price-change--${dir}`}>
      <span aria-hidden="true">{arrow}</span>
      {showAmount && change !== null && change !== undefined && <span>{formatNumber(Math.abs(change), 1)}</span>}
      <span>({formatPct(changePct)})</span>
    </span>
  );
}

/**
 * Honest label explaining where the data came from.
 * datasets = [{ name, source, isSample, coverageFrom, coverageTo, lastUpdated }]
 */
export function DatasetNotice({ datasets = [], compact = false }) {
  if (!datasets.length) return null;
  const anySample = datasets.some((d) => d.isSample);
  return (
    <aside className={`dataset-notice${anySample ? ' dataset-notice--sample' : ''}${compact ? ' dataset-notice--compact' : ''}`} aria-label="Data source">
      <Icon name={anySample ? 'alert' : 'info'} size={18} />
      <div>
        <strong>{anySample ? 'Sample data — not real NEPSE prices' : 'Historical educational data — not live prices'}</strong>
        <ul>
          {datasets.map((d) => (
            <li key={d.id || d.name}>
              {d.name}
              {d.coverageFrom && d.coverageTo && (
                <>
                  {' '}
                  · covers {formatTradeDate(d.coverageFrom)} – {formatTradeDate(d.coverageTo)}
                </>
              )}{' '}
              · updated {formatTradeDate(d.lastUpdated)}
              {!compact && <span className="dataset-notice__source">Source: {d.source}</span>}
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
