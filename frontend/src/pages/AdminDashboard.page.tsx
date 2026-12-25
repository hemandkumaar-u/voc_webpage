import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { AdminSidebar } from '../components/admin/AdminSidebar';
import type { AdminTabKey } from '../components/admin/AdminSidebar';
import { ContentEditorPanel } from '../components/admin/ContentEditorPanel';
import { DynamicImage } from '../components/common/DynamicImage';
import { Modal } from '../components/common/Modal';
import { formatDate } from '../helper/formatDate.helper';
import { getSectionBadgeClass, getSectionLabel, getStatusBadgeClass } from '../helper/sectionColor.helper';
import { useAuth } from '../hooks/useAuth';
import { adminService } from '../services/admin.service';
import { announcementService } from '../services/announcement.service';
import { extractApiErrorMessage } from '../services/api.service';
import { applicationService } from '../services/application.service';
import { badgeService } from '../services/badge.service';
import { devApplicationService } from '../services/devApplication.service';
import { eventService } from '../services/event.service';
import { galleryService } from '../services/gallery.service';
import { patrolService } from '../services/patrol.service';
import { quartermasterService } from '../services/quartermaster.service';
import { teamService } from '../services/team.service';
import type { SectionType, UserProfile } from '../types/auth.types';
import { CMS_PAGE_KEYS } from '../types/content.types';
import type { CmsPageKey } from '../types/content.types';
import type {
  AdminStats,
  AnnouncementItem,
  ApplicationItem,
  BadgeRequestItem,
  DevApplicationItem,
  EquipmentLoanItem,
  EventItem,
  GalleryItem,
  PatrolItem,
  TeamCategory,
  TeamMemberItem,
} from '../types/domain.types';
import { ROLE_OPTIONS } from '../utils/constants.util';
import './AdminDashboard.css';

const TEAM_CATEGORY_OPTIONS: Array<{ value: TeamCategory; label: string }> = [
  { value: 'ui_ux', label: 'UI/UX Design' },
  { value: 'frontend', label: 'Frontend & Full-Stack' },
  { value: 'backend_devops', label: 'Backend & DevOps' },
  { value: 'mentor', label: 'Mentor / Advisor' },
];

function parseRolesInput(raw: string): string[] {
  return [...new Set(raw.split(',').map((item) => item.trim()).filter(Boolean))];
}

function getTeamRoles(member: TeamMemberItem): string[] {
  if (member.roles && member.roles.length > 0) {
    return member.roles;
  }
  return member.role ? [member.role] : [];
}

function getTeamCategories(member: TeamMemberItem): TeamCategory[] {
  if (member.categories && member.categories.length > 0) {
    return member.categories;
  }
  return member.category ? [member.category] : [];
}

const VALID_TABS: AdminTabKey[] = [
  'overview',
  'roster',
  'badges',
  'events',
  'gallery',
  'applications',
  'patrols',
  'quartermaster',
  'announcements',
  'team',
  'content',
];

