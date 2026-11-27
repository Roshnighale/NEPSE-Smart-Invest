import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import BrandLogo from '../common/BrandLogo';
import SearchBox from '../common/SearchBox';
import Icon from '../common/Icon';

const analysisLinks = [
  { to: '/analysis/technical', label: 'Technical Analysis', hint: 'MA, EMA, RSI, MACD, Bollinger Bands' },
  { to: '/analysis/fundamental', label: 'Fundamental Analysis', hint: 'EPS, P/E, ROE, ROA, BVPS, Dividend Yield' },
  { to: '/compare', label: 'Compare Companies', hint: 'Side-by-side comparison' },
];

const navClass = ({ isActive }) => `nav-link${isActive ? ' active' : ''}`;

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false); // mobile menu
  const [analysisOpen, setAnalysisOpen] = useState(false); // dropdown
  const dropdownRef = useRef(null);
  const location = useLocation();

  function closeMenus() {
    setMenuOpen(false);
    setAnalysisOpen(false);
  }

  // Close menus when any link inside the menu panel is clicked.
  function handlePanelClick(event) {
    if (event.target.closest('a')) closeMenus();
  }

  // Close the dropdown when clicking outside it or pressing Escape.
  useEffect(() => {
    function handleClick(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) setAnalysisOpen(false);
    }
    function handleKey(event) {
      if (event.key === 'Escape') closeMenus();
    }
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  const analysisActive = ['/analysis', '/compare'].some((p) => location.pathname.startsWith(p));

  return (
    <header className="navbar">
      <div className="container navbar__inner">
        <BrandLogo />

        <button
          type="button"
          className="nav-toggle"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="main-nav"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <Icon name={menuOpen ? 'close' : 'menu'} size={24} />
        </button>

        <div id="main-nav" className={`nav-panel${menuOpen ? ' open' : ''}`} onClick={handlePanelClick}>
          <nav aria-label="Main">
            <ul className="nav-links">
              <li>
                <NavLink to="/learn" className={navClass}>
                  Learn
                </NavLink>
              </li>
              <li>
                <NavLink to="/companies" className={navClass}>
                  Companies
                </NavLink>
              </li>
              <li className="nav-dropdown" ref={dropdownRef}>
                <button
                  type="button"
                  className={`nav-link nav-dropdown__toggle${analysisActive ? ' active' : ''}`}
                  aria-expanded={analysisOpen}
                  aria-haspopup="true"
                  onClick={() => setAnalysisOpen((open) => !open)}
                >
                  Analysis <Icon name="chevronDown" size={14} />
                </button>
                {analysisOpen && (
                  <ul className="nav-dropdown__menu">
                    {analysisLinks.map((link) => (
                      <li key={link.to}>
                        <Link to={link.to}>
                          {link.label}
                          <small>{link.hint}</small>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
              <li>
                <NavLink to="/trade" className={navClass}>
                  Virtual Trading
                </NavLink>
              </li>
              <li>
                <NavLink to="/calculators" className={navClass}>
                  Calculators
                </NavLink>
              </li>
              <li>
                <NavLink to="/glossary" className={navClass}>
                  Glossary
                </NavLink>
              </li>
            </ul>
          </nav>

          <div className="nav-search">
            <SearchBox placeholder="Search lessons & topics…" onSearch={closeMenus} />
          </div>

          <div className="nav-actions">
            <Link to="/login" className="btn btn--outline btn--sm">
              Log in
            </Link>
            <Link to="/register" className="btn btn--primary btn--sm">
              Sign up free
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
