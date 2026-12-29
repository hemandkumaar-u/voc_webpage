import { lazy, Suspense } from 'react';
import { Link, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { PencilLine } from 'lucide-react';
import { AnnouncementTicker } from '../components/common/AnnouncementTicker';
import { Footer } from '../components/common/Footer';
import { MobileBottomNav } from '../components/common/MobileBottomNav';
import { Navbar } from '../components/common/Navbar';
import { Preloader } from '../components/common/Preloader';
import { useAuth } from '../hooks/useAuth';
import { HomePage } from '../pages/Home.page';
import type { CmsPageKey } from '../types/content.types';
import { AdminRoute } from './admin.route';
import { ProtectedRoute } from './protected.route';

const AboutPage = lazy(() => import('../pages/About.page').then((m) => ({ default: m.AboutPage })));
const AchievementsPage = lazy(() =>
  import('../pages/Achievements.page').then((m) => ({ default: m.AchievementsPage })),
);
const AdminDashboardPage = lazy(() =>
  import('../pages/AdminDashboard.page').then((m) => ({ default: m.AdminDashboardPage })),
);
const EventsGalleryPage = lazy(() =>
  import('../pages/EventsGallery.page').then((m) => ({ default: m.EventsGalleryPage })),
);
const JoinDevTeamPage = lazy(() =>
  import('../pages/JoinDevTeam.page').then((m) => ({ default: m.JoinDevTeamPage })),
);
const JoinUsPage = lazy(() => import('../pages/JoinUs.page').then((m) => ({ default: m.JoinUsPage })));
const LoginPage = lazy(() => import('../pages/Login.page').then((m) => ({ default: m.LoginPage })));
const MemberDashboardPage = lazy(() =>
  import('../pages/MemberDashboard.page').then((m) => ({ default: m.MemberDashboardPage })),
);
const PatrolsPage = lazy(() => import('../pages/Patrols.page').then((m) => ({ default: m.PatrolsPage })));
const ResourcesPage = lazy(() =>
  import('../pages/Resources.page').then((m) => ({ default: m.ResourcesPage })),
);
const SectionsPage = lazy(() =>
  import('../pages/Sections.page').then((m) => ({ default: m.SectionsPage })),
);
const TechTeamPage = lazy(() =>
  import('../pages/TechTeam.page').then((m) => ({ default: m.TechTeamPage })),
);
const TravelPage = lazy(() => import('../pages/Travel.page').then((m) => ({ default: m.TravelPage })));

function RouteFallback() {
  return (
    <div className="container page-section">
      <div className="skeleton" style={{ height: 180 }} />
    </div>
  );
}

function resolveCmsKey(pathname: string): CmsPageKey | null {
  if (pathname === '/') return 'home';
  if (pathname.startsWith('/about')) return 'about';
  if (pathname.startsWith('/sections') || pathname.startsWith('/patrols')) return 'sections';
  if (
    pathname.startsWith('/events-gallery') ||
    pathname.startsWith('/achievements') ||
    pathname.startsWith('/travel')
  ) {
    return 'events';
  }
  if (pathname.startsWith('/resources')) return 'resources';
  if (pathname.startsWith('/tech-team')) return 'tech_team';
  if (pathname.startsWith('/join')) return 'join';
  return null;
}

function PublicLayout() {
  const { isAdmin } = useAuth();
  const location = useLocation();
  const cmsKey = resolveCmsKey(location.pathname);

  return (
    <div className="app-shell app-shell--with-bottom-nav">
      <Preloader />
      <Navbar />
      {location.pathname === '/' && <AnnouncementTicker />}
      <main className="app-main">
        <Outlet />
      </main>
      <Footer />
      <MobileBottomNav />
      {isAdmin && cmsKey && (
        <Link to={`/admin?tab=content&page=${cmsKey}`} className="admin-edit-fab">
          <PencilLine size={14} />
          Edit Page Content
        </Link>
      )}
    </div>
  );
}

function PortalLayout() {
  return (
    <div className="app-shell app-shell--with-bottom-nav">
      <Navbar />
      <main className="app-main">
        <Outlet />
      </main>
      <MobileBottomNav />
    </div>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/sections" element={<SectionsPage />} />
          <Route path="/patrols" element={<PatrolsPage />} />
          <Route path="/events-gallery" element={<EventsGalleryPage />} />
          <Route path="/achievements" element={<AchievementsPage />} />
          <Route path="/travel" element={<TravelPage />} />
          <Route path="/resources" element={<ResourcesPage />} />
          <Route path="/tech-team" element={<TechTeamPage />} />
          <Route path="/join-dev-team" element={<JoinDevTeamPage />} />
          <Route path="/join" element={<JoinUsPage />} />
        </Route>

        <Route element={<PortalLayout />}>
          <Route path="/login" element={<LoginPage defaultMode="login" />} />
          <Route path="/register" element={<LoginPage defaultMode="register" />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<MemberDashboardPage />} />
          </Route>
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<AdminDashboardPage />} />
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
