import { Link } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader';
import { Disclaimer } from '../components/common/Feedback';

export default function AboutPage() {
  return (
    <>
      <PageHeader
        title="About NEPSE Smart Invest"
        subtitle="An integrated investor learning, market analysis and virtual trading platform."
        crumbs={[{ label: 'Home', to: '/' }, { label: 'About' }]}
      />
      <div className="container page prose">
        <h2>Why this project exists</h2>
        <p>
          The number of retail investors in the Nepal Stock Exchange (NEPSE) has grown quickly, but many beginners still
          make decisions based on rumours, social media and informal advice. Existing Nepali portals such as Mero Lagani
          and ShareSansar focus on market information, and broker Trading Management Systems (TMS) focus on real
          trading. International tools such as TradingView and the Investopedia simulator are not built for NEPSE.
        </p>
        <p>
          NEPSE Smart Invest brings learning, analysis and risk-free practice together in one place, designed
          specifically for Nepali investors.
        </p>

        <h2>What you can do here</h2>
        <ul>
          <li>Learn the stock market step by step, from “What is a share?” to risk management.</li>
          <li>Explore NEPSE-listed companies and their historical prices.</li>
          <li>Apply technical indicators (MA, EMA, RSI, MACD, Bollinger Bands) to historical data.</li>
          <li>Understand company fundamentals (EPS, P/E, ROE, ROA, Book Value, Dividend Yield).</li>
          <li>Practise buying and selling shares with NPR 1,00,000 of virtual money.</li>
          <li>Track your portfolio, keep a watchlist and write a trading journal.</li>
        </ul>

        <h2>Project limitations</h2>
        <ul>
          <li>No real-money trading and no integration with brokers or TMS.</li>
          <li>No real-time NEPSE data — the platform uses stored historical datasets.</li>
          <li>No AI or machine-learning price prediction.</li>
          <li>Covers the Nepal Stock Exchange only.</li>
        </ul>

        <h2>Technology</h2>
        <p>
          Built with the MERN stack — MongoDB, Express.js, React.js and Node.js — with Chart.js for charts, JWT for
          authentication and bcrypt for password hashing.
        </p>

        <p>
          This is a BIT final-year project, Department of Computer Science and Multimedia, National College of
          Management and Technical Science, Kathmandu.
        </p>

        <Disclaimer />
        <p style={{ marginTop: 'var(--sp-4)' }}>
          Read the full <Link to="/disclaimer">disclaimer and data-source policy</Link>.
        </p>
      </div>
    </>
  );
}
