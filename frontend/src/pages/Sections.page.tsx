import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronDown, Trophy } from 'lucide-react';
import { DynamicImage } from '../components/common/DynamicImage';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { useSiteContent } from '../hooks/useSiteContent';
import { ADVANCEMENT_PATHWAYS } from '../utils/constants.util';
import './Sections.css';

type FilterTab = 'all' | 'cub_bulbul' | 'scout_guide' | 'rover_ranger';

export function SectionsPage() {
  const { getText, getImage } = useSiteContent();
  const [searchParams, setSearchParams] = useSearchParams();
  const isMobile = useMediaQuery('(max-width: 767px)');
  const initialTab = (searchParams.get('tab') as FilterTab) || 'all';
  const [activeTab, setActiveTab] = useState<FilterTab>(
    ['all', 'cub_bulbul', 'scout_guide', 'rover_ranger'].includes(initialTab) ? initialTab : 'all',
  );
  const [openAccordion, setOpenAccordion] = useState<string>('');

  const handleSelectTab = (tab: FilterTab) => {
    setActiveTab(tab);
    setSearchParams(tab === 'all' ? {} : { tab });
  };

  const units = [
    {
      key: 'cub_bulbul' as const,
      title: getText('sections', 'cubTitle'),
      ages: getText('sections', 'cubAges'),
      motto: getText('sections', 'cubMotto'),
      schedule: getText('sections', 'cubSchedule'),
      activities: getText('sections', 'cubActivities'),
      leader: getText('sections', 'cubLeader'),
      badgeClass: 'badge-blue',
      btnStyle: { backgroundColor: 'var(--color-cub-blue)', color: '#fff' },
      logoUrl: getImage('sections', 'cubLogoUrl'),
      pathway: ADVANCEMENT_PATHWAYS.cub_bulbul,
    },
    {
      key: 'scout_guide' as const,
      title: getText('sections', 'scoutTitle'),
      ages: getText('sections', 'scoutAges'),
      motto: getText('sections', 'scoutMotto'),
      schedule: getText('sections', 'scoutSchedule'),
      activities: getText('sections', 'scoutActivities'),
      leader: getText('sections', 'scoutLeader'),
      badgeClass: 'badge-green',
      btnStyle: { backgroundColor: 'var(--color-scout-green)', color: '#fff' },
      logoUrl: getImage('sections', 'scoutLogoUrl'),
      pathway: ADVANCEMENT_PATHWAYS.scout_guide,
    },
    {
      key: 'rover_ranger' as const,
      title: getText('sections', 'roverTitle'),
      ages: getText('sections', 'roverAges'),
      motto: getText('sections', 'roverMotto'),
      schedule: getText('sections', 'roverSchedule'),
      activities: getText('sections', 'roverActivities'),
      leader: getText('sections', 'roverLeader'),
      badgeClass: 'badge-maroon',
      btnStyle: { backgroundColor: 'var(--color-rover-maroon)', color: '#fff' },
      logoUrl: getImage('sections', 'roverLogoUrl'),
      pathway: ADVANCEMENT_PATHWAYS.rover_ranger,
    },
  ];

  const visibleUnits = activeTab === 'all' ? units : units.filter((u) => u.key === activeTab);

  return (
    <div>
      <section className="page-hero-band">
        <div className="container">
          <div className="page-breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <span>Our Sections</span>
          </div>
          <h1>{getText('sections', 'pageTitle')}</h1>
          <p>{getText('sections', 'pageSubtitle')}</p>
        </div>
      </section>

      <section className="page-section">
        <div className="container">
          <div className="pill-tabs" role="tablist">
            <button
              type="button"
              className={`pill-tab ${activeTab === 'all' ? 'active' : ''}`}
              onClick={() => handleSelectTab('all')}
            >
              All Sections (3)
            </button>
            <button
              type="button"
              className={`pill-tab ${activeTab === 'cub_bulbul' ? 'active' : ''}`}
              onClick={() => handleSelectTab('cub_bulbul')}
            >
              Cubs & Bulbuls
            </button>
            <button
              type="button"
              className={`pill-tab ${activeTab === 'scout_guide' ? 'active' : ''}`}
              onClick={() => handleSelectTab('scout_guide')}
            >
              Scouts & Guides
            </button>
            <button
              type="button"
              className={`pill-tab ${activeTab === 'rover_ranger' ? 'active' : ''}`}
              onClick={() => handleSelectTab('rover_ranger')}
            >
              Rovers & Rangers
            </button>
            <Link to="/patrols" className="pill-tab">
              <Trophy size={14} /> Patrol Corner
            </Link>
          </div>

          <div className={visibleUnits.length === 1 ? 'grid-2' : 'grid-3'}>
            {visibleUnits.map((unit) => {
              const isExpanded = !isMobile || openAccordion === unit.key;
              return (
                <article key={unit.key} className="unit-card">
                  <div className={`unit-card__header unit-card__header--${unit.key}`}>
                    <DynamicImage
                      src={unit.logoUrl}
                      alt={`${unit.title} emblem`}
                      className="unit-card__emblem"
                      fallbackLabel={unit.title.slice(0, 2)}
                    />
                    <div>
                      <h2>{unit.title}</h2>
                      <span>{unit.ages}</span>
                    </div>
                  </div>
                  <div className="unit-card__body">
                    <p className="unit-meta-row">
                      <strong>Motto:</strong> &ldquo;{unit.motto}&rdquo;
                    </p>
                    <p className="unit-meta-row">
                      <strong>Meeting:</strong> {unit.schedule}
                    </p>
                    <p className="unit-meta-row">
                      <strong>Key Activities:</strong> {unit.activities}
                    </p>

                    {isMobile ? (
                      <div className="accordion-item">
                        <button
                          type="button"
                          className="accordion-trigger"
                          onClick={() => setOpenAccordion(openAccordion === unit.key ? '' : unit.key)}
                        >
                          <span>View Advancement Pathway</span>
                          <ChevronDown size={16} />
                        </button>
                        {isExpanded && (
                          <div className="accordion-content">
                            <div className="pathway-list" style={{ paddingTop: 12 }}>
                              {unit.pathway.map((stage) => (
                                <span key={stage} className={`badge-pill ${unit.badgeClass}`}>
                                  {stage}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div>
                        <strong style={{ fontSize: 'var(--text-sm)', display: 'block', marginBottom: 8 }}>
                          Advancement Pathway:
                        </strong>
                        <div className="pathway-list">
                          {unit.pathway.map((stage) => (
                            <span key={stage} className={`badge-pill ${unit.badgeClass}`}>
                              {stage}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    <p className="form-hint" style={{ marginTop: 'auto' }}>
                      Unit Leader: {unit.leader}
                    </p>
                    <Link to={`/join?section=${unit.key}`} className="btn" style={unit.btnStyle}>
                      Join {unit.title}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="page-section-sm">
        <div className="container">
          <div className="patrol-banner">
            <div>
              <h2 style={{ color: 'var(--color-navy)', marginBottom: 4 }}>
                {getText('sections', 'patrolsBannerTitle')}
              </h2>
              <p className="form-hint" style={{ fontSize: 'var(--text-sm)' }}>
                {getText('sections', 'patrolsBannerSubtitle')}
              </p>
            </div>
            <Link to="/patrols" className="btn btn-gold">
              <Trophy size={16} /> View Leaderboard
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
