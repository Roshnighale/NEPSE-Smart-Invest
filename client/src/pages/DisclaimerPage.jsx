import PageHeader from '../components/common/PageHeader';
import { Disclaimer } from '../components/common/Feedback';

export default function DisclaimerPage() {
  return (
    <>
      <PageHeader
        title="Disclaimer & Data Sources"
        subtitle="Please read this before using the analysis and virtual trading features."
        crumbs={[{ label: 'Home', to: '/' }, { label: 'Disclaimer' }]}
      />
      <div className="container page prose">
        <Disclaimer />

        <h2>1. Educational purpose</h2>
        <p>
          NEPSE Smart Invest is an academic project created for learning. All lessons, indicators, ratios, calculators
          and virtual trading results are for education only and must not be treated as financial, investment, tax or
          legal advice. Always do your own research and consult a licensed professional before investing real money.
        </p>

        <h2>2. Not live market data</h2>
        <p>
          The platform does not connect to the Nepal Stock Exchange in real time. Company prices and financial figures
          come from historical datasets that were collected and stored for educational use. Every page that shows
          market data states the dataset source and the date it covers. Data may be incomplete, delayed or out of date.
        </p>

        <h2>3. Virtual trading</h2>
        <p>
          Virtual trading uses simulated money only. No real shares are bought or sold, no broker is involved, and
          virtual profits or losses have no monetary value. Trades are executed at the latest price stored in the
          educational dataset, which can differ from the real market price.
        </p>

        <h2>4. Fees and taxes</h2>
        <p>
          Brokerage commission, SEBON fee, DP charge and capital gains tax used by the calculators and the trading
          simulator are educational assumptions. Actual rates are set by the regulator and brokers and can change.
          Always confirm current rates with SEBON, CDSC or your broker.
        </p>

        <h2>5. No affiliation</h2>
        <p>
          This project is not affiliated with, endorsed by or connected to Nepal Stock Exchange Ltd., SEBON, CDS and
          Clearing Ltd., any broker, or any listed company. Company names and symbols are used only to identify them
          for educational purposes.
        </p>

        <h2>6. Your data</h2>
        <p>
          Only the information needed to run your account is collected. Passwords are stored as secure hashes and are
          never visible to anyone, including administrators.
        </p>
      </div>
    </>
  );
}
