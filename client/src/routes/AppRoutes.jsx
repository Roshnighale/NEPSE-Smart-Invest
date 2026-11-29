import { lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import MainLayout from '../components/layout/MainLayout';
import ProtectedRoute, { GuestOnlyRoute } from './ProtectedRoute';
import HomePage from '../pages/home/HomePage';
import LearnCatalogPage from '../pages/learn/LearnCatalogPage';
import LessonPage from '../pages/learn/LessonPage';
import GlossaryPage from '../pages/GlossaryPage';
import CompaniesPage from '../pages/companies/CompaniesPage';
import SearchPage from '../pages/SearchPage';
import AboutPage from '../pages/AboutPage';
import DisclaimerPage from '../pages/DisclaimerPage';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage';
import ResetPasswordPage from '../pages/auth/ResetPasswordPage';
import ProfilePage from '../pages/account/ProfilePage';
import DashboardPage from '../pages/dashboard/DashboardPage';
import TradePage from '../pages/trading/TradePage';
import TransactionsPage from '../pages/trading/TransactionsPage';
import WatchlistPage from '../pages/portfolio/WatchlistPage';
import JournalPage from '../pages/journal/JournalPage';
import JournalFormPage from '../pages/journal/JournalFormPage';
import CalculatorsPage from '../pages/tools/CalculatorsPage';
import AnnouncementsPage from '../pages/AnnouncementsPage';
import AdminLayout from '../pages/admin/AdminLayout';
import ComingSoonPage from '../pages/ComingSoonPage';
import NotFoundPage from '../pages/NotFoundPage';
import { plannedPages } from './plannedPages';

// Pages with charts are loaded only when opened, so the Chart.js library
// is not downloaded by visitors who never view a chart (faster first load).
const CompanyPage = lazy(() => import('../pages/companies/CompanyPage'));
const ComparePage = lazy(() => import('../pages/companies/ComparePage'));
const TechnicalAnalysisPage = lazy(() => import('../pages/analysis/TechnicalAnalysisPage'));
const FundamentalAnalysisPage = lazy(() => import('../pages/analysis/FundamentalAnalysisPage'));
const PortfolioPage = lazy(() => import('../pages/portfolio/PortfolioPage'));
// Admin pages are only downloaded by administrators.
const AdminDashboardPage = lazy(() => import('../pages/admin/AdminDashboardPage'));
const AdminUsersPage = lazy(() => import('../pages/admin/AdminUsersPage'));
const AdminAnnouncementsPage = lazy(() => import('../pages/admin/AdminAnnouncementsPage'));
const AdminActivityPage = lazy(() => import('../pages/admin/AdminActivityPage'));
const AdminLearningPage = lazy(() => import('../pages/admin/AdminLearningPage'));
const AdminLessonEditorPage = lazy(() => import('../pages/admin/AdminLessonEditorPage'));
const AdminCompaniesPage = lazy(() => import('../pages/admin/AdminCompaniesPage'));
const AdminCompanyDataPage = lazy(() => import('../pages/admin/AdminCompanyDataPage'));

/*
 * All website routes live here.
 * Every route is wrapped in MainLayout (navbar + footer).
 */
const plannedRoute = (page) => <Route key={page.path} path={page.path} element={<ComingSoonPage {...page} />} />;

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        {/* ---------- Public pages ---------- */}
        <Route path="/" element={<HomePage />} />
        <Route path="/learn" element={<LearnCatalogPage />} />
        <Route path="/learn/:categorySlug" element={<LearnCatalogPage />} />
        <Route path="/learn/:categorySlug/:lessonSlug" element={<LessonPage />} />
        <Route path="/glossary" element={<GlossaryPage />} />
        <Route path="/companies" element={<CompaniesPage />} />
        <Route path="/companies/:symbol" element={<CompanyPage />} />
        <Route path="/compare" element={<ComparePage />} />
        <Route path="/analysis/technical" element={<TechnicalAnalysisPage />} />
        <Route path="/analysis/fundamental" element={<FundamentalAnalysisPage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/calculators" element={<CalculatorsPage />} />
        <Route path="/announcements" element={<AnnouncementsPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/disclaimer" element={<DisclaimerPage />} />
        <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
        {plannedPages.filter((p) => !p.access).map(plannedRoute)}

        {/* ---------- Only for visitors who are NOT logged in ---------- */}
        <Route element={<GuestOnlyRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        </Route>

        {/* ---------- Logged-in users ---------- */}
        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/trade" element={<TradePage />} />
          <Route path="/transactions" element={<TransactionsPage />} />
          <Route path="/portfolio" element={<PortfolioPage />} />
          <Route path="/watchlist" element={<WatchlistPage />} />
          <Route path="/journal" element={<JournalPage />} />
          <Route path="/journal/new" element={<JournalFormPage />} />
          <Route path="/journal/:id/edit" element={<JournalFormPage />} />
          {plannedPages.filter((p) => p.access === 'user').map(plannedRoute)}
        </Route>

        {/* ---------- Administrators only ---------- */}
        <Route element={<ProtectedRoute roles={['admin']} />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="learning" element={<AdminLearningPage />} />
            <Route path="learning/lessons/new" element={<AdminLessonEditorPage />} />
            <Route path="learning/lessons/:id" element={<AdminLessonEditorPage />} />
            <Route path="companies" element={<AdminCompaniesPage />} />
            <Route path="companies/:symbol" element={<AdminCompanyDataPage />} />
            <Route path="announcements" element={<AdminAnnouncementsPage />} />
            <Route path="activity" element={<AdminActivityPage />} />
          </Route>
          {plannedPages.filter((p) => p.access === 'admin').map(plannedRoute)}
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
