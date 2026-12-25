import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award } from 'lucide-react';
import { formatDate } from '../helper/formatDate.helper';
import { getSectionBadgeClass, getSectionLabel } from '../helper/sectionColor.helper';
import { useSiteContent } from '../hooks/useSiteContent';
import { badgeService } from '../services/badge.service';
import type { BadgeRequestItem } from '../types/domain.types';
import './Achievements.css';

export function AchievementsPage() {
  const { getText } = useSiteContent();
  const [honors, setHonors] = useState<BadgeRequestItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    badgeService
      .getHonors()
      .then((data) => {
        if (active) {
          setHonors(data);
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
            <Link to="/events-gallery">Events & Gallery</Link>
            <span>/</span>
            <span>Achievements</span>
          </div>
          <h1>{getText('events', 'achievementsTitle')}</h1>
          <p>{getText('events', 'achievementsSubtitle')}</p>
        </div>
      </section>

      <section className="page-section">
        <div className="container">
          {loading ? (
            <div className="grid-3">
              <div className="skeleton" style={{ height: 150 }} />
              <div className="skeleton" style={{ height: 150 }} />
            </div>
          ) : honors.length === 0 ? (
            <div className="empty-state">
              <Award size={32} style={{ margin: '0 auto 10px', color: 'var(--color-gold)' }} />
              <h3>Verified Honors Roll Coming Soon</h3>
              <p>Approved Rashtrapati, Rajya Puraskar, and Golden Arrow awards are displayed here automatically.</p>
            </div>
          ) : (
            <div className="grid-3">
              {honors.map((honor) => {
                const recipient = typeof honor.user === 'object' ? honor.user : null;
                return (
                  <article key={honor._id} className="honor-card">
                    <div className="flex-between">
                      <span className="badge-pill badge-gold">
                        <Award size={13} /> {honor.stage.replace(/_/g, ' ')}
                      </span>
                      {honor.batchYear && <span className="form-hint">Batch {honor.batchYear}</span>}
                    </div>
                    <h3 style={{ color: 'var(--color-navy)' }}>{honor.badgeName}</h3>
                    <p style={{ fontWeight: 600 }}>{recipient?.name || 'Awardee'}</p>
                    <div className="flex-row">
                      <span className={`badge-pill ${getSectionBadgeClass(honor.section)}`}>
                        {getSectionLabel(honor.section)}
                      </span>
                      {recipient?.scoutId && <span className="form-hint">{recipient.scoutId}</span>}
                    </div>
                    <p className="form-hint">Awarded: {formatDate(honor.awardedDate)}</p>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
