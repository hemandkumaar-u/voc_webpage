import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { loginBackdrop } from '../assets';
import { DynamicImage } from '../components/common/DynamicImage';
import { GoogleLoginButton } from '../components/common/GoogleLoginButton';
import { TurnstileWidget } from '../components/common/TurnstileWidget';
import { useAuth } from '../hooks/useAuth';
import { extractApiErrorMessage } from '../services/api.service';
import { ROLE_OPTIONS } from '../utils/constants.util';
import './Login.css';

interface LoginPageProps {
  defaultMode?: 'login' | 'register';
}

export function LoginPage({ defaultMode = 'login' }: LoginPageProps) {
  const { login, register, isAuthenticated, isLeaderOrAdmin, loading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [mode, setMode] = useState<'login' | 'register'>(defaultMode);
  const [identifier, setIdentifier] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState('scout_guide');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [website, setWebsite] = useState('');

  useEffect(() => {
    setMode(defaultMode);
  }, [defaultMode]);

  useEffect(() => {
    const oauthErr = searchParams.get('oauth_error');
    if (oauthErr) {
      setError(oauthErr);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!loading && isAuthenticated) {
      navigate(isLeaderOrAdmin ? '/admin' : '/dashboard', { replace: true });
    }
  }, [loading, isAuthenticated, isLeaderOrAdmin, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const user =
        mode === 'login'
          ? await login({
              identifier: identifier.trim(),
              password,
              role,
              turnstileToken: turnstileToken || undefined,
              website: website || undefined,
            })
          : await register({
              name: name.trim(),
              email: identifier.trim(),
              password,
              role,
              turnstileToken: turnstileToken || undefined,
              website: website || undefined,
            });

      if (user.role === 'admin' || user.role === 'scouter_leader') {
        navigate('/admin');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Authentication failed'));
      setTurnstileResetKey((prev) => prev + 1);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="auth-scene">
      <div className="auth-scene__bg" aria-hidden="true">
        <div className="auth-stage">
          <DynamicImage
            src={loginBackdrop}
            alt="VOC Scout Group Portal"
            className="auth-scene__bg-img"
            fallbackLabel=""
            priority
          />
          <svg
            className="auth-stage__fx"
            viewBox="0 0 1600 900"
            preserveAspectRatio="xMinYMid slice"
          >
            <defs>
              <radialGradient id="scoutGlowGrad" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFE58F" stopOpacity="0.58" />
                <stop offset="45%" stopColor="#F59E0B" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="fireHaloGrad" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFB84D" stopOpacity="0.6" />
                <stop offset="45%" stopColor="#F97316" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#F97316" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="flameOuterGrad" cx="50%" cy="68%" r="52%">
                <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.85" />
                <stop offset="50%" stopColor="#F97316" stopOpacity="0.55" />
                <stop offset="100%" stopColor="#EA580C" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="flameMidGrad" cx="50%" cy="72%" r="50%">
                <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.9" />
                <stop offset="55%" stopColor="#F59E0B" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#F97316" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="flameCoreGrad" cx="50%" cy="65%" r="50%">
                <stop offset="0%" stopColor="#FFFBEB" stopOpacity="0.9" />
                <stop offset="50%" stopColor="#FDE68A" stopOpacity="0.5" />
                <stop offset="100%" stopColor="#FBBF24" stopOpacity="0" />
              </radialGradient>
              <filter id="fireSoftBlur" x="-100%" y="-100%" width="300%" height="300%">
                <feGaussianBlur stdDeviation="5" />
              </filter>
              <filter id="smokeSoftBlur" x="-100%" y="-100%" width="300%" height="300%">
                <feGaussianBlur stdDeviation="6" />
              </filter>
              <linearGradient id="headlightGrad" x1="100%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FFF7D6" stopOpacity="0.68" />
                <stop offset="50%" stopColor="#FDE68A" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#FDE68A" stopOpacity="0" />
              </linearGradient>
              <radialGradient id="headlightDot" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
                <stop offset="55%" stopColor="#FDE68A" stopOpacity="0.7" />
                <stop offset="100%" stopColor="#FDE68A" stopOpacity="0" />
              </radialGradient>
            </defs>

            <g className="fx-compass-group" transform="translate(467 446)">
              <circle className="fx-scout-halo" r="145" fill="url(#scoutGlowGrad)" />
              <circle
                className="fx-orbit-outer"
                r="292"
                fill="none"
                stroke="#FCD34D"
                strokeOpacity="0.38"
                strokeWidth="2"
                strokeDasharray="10 18"
              />
              <g className="fx-orbit-outer-reverse">
                <circle r="210" fill="none" stroke="#FDE68A" strokeOpacity="0.26" strokeWidth="1.5" strokeDasharray="4 14" />
                <circle cx="0" cy="-210" r="4.5" fill="#FEF3C7" />
                <circle cx="0" cy="210" r="3.5" fill="#FCD34D" />
              </g>
              <g className="fx-needle">
                <polygon points="0,-168 9,0 0,-18 -9,0" fill="#FDE68A" fillOpacity="0.45" />
                <polygon points="0,168 7,0 0,18 -7,0" fill="#F59E0B" fillOpacity="0.2" />
              </g>
              <g className="fx-spark-star" transform="translate(86 -36)">
                <path d="M0,-12 L2.5,-2.5 L12,0 L2.5,2.5 L0,12 L-2.5,2.5 L-12,0 L-2.5,-2.5 Z" fill="#FFFBEB" />
              </g>
              <g className="fx-spark-star fx-spark-star--delay" transform="translate(-82 28)">
                <path d="M0,-9 L2,-2 L9,0 L2,2 L0,9 L-2,2 L-9,0 L-2,-2 Z" fill="#FEF08A" />
              </g>
            </g>

            <g className="fx-constellations">
              <path
                className="fx-trail-line"
                d="M188,128 L272,222 L292,160 L372,112 M650,235 L710,166 L764,174 L810,275 L860,295"
              />
              <circle className="fx-star" cx="188" cy="128" r="5" />
              <circle className="fx-star fx-star--b" cx="656" cy="232" r="5" />
              <circle className="fx-star fx-star--c" cx="844" cy="542" r="4.5" />
              <circle className="fx-star fx-star--b" cx="56" cy="456" r="4" />
              <circle className="fx-star" cx="764" cy="174" r="3.5" />
              <circle className="fx-star fx-star--c" cx="144" cy="306" r="3.5" />
            </g>

            <g className="fx-campfire" transform="translate(278 840)">
              <ellipse className="fx-fire-halo" cx="0" cy="-22" rx="108" ry="82" fill="url(#fireHaloGrad)" />
              <g className="fx-flame-layer">
                <ellipse
                  className="fx-flame fx-flame--outer"
                  cx="0"
                  cy="-24"
                  rx="24"
                  ry="34"
                  fill="url(#flameOuterGrad)"
                  filter="url(#fireSoftBlur)"
                />
                <ellipse
                  className="fx-flame fx-flame--mid"
                  cx="-3"
                  cy="-20"
                  rx="16"
                  ry="27"
                  fill="url(#flameMidGrad)"
                  filter="url(#fireSoftBlur)"
                />
                <ellipse
                  className="fx-flame fx-flame--lick"
                  cx="5"
                  cy="-28"
                  rx="12"
                  ry="22"
                  fill="url(#flameOuterGrad)"
                  filter="url(#fireSoftBlur)"
                />
                <ellipse
                  className="fx-flame fx-flame--inner"
                  cx="0"
                  cy="-12"
                  rx="11"
                  ry="16"
                  fill="url(#flameCoreGrad)"
                  filter="url(#fireSoftBlur)"
                />
              </g>
              <circle className="fx-ember" cx="-8" cy="-42" r="2.2" />
              <circle className="fx-ember fx-ember--2" cx="7" cy="-48" r="1.9" />
              <circle className="fx-ember fx-ember--3" cx="0" cy="-52" r="2.1" />
              <circle className="fx-ember fx-ember--4" cx="-3" cy="-38" r="1.6" />
              <circle className="fx-smoke" cx="0" cy="-66" r="14" filter="url(#smokeSoftBlur)" />
              <circle className="fx-smoke fx-smoke--2" cx="6" cy="-78" r="18" filter="url(#smokeSoftBlur)" />
            </g>

            <g className="fx-train">
              <polygon
                className="fx-headlight-cone"
                points="580,782 595,796 392,900 326,882"
                fill="url(#headlightGrad)"
              />
              <circle className="fx-headlight-bulb" cx="585" cy="788" r="16" fill="url(#headlightDot)" />
              <circle className="fx-headlight-bulb fx-headlight-bulb--alt" cx="628" cy="718" r="10" fill="url(#headlightDot)" />
              <path
                className="fx-rail-streak"
                d="M842,742 L348,900"
              />
              <path
                className="fx-window-shimmer"
                d="M708,754 L832,742"
              />
              <ellipse className="fx-train-steam" cx="670" cy="712" rx="18" ry="8" />
              <ellipse className="fx-train-steam fx-train-steam--2" cx="718" cy="698" rx="22" ry="9" />
            </g>
          </svg>
        </div>
      </div>
      <div className="auth-scene__scrim" aria-hidden="true" />

      <div className="auth-scene__inner">
        <div className="auth-card">
          <div>
            <h1 className="auth-card__title">
              {mode === 'login' ? 'Sign In to Portal' : 'Create Account'}
            </h1>
            <p className="auth-card__subtitle">
              {mode === 'login'
                ? 'Access your VOC Scout Group dashboard with Google, Scout ID, or email.'
                : 'Register a member account for Cubs, Scouts, or Rovers.'}
            </p>
          </div>

          <div className="auth-mode-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`auth-mode-tab ${mode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={`auth-mode-tab ${mode === 'register' ? 'active' : ''}`}
              onClick={() => {
                setMode('register');
                setError('');
                if (role === 'admin' || role === 'scouter_leader') {
                  setRole('scout_guide');
                }
              }}
            >
              Register
            </button>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <GoogleLoginButton />

          <div className="login-divider">or continue with credentials</div>

          <form className="stack-sm" style={{ gap: 12 }} onSubmit={handleSubmit}>
            {mode === 'register' && (
              <div className="form-field">
                <label className="form-label" htmlFor="auth-name">Full Name</label>
                <input
                  id="auth-name"
                  className="form-input"
                  required
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            )}

            <div className="form-field">
              <label className="form-label" htmlFor="auth-identifier">
                {mode === 'login' ? 'Scout ID or Email' : 'Email Address'}
              </label>
              <input
                id="auth-identifier"
                className="form-input"
                type={mode === 'register' ? 'email' : 'text'}
                required
                placeholder={mode === 'login' ? 'VOC-ADMIN or email' : 'you@example.com'}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="auth-password">Password</label>
              <div className="auth-password-wrap">
                <input
                  id="auth-password"
                  className="form-input"
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="auth-password-toggle"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="auth-role">Role</label>
              <select
                id="auth-role"
                className="form-select"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                {(mode === 'login'
                  ? ROLE_OPTIONS
                  : ROLE_OPTIONS.filter((r) => r.value !== 'admin' && r.value !== 'scouter_leader')
                ).map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <TurnstileWidget
              onToken={setTurnstileToken}
              resetKey={turnstileResetKey}
              honeypotValue={website}
              onHoneypotChange={setWebsite}
            />

            <button type="submit" className="btn auth-submit-btn" disabled={submitting}>
              {submitting ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </form>

          <div className="auth-footer-links">
            <span>
              New applicant? <Link to="/join">Submit Membership Form</Link>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
