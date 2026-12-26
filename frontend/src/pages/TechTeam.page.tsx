import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Code2, ExternalLink, Globe, Rocket } from 'lucide-react';
import { DynamicImage } from '../components/common/DynamicImage';
import { useSiteContent } from '../hooks/useSiteContent';
import { teamService } from '../services/team.service';
import type { TeamCategory, TeamMemberItem } from '../types/domain.types';
import { TECH_STACK_ITEMS } from '../utils/constants.util';
import './TechTeam.css';

type CategoryFilter = 'all' | TeamCategory;

const CATEGORY_LABELS: Record<TeamCategory, string> = {
  ui_ux: 'UI/UX',
  frontend: 'Frontend',
  backend_devops: 'Backend & DevOps',
  mentor: 'Mentor',
};

function getMemberRoles(member: TeamMemberItem): string[] {
  if (member.roles && member.roles.length > 0) {
    return member.roles;
  }
  return member.role ? [member.role] : [];
}

function getMemberCategories(member: TeamMemberItem): TeamCategory[] {
  if (member.categories && member.categories.length > 0) {
    return member.categories;
  }
  return member.category ? [member.category] : [];
}

function normalizeSocialHref(value: string | undefined, platform: 'github' | 'linkedin'): string | null {
  if (!value || !value.trim()) {
    return null;
  }
  const trimmed = value.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  if (platform === 'github') {
    if (trimmed.startsWith('github.com/')) {
      return `https://${trimmed}`;
    }
    return `https://github.com/${trimmed.replace(/^@/, '')}`;
  }
  if (trimmed.startsWith('linkedin.com/') || trimmed.startsWith('www.linkedin.com/')) {
    return `https://${trimmed}`;
  }
  return `https://www.linkedin.com/in/${trimmed.replace(/^@/, '')}`;
}

function GithubIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0 0 22 12.017C22 6.484 17.522 2 12 2z" />
    </svg>
  );
}

function LinkedinIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
    </svg>
  );
}

function TechLogo({ name }: { name: string }) {
  switch (name) {
    case 'React 19':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="2.2" fill="#087EA4" />
          <ellipse cx="12" cy="12" rx="10" ry="4" stroke="#087EA4" strokeWidth="1.5" />
          <ellipse cx="12" cy="12" rx="10" ry="4" stroke="#087EA4" strokeWidth="1.5" transform="rotate(60 12 12)" />
          <ellipse cx="12" cy="12" rx="10" ry="4" stroke="#087EA4" strokeWidth="1.5" transform="rotate(120 12 12)" />
        </svg>
      );
    case 'TypeScript':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
          <rect width="24" height="24" rx="4" fill="#3178C6" />
          <text x="12" y="16.5" textAnchor="middle" fill="#FFFFFF" fontSize="10.5" fontWeight="800" fontFamily="sans-serif">TS</text>
        </svg>
      );
    case 'Vite':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M21.5 4.2L12.6 20.6a.7.7 0 0 1-1.2 0L2.5 4.2a.7.7 0 0 1 .7-1l8.8 1.6 8.8-1.6a.7.7 0 0 1 .7 1z" fill="#646CFF" />
          <path d="M16.2 2.4L9.8 3.6l-.5 7.4 2.4-.5-.6 3.9 1.7-.9-.9 4.5 5.1-9.3-2.6.5 1.8-6.8z" fill="#FFD62E" />
        </svg>
      );
    case 'Modular CSS3':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 2l1.6 18L12 22l7.4-2L21 2H3z" fill="#1572B6" />
          <path d="M12 3.8v16.4l6-1.6L19.2 3.8H12z" fill="#33A9DC" />
          <path d="M7.2 7.2h9.6l-.3 3H12l-.1 1.6h4.4l-.4 4-3.9 1.1-3.9-1.1-.2-2.4h2.1l.1 1 1.9.5 1.9-.5.2-1.8H7.7l-.5-5.4z" fill="#FFFFFF" />
        </svg>
      );
    case 'Node.js':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 2l8.7 5v10L12 22l-8.7-5V7L12 2z" fill="#339933" />
          <text x="12" y="15.5" textAnchor="middle" fill="#FFFFFF" fontSize="8.5" fontWeight="800" fontFamily="sans-serif">JS</text>
        </svg>
      );
    case 'Express 5':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
          <rect width="24" height="24" rx="5" fill="#1E293B" />
          <text x="12" y="16" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="700" fontFamily="sans-serif">Ex</text>
        </svg>
      );
    case 'MongoDB':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 2.2c-.3 1.4-4.8 5.2-4.8 10.6 0 3.7 2.4 6.5 4.4 7.7v1.3h.8v-1.3c2-1.2 4.4-4 4.4-7.7 0-5.4-4.5-9.2-4.8-10.6z" fill="#47A248" />
          <path d="M12 4.2v16.1c1.7-1.2 3.6-3.7 3.6-7.2 0-4.2-2.9-7.4-3.6-8.9z" fill="#4DB33D" />
        </svg>
      );
    case 'Mongoose':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
          <rect width="24" height="24" rx="5" fill="#880000" />
          <text x="12" y="16" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800" fontFamily="serif">M</text>
        </svg>
      );
    case 'Cloudinary':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M7 18h10.5a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.6 8.4 4.5 4.5 0 0 0 7 18z" fill="#3448C5" />
          <path d="M12 10.5l-2.5 3h1.7V16h1.6v-2.5h1.7L12 10.5z" fill="#FFFFFF" />
        </svg>
      );
    case 'JWT Auth':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="10" fill="#0F172A" />
          <path d="M12 5v4M12 15v4M5 12h4M15 12h4" stroke="#D63AFF" strokeWidth="2" strokeLinecap="round" />
          <path d="M7 7l2.8 2.8M14.2 14.2L17 17M17 7l-2.8 2.8M9.8 14.2L7 17" stroke="#00B9F1" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    default:
      return <Code2 size={18} />;
  }
}

