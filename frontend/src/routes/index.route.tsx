import { Link, Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { PencilLine } from 'lucide-react';
import { AnnouncementTicker } from '../components/common/AnnouncementTicker';
import { Footer } from '../components/common/Footer';
import { MobileBottomNav } from '../components/common/MobileBottomNav';
import { Navbar } from '../components/common/Navbar';
import { Preloader } from '../components/common/Preloader';
import { useAuth } from '../hooks/useAuth';
import { AboutPage } from '../pages/About.page';
import { AchievementsPage } from '../pages/Achievements.page';
import { AdminDashboardPage } from '../pages/AdminDashboard.page';
import { EventsGalleryPage } from '../pages/EventsGallery.page';
import { HomePage } from '../pages/Home.page';
import { JoinDevTeamPage } from '../pages/JoinDevTeam.page';
import { JoinUsPage } from '../pages/JoinUs.page';
import { LoginPage } from '../pages/Login.page';
import { MemberDashboardPage } from '../pages/MemberDashboard.page';
import { PatrolsPage } from '../pages/Patrols.page';
import { ResourcesPage } from '../pages/Resources.page';
import { SectionsPage } from '../pages/Sections.page';
import { TechTeamPage } from '../pages/TechTeam.page';
import { TravelPage } from '../pages/Travel.page';
import type { CmsPageKey } from '../types/content.types';
import { AdminRoute } from './admin.route';
import { ProtectedRoute } from './protected.route';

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
  );
}
