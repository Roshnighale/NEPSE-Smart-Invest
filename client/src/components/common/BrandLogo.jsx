import { Link } from 'react-router-dom';

/*
 * Original NEPSE Smart Invest logo: rising bars inside a rounded green square.
 */
export default function BrandLogo({ onClick }) {
  return (
    <Link to="/" className="brand" onClick={onClick} aria-label="NEPSE Smart Invest home">
      <svg className="brand__mark" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="#0b7a4b" />
        <rect x="7" y="17" width="4" height="8" rx="1" fill="#a8dfc0" />
        <rect x="14" y="12" width="4" height="13" rx="1" fill="#d3efdf" />
        <rect x="21" y="7" width="4" height="18" rx="1" fill="#ffffff" />
      </svg>
      <span>
        NEPSE <span className="brand__accent">Smart Invest</span>
      </span>
    </Link>
  );
}
