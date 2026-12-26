import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Shield, Trophy, Users } from 'lucide-react';
import { getSectionBadgeClass, getSectionLabel } from '../helper/sectionColor.helper';
import { patrolService } from '../services/patrol.service';
import type { PatrolItem, PatrolMemberRef, TroopLeadershipInfo } from '../types/domain.types';
import './Patrols.css';

function getRefName(ref?: PatrolMemberRef | string | null, fallbackName?: string): string {
  if (ref && typeof ref === 'object' && ref.name) {
    return `${ref.name}${ref.scoutId ? ` (${ref.scoutId})` : ''}`;
  }
  return fallbackName || '—';
}

export function PatrolsPage() {
  const [patrols, setPatrols] = useState<PatrolItem[]>([]);
  const [troop, setTroop] = useState<TroopLeadershipInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.allSettled([patrolService.list(), patrolService.getTroopLeadership()])
      .then(([patrolRes, troopRes]) => {
        if (!active) {
          return;
        }
        if (patrolRes.status === 'fulfilled') {
          setPatrols(patrolRes.value);
        }
        if (troopRes.status === 'fulfilled') {
          setTroop(troopRes.value);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      <section className="page-hero-band">
        <div className="container">
          <div className="page-breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <Link to="/sections">Sections</Link>
            <span>/</span>
            <span>Patrol Corner</span>
          </div>
          <h1>Patrol Corner & Inter-Patrol Leaderboard</h1>
          <p>Live trophy standings, Troop Command, Patrol Leaders, Assistant Leaders, and member rosters.</p>
        </div>
      </section>

      <section className="page-section">
        <div className="container stack-lg">
          {troop && (troop.troopLeaderName || troop.assistantTroopLeaderName) && (
            <div className="grid-2">
              <div className="card card-padded flex-row" style={{ gap: 14 }}>
                <Shield size={28} color="var(--color-navy)" />
                <div>
                  <span className="badge-pill badge-navy">Troop Leader (TL)</span>
                  <h3 style={{ color: 'var(--color-navy)', marginTop: 4 }}>
                    {troop.troopLeaderName || 'Unassigned'}
                  </h3>
                  {troop.troopLeaderScoutId && (
                    <span className="form-hint">{troop.troopLeaderScoutId}</span>
                  )}
                </div>
              </div>
              <div className="card card-padded flex-row" style={{ gap: 14 }}>
                <Users size={28} color="var(--color-green)" />
                <div>
                  <span className="badge-pill badge-green">Assistant Troop Leader (ATL)</span>
                  <h3 style={{ color: 'var(--color-navy)', marginTop: 4 }}>
                    {troop.assistantTroopLeaderName || 'Unassigned'}
                  </h3>
                  {troop.assistantTroopLeaderScoutId && (
                    <span className="form-hint">{troop.assistantTroopLeaderScoutId}</span>
                  )}
                </div>
              </div>
            </div>
          )}

          {loading ? (
            <div className="stack-md">
              <div className="skeleton" style={{ height: 64 }} />
              <div className="skeleton" style={{ height: 64 }} />
            </div>
          ) : patrols.length === 0 ? (
            <div className="empty-state">
              <Trophy size={32} style={{ margin: '0 auto 10px' }} />
              <h3>No Patrols Published Yet</h3>
              <p>Leaders and Admins can create patrols and assign roles from the Admin Portal.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Patrol</th>
                    <th>Section</th>
                    <th>Patrol Leader (PL)</th>
                    <th>Asst. Leader (APL)</th>
                    <th>Members</th>
                    <th>Points</th>
                    <th>Attendance</th>
                    <th>Badges</th>
                    <th>Weekly Duties</th>
                  </tr>
                </thead>
                <tbody>
                  {patrols.map((patrol, index) => {
                    const rank = patrol.rank ?? index + 1;
                    const members = patrol.members ?? [];
                    return (
                      <tr key={patrol._id}>
                        <td>
                          <span className={`patrol-rank ${rank <= 3 ? `patrol-rank--${rank}` : ''}`}>
                            {rank}
                          </span>
                        </td>
                        <td>
                          <strong>{patrol.name}</strong>
                          {patrol.motto && <div className="form-hint">{patrol.motto}</div>}
                        </td>
                        <td>
                          <span className={`badge-pill ${getSectionBadgeClass(patrol.section)}`}>
                            {getSectionLabel(patrol.section)}
                          </span>
                        </td>
                        <td>{getRefName(patrol.leader, patrol.leaderName)}</td>
                        <td>{getRefName(patrol.secondLeader, patrol.secondLeaderName)}</td>
                        <td>
                          <div className="stack-sm" style={{ gap: 4 }}>
                            <strong>{members.length}</strong>
                            {members.length > 0 && (
                              <div className="flex-row" style={{ gap: 4 }}>
                                {members.map((m, idx) => {
                                  const label = typeof m === 'object' ? m.name : m;
                                  const key = typeof m === 'object' ? m._id : `${m}-${idx}`;
                                  return (
                                    <span key={key} className="badge-pill badge-neutral">
                                      {label}
                                    </span>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </td>
                        <td>
                          <strong style={{ color: 'var(--color-navy)' }}>{patrol.points}</strong>
                        </td>
                        <td>{patrol.attendancePercent}%</td>
                        <td>{patrol.badgeCount}</td>
                        <td>
                          <div className="flex-row" style={{ gap: 4 }}>
                            {patrol.weeklyDuties.length === 0 ? (
                              <span className="form-hint">—</span>
                            ) : (
                              patrol.weeklyDuties.map((duty) => (
                                <span key={duty} className="badge-pill badge-neutral">
                                  {duty}
                                </span>
                              ))
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
