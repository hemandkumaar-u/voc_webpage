import { NavLink } from 'react-router-dom';
import { Calendar, Home, List, Users } from 'lucide-react';
import './MobileBottomNav.css';

export function MobileBottomNav() {
  return (
    <nav className="mobile-bottom-nav show-mobile-only" aria-label="Bottom Navigation">
      <NavLink to="/" end className="mobile-bottom-nav__item">
        <Home size={20} />
        <span>Home</span>
      </NavLink>
      <NavLink to="/events-gallery" className="mobile-bottom-nav__item">
        <Calendar size={20} />
        <span>Events</span>
      </NavLink>
      <NavLink to="/sections" className="mobile-bottom-nav__item">
        <List size={20} />
        <span>Sections</span>
      </NavLink>
      <NavLink to="/join" className="mobile-bottom-nav__item">
        <Users size={20} />
        <span>Join Us</span>
      </NavLink>
    </nav>
  );
}
