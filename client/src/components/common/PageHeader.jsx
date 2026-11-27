import { Link } from 'react-router-dom';

/*
 * Green page title band with optional breadcrumb.
 * crumbs = [{ label: 'Home', to: '/' }, { label: 'Learn' }]
 */
export default function PageHeader({ title, subtitle, crumbs = [] }) {
  return (
    <header className="page-header">
      <div className="container">
        {crumbs.length > 0 && (
          <nav aria-label="Breadcrumb">
            <ol className="breadcrumb">
              {crumbs.map((crumb) => (
                <li key={crumb.label}>{crumb.to ? <Link to={crumb.to}>{crumb.label}</Link> : crumb.label}</li>
              ))}
            </ol>
          </nav>
        )}
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
    </header>
  );
}
