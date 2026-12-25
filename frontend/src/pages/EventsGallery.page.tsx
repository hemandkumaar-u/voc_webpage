import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Calendar, Check, Image as ImageIcon, MapPin, Plus, Search, Users } from 'lucide-react';
import { DynamicImage } from '../components/common/DynamicImage';
import { Modal } from '../components/common/Modal';
import { formatDate } from '../helper/formatDate.helper';
import { getSectionBadgeClass, getSectionLabel, getStatusBadgeClass } from '../helper/sectionColor.helper';
import { useAuth } from '../hooks/useAuth';
import { useSiteContent } from '../hooks/useSiteContent';
import { extractApiErrorMessage } from '../services/api.service';
import { eventService } from '../services/event.service';
import { galleryService } from '../services/gallery.service';
import type { EventItem, GalleryItem } from '../types/domain.types';
import './EventsGallery.css';

export function EventsGalleryPage() {
  const { getText, getImage } = useSiteContent();
  const { user, isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [view, setView] = useState<'events' | 'gallery'>(
    searchParams.get('view') === 'gallery' ? 'gallery' : 'events',
  );
  const [events, setEvents] = useState<EventItem[]>([]);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [search, setSearch] = useState('');
  const [sectionFilter, setSectionFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [lightbox, setLightbox] = useState<GalleryItem | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCategory, setUploadCategory] = useState('camp');
  const [uploadSection, setUploadSection] = useState('all');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadUrl, setUploadUrl] = useState('');
  const [uploading, setUploading] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const eventParams: Record<string, string> = {};
      const galleryParams: Record<string, string> = {};
      if (sectionFilter) {
        eventParams.section = sectionFilter;
        galleryParams.section = sectionFilter;
      }
      if (categoryFilter) {
        eventParams.category = categoryFilter;
        galleryParams.category = categoryFilter;
      }
      if (search.trim()) {
        eventParams.search = search.trim();
      }
      const [ev, gal] = await Promise.all([
        eventService.list(eventParams),
        galleryService.listApproved(galleryParams),
      ]);
      setEvents(ev.items);
      setGallery(gal.items);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to load events and gallery'));
    } finally {
      setLoading(false);
    }
  }, [sectionFilter, categoryFilter, search]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const switchView = (next: 'events' | 'gallery') => {
    setView(next);
    setSearchParams(next === 'gallery' ? { view: 'gallery' } : {});
  };

  const handleRsvp = async (event: EventItem) => {
    if (!isAuthenticated) {
      setError('Please sign in through the Portal to RSVP for camps and events.');
      return;
    }
    setError('');
    setFeedback('');
    const registered = event.registrations.some((r) => {
      const uid = typeof r.user === 'string' ? r.user : r.user._id;
      return uid === user?.id || uid === user?._id;
    });
    try {
      if (registered) {
        await eventService.unregister(event._id);
        setFeedback(`Cancelled registration for "${event.title}".`);
      } else {
        await eventService.register(event._id);
        setFeedback(`Registered for "${event.title}" successfully!`);
      }
      await fetchData();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Could not update RSVP'));
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploading(true);
    setError('');
    setFeedback('');
    try {
      const formData = new FormData();
      formData.append('title', uploadTitle);
      formData.append('category', uploadCategory);
      formData.append('section', uploadSection);
      if (uploadFile) {
        formData.append('file', uploadFile);
      } else if (uploadUrl.trim()) {
        formData.append('mediaUrl', uploadUrl.trim());
      }
      await galleryService.upload(formData);
      setUploadOpen(false);
      setUploadTitle('');
      setUploadFile(null);
      setUploadUrl('');
      setFeedback('Photo uploaded! Member uploads appear after admin approval.');
      await fetchData();
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Upload failed'));
    } finally {
      setUploading(false);
    }
  };

  const calendarMeta = useMemo(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const eventDays = new Set(
      events
        .map((ev) => new Date(ev.startDate))
        .filter((d) => d.getFullYear() === year && d.getMonth() === month)
        .map((d) => d.getDate()),
    );
    const label = now.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
    return { label, firstDay, daysInMonth, today: now.getDate(), eventDays };
  }, [events]);

  return (
    <div>
      <section className="page-hero-band">
        <div className="container flex-between">
          <div>
            <div className="page-breadcrumb">
              <Link to="/">Home</Link>
              <span>/</span>
              <span>Events & Gallery</span>
            </div>
            <h1>{getText('events', 'pageTitle')}</h1>
            <p>{getText('events', 'pageSubtitle')}</p>
          </div>
          {isAuthenticated && (
            <button type="button" className="btn btn-green" onClick={() => setUploadOpen(true)}>
              <Plus size={16} /> Upload Photo
            </button>
          )}
        </div>
      </section>

      <section className="page-section">
        <div className="container">
          <div className="pill-tabs" role="tablist">
            <button
              type="button"
              className={`pill-tab ${view === 'events' ? 'active' : ''}`}
              onClick={() => switchView('events')}
            >
              <Calendar size={15} /> Upcoming Events ({events.length})
            </button>
            <button
              type="button"
              className={`pill-tab ${view === 'gallery' ? 'active' : ''}`}
              onClick={() => switchView('gallery')}
            >
              <ImageIcon size={15} /> Photo & Video Gallery ({gallery.length})
            </button>
            <Link to="/achievements" className="pill-tab">
              Achievements & Honors
            </Link>
            <Link to="/travel" className="pill-tab">
              Railway Travel
            </Link>
          </div>

          <div className="eg-toolbar">
            <div className="eg-filters">
              <div style={{ position: 'relative' }}>
                <Search
                  size={15}
                  style={{ position: 'absolute', left: 12, top: 14, color: 'var(--text-muted)' }}
                />
                <input
                  className="form-input"
                  style={{ paddingLeft: 34 }}
                  placeholder="Search camps, rallies..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <select
                className="form-select"
                value={sectionFilter}
                onChange={(e) => setSectionFilter(e.target.value)}
              >
                <option value="">All Sections</option>
                <option value="cub_bulbul">Cubs & Bulbuls</option>
                <option value="scout_guide">Scouts & Guides</option>
                <option value="rover_ranger">Rovers & Rangers</option>
              </select>
              <select
                className="form-select"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="">All Categories</option>
                <option value="camp">Camps</option>
                <option value="rally">Rallies</option>
                <option value="railway_service">Railway Service</option>
                <option value="training">Training</option>
                <option value="heritage">Heritage</option>
              </select>
            </div>
          </div>

          {feedback && <div className="alert alert-success" style={{ marginBottom: 16 }}>{feedback}</div>}
          {error && <div className="alert alert-error" style={{ marginBottom: 16 }}>{error}</div>}

          {view === 'events' ? (
            <div className="eg-layout">
              <div className="stack-md">
                {loading ? (
                  <>
                    <div className="skeleton" style={{ height: 160 }} />
                    <div className="skeleton" style={{ height: 160 }} />
                  </>
                ) : events.length === 0 ? (
                  <div className="empty-state">
                    <h3>No Matching Events Found</h3>
                    <p>Try clearing filters or check back for newly scheduled district camps.</p>
                  </div>
                ) : (
                  events.map((event) => {
                    const registered = event.registrations.some((r) => {
                      const uid = typeof r.user === 'string' ? r.user : r.user._id;
                      return uid === user?.id || uid === user?._id;
                    });
                    return (
                      <article key={event._id} className="event-card">
                        <DynamicImage
                          src={event.bannerUrl || getImage('events', 'bannerUrl')}
                          alt={event.title}
                          className="event-card__img"
                        />
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          <div className="flex-row" style={{ gap: 6, marginBottom: 6 }}>
                            <span className={`badge-pill ${getSectionBadgeClass(event.section)}`}>
                              {getSectionLabel(event.section)}
                            </span>
                            <span className={`badge-pill ${getStatusBadgeClass(event.status)}`}>
                              {event.status}
                            </span>
                            {event.requiresRailwayConcession && (
                              <span className="badge-pill badge-navy">Rail Concession</span>
                            )}
                          </div>
                          <h3 style={{ color: 'var(--color-navy)', fontSize: 'var(--text-lg)' }}>
                            {event.title}
                          </h3>
                          <div className="event-card__meta">
                            <span>
                              <Calendar size={14} /> {formatDate(event.startDate)}
                            </span>
                            <span>
                              <MapPin size={14} /> {event.venue}
                            </span>
                            <span>
                              <Users size={14} /> {event.registrations.length}
                              {event.maxParticipants ? ` / ${event.maxParticipants}` : ''} RSVPs
                            </span>
                          </div>
                          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', marginBottom: 12 }}>
                            {event.description}
                          </p>
                          <div className="flex-row" style={{ marginTop: 'auto' }}>
                            <button
                              type="button"
                              className={`btn btn-sm ${registered ? 'btn-outline' : 'btn-primary'}`}
                              onClick={() => handleRsvp(event)}
                            >
                              {registered && <Check size={14} />}
                              {registered ? 'Cancel RSVP' : 'Register / RSVP'}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>

              <div className="stack-md">
                <div className="card card-padded">
                  <div className="flex-between">
                    <h3 style={{ color: 'var(--color-navy)', fontSize: 'var(--text-base)' }}>
                      Mini Calendar
                    </h3>
                    <span className="form-hint">{calendarMeta.label}</span>
                  </div>
                  <div className="mini-cal-grid">
                    {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
                      <div key={d} className="mini-cal-day-head">
                        {d}
                      </div>
                    ))}
                    {Array.from({ length: calendarMeta.firstDay }).map((_, i) => (
                      <div key={`pad-${i}`} />
                    ))}
                    {Array.from({ length: calendarMeta.daysInMonth }).map((_, idx) => {
                      const day = idx + 1;
                      const isEvent = calendarMeta.eventDays.has(day);
                      const isToday = day === calendarMeta.today;
                      return (
                        <div
                          key={day}
                          className={`mini-cal-cell ${
                            isEvent ? 'mini-cal-cell--event' : isToday ? 'mini-cal-cell--today' : ''
                          }`}
                        >
                          {day}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="card card-padded">
                  <div className="flex-between">
                    <h3 style={{ color: 'var(--color-navy)', fontSize: 'var(--text-base)' }}>
                      Recent Activity Gallery
                    </h3>
                    <button
                      type="button"
                      className="form-hint"
                      style={{ color: 'var(--color-navy)', fontWeight: 600 }}
                      onClick={() => switchView('gallery')}
                    >
                      View All
                    </button>
                  </div>
                  <div className="mini-gallery-grid">
                    {gallery.slice(0, 4).map((item) => (
                      <button key={item._id} type="button" onClick={() => setLightbox(item)}>
                        <DynamicImage src={item.mediaUrl} alt={item.title} className="mini-gallery-img" />
                      </button>
                    ))}
                  </div>
                  {gallery.length === 0 && (
                    <p className="form-hint" style={{ marginTop: 10 }}>
                      Approved photos from camps and drives will appear here.
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : loading ? (
            <div className="gallery-grid">
              <div className="skeleton" style={{ height: 220 }} />
              <div className="skeleton" style={{ height: 220 }} />
              <div className="skeleton" style={{ height: 220 }} />
            </div>
          ) : gallery.length === 0 ? (
            <div className="empty-state">
              <ImageIcon size={32} style={{ margin: '0 auto 10px' }} />
              <h3>No Approved Photos Yet</h3>
              <p>Sign in to submit photos from parades, camps, or railway service drives.</p>
            </div>
          ) : (
            <div className="gallery-grid">
              {gallery.map((item) => (
                <button
                  key={item._id}
                  type="button"
                  className="gallery-tile"
                  onClick={() => setLightbox(item)}
                >
                  <DynamicImage src={item.mediaUrl} alt={item.title} className="gallery-tile__img" />
                  <div className="gallery-tile__body">
                    <span className={`badge-pill ${getSectionBadgeClass(item.section)}`}>
                      {getSectionLabel(item.section)}
                    </span>
                    <h3 style={{ fontSize: 'var(--text-base)', marginTop: 6 }}>{item.title}</h3>
                    {item.caption && <p className="form-hint">{item.caption}</p>}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <Modal open={Boolean(lightbox)} title={lightbox?.title || 'Gallery Preview'} onClose={() => setLightbox(null)} wide>
        {lightbox && (
          <div className="stack-md">
            <DynamicImage
              src={lightbox.mediaUrl}
              alt={lightbox.title}
              className="about-heritage-img"
            />
            {lightbox.caption && <p style={{ fontSize: 'var(--text-sm)' }}>{lightbox.caption}</p>}
            <p className="form-hint">
              {getSectionLabel(lightbox.section)} • {lightbox.category} • {formatDate(lightbox.createdAt)}
            </p>
          </div>
        )}
      </Modal>

      <Modal open={uploadOpen} title="Upload Activity Photo" onClose={() => setUploadOpen(false)}>
        <form className="stack-md" onSubmit={handleUploadSubmit}>
          <div className="form-field">
            <label className="form-label">Photo Title</label>
            <input
              className="form-input"
              required
              value={uploadTitle}
              onChange={(e) => setUploadTitle(e.target.value)}
            />
          </div>
          <div className="grid-2">
            <div className="form-field">
              <label className="form-label">Section</label>
              <select
                className="form-select"
                value={uploadSection}
                onChange={(e) => setUploadSection(e.target.value)}
              >
                <option value="all">All Sections</option>
                <option value="cub_bulbul">Cubs & Bulbuls</option>
                <option value="scout_guide">Scouts & Guides</option>
                <option value="rover_ranger">Rovers & Rangers</option>
              </select>
            </div>
            <div className="form-field">
              <label className="form-label">Category</label>
              <select
                className="form-select"
                value={uploadCategory}
                onChange={(e) => setUploadCategory(e.target.value)}
              >
                <option value="camp">Camp</option>
                <option value="rally">Rally</option>
                <option value="railway_service">Railway Service</option>
                <option value="training">Training</option>
                <option value="awards">Awards</option>
                <option value="heritage">Heritage</option>
              </select>
            </div>
          </div>
          <div className="form-field">
            <label className="form-label">Upload File</label>
            <input
              className="form-input"
              type="file"
              accept="image/*,video/*"
              onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)}
            />
          </div>
          <div className="form-field">
            <label className="form-label">Or Image URL</label>
            <input
              className="form-input"
              type="url"
              placeholder="https://..."
              value={uploadUrl}
              onChange={(e) => setUploadUrl(e.target.value)}
            />
          </div>
          <button type="submit" className="btn btn-green" disabled={uploading}>
            {uploading ? 'Uploading...' : 'Submit Photo'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
