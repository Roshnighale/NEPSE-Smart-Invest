import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import Icon from '../../components/common/Icon';
import { Alert, EmptyState, Loader } from '../../components/common/Feedback';
import { DatasetNotice, PriceChange, SampleBadge } from '../../components/market/MarketBits';
import { marketApi } from '../../api/marketApi';
import { getErrorMessage } from '../../api/axios';
import { formatNumber, formatTradeDate } from '../../utils/format';

/*
 * /companies — NEPSE Company Explorer.
 * Search by name or symbol, filter by sector, sort the table, open a profile.
 * Filters live in the URL (?q=&sector=) so a filtered list can be shared.
 */
const SORTS = {
  symbol: (a, b) => a.symbol.localeCompare(b.symbol),
  price: (a, b) => (b.quote?.close ?? -1) - (a.quote?.close ?? -1),
  change: (a, b) => (b.quote?.changePct ?? -Infinity) - (a.quote?.changePct ?? -Infinity),
  volume: (a, b) => (b.quote?.volume ?? -1) - (a.quote?.volume ?? -1),
};

export default function CompaniesPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const q = params.get('q') || '';
  const sector = params.get('sector') || '';
  const [input, setInput] = useState(q);
  const [sort, setSort] = useState('symbol');
  const [onlyWithPrices, setOnlyWithPrices] = useState(false);
  const [sectors, setSectors] = useState([]);
  const [state, setState] = useState({ status: 'loading', companies: [], datasets: [], error: '' });

  useEffect(() => {
    marketApi.listSectors().then(setSectors).catch(() => {});
  }, []);

  // Debounced search box -> URL
  useEffect(() => {
    const timer = setTimeout(() => {
      if (input.trim() === q) return;
      const next = new URLSearchParams(params);
      if (input.trim()) next.set('q', input.trim());
      else next.delete('q');
      setParams(next, { replace: true });
    }, 300);
    return () => clearTimeout(timer);
  }, [input, q, params, setParams]);

  useEffect(() => {
    let cancelled = false;
    marketApi
      .listCompanies({ ...(q && { q }), ...(sector && { sector }) })
      .then((data) => !cancelled && setState({ status: 'ready', companies: data.companies, datasets: data.datasets, error: '' }))
      .catch((err) => !cancelled && setState((s) => ({ ...s, status: 'error', error: getErrorMessage(err) })));
    return () => {
      cancelled = true;
    };
  }, [q, sector]);

  function chooseSector(value) {
    const next = new URLSearchParams(params);
    if (value) next.set('sector', value);
    else next.delete('sector');
    setParams(next, { replace: true });
  }

  const rows = useMemo(() => {
    const list = onlyWithPrices ? state.companies.filter((c) => c.hasPrices) : state.companies;
    return [...list].sort(SORTS[sort]);
  }, [state.companies, sort, onlyWithPrices]);

  const lastDate = state.companies.find((c) => c.quote)?.quote.date;

  return (
    <>
      <PageHeader
        title="NEPSE Company Explorer"
        subtitle="Browse companies by sector, check their latest stored prices and open a profile for charts, history and financial information."
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Companies' }]}
      />
      <div className="container page">
        <DatasetNotice datasets={state.datasets} compact />

        <div className="explorer-tools">
          <div className="search-box">
            <label htmlFor="company-search" className="sr-only">
              Search companies
            </label>
            <Icon name="search" size={16} className="search-box__icon" />
            <input
              id="company-search"
              type="search"
              className="input"
              placeholder="Search by name or symbol, e.g. HHL or Himal"
              value={input}
              maxLength={50}
              onChange={(e) => setInput(e.target.value)}
            />
          </div>
          <label className="select-field">
            <span className="sr-only">Sector</span>
            <select className="input" value={sector} onChange={(e) => chooseSector(e.target.value)}>
              <option value="">All sectors</option>
              {sectors.map((s) => (
                <option key={s.name} value={s.name}>
                  {s.name} ({s.count})
                </option>
              ))}
            </select>
          </label>
          <label className="select-field">
            <span className="sr-only">Sort by</span>
            <select className="input" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="symbol">Sort: Symbol A–Z</option>
              <option value="change">Sort: Biggest gain</option>
              <option value="price">Sort: Highest price</option>
              <option value="volume">Sort: Highest volume</option>
            </select>
          </label>
          <label className="checkbox">
            <input type="checkbox" checked={onlyWithPrices} onChange={(e) => setOnlyWithPrices(e.target.checked)} />
            <span>Only companies with price data</span>
          </label>
        </div>

        {state.status === 'loading' && <Loader text="Loading companies…" />}
        {state.status === 'error' && (
          <Alert type="error" title="Could not load companies">
            <p>{state.error}</p>
          </Alert>
        )}

        {state.status === 'ready' && rows.length === 0 && (
          <EmptyState
            icon="building"
            title="No companies found"
            text="Try a different name or symbol, or choose “All sectors”."
            action={
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => {
                  setInput('');
                  setOnlyWithPrices(false);
                  setParams({}, { replace: true });
                }}
              >
                Clear filters
              </button>
            }
          />
        )}

        {state.status === 'ready' && rows.length > 0 && (
          <>
            <p className="text-muted table-caption">
              {rows.length} compan{rows.length === 1 ? 'y' : 'ies'}
              {lastDate && ` · prices as of ${formatTradeDate(lastDate)} (last day in the dataset)`}
            </p>
            <div className="data-table">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Symbol</th>
                    <th scope="col">Company</th>
                    <th scope="col">Sector</th>
                    <th scope="col" className="num">
                      Last price (NPR)
                    </th>
                    <th scope="col" className="num">
                      Change
                    </th>
                    <th scope="col" className="num">
                      Volume
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((c) => (
                    <tr
                      key={c.symbol}
                      className="is-clickable"
                      onClick={() => navigate(`/companies/${c.symbol}`)}
                    >
                      <td>
                        <Link to={`/companies/${c.symbol}`} className="symbol-link" onClick={(e) => e.stopPropagation()}>
                          {c.symbol}
                        </Link>
                      </td>
                      <td>
                        {c.name} {c.isSample && <SampleBadge />}
                      </td>
                      <td className="text-muted">{c.sector}</td>
                      {c.quote ? (
                        <>
                          <td className="num">{formatNumber(c.quote.close, 1)}</td>
                          <td className="num">
                            <PriceChange change={c.quote.change} changePct={c.quote.changePct} showAmount={false} />
                          </td>
                          <td className="num">{formatNumber(c.quote.volume)}</td>
                        </>
                      ) : (
                        <td colSpan={3} className="num text-muted">
                          No price data imported yet
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="explorer-footer">
              <Link to="/compare" className="btn btn--outline">
                <Icon name="swap" size={16} /> Compare companies
              </Link>
              <Link to="/learn/stock-market-basics/introduction-to-nepse" className="btn btn--outline">
                <Icon name="book" size={16} /> Learn about NEPSE sectors
              </Link>
            </div>
          </>
        )}
      </div>
    </>
  );
}
