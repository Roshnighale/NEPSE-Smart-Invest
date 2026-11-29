import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import SearchBox from '../../components/common/SearchBox';
import Icon from '../../components/common/Icon';
import { Disclaimer } from '../../components/common/Feedback';
import MarketSummary from '../../components/market/MarketSummary';
import LatestAnnouncement from '../../components/common/LatestAnnouncement';
import { learningCategories as builtInCategories, popularLessons as builtInPopular } from '../../data/learningCatalog';
import { learnApi } from '../../api/learnApi';
import { INITIAL_VIRTUAL_CAPITAL, TECHNICAL_INDICATORS, FUNDAMENTAL_RATIOS } from '../../data/siteConfig';
import { formatNPR } from '../../utils/format';

const features = [
  { icon: 'book', title: 'Structured Lessons', text: 'Step-by-step tutorials from stock market basics to risk management, written for Nepal.', to: '/learn' },
  { icon: 'building', title: 'Company Explorer', text: 'Browse NEPSE-listed companies by sector with historical prices and financial data.', to: '/companies' },
  { icon: 'chart', title: 'Technical Analysis', text: 'Apply MA, EMA, RSI, MACD and Bollinger Bands to historical price charts.', to: '/analysis/technical' },
  { icon: 'bars', title: 'Fundamental Analysis', text: 'Understand EPS, P/E, ROE, ROA, book value and dividend yield with formulas.', to: '/analysis/fundamental' },
  { icon: 'wallet', title: 'Virtual Trading', text: 'Buy and sell shares with virtual money and learn without risking a rupee.', to: '/trade' },
  { icon: 'pie', title: 'Portfolio Tracking', text: 'See holdings, average price, profit/loss and asset allocation charts.', to: '/portfolio' },
  { icon: 'eye', title: 'Watchlist & Journal', text: 'Follow companies you like and record why you traded and what you learned.', to: '/watchlist' },
  { icon: 'calculator', title: 'Investment Calculators', text: 'Estimate brokerage and fees, profit/loss, returns and how many shares you can buy.', to: '/calculators' },
];

const roadmap = [
  { title: 'Learn the basics', text: 'NEPSE, shares, IPO, Demat, Mero Share and TMS.', to: '/learn/stock-market-basics' },
  { title: 'Understand investing', text: 'Risk, return, diversification and strategy.', to: '/learn/investment-fundamentals' },
  { title: 'Analyse companies', text: 'Read charts and financial ratios.', to: '/learn/technical-analysis' },
  { title: 'Practise trading', text: 'Use virtual money on historical prices.', to: '/trade' },
  { title: 'Review and improve', text: 'Track results and keep a trading journal.', to: '/journal' },
];

const tradingSteps = [
  { icon: 'user', title: 'Create a free account', text: `You receive ${formatNPR(INITIAL_VIRTUAL_CAPITAL)} in virtual cash. It is not real money.` },
  { icon: 'search', title: 'Choose a company', text: 'Study its price history and indicators before deciding.' },
  { icon: 'swap', title: 'Place a virtual order', text: 'Enter the quantity, check the estimated fees and confirm buy or sell.' },
  { icon: 'pie', title: 'Track and learn', text: 'Watch your portfolio, profit/loss and write notes in your journal.' },
];

/*
 * The category list and lesson counts come from the API (so lessons added or
 * removed by an administrator are reflected). The built-in catalogue is only
 * shown while loading or if the API cannot be reached.
 */
function useCatalog() {
  const [live, setLive] = useState(null);
  useEffect(() => {
    learnApi
      .getCategories()
      .then((d) => setLive(d.categories))
      .catch(() => setLive(null));
  }, []);
  if (!live) {
    return { categories: builtInCategories, popular: builtInPopular, total: builtInCategories.reduce((n, c) => n + c.lessons.length, 0) };
  }
  const meta = Object.fromEntries(builtInCategories.map((c) => [c.slug, c]));
  const categories = live.map((c) => ({ ...meta[c.slug], ...c, lessons: c.lessons }));
  const livePaths = new Set(live.flatMap((c) => c.lessons.map((l) => l.path)));
  return {
    categories,
    popular: builtInPopular.filter((l) => livePaths.has(l.path)), // only lessons that still exist and are published
    total: live.reduce((n, c) => n + c.lessons.length, 0),
  };
}

