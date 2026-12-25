import {
  Award,
  Calendar,
  Code2,
  FileText,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Package,
  Shield,
  UserCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import './AdminSidebar.css';

export type AdminTabKey =
  | 'overview'
  | 'roster'
  | 'badges'
  | 'events'
  | 'gallery'
  | 'applications'
  | 'patrols'
  | 'quartermaster'
  | 'announcements'
  | 'team'
  | 'content';

interface AdminSidebarProps {
  activeTab: AdminTabKey;
  onSelect: (tab: AdminTabKey) => void;
}

const ITEMS: Array<{ key: AdminTabKey; label: string; icon: typeof LayoutDashboard }> = [
  { key: 'overview', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'applications', label: 'Applications', icon: UserCheck },
  { key: 'roster', label: 'Member Roster', icon: Users },
  { key: 'badges', label: 'Badge Approvals', icon: Award },
  { key: 'events', label: 'Events Manager', icon: Calendar },
  { key: 'gallery', label: 'Gallery Moderation', icon: ImageIcon },
  { key: 'patrols', label: 'Patrols', icon: Shield },
  { key: 'quartermaster', label: 'Quartermaster', icon: Package },
  { key: 'announcements', label: 'Announcements', icon: Megaphone },
  { key: 'team', label: 'Tech Team', icon: Code2 },
  { key: 'content', label: 'Website Content & Images', icon: FileText },
];

export function AdminSidebar({ activeTab, onSelect }: AdminSidebarProps) {
  const { user, logout } = useAuth();

  return (
    <aside className="admin-sidebar" aria-label="Admin Navigation">
      <div className="admin-sidebar__brand">
        <Shield size={24} color="var(--color-green)" aria-hidden="true" />
        <div className="admin-sidebar__brand-text">
          <strong>VOC Admin Portal</strong>
          <small>{user?.name}</small>
        </div>
      </div>

      {ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.key}
            type="button"
            className={`admin-sidebar__item ${activeTab === item.key ? 'active' : ''}`}
            onClick={() => onSelect(item.key)}
            title={item.label}
          >
            <Icon size={18} aria-hidden="true" />
            <span className="admin-sidebar__label">{item.label}</span>
          </button>
        );
      })}

      <div className="admin-sidebar__footer">
        <button type="button" className="admin-sidebar__item" onClick={logout} style={{ width: '100%' }}>
          <LogOut size={18} aria-hidden="true" />
          <span className="admin-sidebar__label">Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
