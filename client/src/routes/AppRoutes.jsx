import { Route, Routes } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout';
import HomePage from '../pages/home/HomePage';
import LearnCatalogPage from '../pages/learn/LearnCatalogPage';
import LessonPlaceholderPage from '../pages/learn/LessonPlaceholderPage';
import SearchPage from '../pages/SearchPage';
import AboutPage from '../pages/AboutPage';
import DisclaimerPage from '../pages/DisclaimerPage';
import ComingSoonPage from '../pages/ComingSoonPage';
import NotFoundPage from '../pages/NotFoundPage';
import { plannedPages } from './plannedPages';

/*
 * All website routes live here.
 * Every route is wrapped in MainLayout (navbar + footer).
 */
export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        {/* Built in Phase 2 */}
        <Route path="/" element={<HomePage />} />
        <Route path="/learn" element={<LearnCatalogPage />} />
        <Route path="/learn/:categorySlug" element={<LearnCatalogPage />} />
        <Route path="/learn/:categorySlug/:lessonSlug" element={<LessonPlaceholderPage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/disclaimer" element={<DisclaimerPage />} />

        {/* Planned pages — honest "under development" screens */}
        {plannedPages.map((page) => (
          <Route key={page.path} path={page.path} element={<ComingSoonPage {...page} />} />
        ))}

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
