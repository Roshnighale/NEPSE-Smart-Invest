import { Link } from 'react-router-dom';
import { EmptyState } from '../components/common/Feedback';

export default function NotFoundPage() {
  return (
    <div className="container page">
      <EmptyState
        icon="search"
        title="Page not found (404)"
        text="The page you are looking for does not exist or may have been moved."
        action={
          <Link to="/" className="btn btn--primary">
            Go to home page
          </Link>
        }
      />
    </div>
  );
}
