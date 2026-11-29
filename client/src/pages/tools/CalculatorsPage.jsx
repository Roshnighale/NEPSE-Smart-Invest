import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import PageHeader from '../../components/common/PageHeader';
import Icon from '../../components/common/Icon';
import { Alert, Disclaimer } from '../../components/common/Feedback';
import api, { getErrorMessage, getFieldErrors } from '../../api/axios';
import { tradingApi } from '../../api/tradingApi';
import { formatNPR, formatNumber } from '../../utils/format';

/*
 * /calculators?tab=fees|profit|return|amount
 * Four educational calculators. Fee-based results come from the server, which
 * uses exactly the same fee rules as the virtual trading simulator.
 */
const TABS = [
  { id: 'fees', label: 'Fee estimator', icon: 'calculator' },
  { id: 'profit', label: 'Profit & loss', icon: 'bars' },
  { id: 'return', label: 'Percentage return', icon: 'chart' },
  { id: 'amount', label: 'Investment amount', icon: 'wallet' },
];
const npr2 = (v) => formatNPR(v, { decimals: 2 });

export default function CalculatorsPage() {
  const [params, setParams] = useSearchParams();
  const tab = TABS.some((t) => t.id === params.get('tab')) ? params.get('tab') : 'fees';
  const [feeInfo, setFeeInfo] = useState(null);

  useEffect(() => {
    tradingApi.fees().then(setFeeInfo).catch(() => {});
  }, []);

  return (
    <>
      <PageHeader
        title="Investment Calculators"
        subtitle="Estimate trading costs, profit or loss, returns and how many shares you can buy — using the same fee rules as the virtual trading simulator."
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Calculators' }]}
      />
      <div className="container page">
        <div className="calc-tabs" role="tablist" aria-label="Calculators">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls={`panel-${t.id}`}
              className={tab === t.id ? 'active' : ''}
              onClick={() => setParams({ tab: t.id }, { replace: true })}
            >
              <Icon name={t.icon} size={16} /> {t.label}
            </button>
          ))}
        </div>

        <div className="calc-layout">
          <section className="card calc-panel" role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
            {tab === 'fees' && <FeeCalculator key="fees" />}
            {tab === 'profit' && <ProfitCalculator key="profit" />}
            {tab === 'return' && <ReturnCalculator key="return" />}
            {tab === 'amount' && <AmountCalculator key="amount" />}
          </section>

          <aside className="card calc-assumptions">
            <h2 className="card__title">Assumptions used</h2>
            {feeInfo ? (
              <ul>
                <li>
                  Broker commission:{' '}
                  {feeInfo.fees.brokerageSlabs.map((s) => `${(s.rate * 100).toFixed(2)}% ${s.upTo ? `up to NPR ${formatNumber(s.upTo)}` : 'above'}`).join('; ')} (minimum NPR {feeInfo.fees.minBrokerage}), one rate for the whole amount
                </li>
                <li>SEBON fee: {(feeInfo.fees.sebonRate * 100).toFixed(3)}% on buy and sell</li>
                <li>DP charge: NPR {feeInfo.fees.dpCharge} per company per sell</li>
                <li>
                  Capital-gains tax (individuals): {feeInfo.fees.cgtShortTermRate * 100}% if held {feeInfo.fees.longTermDays} days or less, {feeInfo.fees.cgtLongTermRate * 100}% if longer — on profit only
                </li>
              </ul>
            ) : (
              <p className="text-muted">Loading fee assumptions…</p>
            )}
            <Alert type="warning">
              <p>{feeInfo?.note || 'Educational assumptions — confirm current rates with SEBON and your broker.'}</p>
            </Alert>
            <Link to="/learn/stock-market-basics/how-to-buy-and-sell-shares">See a fully worked example →</Link>
          </aside>
        </div>
        <Disclaimer compact />
      </div>
    </>
  );
}

/* ---------- Shared bits ---------- */
function NumberField({ label, name, value, onChange, error, hint, step = 'any', min = 0 }) {
  return (
    <div className="form-group">
      <label className="form-label" htmlFor={`calc-${name}`}>
        {label}
      </label>
      <input id={`calc-${name}`} name={name} className={`input${error ? ' input--error' : ''}`} type="number" inputMode="decimal" min={min} step={step} value={value} onChange={onChange} />
      {hint && !error && <p className="form-hint">{hint}</p>}
      {error && <p className="form-error">{error}</p>}
    </div>
  );
}

/** Calls a calculator endpoint and tracks loading/errors. */
function useCalculator(path) {
  const [state, setState] = useState({ status: 'idle', result: null, error: '', fields: {} });
  async function run(body) {
    setState((s) => ({ ...s, status: 'loading', error: '', fields: {} }));
    try {
      const { data } = await api.post(`/calculators/${path}`, body);
      setState({ status: 'ready', result: data.result, error: '', fields: {} });
    } catch (err) {
      setState({ status: 'error', result: null, error: getErrorMessage(err), fields: getFieldErrors(err) });
    }
  }
  return [state, run];
}

