import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Clock, ExternalLink, MapPin } from 'lucide-react';
import { DynamicImage } from '../components/common/DynamicImage';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useSiteContent } from '../hooks/useSiteContent';
import { teamService } from '../services/team.service';
import type { TeamMemberItem } from '../types/domain.types';
import './About.css';

export function AboutPage() {
  const { getText, getImage } = useSiteContent();
  const isMobile = useMediaQuery('(max-width: 767px)');
  const [leadership, setLeadership] = useState<TeamMemberItem[]>([]);
  const [alumni, setAlumni] = useState<TeamMemberItem[]>([]);
  const [openMilestone, setOpenMilestone] = useState<number>(0);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      teamService.list({ group: 'leadership' }),
      teamService.list({ group: 'alumni' }),
    ]).then(([leadRes, alumRes]) => {
      if (!active) {
        return;
      }
      if (leadRes.status === 'fulfilled') {
        setLeadership(leadRes.value);
      }
      if (alumRes.status === 'fulfilled') {
        setAlumni(alumRes.value);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const milestones = [
    {
      year: getText('about', 'm1Year'),
      title: getText('about', 'm1Title'),
      desc: getText('about', 'm1Desc'),
    },
    {
      year: getText('about', 'm2Year'),
      title: getText('about', 'm2Title'),
      desc: getText('about', 'm2Desc'),
    },
    {
      year: getText('about', 'm3Year'),
      title: getText('about', 'm3Title'),
      desc: getText('about', 'm3Desc'),
    },
    {
      year: getText('about', 'm4Year'),
      title: getText('about', 'm4Title'),
      desc: getText('about', 'm4Desc'),
    },
  ];

  return (
    <div>
      <section className="page-hero-band">
        <div className="container">
          <div className="page-breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <span>About Us</span>
          </div>
          <h1>{getText('about', 'pageTitle')}</h1>
          <p>{getText('about', 'pageSubtitle')}</p>
        </div>
      </section>

      <section className="page-section">
        <div className="container">
          <div className="card card-padded about-heritage-grid">
            <div className="stack-md">
              <h2 style={{ color: 'var(--color-navy)' }}>{getText('about', 'heritageTitle')}</h2>
              <p style={{ color: 'var(--text-secondary)' }}>{getText('about', 'heritageBody1')}</p>
              <p style={{ color: 'var(--text-secondary)' }}>{getText('about', 'heritageBody2')}</p>
            </div>
            <DynamicImage
              src={getImage('about', 'heritagePhotoUrl')}
              alt={getText('about', 'heritageTitle')}
              className="about-heritage-img"
            />
          </div>
        </div>
      </section>

      <section className="page-section-sm">
        <div className="container">
          <div className="section-header">
            <h2>{getText('about', 'timelineTitle')}</h2>
          </div>

          {isMobile ? (
            <div className="stack-sm">
              {milestones.map((m, idx) => (
                <div key={m.year} className="accordion-item">
                  <button
                    type="button"
                    className="accordion-trigger"
                    onClick={() => setOpenMilestone(openMilestone === idx ? -1 : idx)}
                  >
                    <span>
                      {m.year}: {m.title}
                    </span>
                    <ChevronDown size={18} />
                  </button>
                  {openMilestone === idx && (
                    <div className="accordion-content">
                      <p style={{ paddingTop: 12 }}>{m.desc}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="timeline-desktop">
              {milestones.map((m) => (
                <div key={m.year} className="timeline-node">
                  <span className="timeline-dot" aria-hidden="true" />
                  <div className="timeline-node__year">{m.year}</div>
                  <div className="timeline-node__title">{m.title}</div>
                  <p className="timeline-node__desc">{m.desc}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="page-section" id="leadership">
        <div className="container about-bottom-grid">
          <div className="stack-lg">
            <div>
              <h2 style={{ color: 'var(--color-navy)', marginBottom: 16 }}>
                {getText('about', 'leadershipTitle')}
              </h2>
              {leadership.length === 0 ? (
                <div className="empty-state">
                  <p>Leadership profiles will populate automatically from the Team directory.</p>
                </div>
              ) : (
                <div className="grid-2">
                  {leadership.map((member) => (
                    <div key={member._id} className="leader-card">
                      <DynamicImage
                        src={member.photoUrl}
                        alt={member.name}
                        className="leader-avatar"
                        fallbackLabel={member.name.slice(0, 2).toUpperCase()}
                        square
                      />
                      <div>
                        <strong style={{ color: 'var(--color-navy)' }}>{member.name}</strong>
                        <p className="form-hint">{member.role}</p>
                        {member.scoutRankOrBatch && (
                          <span className="badge-pill badge-navy" style={{ marginTop: 6 }}>
                            {member.scoutRankOrBatch}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div id="alumni">
              <h2 style={{ color: 'var(--color-navy)', marginBottom: 16 }}>
                {getText('about', 'alumniTitle')}
              </h2>
              {alumni.length === 0 ? (
                <div className="empty-state">
                  <p>Old Scouts Guild & alumni mentors can be added from the Admin Portal.</p>
                </div>
              ) : (
                <div className="grid-2">
                  {alumni.map((member) => (
                    <div key={member._id} className="leader-card">
                      <DynamicImage
                        src={member.photoUrl}
                        alt={member.name}
                        className="leader-avatar"
                        fallbackLabel={member.name.slice(0, 2).toUpperCase()}
                        square
                      />
                      <div>
                        <strong>{member.name}</strong>
                        <p className="form-hint">{member.role}</p>
                        {member.contributions && <p className="form-hint">{member.contributions}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="card card-padded stack-md" id="location">
            <h2 style={{ color: 'var(--color-navy)' }}>{getText('about', 'locationTitle')}</h2>
            <DynamicImage
              src={getImage('about', 'denPhotoUrl')}
              alt={getText('about', 'locationTitle')}
              className="about-heritage-img"
            />
            <div className="flex-row" style={{ alignItems: 'flex-start' }}>
              <MapPin size={18} color="var(--color-navy)" />
              <span style={{ flex: 1, fontSize: 'var(--text-sm)' }}>
                {getText('about', 'locationAddress')}
              </span>
            </div>
            <div className="flex-row" style={{ alignItems: 'flex-start' }}>
              <Clock size={18} color="var(--color-green)" />
              <span style={{ flex: 1, fontSize: 'var(--text-sm)' }}>
                {getText('about', 'locationTimings')}
              </span>
            </div>
            <p className="form-hint">{getText('about', 'locationNote')}</p>
            <a
              href={getText('about', 'locationMapUrl')}
              target="_blank"
              rel="noreferrer"
              className="btn btn-primary"
            >
              Open Directions <ExternalLink size={16} />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
