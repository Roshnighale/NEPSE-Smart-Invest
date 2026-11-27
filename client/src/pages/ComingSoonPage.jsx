import { Link } from 'react-router-dom';
import PageHeader from '../components/common/PageHeader';
import Icon from '../components/common/Icon';
import { Alert } from '../components/common/Feedback';

/*
 * Honest placeholder for a page that is planned but not yet built.
 * It clearly says which development phase will deliver it.
 */
export default function ComingSoonPage({ title, phase, summary, features = [] }) {
  return (
    <>
      <PageHeader title={title} subtitle={summary} crumbs={[{ label: 'Home', to: '/' }, { label: title }]} />
      <div className="container page">
        <div className="coming-soon">
          <Alert type="info" title={`Under development — planned for Phase ${phase}`}>
            <p>This page is part of the project plan but has not been built yet. Nothing on this page is functional.</p>
          </Alert>

          <h2 style={{ marginTop: 'var(--sp-6)' }}>What this page will include</h2>
          <ul className="coming-soon__list">
            {features.map((feature) => (
              <li key={feature}>
                <Icon name="check" size={18} />
                <span>{feature}</span>
              </li>
            ))}
          </ul>

          <div className="button-row">
            <Link to="/learn" className="btn btn--primary">
              Browse learning topics
            </Link>
            <Link to="/" className="btn btn--outline">
              Back to home
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