function Rows({ rows }) {
  return (
    <div className="breakdown">
      <table>
        <tbody>
          {rows.filter(Boolean).map(([label, value, cls]) => (
            <tr key={label} className={cls}>
              <th scope="row">{label}</th>
              <td>{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------- 1. Fee estimator ---------- */
function FeeCalculator() {
  const [form, setForm] = useState({ side: 'BUY', quantity: '100', price: '500', buyCostTotal: '', holdingDays: '0' });
  const [state, run] = useCalculator('fees');
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  function submit(e) {
    e.preventDefault();
    run({
      side: form.side,
      quantity: Number(form.quantity),
      price: Number(form.price),
      ...(form.side === 'SELL' && form.buyCostTotal !== '' && { buyCostTotal: Number(form.buyCostTotal) }),
      ...(form.side === 'SELL' && { holdingDays: Number(form.holdingDays) }),
    });
  }
  const r = state.result;

  return (
    <>
      <h2 className="card__title">Brokerage and transaction cost estimator</h2>
      <p className="text-muted">See every fee on a buy or sell before you trade.</p>
      <form onSubmit={submit} noValidate>
        <div className="side-toggle" role="group" aria-label="Side">
          {['BUY', 'SELL'].map((s) => (
            <button key={s} type="button" className={`side-toggle__${s.toLowerCase()}${form.side === s ? ' active' : ''}`} aria-pressed={form.side === s} onClick={() => setForm({ ...form, side: s })}>
              {s === 'BUY' ? 'Buying' : 'Selling'}
            </button>
          ))}
        </div>
        <div className="calc-grid">
          <NumberField label="Number of shares" name="quantity" value={form.quantity} onChange={change} step={1} min={1} error={state.fields.quantity} />
          <NumberField label="Price per share (NPR)" name="price" value={form.price} onChange={change} error={state.fields.price} />
          {form.side === 'SELL' && (
            <>
              <NumberField label="What you paid in total (NPR, optional)" name="buyCostTotal" value={form.buyCostTotal} onChange={change} hint="Needed to estimate capital-gains tax." error={state.fields.buyCostTotal} />
              <NumberField label="Days held" name="holdingDays" value={form.holdingDays} onChange={change} step={1} error={state.fields.holdingDays} />
            </>
          )}
        </div>
        <button type="submit" className="btn btn--primary" disabled={state.status === 'loading'}>
          Calculate
        </button>
      </form>
      {state.status === 'error' && <Alert type="error">{state.error}</Alert>}
      {r && (
        <Rows
          rows={[
            ['Share amount', npr2(r.amount)],
            [`Broker commission (${(r.brokerageRate * 100).toFixed(2)}%)`, npr2(r.brokerage)],
            ['SEBON fee', npr2(r.sebon)],
            form.side === 'SELL' && ['DP charge', npr2(r.dp)],
            form.side === 'SELL' && [`Capital-gains tax (${(r.cgtRate * 100).toFixed(1)}%)`, npr2(r.cgt)],
            ['Total fees' + (form.side === 'SELL' ? ' and tax' : ''), npr2(r.totalFees)],
            [form.side === 'BUY' ? 'Total you pay' : 'Total you receive', npr2(r.total), 'breakdown__total'],
          ]}
        />
      )}
    </>
  );
}

/* ---------- 2. Profit and loss ---------- */
function ProfitCalculator() {
  const [form, setForm] = useState({ quantity: '100', buyPrice: '400', sellPrice: '460', holdingDays: '240' });
  const [state, run] = useCalculator('profit-loss');
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const r = state.result;

  return (
    <>
      <h2 className="card__title">Profit and loss calculator</h2>
      <p className="text-muted">Your real profit after commission, SEBON fee, DP charge and capital-gains tax. Pre-filled with the lesson example.</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run({ quantity: Number(form.quantity), buyPrice: Number(form.buyPrice), sellPrice: Number(form.sellPrice), holdingDays: Number(form.holdingDays) });
        }}
        noValidate
      >
        <div className="calc-grid">
          <NumberField label="Number of shares" name="quantity" value={form.quantity} onChange={change} step={1} min={1} error={state.fields.quantity} />
          <NumberField label="Buy price (NPR)" name="buyPrice" value={form.buyPrice} onChange={change} error={state.fields.buyPrice} />
          <NumberField label="Sell price (NPR)" name="sellPrice" value={form.sellPrice} onChange={change} error={state.fields.sellPrice} />
          <NumberField label="Days held" name="holdingDays" value={form.holdingDays} onChange={change} step={1} hint="More than 365 days = lower tax rate." error={state.fields.holdingDays} />
        </div>
        <button type="submit" className="btn btn--primary" disabled={state.status === 'loading'}>
          Calculate
        </button>
      </form>
      {state.status === 'error' && <Alert type="error">{state.error}</Alert>}
      {r && (
        <>
          <Rows
            rows={[
              ['Total cost to buy (incl. fees)', npr2(r.buy.total)],
              ['Amount received from selling (after fees and tax)', npr2(r.sell.total)],
              ['Price difference × shares', npr2(r.grossChange)],
              ['All fees and tax', `− ${npr2(r.totalCosts)}`],
              [r.netProfit >= 0 ? 'Net profit' : 'Net loss', `${r.netProfit >= 0 ? '' : '− '}${npr2(Math.abs(r.netProfit))}`, `breakdown__total ${r.netProfit >= 0 ? 'text-gain' : 'text-loss'}`],
              ['Return on money invested', `${r.returnPct.toFixed(2)}%`],
            ]}
          />
          <Alert type="info">
            <p>
              <strong>Break-even sell price: NPR {formatNumber(r.breakEvenPrice, 1)}</strong> — the lowest price at which you get your money back after all costs.
            </p>
          </Alert>
        </>
      )}
    </>
  );
}

/* ---------- 3. Percentage return (pure arithmetic, no fees) ---------- */
function ReturnCalculator() {
  const [form, setForm] = useState({ start: '500', end: '560', income: '20', years: '1', inflation: '' });
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const start = Number(form.start);
  const end = Number(form.end);
  const income = Number(form.income || 0);
  const years = Number(form.years || 0);
  const inflation = form.inflation === '' ? null : Number(form.inflation);
  const valid = start > 0 && end >= 0 && income >= 0 && years >= 0;

  const total = valid ? ((end - start + income) / start) * 100 : null;
  const annual = valid && years > 0 && end + income > 0 ? ((((end + income) / start) ** (1 / years)) - 1) * 100 : null;
  const real = annual !== null && inflation !== null ? ((1 + annual / 100) / (1 + inflation / 100) - 1) * 100 : null;

  return (
    <>
      <h2 className="card__title">Percentage return calculator</h2>
      <p className="text-muted">Total and yearly (annualised) return, optionally after inflation. Works for one share or a whole investment.</p>
      <div className="calc-grid">
        <NumberField label="Starting value (NPR)" name="start" value={form.start} onChange={change} error={!(start > 0) ? 'Must be more than 0' : ''} />
        <NumberField label="Ending value (NPR)" name="end" value={form.end} onChange={change} />
        <NumberField label="Dividends / income received (NPR)" name="income" value={form.income} onChange={change} />
        <NumberField label="Years held (optional)" name="years" value={form.years} onChange={change} hint="Needed for the yearly return." />
        <NumberField label="Inflation per year % (optional)" name="inflation" value={form.inflation} onChange={change} hint="Shows your real return." />
      </div>
      {valid && (
        <Rows
          rows={[
            ['Total return', `${total.toFixed(2)}%`, `breakdown__total ${total >= 0 ? 'text-gain' : 'text-loss'}`],
            annual !== null && ['Annualised (compound yearly) return', `${annual.toFixed(2)}% per year`],
            real !== null && ['Real return after inflation', `${real.toFixed(2)}% per year`],
          ]}
        />
      )}
      <code className="fa-card__formula">
        {'Total return = (End − Start + Income) ÷ Start × 100\nAnnualised = ((End + Income) ÷ Start)^(1 ÷ years) − 1\nReal ≈ (1 + annual) ÷ (1 + inflation) − 1'}
      </code>
      <p className="chart-help">This calculator does not include trading fees — use “Profit & loss” for that.</p>
    </>
  );
}

/* ---------- 4. Investment amount ---------- */
function AmountCalculator() {
  const [form, setForm] = useState({ amount: '100000', price: '500' });
  const [state, run] = useCalculator('affordable');
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const r = state.result;

  return (
    <>
      <h2 className="card__title">Investment amount calculator</h2>
      <p className="text-muted">How many shares can you buy with your money once fees are included?</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run({ amount: Number(form.amount), price: Number(form.price) });
        }}
        noValidate
      >
        <div className="calc-grid">
          <NumberField label="Money available (NPR)" name="amount" value={form.amount} onChange={change} error={state.fields.amount} />
          <NumberField label="Share price (NPR)" name="price" value={form.price} onChange={change} error={state.fields.price} />
        </div>
        <button type="submit" className="btn btn--primary" disabled={state.status === 'loading'}>
          Calculate
        </button>
      </form>
      {state.status === 'error' && <Alert type="error">{state.error}</Alert>}
      {r && r.quantity === 0 && <Alert type="warning">This amount is not enough to buy even one share including fees.</Alert>}
      {r && r.quantity > 0 && (
        <Rows
          rows={[
            ['Shares you can buy', formatNumber(r.quantity), 'breakdown__total'],
            ['Share amount', npr2(r.cost.amount)],
            ['Commission + SEBON fee', npr2(r.cost.totalFees)],
            ['Total cost', npr2(r.cost.total)],
            ['Money left over', npr2(r.leftover)],
          ]}
        />
      )}
    </>
  );
}
