import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Calendar, LogOut, Package } from 'lucide-react';
import { formatDate } from '../helper/formatDate.helper';
import { getSectionBadgeClass, getSectionLabel, getStatusBadgeClass } from '../helper/sectionColor.helper';
import { useAuth } from '../hooks/useAuth';
import { badgeService } from '../services/badge.service';
import { eventService } from '../services/event.service';
import { quartermasterService } from '../services/quartermaster.service';
import type { BadgeRequestItem, EquipmentLoanItem, EventItem } from '../types/domain.types';
import './MemberDashboard.css';

export function MemberDashboardPage() {
  const { user, logout, isLeaderOrAdmin } = useAuth();
  const [badges, setBadges] = useState<{
    summary: { total: number; approved: number; pending: number; revision: number };
    requests: BadgeRequestItem[];
  }>({ summary: { total: 0, approved: 0, pending: 0, revision: 0 }, requests: [] });
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loans, setLoans] = useState<EquipmentLoanItem[]>([]);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      badgeService.getMyProgress(),
      eventService.list({ status: 'upcoming', limit: 6 }),
      quartermasterService.getMyLoans(),
    ]).then(([bRes, eRes, lRes]) => {
      if (!active) {
        return;
      }
      if (bRes.status === 'fulfilled') {
        setBadges(bRes.value);
      }
      if (eRes.status === 'fulfilled') {
        setEvents(eRes.value.items);
      }
      if (lRes.status === 'fulfilled') {
        setLoans(lRes.value);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const myEvents = events.filter((ev) =>
    ev.registrations.some((r) => {
      const uid = typeof r.user === 'string' ? r.user : r.user._id;
      return uid === user?.id || uid === user?._id;
    }),
  );

  return (
    <div>
      <section className="page-hero-band">
        <div className="container flex-between">
          <div>
            <h1>Welcome, {user?.name}</h1>
            <div className="flex-row" style={{ marginTop: 6 }}>
              <span className="badge-pill badge-navy">{user?.scoutId}</span>
              <span className={`badge-pill ${getSectionBadgeClass(user?.section)}`}>
                {getSectionLabel(user?.section || user?.role)}
              </span>
              {user?.rank && <span className="badge-pill badge-gold">{user.rank}</span>}
            </div>
          </div>
          <div className="flex-row">
            {isLeaderOrAdmin && (
              <Link to="/admin" className="btn btn-primary btn-sm">
                Open Admin Portal
              </Link>
            )}
            <button type="button" className="btn btn-outline btn-sm" onClick={logout}>
              <LogOut size={15} /> Sign Out
            </button>
          </div>
        </div>
      </section>

      <section className="page-section">
        <div className="container stack-lg">
          <div className="grid-4">
            <div className="kpi-card">
              <span className="kpi-card__label">Attendance</span>
              <span className="kpi-card__value">{user?.attendancePercent ?? 0}%</span>
            </div>
            <div className="kpi-card">
              <span className="kpi-card__label">Approved Badges</span>
              <span className="kpi-card__value">{badges.summary.approved}</span>
            </div>
            <div className="kpi-card">
              <span className="kpi-card__label">Pending Badges</span>
              <span className="kpi-card__value">{badges.summary.pending}</span>
            </div>
            <div className="kpi-card">
              <span className="kpi-card__label">Registered Camps</span>
              <span className="kpi-card__value">{myEvents.length}</span>
            </div>
          </div>

          <div className="grid-2">
            <div className="card card-padded stack-md">
              <div className="flex-between">
                <h2 style={{ color: 'var(--color-navy)', fontSize: 'var(--text-lg)' }}>
                  <Award size={18} style={{ display: 'inline', marginRight: 6 }} />
                  Badge Progress
                </h2>
                <Link to="/resources?tab=badges" className="btn btn-outline btn-sm">
                  Request Badge
                </Link>
              </div>
              {badges.requests.length === 0 ? (
                <p className="form-hint">No badge requests yet.</p>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Badge</th>
                        <th>Status</th>
                        <th>Remarks</th>
                      </tr>
                    </thead>
                    <tbody>
                      {badges.requests.map((req) => (
                        <tr key={req._id}>
                          <td><strong>{req.badgeName}</strong></td>
                          <td>
                            <span className={`badge-pill ${getStatusBadgeClass(req.status)}`}>
                              {req.status}
                            </span>
                          </td>
                          <td>{req.remarks || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="stack-md">
              <div className="card card-padded stack-sm">
                <div className="flex-between">
                  <h2 style={{ color: 'var(--color-navy)', fontSize: 'var(--text-lg)' }}>
                    <Calendar size={18} style={{ display: 'inline', marginRight: 6 }} />
                    My Registered Camps
                  </h2>
                  <Link to="/events-gallery" className="btn btn-outline btn-sm">
                    Browse
                  </Link>
                </div>
                {myEvents.length === 0 ? (
                  <p className="form-hint">You have not RSVPed to any upcoming events yet.</p>
                ) : (
                  myEvents.map((ev) => (
                    <div key={ev._id} className="flex-between" style={{ paddingBlock: 6 }}>
                      <span><strong>{ev.title}</strong></span>
                      <span className="form-hint">{formatDate(ev.startDate)}</span>
                    </div>
                  ))
                )}
              </div>

              <div className="card card-padded stack-sm">
                <div className="flex-between">
                  <h2 style={{ color: 'var(--color-navy)', fontSize: 'var(--text-lg)' }}>
                    <Package size={18} style={{ display: 'inline', marginRight: 6 }} />
                    Quartermaster Loans
                  </h2>
                  <Link to="/resources?tab=quartermaster" className="btn btn-outline btn-sm">
                    Loan Desk
                  </Link>
                </div>
                {loans.length === 0 ? (
                  <p className="form-hint">No equipment loans requested.</p>
                ) : (
                  loans.map((loan) => (
                    <div key={loan._id} className="flex-between" style={{ paddingBlock: 6 }}>
                      <span>{typeof loan.item === 'object' ? loan.item.name : loan.item} (x{loan.quantity})</span>
                      <span className={`badge-pill ${getStatusBadgeClass(loan.status)}`}>{loan.status}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