export function AdminDashboardPage() {
  const { user, isAdmin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab') as AdminTabKey | null;
  const rawPage = searchParams.get('page') as CmsPageKey | null;
  const [activeTab, setActiveTab] = useState<AdminTabKey>(
    rawTab && VALID_TABS.includes(rawTab) ? rawTab : 'overview',
  );
  const initialCmsPage: CmsPageKey =
    rawPage && (CMS_PAGE_KEYS as readonly string[]).includes(rawPage) ? rawPage : 'home';

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [roster, setRoster] = useState<UserProfile[]>([]);
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [badgeRequests, setBadgeRequests] = useState<BadgeRequestItem[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [pendingGallery, setPendingGallery] = useState<GalleryItem[]>([]);
  const [patrols, setPatrols] = useState<PatrolItem[]>([]);
  const [loans, setLoans] = useState<EquipmentLoanItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [team, setTeam] = useState<TeamMemberItem[]>([]);
  const [devApplications, setDevApplications] = useState<DevApplicationItem[]>([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [evTitle, setEvTitle] = useState('');
  const [evVenue, setEvVenue] = useState('');
  const [evDate, setEvDate] = useState('');
  const [evCategory, setEvCategory] = useState('camp');
  const [evDesc, setEvDesc] = useState('');

  const [annTitle, setAnnTitle] = useState('');
  const [annMessage, setAnnMessage] = useState('');
  const [annPriority, setAnnPriority] = useState<'normal' | 'high' | 'urgent'>('normal');

  const [patrolName, setPatrolName] = useState('');
  const [patrolSection, setPatrolSection] = useState<SectionType>('scout_guide');
  const [patrolMotto, setPatrolMotto] = useState('');
  const [patrolPoints, setPatrolPoints] = useState(0);
  const [patrolLeaderId, setPatrolLeaderId] = useState('');
  const [patrolAplId, setPatrolAplId] = useState('');
  const [patrolMemberIds, setPatrolMemberIds] = useState<string[]>([]);

  const [troopLeaderId, setTroopLeaderId] = useState('');
  const [troopLeaderName, setTroopLeaderName] = useState('');
  const [assistantTlId, setAssistantTlId] = useState('');
  const [assistantTlName, setAssistantTlName] = useState('');

  const [editingPatrol, setEditingPatrol] = useState<PatrolItem | null>(null);
  const [editPatrolName, setEditPatrolName] = useState('');
  const [editPatrolSection, setEditPatrolSection] = useState<SectionType>('scout_guide');
  const [editPatrolMotto, setEditPatrolMotto] = useState('');
  const [editPatrolPoints, setEditPatrolPoints] = useState(0);
  const [editPatrolAttendance, setEditPatrolAttendance] = useState(0);
  const [editPatrolBadges, setEditPatrolBadges] = useState(0);
  const [editPatrolDuties, setEditPatrolDuties] = useState('');
  const [editPatrolLeaderId, setEditPatrolLeaderId] = useState('');
  const [editPatrolAplId, setEditPatrolAplId] = useState('');
  const [editPatrolMemberIds, setEditPatrolMemberIds] = useState<string[]>([]);

  const [teamName, setTeamName] = useState('');
  const [teamRolesInput, setTeamRolesInput] = useState('');
  const [teamGroup, setTeamGroup] = useState<'tech_team' | 'leadership' | 'alumni'>('tech_team');
  const [teamCategories, setTeamCategories] = useState<TeamCategory[]>(['frontend']);
  const [teamRank, setTeamRank] = useState('');
  const [teamContributions, setTeamContributions] = useState('');
  const [teamGithub, setTeamGithub] = useState('');
  const [teamLinkedin, setTeamLinkedin] = useState('');
  const [teamPhotoUrl, setTeamPhotoUrl] = useState('');
  const [teamPhotoFile, setTeamPhotoFile] = useState<File | null>(null);
  const [editingMember, setEditingMember] = useState<TeamMemberItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editRolesInput, setEditRolesInput] = useState('');
  const [editGroup, setEditGroup] = useState<'tech_team' | 'leadership' | 'alumni'>('tech_team');
  const [editCategories, setEditCategories] = useState<TeamCategory[]>([]);
  const [editRank, setEditRank] = useState('');
  const [editContributions, setEditContributions] = useState('');
  const [editGithub, setEditGithub] = useState('');
  const [editLinkedin, setEditLinkedin] = useState('');
  const [editPhotoUrl, setEditPhotoUrl] = useState('');
  const [editPhotoFile, setEditPhotoFile] = useState<File | null>(null);

  useEffect(() => {
    if (rawTab && VALID_TABS.includes(rawTab)) {
      setActiveTab(rawTab);
    }
  }, [rawTab]);

  const selectTab = (tab: AdminTabKey) => {
    setActiveTab(tab);
    setMessage('');
    setError('');
    setSearchParams({ tab });
  };

  const loadTabData = useCallback(async (tab: AdminTabKey) => {
    setError('');
    try {
      if (tab === 'overview') {
        const [s, a] = await Promise.all([adminService.getStats(), applicationService.list()]);
        setStats(s);
        setApplications(a);
      } else if (tab === 'roster') {
        const r = await adminService.getRoster({ limit: 50 });
        setRoster(r.items);
      } else if (tab === 'applications') {
        setApplications(await applicationService.list());
      } else if (tab === 'badges') {
        setBadgeRequests(await badgeService.listRequests());
      } else if (tab === 'events') {
        setEvents((await eventService.list({ limit: 50 })).items);
      } else if (tab === 'gallery') {
        setPendingGallery(await galleryService.listPending());
      } else if (tab === 'patrols') {
        const [pList, tlInfo, rRes] = await Promise.all([
          patrolService.list(),
          patrolService.getTroopLeadership(),
          adminService.getRoster({ role: 'scout_guide', limit: 200 }),
        ]);
        setPatrols(pList);
        setRoster(rRes.items);
        setTroopLeaderId(tlInfo.troopLeaderId || '');
        setTroopLeaderName(tlInfo.troopLeaderName || '');
        setAssistantTlId(tlInfo.assistantTroopLeaderId || '');
        setAssistantTlName(tlInfo.assistantTroopLeaderName || '');
      } else if (tab === 'quartermaster') {
        setLoans(await quartermasterService.listAllLoans());
      } else if (tab === 'announcements') {
        setAnnouncements(await announcementService.listAll());
      } else if (tab === 'team') {
        const [members, devApps] = await Promise.all([
          teamService.list(),
          devApplicationService.list({ limit: 100 }),
        ]);
        setTeam(members);
        setDevApplications(devApps);
      }
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to load dashboard data'));
    }
  }, []);

  useEffect(() => {
    if (activeTab !== 'content') {
      void loadTabData(activeTab);
    }
  }, [activeTab, loadTabData]);

  const handleApplicationDecision = async (id: string, status: 'approved' | 'rejected') => {
    try {
      const res = await applicationService.updateStatus(id, {
        status,
        provisionUser: status === 'approved',
      });
      setMessage(
        res.provisionedCredentials
          ? `Approved! Provisioned Scout ID: ${res.provisionedCredentials.scoutId}`
          : `Application marked as ${status}.`,
      );
      await loadTabData('applications');
    } catch (err) {
      setError(extractApiErrorMessage(err));
    }
  };

  const handleDevApplicationDecision = async (
    id: string,
    status: 'approved' | 'rejected',
    addToTeam = false,
  ) => {
    try {
      setError('');
      const res = await devApplicationService.updateStatus(id, { status, addToTeam });
      setMessage(
        res.provisionedMember
          ? `Approved and added ${res.provisionedMember.name} to the Tech Team page.`
          : `Dev team application marked as ${status}.`,
      );
      await loadTabData('team');
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to update dev team application'));
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await eventService.create({
        title: evTitle,
        venue: evVenue,
        startDate: evDate,
        category: evCategory,
        description: evDesc || 'District scout activity',
      });
      setEvTitle('');
      setEvVenue('');
      setEvDate('');
      setEvDesc('');
      setMessage('Event created successfully.');
      await loadTabData('events');
    } catch (err) {
      setError(extractApiErrorMessage(err));
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await announcementService.create({
        title: annTitle,
        message: annMessage,
        priority: annPriority,
        isActive: true,
      });
      setAnnTitle('');
      setAnnMessage('');
      setMessage('Announcement published.');
      await loadTabData('announcements');
    } catch (err) {
      setError(extractApiErrorMessage(err));
    }
  };

  const toggleMemberSelection = (
    current: string[],
    id: string,
    setter: (next: string[]) => void,
  ) => {
    setter(current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  };

  const handleSaveTroopLeadership = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await patrolService.updateTroopLeadership({
        troopLeaderId: troopLeaderId || null,
        troopLeaderName: troopLeaderName.trim(),
        assistantTroopLeaderId: assistantTlId || null,
        assistantTroopLeaderName: assistantTlName.trim(),
      });
      setMessage('Troop Leader and Assistant Troop Leader saved.');
      await loadTabData('patrols');
    } catch (err) {
      setError(extractApiErrorMessage(err));
    }
  };

  const handleCreatePatrol = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await patrolService.create({
        name: patrolName.trim(),
        section: patrolSection,
        motto: patrolMotto.trim() || undefined,
        points: patrolPoints,
        leader: patrolLeaderId || null,
        secondLeader: patrolAplId || null,
        members: patrolMemberIds,
      });
      setPatrolName('');
      setPatrolMotto('');
      setPatrolPoints(0);
      setPatrolLeaderId('');
      setPatrolAplId('');
      setPatrolMemberIds([]);
      setMessage('Patrol created and roles assigned.');
      await loadTabData('patrols');
    } catch (err) {
      setError(extractApiErrorMessage(err));
    }
  };

  const openEditPatrol = (p: PatrolItem) => {
    setEditingPatrol(p);
    setEditPatrolName(p.name);
    setEditPatrolSection(p.section);
    setEditPatrolMotto(p.motto || '');
    setEditPatrolPoints(p.points);
    setEditPatrolAttendance(p.attendancePercent);
    setEditPatrolBadges(p.badgeCount);
    setEditPatrolDuties((p.weeklyDuties || []).join(', '));
    setEditPatrolLeaderId(p.leader && typeof p.leader === 'object' ? p.leader._id : p.leader || '');
    setEditPatrolAplId(
      p.secondLeader && typeof p.secondLeader === 'object'
        ? p.secondLeader._id
        : p.secondLeader || '',
    );
    setEditPatrolMemberIds(
      (p.members || []).map((m) => (typeof m === 'object' ? m._id : m)),
    );
  };

  const handleUpdatePatrol = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPatrol) {
      return;
    }
    try {
      await patrolService.update(editingPatrol._id, {
        name: editPatrolName.trim(),
        section: editPatrolSection,
        motto: editPatrolMotto.trim(),
        points: editPatrolPoints,
        attendancePercent: editPatrolAttendance,
        badgeCount: editPatrolBadges,
        weeklyDuties: editPatrolDuties
          .split(',')
          .map((d) => d.trim())
          .filter(Boolean),
        leader: editPatrolLeaderId || null,
        secondLeader: editPatrolAplId || null,
        members: editPatrolMemberIds,
      });
      setEditingPatrol(null);
      setMessage('Patrol updated successfully.');
      await loadTabData('patrols');
    } catch (err) {
      setError(extractApiErrorMessage(err));
    }
  };

  const toggleCategory = (
    current: TeamCategory[],
    value: TeamCategory,
    setter: (next: TeamCategory[]) => void,
  ) => {
    setter(
      current.includes(value) ? current.filter((c) => c !== value) : [...current, value],
    );
  };

  const handleCreateTeamMember = async (e: React.FormEvent) => {
    e.preventDefault();
    const roles = parseRolesInput(teamRolesInput);
    if (roles.length === 0) {
      setError('Enter at least one role (separate multiple roles with commas).');
      return;
    }
    try {
      const formData = new FormData();
      formData.append('name', teamName.trim());
      formData.append('role', roles[0]);
      formData.append('roles', JSON.stringify(roles));
      formData.append('group', teamGroup);
      formData.append('categories', JSON.stringify(teamCategories));
      if (teamCategories[0]) {
        formData.append('category', teamCategories[0]);
      }
      if (teamRank.trim()) {
        formData.append('scoutRankOrBatch', teamRank.trim());
      }
      if (teamContributions.trim()) {
        formData.append('contributions', teamContributions.trim());
      }
      if (teamGithub.trim()) {
        formData.append('githubUrl', teamGithub.trim());
      }
      if (teamLinkedin.trim()) {
        formData.append('linkedinUrl', teamLinkedin.trim());
      }
      if (teamPhotoFile) {
        formData.append('image', teamPhotoFile);
      } else if (teamPhotoUrl.trim()) {
        formData.append('photoUrl', teamPhotoUrl.trim());
      }
      await teamService.create(formData);
      setTeamName('');
      setTeamRolesInput('');
      setTeamCategories(['frontend']);
      setTeamRank('');
      setTeamContributions('');
      setTeamGithub('');
      setTeamLinkedin('');
      setTeamPhotoUrl('');
      setTeamPhotoFile(null);
      setMessage('Team member added.');
      await loadTabData('team');
    } catch (err) {
      setError(extractApiErrorMessage(err));
    }
  };

  const openEditTeamMember = (member: TeamMemberItem) => {
    setEditingMember(member);
    setEditName(member.name);
    setEditRolesInput(getTeamRoles(member).join(', '));
    setEditGroup(member.group);
    setEditCategories(getTeamCategories(member));
    setEditRank(member.scoutRankOrBatch || '');
    setEditContributions(member.contributions || '');
    setEditGithub(member.githubUrl || '');
    setEditLinkedin(member.linkedinUrl || '');
    setEditPhotoUrl(member.photoUrl || '');
    setEditPhotoFile(null);
  };

  const handleUpdateTeamMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) {
      return;
    }
    const roles = parseRolesInput(editRolesInput);
    if (roles.length === 0) {
      setError('Enter at least one role (separate multiple roles with commas).');
      return;
    }
    try {
      const formData = new FormData();
      formData.append('name', editName.trim());
      formData.append('role', roles[0]);
      formData.append('roles', JSON.stringify(roles));
      formData.append('group', editGroup);
      formData.append('categories', JSON.stringify(editCategories));
      formData.append('scoutRankOrBatch', editRank.trim());
      formData.append('contributions', editContributions.trim());
      formData.append('githubUrl', editGithub.trim());
      formData.append('linkedinUrl', editLinkedin.trim());
      if (editPhotoFile) {
        formData.append('image', editPhotoFile);
      } else if (editPhotoUrl.trim()) {
        formData.append('photoUrl', editPhotoUrl.trim());
      }
      await teamService.update(editingMember._id, formData);
      setEditingMember(null);
      setMessage('Team member updated.');
      await loadTabData('team');
    } catch (err) {
      setError(extractApiErrorMessage(err));
    }
  };

  return (
    <div className="admin-layout">
      <AdminSidebar activeTab={activeTab} onSelect={selectTab} />

      <main className="admin-main">
        <div className="admin-topbar">
          <div>
            <h1>Good day, {user?.name}</h1>
            <p className="form-hint">Admin Portal • VOC Scout Group</p>
          </div>
          <div className="flex-row">
            <button type="button" className="btn btn-outline btn-sm" onClick={() => selectTab('content')}>
              Website Content & Images
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => selectTab('events')}>
              <Plus size={14} /> Create Event
            </button>
          </div>
        </div>

        {message && <div className="alert alert-success">{message}</div>}
        {error && <div className="alert alert-error">{error}</div>}

        {activeTab === 'overview' && (
          <div className="stack-lg">
            <div className="admin-kpi-grid">
              <div className="kpi-card">
                <span className="kpi-card__label">Active Scouts</span>
                <span className="kpi-card__value">{stats?.totalActiveScouts ?? 0}</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-card__label">Upcoming Events</span>
                <span className="kpi-card__value">{stats?.upcomingEventsCount ?? 0}</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-card__label">Pending Badges</span>
                <span className="kpi-card__value">{stats?.pendingBadgeApprovals ?? 0}</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-card__label">Pending Gallery</span>
                <span className="kpi-card__value">{stats?.pendingGalleryUploads ?? 0}</span>
              </div>
              <div className="kpi-card">
                <span className="kpi-card__label">Pending Apps</span>
                <span className="kpi-card__value">{stats?.pendingApplications ?? 0}</span>
              </div>
            </div>

            <div className="card card-padded">
              <h2 style={{ color: 'var(--color-navy)', fontSize: 'var(--text-lg)', marginBottom: 12 }}>
                Section Breakdown
              </h2>
              <div className="grid-3">
                <div className="kpi-card">
                  <span className="badge-pill badge-blue">Cubs & Bulbuls</span>
                  <span className="kpi-card__value">{stats?.scoutsBySection.cub_bulbul ?? 0}</span>
                </div>
                <div className="kpi-card">
                  <span className="badge-pill badge-green">Scouts & Guides</span>
                  <span className="kpi-card__value">{stats?.scoutsBySection.scout_guide ?? 0}</span>
                </div>
                <div className="kpi-card">
                  <span className="badge-pill badge-maroon">Rovers & Rangers</span>
                  <span className="kpi-card__value">{stats?.scoutsBySection.rover_ranger ?? 0}</span>
                </div>
              </div>
            </div>

            <div>
              <h2 style={{ color: 'var(--color-navy)', fontSize: 'var(--text-lg)', marginBottom: 12 }}>
                Recent Applications
              </h2>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>App ID</th>
                      <th>Name</th>
                      <th>Section</th>
                      <th>Status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {applications.slice(0, 6).map((app) => (
                      <tr key={app._id}>
                        <td><code>{app.applicationId}</code></td>
                        <td><strong>{app.fullName}</strong></td>
                        <td>
                          <span className={`badge-pill ${getSectionBadgeClass(app.section)}`}>
                            {getSectionLabel(app.section)}
                          </span>
                        </td>
                        <td>
                          <span className={`badge-pill ${getStatusBadgeClass(app.status)}`}>
                            {app.status}
                          </span>
                        </td>
                        <td>
                          {app.status === 'pending' ? (
                            <button
                              type="button"
                              className="btn btn-green btn-sm"
                              onClick={() => handleApplicationDecision(app._id, 'approved')}
                            >
                              Approve
                            </button>
                          ) : (
                            <span className="form-hint">Reviewed</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'applications' && (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>App ID</th>
                  <th>Applicant</th>
                  <th>Section</th>
                  <th>Railway Ward</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((app) => (
                  <tr key={app._id}>
                    <td><code>{app.applicationId}</code></td>
                    <td>
                      <strong>{app.fullName}</strong>
                      <div className="form-hint">{app.email} • {app.phone}</div>
                    </td>
                    <td>{getSectionLabel(app.section)}</td>
                    <td>{app.isRailwayWard ? app.employeeId || 'Yes' : 'No'}</td>
                    <td>
                      <span className={`badge-pill ${getStatusBadgeClass(app.status)}`}>{app.status}</span>
                    </td>
                    <td>
                      <div className="flex-row" style={{ gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-green btn-sm"
                          onClick={() => handleApplicationDecision(app._id, 'approved')}
                        >
                          <Check size={13} /> Approve
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleApplicationDecision(app._id, 'rejected')}
                        >
                          <X size={13} /> Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'roster' && (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Scout ID</th>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Manage</th>
                </tr>
              </thead>
              <tbody>
                {roster.map((member) => {
                  const id = member.id || member._id || '';
                  return (
                    <tr key={id}>
                      <td><code>{member.scoutId}</code></td>
                      <td>
                        <strong>{member.name}</strong>
                        <div className="form-hint">{member.email}</div>
                      </td>
                      <td>
                        <select
                          className="form-select"
                          style={{ minWidth: 150, minHeight: 36 }}
                          value={member.role}
                          onChange={async (e) => {
                            try {
                              await adminService.updateUserRole(id, e.target.value);
                              setMessage(`Updated role for ${member.name}.`);
                              await loadTabData('roster');
                            } catch (err) {
                              setError(extractApiErrorMessage(err));
                            }
                          }}
                        >
                          {ROLE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <span className={`badge-pill ${member.isActive ? 'badge-green' : 'badge-danger'}`}>
                          {member.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={async () => {
                            try {
                              await adminService.updateUserStatus(id, !member.isActive);
                              await loadTabData('roster');
                            } catch (err) {
                              setError(extractApiErrorMessage(err));
                            }
                          }}
                        >
                          {member.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'badges' && (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Badge</th>
                  <th>Stage</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {badgeRequests.map((req) => (
                  <tr key={req._id}>
                    <td>{typeof req.user === 'object' ? req.user.name : req.user}</td>
                    <td><strong>{req.badgeName}</strong></td>
                    <td>{req.stage.replace(/_/g, ' ')}</td>
                    <td>
                      <span className={`badge-pill ${getStatusBadgeClass(req.status)}`}>{req.status}</span>
                    </td>
                    <td>
                      <div className="flex-row" style={{ gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-green btn-sm"
                          onClick={async () => {
                            await badgeService.review(req._id, { status: 'approved' });
                            setMessage(`Approved "${req.badgeName}".`);
                            await loadTabData('badges');
                          }}
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={async () => {
                            await badgeService.review(req._id, {
                              status: 'revision',
                              remarks: 'Please attach verification logbook',
                            });
                            await loadTabData('badges');
                          }}
                        >
                          Revision
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'events' && (
          <div className="stack-lg">
            <form className="card card-padded stack-md" onSubmit={handleCreateEvent}>
              <h2 style={{ color: 'var(--color-navy)', fontSize: 'var(--text-lg)' }}>Create New Event</h2>
              <div className="grid-4">
                <input
                  className="form-input"
                  required
                  placeholder="Event Title"
                  value={evTitle}
                  onChange={(e) => setEvTitle(e.target.value)}
                />
                <input
                  className="form-input"
                  required
                  placeholder="Venue"
                  value={evVenue}
                  onChange={(e) => setEvVenue(e.target.value)}
                />
                <input
                  className="form-input"
                  type="date"
                  required
                  value={evDate}
                  onChange={(e) => setEvDate(e.target.value)}
                />
                <select
                  className="form-select"
                  value={evCategory}
                  onChange={(e) => setEvCategory(e.target.value)}
                >
                  <option value="camp">Camp</option>
                  <option value="rally">Rally</option>
                  <option value="railway_service">Railway Service</option>
                  <option value="training">Training</option>
                </select>
              </div>
              <textarea
                className="form-textarea"
                placeholder="Event description"
                value={evDesc}
                onChange={(e) => setEvDesc(e.target.value)}
              />
              <button type="submit" className="btn btn-green" style={{ alignSelf: 'flex-start' }}>
                Publish Event
              </button>
            </form>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Date</th>
                    <th>Venue</th>
                    <th>RSVPs</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((ev) => (
                    <tr key={ev._id}>
                      <td><strong>{ev.title}</strong></td>
                      <td>{formatDate(ev.startDate)}</td>
                      <td>{ev.venue}</td>
                      <td>{ev.registrations.length}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={async () => {
                            await eventService.remove(ev._id);
                            await loadTabData('events');
                          }}
                        >
                          <Trash2 size={14} /> Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'gallery' && (
          <div className="grid-3">
            {pendingGallery.length === 0 ? (
              <div className="empty-state" style={{ gridColumn: '1 / -1' }}>
                <p>No pending gallery uploads awaiting moderation.</p>
              </div>
            ) : (
              pendingGallery.map((item) => (
                <div key={item._id} className="card card-padded stack-sm">
                  <DynamicImage src={item.mediaUrl} alt={item.title} className="gallery-tile__img" />
                  <strong>{item.title}</strong>
                  <div className="flex-row">
                    <button
                      type="button"
                      className="btn btn-green btn-sm"
                      onClick={async () => {
                        await galleryService.approve(item._id, true);
                        await loadTabData('gallery');
                      }}
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={async () => {
                        await galleryService.remove(item._id);
                        await loadTabData('gallery');
                      }}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'patrols' && (
          <div className="stack-lg">
            <form className="card card-padded stack-md" onSubmit={handleSaveTroopLeadership}>
              <div>
                <h2 style={{ color: 'var(--color-navy)', fontSize: 'var(--text-lg)' }}>
                  Troop Leadership (TL & ATL)
                </h2>
                <p className="form-hint">Only Scout & Guide members can be assigned to patrols, PL/APL, or TL/ATL.</p>
              </div>
              <div className="grid-2">
                <div className="form-field">
                  <label className="form-label">Troop Leader (TL)</label>
                  <select
                    className="form-select"
                    value={troopLeaderId}
                    onChange={(e) => setTroopLeaderId(e.target.value)}
                  >
                    <option value="">-- Select from Roster --</option>
                    {roster.map((m) => {
                      const uid = m.id || m._id || '';
                      return (
                        <option key={uid} value={uid}>
                          {m.name} ({m.scoutId})
                        </option>
                      );
                    })}
                  </select>
                </div>
                <div className="form-field">
                  <label className="form-label">Assistant Troop Leader (ATL)</label>
                  <select
                    className="form-select"
                    value={assistantTlId}
                    onChange={(e) => setAssistantTlId(e.target.value)}
                  >
                    <option value="">-- Select from Roster --</option>
                    {roster.map((m) => {
                      const uid = m.id || m._id || '';
                      return (
                        <option key={uid} value={uid}>
                          {m.name} ({m.scoutId})
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>
              <button type="submit" className="btn btn-primary btn-sm" style={{ alignSelf: 'flex-start' }}>
                Save Troop Leadership
              </button>
            </form>

            <form className="card card-padded stack-md" onSubmit={handleCreatePatrol}>
              <h2 style={{ color: 'var(--color-navy)', fontSize: 'var(--text-lg)' }}>
                Create New Patrol
              </h2>
              <div className="grid-4">
                <div className="form-field">
                  <label className="form-label">Patrol Name</label>
                  <input
                    className="form-input"
                    required
                    placeholder="e.g., Tiger Patrol"
                    value={patrolName}
                    onChange={(e) => setPatrolName(e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Section</label>
                  <select
                    className="form-select"
                    value={patrolSection}
                    onChange={(e) => setPatrolSection(e.target.value as SectionType)}
                  >
                    <option value="cub_bulbul">Cubs & Bulbuls</option>
                    <option value="scout_guide">Scouts & Guides</option>
                    <option value="rover_ranger">Rovers & Rangers</option>
                  </select>
                </div>
                <div className="form-field">
                  <label className="form-label">Motto</label>
                  <input
                    className="form-input"
                    placeholder="Ready to Serve"
                    value={patrolMotto}
                    onChange={(e) => setPatrolMotto(e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Starting Points</label>
                  <input
                    className="form-input"
                    type="number"
                    min={0}
                    value={patrolPoints}
                    onChange={(e) => setPatrolPoints(Number(e.target.value))}
                  />
                </div>
              </div>
              <div className="grid-2">
                <div className="form-field">
                  <label className="form-label">Patrol Leader (PL)</label>
                  <select
                    className="form-select"
                    value={patrolLeaderId}
                    onChange={(e) => setPatrolLeaderId(e.target.value)}
                  >
                    <option value="">-- Unassigned --</option>
                    {roster.map((m) => {
                      const uid = m.id || m._id || '';
                      return (
                        <option key={uid} value={uid}>
                          {m.name} ({m.scoutId})
                        </option>
                      );
                    })}
                  </select>
                </div>
                <div className="form-field">
                  <label className="form-label">Assistant Patrol Leader (APL)</label>
                  <select
                    className="form-select"
                    value={patrolAplId}
                    onChange={(e) => setPatrolAplId(e.target.value)}
                  >
                    <option value="">-- Unassigned --</option>
                    {roster.map((m) => {
                      const uid = m.id || m._id || '';
                      return (
                        <option key={uid} value={uid}>
                          {m.name} ({m.scoutId})
                        </option>
                      );
                    })}
                  </select>
                </div>
              </div>
              <div className="form-field">
                <label className="form-label">Assign Members (click to toggle)</label>
                <div className="flex-row" style={{ gap: 6 }}>
                  {roster.length === 0 ? (
                    <span className="form-hint">No Scout & Guide members in roster yet.</span>
                  ) : (
                    roster.map((m) => {
                      const uid = m.id || m._id || '';
                      return (
                        <button
                          key={uid}
                          type="button"
                          className={`pill-tab ${patrolMemberIds.includes(uid) ? 'active' : ''}`}
                          onClick={() => toggleMemberSelection(patrolMemberIds, uid, setPatrolMemberIds)}
                        >
                          {m.name}
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
              <button type="submit" className="btn btn-green btn-sm" style={{ alignSelf: 'flex-start' }}>
                <Plus size={14} /> Add Patrol
              </button>
            </form>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Patrol</th>
                    <th>Patrol Leader (PL)</th>
                    <th>Asst. Leader (APL)</th>
                    <th>Members</th>
                    <th>Points</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {patrols.map((p) => {
                    const plLabel =
                      p.leader && typeof p.leader === 'object' ? p.leader.name : p.leaderName || '—';
                    const aplLabel =
                      p.secondLeader && typeof p.secondLeader === 'object'
                        ? p.secondLeader.name
                        : p.secondLeaderName || '—';
                    return (
                      <tr key={p._id}>
                        <td>
                          <strong>{p.name}</strong>
                          <div className="form-hint">{getSectionLabel(p.section)}</div>
                        </td>
                        <td>{plLabel}</td>
                        <td>{aplLabel}</td>
                        <td>{p.members?.length ?? 0}</td>
                        <td><strong>{p.points}</strong></td>
                        <td>
                          <div className="flex-row" style={{ gap: 6 }}>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => openEditPatrol(p)}
                            >
                              <Pencil size={13} /> Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={async () => {
                                await patrolService.update(p._id, { points: p.points + 10 });
                                await loadTabData('patrols');
                              }}
                            >
                              +10 pts
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={async () => {
                                await patrolService.remove(p._id);
                                await loadTabData('patrols');
                              }}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <Modal
              open={Boolean(editingPatrol)}
              title={`Edit Patrol: ${editingPatrol?.name || ''}`}
              onClose={() => setEditingPatrol(null)}
              wide
            >
              <form className="stack-md" onSubmit={handleUpdatePatrol}>
                <div className="grid-2">
                  <div className="form-field">
                    <label className="form-label">Patrol Name</label>
                    <input
                      className="form-input"
                      required
                      value={editPatrolName}
                      onChange={(e) => setEditPatrolName(e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Section</label>
                    <select
                      className="form-select"
                      value={editPatrolSection}
                      onChange={(e) => setEditPatrolSection(e.target.value as SectionType)}
                    >
                      <option value="cub_bulbul">Cubs & Bulbuls</option>
                      <option value="scout_guide">Scouts & Guides</option>
                      <option value="rover_ranger">Rovers & Rangers</option>
                    </select>
                  </div>
                </div>
                <div className="grid-2">
                  <div className="form-field">
                    <label className="form-label">Motto</label>
                    <input
                      className="form-input"
                      value={editPatrolMotto}
                      onChange={(e) => setEditPatrolMotto(e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Weekly Duties (comma-separated)</label>
                    <input
                      className="form-input"
                      value={editPatrolDuties}
                      onChange={(e) => setEditPatrolDuties(e.target.value)}
                    />
                  </div>
                </div>
                <div className="grid-3">
                  <div className="form-field">
                    <label className="form-label">Points</label>
                    <input
                      className="form-input"
                      type="number"
                      min={0}
                      value={editPatrolPoints}
                      onChange={(e) => setEditPatrolPoints(Number(e.target.value))}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Attendance %</label>
                    <input
                      className="form-input"
                      type="number"
                      min={0}
                      max={100}
                      value={editPatrolAttendance}
                      onChange={(e) => setEditPatrolAttendance(Number(e.target.value))}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Badge Count</label>
                    <input
                      className="form-input"
                      type="number"
                      min={0}
                      value={editPatrolBadges}
                      onChange={(e) => setEditPatrolBadges(Number(e.target.value))}
                    />
                  </div>
                </div>
                <div className="grid-2">
                  <div className="form-field">
                    <label className="form-label">Patrol Leader (PL)</label>
                    <select
                      className="form-select"
                      value={editPatrolLeaderId}
                      onChange={(e) => setEditPatrolLeaderId(e.target.value)}
                    >
                      <option value="">-- Unassigned --</option>
                      {roster.map((m) => {
                        const uid = m.id || m._id || '';
                        return (
                          <option key={uid} value={uid}>
                            {m.name} ({m.scoutId})
                          </option>
                        );
                      })}
                    </select>
                  </div>
                  <div className="form-field">
                    <label className="form-label">Assistant Patrol Leader (APL)</label>
                    <select
                      className="form-select"
                      value={editPatrolAplId}
                      onChange={(e) => setEditPatrolAplId(e.target.value)}
                    >
                      <option value="">-- Unassigned --</option>
                      {roster.map((m) => {
                        const uid = m.id || m._id || '';
                        return (
                          <option key={uid} value={uid}>
                            {m.name} ({m.scoutId})
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>
                <div className="form-field">
                  <label className="form-label">Members (click to toggle)</label>
                  <div className="flex-row" style={{ gap: 6 }}>
                    {roster.map((m) => {
                      const uid = m.id || m._id || '';
                      return (
                        <button
                          key={uid}
                          type="button"
                          className={`pill-tab ${editPatrolMemberIds.includes(uid) ? 'active' : ''}`}
                          onClick={() =>
                            toggleMemberSelection(editPatrolMemberIds, uid, setEditPatrolMemberIds)
                          }
                        >
                          {m.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <button type="submit" className="btn btn-green">
                  Save Patrol Changes
                </button>
              </form>
            </Modal>
          </div>
        )}

        {activeTab === 'quartermaster' && (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Loan ID</th>
                  <th>Item</th>
                  <th>Borrower</th>
                  <th>Qty</th>
                  <th>Status</th>
                  <th>Update</th>
                </tr>
              </thead>
              <tbody>
                {loans.map((loan) => (
                  <tr key={loan._id}>
                    <td><code>{loan.loanId}</code></td>
                    <td>{typeof loan.item === 'object' ? loan.item.name : loan.item}</td>
                    <td>{typeof loan.borrower === 'object' ? loan.borrower.name : loan.borrower}</td>
                    <td>{loan.quantity}</td>
                    <td>
                      <span className={`badge-pill ${getStatusBadgeClass(loan.status)}`}>{loan.status}</span>
                    </td>
                    <td>
                      <div className="flex-row" style={{ gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={async () => {
                            await quartermasterService.updateLoanStatus(loan._id, 'issued');
                            await loadTabData('quartermaster');
                          }}
                        >
                          Issue
                        </button>
                        <button
                          type="button"
                          className="btn btn-green btn-sm"
                          onClick={async () => {
                            await quartermasterService.updateLoanStatus(loan._id, 'returned');
                            await loadTabData('quartermaster');
                          }}
                        >
                          Return
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'announcements' && (
          <div className="stack-lg">
            <form className="card card-padded stack-sm" onSubmit={handleCreateAnnouncement}>
              <div className="grid-3">
                <input
                  className="form-input"
                  required
                  placeholder="Notice Title"
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                />
                <input
                  className="form-input"
                  required
                  placeholder="Notice Message"
                  value={annMessage}
                  onChange={(e) => setAnnMessage(e.target.value)}
                />
                <select
                  className="form-select"
                  value={annPriority}
                  onChange={(e) => setAnnPriority(e.target.value as 'normal' | 'high' | 'urgent')}
                >
                  <option value="normal">Normal</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>
              <button type="submit" className="btn btn-green" style={{ alignSelf: 'flex-start' }}>
                Publish Notice
              </button>
            </form>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Message</th>
                    <th>Priority</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {announcements.map((a) => (
                    <tr key={a._id}>
                      <td><strong>{a.title}</strong></td>
                      <td>{a.message}</td>
                      <td><span className="badge-pill badge-gold">{a.priority}</span></td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={async () => {
                            await announcementService.remove(a._id);
                            await loadTabData('announcements');
                          }}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'team' && (
          <div className="stack-lg">
            {isAdmin && (
              <form className="card card-padded stack-md" onSubmit={handleCreateTeamMember}>
                <h2 style={{ color: 'var(--color-navy)', fontSize: 'var(--text-lg)' }}>
                  Add Team Member
                </h2>
                <div className="grid-3">
                  <div className="form-field">
                    <label className="form-label">Name</label>
                    <input
                      className="form-input"
                      required
                      placeholder="Full name"
                      value={teamName}
                      onChange={(e) => setTeamName(e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Roles (comma-separated)</label>
                    <input
                      className="form-input"
                      required
                      placeholder="Lead Developer, UI/UX Reviewer"
                      value={teamRolesInput}
                      onChange={(e) => setTeamRolesInput(e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Group</label>
                    <select
                      className="form-select"
                      value={teamGroup}
                      onChange={(e) => setTeamGroup(e.target.value as 'tech_team' | 'leadership' | 'alumni')}
                    >
                      <option value="tech_team">Tech Team</option>
                      <option value="leadership">Leadership</option>
                      <option value="alumni">Alumni</option>
                    </select>
                  </div>
                </div>
                <div className="grid-2">
                  <div className="form-field">
                    <label className="form-label">Scout Rank / Batch</label>
                    <input
                      className="form-input"
                      placeholder="Rover Scout - Rashtrapati Awardee (2022)"
                      value={teamRank}
                      onChange={(e) => setTeamRank(e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Contributions</label>
                    <input
                      className="form-input"
                      placeholder="Architecture, UI/UX, APIs..."
                      value={teamContributions}
                      onChange={(e) => setTeamContributions(e.target.value)}
                    />
                  </div>
                </div>
                <div className="grid-2">
                  <div className="form-field">
                    <label className="form-label">GitHub Profile URL or Username</label>
                    <input
                      className="form-input"
                      placeholder="https://github.com/username or username"
                      value={teamGithub}
                      onChange={(e) => setTeamGithub(e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">LinkedIn Profile URL or Username</label>
                    <input
                      className="form-input"
                      placeholder="https://linkedin.com/in/username"
                      value={teamLinkedin}
                      onChange={(e) => setTeamLinkedin(e.target.value)}
                    />
                  </div>
                </div>
                <div className="grid-2">
                  <div className="form-field">
                    <label className="form-label">Upload Member Photo (Cloudinary)</label>
                    <input
                      className="form-input"
                      type="file"
                      accept="image/*"
                      onChange={(e) => setTeamPhotoFile(e.target.files?.[0] ?? null)}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Or Photo URL</label>
                    <input
                      className="form-input"
                      type="url"
                      placeholder="https://..."
                      value={teamPhotoUrl}
                      onChange={(e) => setTeamPhotoUrl(e.target.value)}
                    />
                  </div>
                </div>
                <div className="form-field">
                  <label className="form-label">Categories (select one or more)</label>
                  <div className="flex-row" style={{ gap: 8 }}>
                    {TEAM_CATEGORY_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        className={`pill-tab ${teamCategories.includes(opt.value) ? 'active' : ''}`}
                        onClick={() => toggleCategory(teamCategories, opt.value, setTeamCategories)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                <button type="submit" className="btn btn-green btn-sm" style={{ alignSelf: 'flex-start' }}>
                  <Plus size={14} /> Add Member
                </button>
              </form>
            )}

            <div className="card card-padded stack-md">
              <div className="flex-between">
                <h2 style={{ color: 'var(--color-navy)', fontSize: 'var(--text-lg)' }}>
                  Dev Team Applications ({devApplications.length})
                </h2>
                <span className="badge-pill badge-neutral">
                  Pending: {devApplications.filter((a) => a.status === 'pending').length}
                </span>
              </div>
              {devApplications.length === 0 ? (
                <p className="form-hint">No dev team applications yet. Share <code>/join-dev-team</code> with interested Scouts & alumni.</p>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Ref ID</th>
                        <th>Applicant</th>
                        <th>Tracks & Skills</th>
                        <th>Links</th>
                        <th>Motivation</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {devApplications.map((app) => (
                        <tr key={app._id}>
                          <td><strong>{app.applicationId}</strong></td>
                          <td>
                            <div style={{ fontWeight: 600 }}>{app.fullName}</div>
                            <div className="form-hint">{app.email}</div>
                            <div className="form-hint">{app.phone}</div>
                            <div className="form-hint">
                              {app.scoutStatus.replace('_', ' ')}
                              {app.scoutIdOrBatch ? ` • ${app.scoutIdOrBatch}` : ''}
                            </div>
                          </td>
                          <td>
                            <div className="flex-row" style={{ gap: 4 }}>
                              {app.categories.map((cat) => (
                                <span key={cat} className="badge-pill badge-neutral">
                                  {TEAM_CATEGORY_OPTIONS.find((o) => o.value === cat)?.label || cat}
                                </span>
                              ))}
                            </div>
                            {app.skills.length > 0 && (
                              <div className="form-hint" style={{ marginTop: 4 }}>
                                {app.skills.join(', ')}
                              </div>
                            )}
                            {app.availability && (
                              <div className="form-hint">{app.availability}</div>
                            )}
                          </td>
                          <td>
                            <div className="flex-row" style={{ gap: 6 }}>
                              {app.githubUrl && (
                                <a href={app.githubUrl} target="_blank" rel="noreferrer" className="badge-pill badge-navy">
                                  GitHub
                                </a>
                              )}
                              {app.linkedinUrl && (
                                <a href={app.linkedinUrl} target="_blank" rel="noreferrer" className="badge-pill badge-blue">
                                  LinkedIn
                                </a>
                              )}
                              {app.portfolioUrl && (
                                <a href={app.portfolioUrl} target="_blank" rel="noreferrer" className="badge-pill badge-neutral">
                                  Site
                                </a>
                              )}
                              {!app.githubUrl && !app.linkedinUrl && !app.portfolioUrl && (
                                <span className="form-hint">—</span>
                              )}
                            </div>
                          </td>
                          <td style={{ maxWidth: 260 }}>
                            <div style={{ fontSize: 'var(--text-xs)' }}>{app.motivation}</div>
                            {app.experience && (
                              <div className="form-hint" style={{ marginTop: 4 }}>
                                Exp: {app.experience}
                              </div>
                            )}
                          </td>
                          <td>
                            <span className={`badge-pill ${getStatusBadgeClass(app.status)}`}>
                              {app.status}
                            </span>
                          </td>
                          <td>
                            <div className="flex-row" style={{ gap: 6 }}>
                              {app.status === 'pending' && (
                                <>
                                  <button
                                    type="button"
                                    className="btn btn-green btn-sm"
                                    onClick={() => handleDevApplicationDecision(app._id, 'approved', true)}
                                  >
                                    <Check size={13} /> Approve & Add
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-outline btn-sm"
                                    onClick={() => handleDevApplicationDecision(app._id, 'rejected', false)}
                                  >
                                    <X size={13} /> Reject
                                  </button>
                                </>
                              )}
                              {isAdmin && (
                                <button
                                  type="button"
                                  className="btn btn-danger btn-sm"
                                  onClick={async () => {
                                    await devApplicationService.remove(app._id);
                                    await loadTabData('team');
                                  }}
                                >
                                  <Trash2 size={13} />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Roles</th>
                    <th>Group</th>
                    <th>Categories</th>
                    <th>Links</th>
                    {isAdmin && <th>Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {team.map((m) => (
                    <tr key={m._id}>
                      <td>
                        <div className="flex-row" style={{ gap: 10 }}>
                          <DynamicImage
                            src={m.photoUrl}
                            alt={m.name}
                            className="admin-avatar"
                            fallbackLabel={m.name.slice(0, 2).toUpperCase()}
                            square
                          />
                          <strong>{m.name}</strong>
                        </div>
                      </td>
                      <td>
                        <div className="flex-row" style={{ gap: 4 }}>
                          {getTeamRoles(m).map((roleLabel) => (
                            <span key={roleLabel} className="badge-pill badge-green">
                              {roleLabel}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td>{m.group}</td>
                      <td>
                        <div className="flex-row" style={{ gap: 4 }}>
                          {getTeamCategories(m).length === 0 ? (
                            <span className="form-hint">—</span>
                          ) : (
                            getTeamCategories(m).map((cat) => (
                              <span key={cat} className="badge-pill badge-neutral">
                                {TEAM_CATEGORY_OPTIONS.find((o) => o.value === cat)?.label || cat}
                              </span>
                            ))
                          )}
                        </div>
                      </td>
                      <td>
                        <div className="flex-row" style={{ gap: 6 }}>
                          {m.githubUrl ? (
                            <a href={m.githubUrl} target="_blank" rel="noreferrer" className="badge-pill badge-navy">
                              GitHub
                            </a>
                          ) : null}
                          {m.linkedinUrl ? (
                            <a href={m.linkedinUrl} target="_blank" rel="noreferrer" className="badge-pill badge-blue">
                              LinkedIn
                            </a>
                          ) : null}
                          {!m.githubUrl && !m.linkedinUrl && <span className="form-hint">—</span>}
                        </div>
                      </td>
                      {isAdmin && (
                        <td>
                          <div className="flex-row" style={{ gap: 6 }}>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => openEditTeamMember(m)}
                            >
                              <Pencil size={13} /> Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={async () => {
                                await teamService.remove(m._id);
                                await loadTabData('team');
                              }}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Modal
              open={Boolean(editingMember)}
              title={`Edit Team Member: ${editingMember?.name || ''}`}
              onClose={() => setEditingMember(null)}
            >
              <form className="stack-md" onSubmit={handleUpdateTeamMember}>
                <div className="form-field">
                  <label className="form-label">Name</label>
                  <input
                    className="form-input"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Roles (comma-separated)</label>
                  <input
                    className="form-input"
                    required
                    placeholder="Lead Developer, Backend Architect"
                    value={editRolesInput}
                    onChange={(e) => setEditRolesInput(e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Group</label>
                  <select
                    className="form-select"
                    value={editGroup}
                    onChange={(e) => setEditGroup(e.target.value as 'tech_team' | 'leadership' | 'alumni')}
                  >
                    <option value="tech_team">Tech Team</option>
                    <option value="leadership">Leadership</option>
                    <option value="alumni">Alumni</option>
                  </select>
                </div>
                <div className="form-field">
                  <label className="form-label">Scout Rank / Batch</label>
                  <input
                    className="form-input"
                    value={editRank}
                    onChange={(e) => setEditRank(e.target.value)}
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Contributions</label>
                  <input
                    className="form-input"
                    value={editContributions}
                    onChange={(e) => setEditContributions(e.target.value)}
                  />
                </div>
                <div className="grid-2">
                  <div className="form-field">
                    <label className="form-label">GitHub URL or Username</label>
                    <input
                      className="form-input"
                      placeholder="https://github.com/username"
                      value={editGithub}
                      onChange={(e) => setEditGithub(e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">LinkedIn URL or Username</label>
                    <input
                      className="form-input"
                      placeholder="https://linkedin.com/in/username"
                      value={editLinkedin}
                      onChange={(e) => setEditLinkedin(e.target.value)}
                    />
                  </div>
                </div>
                <div className="grid-2">
                  <div className="form-field">
                    <label className="form-label">Upload New Photo (Cloudinary)</label>
                    <input
                      className="form-input"
                      type="file"
                      accept="image/*"
                      onChange={(e) => setEditPhotoFile(e.target.files?.[0] ?? null)}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label">Or Photo URL</label>
                    <input
                      className="form-input"
                      type="url"
                      placeholder="https://..."
                      value={editPhotoUrl}
                      onChange={(e) => setEditPhotoUrl(e.target.value)}
                    />
                  </div>
                </div>
                <div className="form-field">
                  <label className="form-label">Categories (select one or more)</label>
                  <div className="flex-row" style={{ gap: 8 }}>
                    {TEAM_CATEGORY_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        className={`pill-tab ${editCategories.includes(opt.value) ? 'active' : ''}`}
                        onClick={() => toggleCategory(editCategories, opt.value, setEditCategories)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                <button type="submit" className="btn btn-green">
                  Save Changes
                </button>
              </form>
            </Modal>
          </div>
        )}

        {activeTab === 'content' && <ContentEditorPanel initialPageKey={initialCmsPage} />}
      </main>
    </div>
  );
}
