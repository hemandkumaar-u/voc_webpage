import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, ChevronRight, Clock, Compass, Tent, Users } from 'lucide-react';
import { cubEmblem, roverEmblem, scoutEmblem } from '../assets';
import { DynamicImage } from '../components/common/DynamicImage';
import { formatDate } from '../helper/formatDate.helper';
import { useSiteContent } from '../hooks/useSiteContent';
import { eventService } from '../services/event.service';
import { galleryService } from '../services/gallery.service';
import type { EventItem, GalleryItem } from '../types/domain.types';
import './Home.css';

export function HomePage() {
  const { getText, getImage } = useSiteContent();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      eventService.list({ status: 'upcoming', limit: 2 }),
      galleryService.listApproved({ limit: 2 }),
    ]).then(([eventRes, galleryRes]) => {
      if (!active) {
        return;
      }
      if (eventRes.status === 'fulfilled') {
        setEvents(eventRes.value.items);
      }
      if (galleryRes.status === 'fulfilled') {
        setGallery(galleryRes.value.items);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const stats = [
    { value: getText('home', 'stat1Value'), label: getText('home', 'stat1Label'), Icon: Clock },
    { value: getText('home', 'stat2Value'), label: getText('home', 'stat2Label'), Icon: Users },
    { value: getText('home', 'stat3Value'), label: getText('home', 'stat3Label'), Icon: Award },
    { value: getText('home', 'stat4Value'), label: getText('home', 'stat4Label'), Icon: Users },
  ];

  const sectionCards = [
    {
      key: 'cub_bulbul',
      title: getText('home', 'cubCardTitle'),
      desc: getText('home', 'cubCardDesc'),
      img: cubEmblem,
      variant: 'blue',
    },
    {
      key: 'scout_guide',
      title: getText('home', 'scoutCardTitle'),
      desc: getText('home', 'scoutCardDesc'),
      img: scoutEmblem,
      variant: 'green',
    },
    {
      key: 'rover_ranger',
      title: getText('home', 'roverCardTitle'),
      desc: getText('home', 'roverCardDesc'),
      img: roverEmblem,
      variant: 'maroon',
    },
  ];

  const fallbackThumb = getImage('home', 'heroBannerUrl');
  const heritageThumb = getImage('about', 'heritagePhotoUrl');

  return (
    <div>
      <section className="home-hero">
        <div className="home-hero__bg-wrap" aria-hidden="true">
          <DynamicImage
            src={getImage('home', 'heroBannerUrl')}
            alt={getText('home', 'heroTitle')}
            className="home-hero__bg-img"
            priority
          />
        </div>
        <div className="home-hero__wave-scrim" aria-hidden="true" />
        <svg
          className="home-hero__wave-svg"
          viewBox="0 0 800 460"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0,0 L565,0 C515,115 620,210 535,340 C495,400 505,435 520,460 L0,460 Z"
            fill="#132a44"
            fillOpacity="0.82"
          />
          <path
            d="M0,0 L515,0 C465,120 570,225 480,355 C445,405 450,435 462,460 L0,460 Z"
            fill="#132a44"
            fillOpacity="0.96"
          />
        </svg>

        <div className="container">
          <div className="home-hero__content">
            <h1>{getText('home', 'heroTitle')}</h1>
            <p className="home-hero__subtitle">{getText('home', 'heroSubtitle')}</p>
            <div className="home-hero__actions">
              <Link to="/sections" className="btn home-hero__btn-primary">
                <Compass size={17} />
                {getText('home', 'heroPrimaryCta')}
              </Link>
              <Link to="/events-gallery" className="btn home-hero__btn-secondary">
                <Tent size={17} />
                {getText('home', 'heroSecondaryCta')}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="home-stats-band">
        <div className="container">
          <div className="home-stats">
            {stats.map(({ value, label, Icon }) => (
              <div key={label} className="home-stat">
                <div className="home-stat__value-row">
                  <span className="home-stat__icon">
                    <Icon size={18} aria-hidden="true" />
                  </span>
                  <div className="home-stat__value">{value}</div>
                </div>
                <div className="home-stat__label">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="page-section-sm">
        <div className="container">
          <h2 className="home-sections-title">{getText('home', 'sectionsHeading')}</h2>
          <div className="grid-3">
            {sectionCards.map(({ key, title, desc, img, variant }) => (
              <Link
                key={key}
                to={`/sections?tab=${key}`}
                className={`home-section-card home-section-card--${variant}`}
              >
                <span className="home-section-card__emblem">
                  <DynamicImage
                    src={img}
                    alt={`${title} emblem`}
                    className="home-section-card__emblem-img"
                    fallbackLabel={title.slice(0, 2)}
                  />
                </span>
                <div className="home-section-card__body">
                  <h3>{title}</h3>
                  <p>{desc}</p>
                </div>
                <ChevronRight size={20} className="home-section-card__chevron" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="page-section-sm">
        <div className="container">
          <div className="home-bottom-grid">
            <div className="home-panel-card">
              <div className="home-panel-card__head">
                <h2>{getText('home', 'eventsHeading')}</h2>
                <Link to="/events-gallery" className="home-panel-card__link">
                  See All
                </Link>
              </div>
              {loading ? (
                <div className="home-mini-grid">
                  <div className="skeleton" style={{ height: 80 }} />
                  <div className="skeleton" style={{ height: 80 }} />
                </div>
              ) : events.length === 0 ? (
                <p className="form-hint">Upcoming camps and rallies will appear here once published.</p>
              ) : (
                <div className="home-mini-grid">
                  {events.map((event) => (
                    <Link key={event._id} to="/events-gallery" className="home-mini-card">
                      <DynamicImage
                        src={event.bannerUrl || fallbackThumb}
                        alt={event.title}
                        className="home-mini-card__thumb"
                      />
                      <div className="home-mini-card__info">
                        <strong>{event.title}</strong>
                        <small>{formatDate(event.startDate)}</small>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="home-panel-card">
              <div className="home-panel-card__head">
                <h2>{getText('home', 'galleryHeading')}</h2>
                <Link to="/events-gallery?view=gallery" className="home-panel-card__link">
                  See All
                </Link>
              </div>
              {loading ? (
                <div className="home-mini-grid">
                  <div className="skeleton" style={{ height: 80 }} />
                  <div className="skeleton" style={{ height: 80 }} />
                </div>
              ) : gallery.length === 0 ? (
                <div className="home-mini-grid">
                  <Link to="/about" className="home-mini-card">
                    <DynamicImage src={heritageThumb} alt="Heritage" className="home-mini-card__thumb" />
                    <div className="home-mini-card__info">
                      <strong>45+ Years Heritage at ICF</strong>
                      <small>Est. 1978 • Southern Railway</small>
                    </div>
                  </Link>
                  <Link to="/achievements" className="home-mini-card">
                    <DynamicImage src={fallbackThumb} alt="Achievements" className="home-mini-card__thumb" />
                    <div className="home-mini-card__info">
                      <strong>Bharat Scouts & Guides Honors</strong>
                      <small>Rashtrapati & Rajya Puraskar</small>
                    </div>
                  </Link>
                </div>
              ) : (
                <div className="home-mini-grid">
                  {gallery.map((item) => (
                    <Link key={item._id} to="/events-gallery?view=gallery" className="home-mini-card">
                      <DynamicImage src={item.mediaUrl} alt={item.title} className="home-mini-card__thumb" />
                      <div className="home-mini-card__info">
                        <strong>{item.title}</strong>
                        <small>{formatDate(item.createdAt)}</small>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