export default function HomePage() {
  const { categories: learningCategories, popular: popularLessons, total: totalLessons } = useCatalog();
  return (
    <>
      <LatestAnnouncement />

      {/* ---------- Hero ---------- */}
      <section className="hero">
        <div className="container hero__inner">
          <div className="hero__text">
            <span className="hero__tag">
              <Icon name="shield" size={14} /> Free educational platform · No real money
            </span>
            <h1>
              Learn NEPSE. Analyse companies. <span>Practise trading risk-free.</span>
            </h1>
            <p className="hero__lead">
              NEPSE Smart Invest helps beginner and intermediate investors in Nepal understand the stock market, study
              historical data and practise buying and selling shares with virtual money.
            </p>
            <SearchBox size="lg" placeholder="Search topics, e.g. IPO, RSI, dividend…" />
            <div className="hero__actions">
              <Link to="/learn" className="btn btn--primary btn--lg">
                Start learning <Icon name="arrowRight" size={18} />
              </Link>
              <Link to="/trade" className="btn btn--ghost-light btn--lg">
                Try virtual trading
              </Link>
            </div>
          </div>

          <aside className="hero__path" aria-label="Learning path">
            <h2>Your learning path</h2>
            <ol>
              {learningCategories.map((category, i) => (
                <li key={category.slug}>
                  <Link to={`/learn/${category.slug}`}>
                    <span className="hero__path-num" style={{ background: category.color }}>
                      {i + 1}
                    </span>
                    <span>
                      <strong>{category.title}</strong>
                      <small>
                        {category.level} · {category.lessons.length} lessons
                      </small>
                    </span>
                    <Icon name="chevronRight" size={16} />
                  </Link>
                </li>
              ))}
            </ol>
          </aside>
        </div>
      </section>

      {/* ---------- Stats strip (real counts from the catalogue) ---------- */}
      <section className="stats-strip" aria-label="Platform at a glance">
        <div className="container stats-strip__grid">
          <div><strong>{learningCategories.length}</strong><span>Learning categories</span></div>
          <div><strong>{totalLessons}</strong><span>Lessons</span></div>
          <div><strong>{TECHNICAL_INDICATORS.length}</strong><span>Technical indicators</span></div>
          <div><strong>{FUNDAMENTAL_RATIOS.length}</strong><span>Fundamental ratios</span></div>
          <div><strong>{formatNPR(INITIAL_VIRTUAL_CAPITAL)}</strong><span>Virtual starting capital</span></div>
        </div>
      </section>

      {/* ---------- Educational market summary (stored dataset) ---------- */}
      <MarketSummary />

      {/* ---------- Learning categories ---------- */}
      <section className="section">
        <div className="container">
          <div className="section__header">
            <span className="section__eyebrow">Learn NEPSE</span>
            <h2>Learning categories</h2>
            <p>Follow the topics in order or jump straight to what you need.</p>
          </div>
          <div className="grid grid--3">
            {learningCategories.map((category) => (
              <Link
                key={category.slug}
                to={`/learn/${category.slug}`}
                className="category-card card card--hover"
                style={{ '--cat-color': category.color }}
              >
                <div className="category-card__top">
                  <span className="badge">{category.level}</span>
                  <span className="text-muted">{category.lessons.length} lessons</span>
                </div>
                <h3>{category.title}</h3>
                <p>{category.description}</p>
                <span className="category-card__link">
                  Explore topics <Icon name="arrowRight" size={16} />
                </span>
              </Link>
            ))}
            <Link to="/glossary" className="category-card category-card--glossary card card--hover">
              <div className="category-card__top">
                <span className="badge badge--gold">Reference</span>
              </div>
              <h3>Financial Glossary</h3>
              <p>Quick, simple definitions of NEPSE and investment terms — from AGM to Book Closure.</p>
              <span className="category-card__link">
                Open glossary <Icon name="arrowRight" size={16} />
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* ---------- Popular tutorials ---------- */}
      <section className="section section--green">
        <div className="container">
          <div className="section__header">
            <span className="section__eyebrow">Start here</span>
            <h2>Popular tutorials</h2>
            <p>The topics beginners usually look for first.</p>
          </div>
          <ul className="tutorial-list">
            {popularLessons.map((lesson) => (
              <li key={lesson.path}>
                <Link to={lesson.path} className="tutorial-item">
                  <Icon name="book" size={18} />
                  <span>
                    <strong>{lesson.title}</strong>
                    <small>{lesson.categoryTitle}</small>
                  </span>
                  <Icon name="chevronRight" size={16} />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------- Beginner roadmap ---------- */}
      <section className="section">
        <div className="container">
          <div className="section__header">
            <span className="section__eyebrow">Beginner roadmap</span>
            <h2>From zero to confident investor</h2>
            <p>A simple five-step path through the platform.</p>
          </div>
          <ol className="roadmap">
            {roadmap.map((step, i) => (
              <li key={step.title}>
                <Link to={step.to} className="roadmap__step">
                  <span className="roadmap__num">{i + 1}</span>
                  <strong>{step.title}</strong>
                  <span>{step.text}</span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- Features ---------- */}
      <section className="section section--soft">
        <div className="container">
          <div className="section__header">
            <span className="section__eyebrow">Platform features</span>
            <h2>Everything a beginner needs in one place</h2>
            <p>Learning, analysis and practice — built around the Nepal Stock Exchange.</p>
          </div>
          <div className="grid grid--4">
            {features.map((feature) => (
              <Link key={feature.title} to={feature.to} className="feature-card card card--hover">
                <span className="icon-circle">
                  <Icon name={feature.icon} size={22} />
                </span>
                <h3>{feature.title}</h3>
                <p>{feature.text}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- How virtual trading works ---------- */}
      <section className="section section--dark">
        <div className="container">
          <div className="section__header">
            <span className="section__eyebrow section__eyebrow--light">Virtual trading</span>
            <h2>How virtual trading works</h2>
            <p>Practise real decisions with simulated money — mistakes cost nothing.</p>
          </div>
          <ol className="steps">
            {tradingSteps.map((step, i) => (
              <li key={step.title} className="steps__item">
                <span className="steps__icon">
                  <Icon name={step.icon} size={22} />
                </span>
                <span className="steps__num">Step {i + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
          <div className="example-box">
            <strong>Example:</strong> buying 10 shares at NPR 500 costs NPR 5,000 plus estimated brokerage and SEBON
            fees. The simulator checks you have enough virtual cash before the order is accepted, and it never lets you
            sell more shares than you own.
          </div>
        </div>
      </section>

      {/* ---------- Call to action ---------- */}
      <section className="cta">
        <div className="container cta__inner">
          <div>
            <h2>Ready to start your investing journey?</h2>
            <p>Create a free account to track your learning progress and get {formatNPR(INITIAL_VIRTUAL_CAPITAL)} in virtual cash.</p>
          </div>
          <div className="button-row">
            <Link to="/register" className="btn btn--white btn--lg">
              Create free account
            </Link>
            <Link to="/learn" className="btn btn--ghost-light btn--lg">
              Browse lessons
            </Link>
          </div>
        </div>
      </section>

      {/* ---------- Disclaimer ---------- */}
      <section className="section section--tight">
        <div className="container">
          <Disclaimer />
        </div>
      </section>
    </>
  );
}