export function TechTeamPage() {
  const { getText } = useSiteContent();
  const [members, setMembers] = useState<TeamMemberItem[]>([]);
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    teamService
      .list()
      .then((data) => {
        if (active) {
          setMembers(data);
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

  const contributors = members.filter((m) => {
    const cats = getMemberCategories(m);
    return cats.length === 0 || cats.some((c) => c !== 'mentor');
  });
  const mentors = members.filter((m) => getMemberCategories(m).includes('mentor'));

  const visibleMembers =
    category === 'all'
      ? contributors
      : category === 'mentor'
        ? mentors
        : members.filter((m) => getMemberCategories(m).includes(category));

  const tabs: Array<{ key: CategoryFilter; label: string }> = [
    { key: 'all', label: `All Contributors (${contributors.length})` },
    { key: 'ui_ux', label: 'UI/UX Design' },
    { key: 'frontend', label: 'Frontend & Full-Stack' },
    { key: 'backend_devops', label: 'Backend & DevOps' },
    { key: 'mentor', label: `Mentors & Advisors (${mentors.length})` },
  ];

  const renderMemberCard = (member: TeamMemberItem) => {
    const githubHref = normalizeSocialHref(member.githubUrl, 'github');
    const linkedinHref = normalizeSocialHref(member.linkedinUrl, 'linkedin');
    const memberRoles = getMemberRoles(member);
    const memberCategories = getMemberCategories(member);
    const hasLinks = Boolean(githubHref || linkedinHref || member.behanceUrl);

    return (
      <article key={member._id} className="contributor-card">
        <DynamicImage
          src={member.photoUrl}
          alt={member.name}
          className="contributor-photo"
          fallbackLabel={member.name.slice(0, 2).toUpperCase()}
          square
        />
        <div style={{ minWidth: 0 }}>
          <h3 style={{ color: 'var(--color-navy)', fontSize: 'var(--text-base)' }}>
            {member.name}
          </h3>
          {memberRoles.length > 0 && (
            <div className="flex-row" style={{ gap: 6, marginTop: 4 }}>
              {memberRoles.map((roleLabel) => (
                <span
                  key={roleLabel}
                  style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--color-green)' }}
                >
                  {roleLabel}
                </span>
              ))}
            </div>
          )}
          {memberCategories.length > 0 && (
            <div className="flex-row" style={{ gap: 4, marginTop: 6 }}>
              {memberCategories.map((cat) => (
                <span key={cat} className="badge-pill badge-neutral">
                  {CATEGORY_LABELS[cat]}
                </span>
              ))}
            </div>
          )}
          {member.scoutRankOrBatch && (
            <p className="form-hint" style={{ marginTop: 4 }}>
              {member.scoutRankOrBatch}
            </p>
          )}
          {member.contributions && (
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', marginTop: 6 }}>
              {member.contributions}
            </p>
          )}
          {hasLinks && (
            <div className="contributor-links">
              {githubHref && (
                <a
                  href={githubHref}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`${member.name} GitHub`}
                  title="GitHub"
                >
                  <GithubIcon />
                </a>
              )}
              {linkedinHref && (
                <a
                  href={linkedinHref}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`${member.name} LinkedIn`}
                  title="LinkedIn"
                >
                  <LinkedinIcon />
                </a>
              )}
              {member.behanceUrl && (
                <a
                  href={member.behanceUrl}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`${member.name} Portfolio`}
                  title="Portfolio"
                >
                  <Globe size={16} />
                </a>
              )}
            </div>
          )}
        </div>
      </article>
    );
  };

  return (
    <div>
      <section className="page-section-sm">
        <div className="container">
          <div className="page-breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <span>Tech Team</span>
          </div>
          <div className="tech-intro-card">
            <h1>{getText('tech_team', 'pageTitle')}</h1>
            <p>{getText('tech_team', 'pageSubtitle')}</p>
            <div className="tech-meta-pills">
              <span className="badge-pill badge-navy">
                <Rocket size={13} /> {getText('tech_team', 'launchPill')}
              </span>
              <span className="badge-pill badge-green">
                <Code2 size={13} /> {getText('tech_team', 'volunteerPill')}
              </span>
              <span className="badge-pill badge-neutral">
                <GithubIcon /> {getText('tech_team', 'openSourcePill')}
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="page-section-sm">
        <div className="container stack-lg">
          <div className="pill-tabs" style={{ justifyContent: 'center' }}>
            {tabs.map((item) => (
              <button
                key={item.key}
                type="button"
                className={`pill-tab ${category === item.key ? 'active' : ''}`}
                onClick={() => setCategory(item.key)}
              >
                {item.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="grid-3">
              <div className="skeleton" style={{ height: 150 }} />
              <div className="skeleton" style={{ height: 150 }} />
              <div className="skeleton" style={{ height: 150 }} />
            </div>
          ) : visibleMembers.length === 0 ? (
            <div className="empty-state">
              <h3>No Profiles in This Category Yet</h3>
              <p>Admins can manage contributors and mentors inside the Admin Dashboard.</p>
            </div>
          ) : (
            <div className="grid-3">
              {visibleMembers.map(renderMemberCard)}
            </div>
          )}

          {category !== 'mentor' && mentors.length > 0 && (
            <div>
              <h2 style={{ color: 'var(--color-navy)', marginBottom: 16 }}>
                {getText('tech_team', 'mentorsHeading')}
              </h2>
              <div className="grid-3">
                {mentors.map(renderMemberCard)}
              </div>
            </div>
          )}

          <div className="card card-padded">
            <div className="flex-between" style={{ marginBottom: 12 }}>
              <h3 style={{ color: 'var(--color-navy)', fontSize: 'var(--text-base)' }}>
                Technologies Powering This Platform
              </h3>
            </div>
            <div className="tech-stack-grid">
              {TECH_STACK_ITEMS.map((tech) => (
                <div key={tech} className="tech-stack-chip">
                  <span className="tech-stack-chip__icon">
                    <TechLogo name={tech} />
                  </span>
                  <span>{tech}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="tech-cta-banner">
            <div>
              <h2>{getText('tech_team', 'ctaTitle')}</h2>
              <p>{getText('tech_team', 'ctaSubtitle')}</p>
            </div>
            <div className="flex-row">
              <a
                href={getText('tech_team', 'ctaGithubUrl')}
                target="_blank"
                rel="noreferrer"
                className="btn btn-outline-light"
              >
                View Repository <ExternalLink size={15} />
              </a>
              <Link to="/join-dev-team" className="btn btn-green">
                {getText('tech_team', 'ctaPrimaryLabel')}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
