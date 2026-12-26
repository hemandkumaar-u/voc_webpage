import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ChevronDown, LogIn, Menu, X } from 'lucide-react';
import { vocLogo } from '../../assets';
import { useAuth } from '../../hooks/useAuth';
import { useSiteContent } from '../../hooks/useSiteContent';
import { DynamicImage } from './DynamicImage';
import './Navbar.css';

interface DropdownLink {
  label: string;
  desc: string;
  to: string;
}

export function Navbar() {
  const { getText } = useSiteContent();
  const { isAuthenticated, isLeaderOrAdmin } = useAuth();
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const aboutLabel = getText('global', 'navAboutLabel');
  const sectionsLabel = getText('global', 'navSectionsLabel');
  const eventsLabel = getText('global', 'navEventsLabel');
  const resourcesLabel = getText('global', 'navResourcesLabel');

  const aboutLinks: DropdownLink[] = [
    { label: getText('global', 'navAbout1Title'), desc: getText('global', 'navAbout1Desc'), to: '/about' },
    { label: getText('global', 'navAbout2Title'), desc: getText('global', 'navAbout2Desc'), to: '/about#leadership' },
    { label: getText('global', 'navAbout3Title'), desc: getText('global', 'navAbout3Desc'), to: '/about#alumni' },
    { label: getText('global', 'navAbout4Title'), desc: getText('global', 'navAbout4Desc'), to: '/about#location' },
  ];

  const sectionsLinks: DropdownLink[] = [
    { label: getText('global', 'navSections1Title'), desc: getText('global', 'navSections1Desc'), to: '/sections?tab=cub_bulbul' },
    { label: getText('global', 'navSections2Title'), desc: getText('global', 'navSections2Desc'), to: '/sections?tab=scout_guide' },
    { label: getText('global', 'navSections3Title'), desc: getText('global', 'navSections3Desc'), to: '/sections?tab=rover_ranger' },
    { label: getText('global', 'navSections4Title'), desc: getText('global', 'navSections4Desc'), to: '/patrols' },
  ];

  const eventsLinks: DropdownLink[] = [
    { label: getText('global', 'navEvents1Title'), desc: getText('global', 'navEvents1Desc'), to: '/events-gallery' },
    { label: getText('global', 'navEvents2Title'), desc: getText('global', 'navEvents2Desc'), to: '/achievements' },
    { label: getText('global', 'navEvents3Title'), desc: getText('global', 'navEvents3Desc'), to: '/travel' },
  ];

  const resourcesLinks: DropdownLink[] = [
    { label: getText('global', 'navResources1Title'), desc: getText('global', 'navResources1Desc'), to: '/resources?tab=badges' },
    { label: getText('global', 'navResources2Title'), desc: getText('global', 'navResources2Desc'), to: '/resources?tab=quartermaster' },
    { label: getText('global', 'navResources3Title'), desc: getText('global', 'navResources3Desc'), to: '/resources?tab=parents' },
    { label: getText('global', 'navResources4Title'), desc: getText('global', 'navResources4Desc'), to: '/resources?tab=eco' },
  ];

  const portalPath = isAuthenticated ? (isLeaderOrAdmin ? '/admin' : '/dashboard') : '/login';
  const portalLabel = isAuthenticated
    ? getText('global', 'dashboardButtonLabel')
    : getText('global', 'loginButtonLabel');

  const closeAll = () => {
    setOpenMenu(null);
    setDrawerOpen(false);
  };

  const renderDropdown = (key: string, label: string, links: DropdownLink[]) => (
    <div
      className="nav-item"
      onMouseEnter={() => setOpenMenu(key)}
      onMouseLeave={() => setOpenMenu(null)}
    >
      <button
        type="button"
        className={`nav-link ${openMenu === key ? 'active' : ''}`}
        aria-expanded={openMenu === key}
        onClick={() => setOpenMenu((prev) => (prev === key ? null : key))}
      >
        {label}
        <ChevronDown size={14} aria-hidden="true" />
      </button>
      {openMenu === key && (
        <div className="nav-dropdown" role="menu">
          {links.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              role="menuitem"
              className="nav-dropdown__link"
              onClick={closeAll}
            >
              <span>{item.label}</span>
              <small>{item.desc}</small>
            </Link>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <>
      <header className="site-header">
        <div className="container site-header__inner">
          <Link to="/" className="brand-link" onClick={closeAll}>
            <DynamicImage
              src={vocLogo}
              alt={getText('global', 'brandTitle')}
              className="brand-link__logo"
              square
              priority
            />
            <span className="brand-link__text">
              <span className="brand-link__title">{getText('global', 'brandTitle')}</span>
              <span className="brand-link__subtitle">{getText('global', 'brandSubtitle')}</span>
            </span>
          </Link>

          <nav className="nav-desktop" aria-label="Primary Navigation">
            <NavLink to="/" end className="nav-link" onClick={closeAll}>
              Home
            </NavLink>
            {renderDropdown('about', aboutLabel, aboutLinks)}
            {renderDropdown('sections', sectionsLabel, sectionsLinks)}
            {renderDropdown('events', eventsLabel, eventsLinks)}
            {renderDropdown('resources', resourcesLabel, resourcesLinks)}
            <NavLink to="/tech-team" className="nav-link" onClick={closeAll}>
              Tech Team
            </NavLink>
          </nav>

          <div className="nav-actions">
            <Link to="/join" className="btn btn-join-blue btn-sm nav-join-desktop" onClick={closeAll}>
              {getText('global', 'joinButtonLabel')}
            </Link>
            <Link to={portalPath} className="btn btn-outline btn-sm nav-portal-desktop" onClick={closeAll}>
              {portalLabel}
            </Link>
            <button
              type="button"
              className="nav-mobile-toggle"
              aria-label="Open menu"
              onClick={() => setDrawerOpen(true)}
            >
              <Menu size={22} />
            </button>
            <Link to={portalPath} className="nav-icon-btn" onClick={closeAll}>
              <LogIn size={19} />
              <span>{isAuthenticated ? 'Portal' : 'Login'}</span>
            </Link>
          </div>
        </div>
      </header>

      {drawerOpen && (
        <div
          className="drawer-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setDrawerOpen(false);
            }
          }}
        >
          <aside className="drawer-panel" aria-label="Mobile Navigation">
            <div className="drawer-header">
              <strong>{getText('global', 'brandTitle')}</strong>
              <button
                type="button"
                className="modal-close"
                aria-label="Close menu"
                onClick={() => setDrawerOpen(false)}
              >
                <X size={20} />
              </button>
            </div>

            <Link to="/" className="drawer-link" onClick={closeAll}>
              Home
            </Link>
            <div className="drawer-link">{aboutLabel}</div>
            <div className="drawer-sublinks">
              {aboutLinks.map((item) => (
                <Link key={item.to} to={item.to} className="drawer-sublink" onClick={closeAll}>
                  {item.label}
                </Link>
              ))}
            </div>
            <div className="drawer-link">{sectionsLabel}</div>
            <div className="drawer-sublinks">
              {sectionsLinks.map((item) => (
                <Link key={item.to} to={item.to} className="drawer-sublink" onClick={closeAll}>
                  {item.label}
                </Link>
              ))}
            </div>
            <div className="drawer-link">{eventsLabel}</div>
            <div className="drawer-sublinks">
              {eventsLinks.map((item) => (
                <Link key={item.to} to={item.to} className="drawer-sublink" onClick={closeAll}>
                  {item.label}
                </Link>
              ))}
            </div>
            <div className="drawer-link">{resourcesLabel}</div>
            <div className="drawer-sublinks">
              {resourcesLinks.map((item) => (
                <Link key={item.to} to={item.to} className="drawer-sublink" onClick={closeAll}>
                  {item.label}
                </Link>
              ))}
            </div>
            <Link to="/tech-team" className="drawer-link" onClick={closeAll}>
              Tech Team
            </Link>

            <div className="stack-sm" style={{ marginTop: 12 }}>
              <Link to="/join" className="btn btn-join-blue" onClick={closeAll}>
                {getText('global', 'joinButtonLabel')}
              </Link>
              <Link to={portalPath} className="btn btn-outline" onClick={closeAll}>
                {portalLabel}
              </Link>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
