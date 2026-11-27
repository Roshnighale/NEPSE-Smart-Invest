import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Loader } from '../common/Feedback';
import Navbar from './Navbar';
import TopicBar from './TopicBar';
import Footer from './Footer';

/*
 * Wraps every page: Navbar + Topic bar on top, Footer at the bottom.
 * <Outlet /> is where React Router renders the current page.
 */
export default function MainLayout() {
  const { pathname } = useLocation();

  // Scroll to the top whenever the user moves to a new page.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="app-shell">
      <a href="#main-content" className="sr-only">
        Skip to content
      </a>
      <Navbar />
      <TopicBar />
      <main id="main-content" className="app-main">
        {/* Shows a loader while a lazily-loaded page (e.g. a chart page) downloads */}
        <Suspense fallback={<Loader text="Loading page…" />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
