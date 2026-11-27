import { Link } from 'react-router-dom';
import BrandLogo from '../common/BrandLogo';
import { learningCategories } from '../../data/learningCatalog';

// Calculated once when the app loads (keeps the component render pure).
const year = new Date().getFullYear();

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__grid">
          <div>
            <BrandLogo />
            <p>
              An integrated investor learning, market analysis and virtual trading platform for beginner and
              intermediate investors of the Nepal Stock Exchange.
            </p>
            <p>
              <strong>Educational use only.</strong> Data comes from stored historical datasets, not live NEPSE
              feeds. Virtual trading uses simulated money.
            </p>
          </div>

          <div>
            <h4>Learn</h4>
            <ul>
              {learningCategories.map((category) => (
                <li key={category.slug}>
                  <Link to={`/learn/${category.slug}`}>{category.title}</Link>
                </li>
              ))}
              <li>
                <Link to="/glossary">Financial Glossary</Link>
              </li>
            </ul>
          </div>

          <div>
            <h4>Tools</h4>
            <ul>
              <li><Link to="/companies">Company Explorer</Link></li>
              <li><Link to="/analysis/technical">Technical Analysis</Link></li>
              <li><Link to="/analysis/fundamental">Fundamental Analysis</Link></li>
              <li><Link to="/compare">Compare Companies</Link></li>
              <li><Link to="/trade">Virtual Trading</Link></li>
              <li><Link to="/calculators">Investment Calculators</Link></li>
            </ul>
          </div>

          <div>
            <h4>Platform</h4>
            <ul>
              <li><Link to="/about">About the Project</Link></li>
              <li><Link to="/disclaimer">Disclaimer &amp; Data Sources</Link></li>
              <li><Link to="/announcements">Announcements</Link></li>
              <li><Link to="/register">Create Account</Link></li>
              <li><Link to="/login">Log in</Link></li>
            </ul>
          </div>
        </div>

        <div className="footer__bottom">
          <span>© {year} NEPSE Smart Invest · BIT Final Year Project</span>
          <span>Not affiliated with Nepal Stock Exchange Ltd. Not financial advice.</span>
        </div>
      </div>
    </footer>
  );
}
