import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Code2, Cpu, Palette, Users } from 'lucide-react';
import { TurnstileWidget } from '../components/common/TurnstileWidget';
import { extractApiErrorMessage } from '../services/api.service';
import { devApplicationService } from '../services/devApplication.service';
import type { DevScoutStatus, TeamCategory } from '../types/domain.types';
import { isValidEmail, isValidPhone } from '../utils/validators.util';
import './JoinDevTeam.css';

const TRACK_OPTIONS: Array<{ value: TeamCategory; label: string; desc: string }> = [
  { value: 'ui_ux', label: 'UI/UX Design', desc: 'Wireframes, Figma, accessibility & visual polish' },
  { value: 'frontend', label: 'Frontend & Full-Stack', desc: 'React, TypeScript, modular CSS & integrations' },
  { value: 'backend_devops', label: 'Backend & DevOps', desc: 'Node.js, Express, MongoDB, APIs & deployment' },
  { value: 'mentor', label: 'Mentor / Advisor', desc: 'Code reviews, architecture & guidance' },
];

export function JoinDevTeamPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [scoutStatus, setScoutStatus] = useState<DevScoutStatus>('current_member');
  const [scoutIdOrBatch, setScoutIdOrBatch] = useState('');
  const [categories, setCategories] = useState<TeamCategory[]>(['frontend']);
  const [skillsInput, setSkillsInput] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [availability, setAvailability] = useState('3–5 hrs / week');
  const [motivation, setMotivation] = useState('');
  const [experience, setExperience] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedId, setSubmittedId] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [website, setWebsite] = useState('');

  const toggleTrack = (track: TeamCategory) => {
    setCategories((prev) =>
      prev.includes(track) ? prev.filter((item) => item !== track) : [...prev, track],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!fullName.trim() || !isValidEmail(email) || !isValidPhone(phone)) {
      setError('Please enter your full name, a valid email address, and phone number.');
      return;
    }
    if (categories.length === 0) {
      setError('Select at least one track you would like to contribute to.');
      return;
    }
    if (motivation.trim().length < 10) {
      setError('Please write a short note (at least 10 characters) about how you want to contribute.');
      return;
    }

    setSubmitting(true);
    try {
      const skills = [...new Set(skillsInput.split(',').map((s) => s.trim()).filter(Boolean))];
      const created = await devApplicationService.submit({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        scoutStatus,
        scoutIdOrBatch: scoutIdOrBatch.trim() || undefined,
        categories,
        skills,
        githubUrl: githubUrl.trim() || undefined,
        linkedinUrl: linkedinUrl.trim() || undefined,
        portfolioUrl: portfolioUrl.trim() || undefined,
        availability,
        motivation: motivation.trim(),
        experience: experience.trim() || undefined,
        turnstileToken: turnstileToken || undefined,
        website: website || undefined,
      });
      setSubmittedId(created.applicationId);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Failed to submit dev team application'));
      setTurnstileResetKey((prev) => prev + 1);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <section className="page-section-sm">
        <div className="container">
          <div className="page-breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <Link to="/tech-team">Tech Team</Link>
            <span>/</span>
            <span>Join Dev Team</span>
          </div>

          <div className="dev-join-hero">
            <span className="badge-pill badge-green">
              <Code2 size={13} /> Volunteer Engineering & Design
            </span>
            <h1>Join the VOC Scout Tech Team</h1>
            <p>
              Help build and maintain the digital platform for VOC Scout Group (ICF District, Southern Railway).
              Open to Scouts, Guides, Rovers, Rangers, alumni, and mentors.
            </p>
          </div>
        </div>
      </section>

      <section className="page-section-sm">
        <div className="container">
          {submittedId ? (
            <div className="card card-padded dev-join-success">
              <CheckCircle2 size={44} color="var(--color-green)" />
              <h2>Application Received</h2>
              <p>
                Thank you for applying to the VOC Scout Tech Team. Our team lead will review your
                profile and reach out via email.
              </p>
              <div className="dev-join-ref">
                <span>Reference ID</span>
                <strong>{submittedId}</strong>
              </div>
              <div className="flex-row" style={{ justifyContent: 'center', marginTop: 8 }}>
                <Link to="/tech-team" className="btn btn-primary">
                  Back to Tech Team
                </Link>
                <Link to="/" className="btn btn-outline">
                  Go Home
                </Link>
              </div>
            </div>
          ) : (
            <div className="dev-join-layout">
              <form className="card card-padded stack-md" onSubmit={handleSubmit}>
                <div>
                  <h2 style={{ color: 'var(--color-navy)', fontSize: 'var(--text-xl)' }}>
                    Contributor Application Form
                  </h2>
                  <p className="form-hint" style={{ marginTop: 4 }}>
                    Fields marked with * are required. Looking to join as a Scout member instead?{' '}
                    <Link to="/join" style={{ color: 'var(--color-green)', fontWeight: 600 }}>
                      Use the Membership Form
                    </Link>
                    .
                  </p>
                </div>

                {error && <div className="alert alert-error">{error}</div>}

                <div className="grid-2">
                  <div className="form-field">
                    <label className="form-label" htmlFor="dev-name">Full Name *</label>
                    <input
                      id="dev-name"
                      className="form-input"
                      required
                      placeholder="Your full name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label" htmlFor="dev-email">Email Address *</label>
                    <input
                      id="dev-email"
                      className="form-input"
                      type="email"
                      required
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid-3">
                  <div className="form-field">
                    <label className="form-label" htmlFor="dev-phone">Phone / WhatsApp *</label>
                    <input
                      id="dev-phone"
                      className="form-input"
                      type="tel"
                      required
                      placeholder="10-digit mobile number"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label" htmlFor="dev-status">Connection to VOC</label>
                    <select
                      id="dev-status"
                      className="form-select"
                      value={scoutStatus}
                      onChange={(e) => setScoutStatus(e.target.value as DevScoutStatus)}
                    >
                      <option value="current_member">Current Scout / Rover / Ranger</option>
                      <option value="alumni">Alumni / Old Scout</option>
                      <option value="volunteer">Volunteer / Mentor</option>
                    </select>
                  </div>
                  <div className="form-field">
                    <label className="form-label" htmlFor="dev-id">Scout ID or Batch</label>
                    <input
                      id="dev-id"
                      className="form-input"
                      placeholder="e.g. VOC-ROVER-2026-0001"
                      value={scoutIdOrBatch}
                      onChange={(e) => setScoutIdOrBatch(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-field">
                  <label className="form-label">Preferred Tracks (select one or more) *</label>
                  <div className="dev-track-grid">
                    {TRACK_OPTIONS.map((track) => {
                      const active = categories.includes(track.value);
                      return (
                        <button
                          key={track.value}
                          type="button"
                          className={`dev-track-option ${active ? 'active' : ''}`}
                          onClick={() => toggleTrack(track.value)}
                        >
                          <strong>{track.label}</strong>
                          <span>{track.desc}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid-2">
                  <div className="form-field">
                    <label className="form-label" htmlFor="dev-skills">Skills / Tech Stack</label>
                    <input
                      id="dev-skills"
                      className="form-input"
                      placeholder="React, TypeScript, Figma, Node.js, MongoDB..."
                      value={skillsInput}
                      onChange={(e) => setSkillsInput(e.target.value)}
                    />
                    <span className="form-hint">Separate skills with commas.</span>
                  </div>
                  <div className="form-field">
                    <label className="form-label" htmlFor="dev-availability">Weekly Availability</label>
                    <select
                      id="dev-availability"
                      className="form-select"
                      value={availability}
                      onChange={(e) => setAvailability(e.target.value)}
                    >
                      <option value="1–2 hrs / week">1–2 hrs / week</option>
                      <option value="3–5 hrs / week">3–5 hrs / week</option>
                      <option value="6–10 hrs / week">6–10 hrs / week</option>
                      <option value="Flexible / Weekend sprints">Flexible / Weekend sprints</option>
                    </select>
                  </div>
                </div>

                <div className="grid-3">
                  <div className="form-field">
                    <label className="form-label" htmlFor="dev-github">GitHub URL or Username</label>
                    <input
                      id="dev-github"
                      className="form-input"
                      placeholder="username or github.com/..."
                      value={githubUrl}
                      onChange={(e) => setGithubUrl(e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label" htmlFor="dev-linkedin">LinkedIn URL or Handle</label>
                    <input
                      id="dev-linkedin"
                      className="form-input"
                      placeholder="handle or linkedin.com/in/..."
                      value={linkedinUrl}
                      onChange={(e) => setLinkedinUrl(e.target.value)}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label" htmlFor="dev-portfolio">Portfolio / Website</label>
                    <input
                      id="dev-portfolio"
                      className="form-input"
                      type="url"
                      placeholder="https://..."
                      value={portfolioUrl}
                      onChange={(e) => setPortfolioUrl(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="dev-motivation">
                    Why do you want to join & what would you like to build? *
                  </label>
                  <textarea
                    id="dev-motivation"
                    className="form-textarea"
                    rows={4}
                    required
                    placeholder="Share features, design improvements, or areas where you'd love to help..."
                    value={motivation}
                    onChange={(e) => setMotivation(e.target.value)}
                  />
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="dev-experience">
                    Past Projects or Experience (optional)
                  </label>
                  <textarea
                    id="dev-experience"
                    className="form-textarea"
                    rows={3}
                    placeholder="Links or short summary of projects, hackathons, or coursework..."
                    value={experience}
                    onChange={(e) => setExperience(e.target.value)}
                  />
                </div>

                <TurnstileWidget
                  onToken={setTurnstileToken}
                  resetKey={turnstileResetKey}
                  honeypotValue={website}
                  onHoneypotChange={setWebsite}
                />

                <div className="flex-row" style={{ gap: 12 }}>
                  <button type="submit" className="btn btn-green" disabled={submitting}>
                    {submitting ? 'Submitting...' : 'Submit Dev Team Application'}
                  </button>
                  <Link to="/tech-team" className="btn btn-outline">
                    <ArrowLeft size={15} /> Back
                  </Link>
                </div>
              </form>

              <aside className="stack-md">
                <div className="card card-padded stack-sm">
                  <h3 style={{ color: 'var(--color-navy)', fontSize: 'var(--text-base)' }}>
                    Open Contributor Tracks
                  </h3>
                  <div className="dev-sidebar-item">
                    <Palette size={18} color="var(--color-cub-blue)" />
                    <div>
                      <strong>UI/UX & Content Design</strong>
                      <p>Design responsive screens, badges, and accessible forms.</p>
                    </div>
                  </div>
                  <div className="dev-sidebar-item">
                    <Code2 size={18} color="var(--color-scout-green)" />
                    <div>
                      <strong>Frontend Engineering</strong>
                      <p>Build fast React + TypeScript interfaces with modular CSS.</p>
                    </div>
                  </div>
                  <div className="dev-sidebar-item">
                    <Cpu size={18} color="var(--color-rover-maroon)" />
                    <div>
                      <strong>Backend & Cloud Ops</strong>
                      <p>Maintain Node.js APIs, MongoDB schemas, and Cloudinary pipelines.</p>
                    </div>
                  </div>
                  <div className="dev-sidebar-item">
                    <Users size={18} color="var(--color-gold)" />
                    <div>
                      <strong>Mentors & QA</strong>
                      <p>Guide student developers through reviews, testing, and best practices.</p>
                    </div>
                  </div>
                </div>

                <div className="card card-padded stack-sm">
                  <h3 style={{ color: 'var(--color-navy)', fontSize: 'var(--text-base)' }}>
                    What Happens Next?
                  </h3>
                  <ol className="dev-next-steps">
                    <li>Your submission receives a unique <strong>VOC-DEV</strong> reference ID.</li>
                    <li>Our tech team lead reviews your tracks and links.</li>
                    <li>Once approved, you can be added straight to the Tech Team page and repo.</li>
                  </ol>
                </div>
              </aside>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
