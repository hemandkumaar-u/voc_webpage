import { useEffect, useState } from 'react';
import { vocLogo } from '../../assets';
import { useSiteContent } from '../../hooks/useSiteContent';
import { DynamicImage } from './DynamicImage';
import './Preloader.css';

const PRELOADER_SESSION_KEY = 'voc_preloader_seen';

function hasSeenPreloaderInSession(): boolean {
  try {
    return window.sessionStorage.getItem(PRELOADER_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function markPreloaderSeen(): void {
  try {
    window.sessionStorage.setItem(PRELOADER_SESSION_KEY, '1');
  } catch {
    return;
  }
}

const NETWORK_PATHS = [
  'M600,300 L600,190 L550,140 L550,70',
  'M600,300 L600,165 L655,110 L655,48',
  'M600,300 L520,220 L440,220 L370,150',
  'M600,300 L680,220 L760,220 L830,150',
  'M600,300 L495,275 L350,275 L275,200',
  'M600,300 L705,275 L850,275 L925,200',
  'M600,300 L455,320 L290,320 L205,320',
  'M600,300 L745,320 L910,320 L995,320',
  'M600,300 L495,365 L370,365 L285,450 L180,450',
  'M600,300 L705,365 L830,365 L915,450 L1020,450',
  'M600,300 L525,395 L435,485 L435,575 L365,645',
  'M600,300 L675,395 L765,485 L765,575 L835,645',
  'M600,300 L565,425 L520,470 L520,595',
  'M600,300 L635,425 L680,470 L680,595',
  'M600,300 L540,175 L465,100 L380,100',
  'M600,300 L660,175 L735,100 L820,100',
  'M600,300 L465,245 L335,115 L220,115',
  'M600,300 L735,245 L865,115 L980,115',
  'M600,300 L455,390 L325,520 L215,520',
  'M600,300 L745,390 L875,520 L985,520',
  'M600,300 L585,460 L585,615',
  'M600,300 L615,460 L615,615',
];

export function Preloader() {
  const { getText } = useSiteContent();
  const [mounted, setMounted] = useState<boolean>(() => !hasSeenPreloaderInSession());
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!mounted) {
      return;
    }

    const fadeTimer = window.setTimeout(() => setLeaving(true), 2400);
    const removeTimer = window.setTimeout(() => {
      markPreloaderSeen();
      setMounted(false);
    }, 3800);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(removeTimer);
    };
  }, [mounted]);

  if (!mounted) {
    return null;
  }

  return (
    <div
      className={`preloader ${leaving ? 'preloader--leaving' : ''}`}
      role="status"
      aria-label="Loading VOC Scout Group"
    >
      <svg
        className="preloader__network"
        viewBox="0 0 1200 720"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <g className="preloader__network-lines">
          {NETWORK_PATHS.map((d, index) => (
            <path
              key={d}
              d={d}
              pathLength={1}
              className={`preloader__net-path ${index % 3 === 0 ? 'preloader__net-path--navy' : index % 3 === 1 ? 'preloader__net-path--gold' : 'preloader__net-path--green'}`}
              style={{ animationDelay: `${0.12 + (index % 7) * 0.06}s` }}
            />
          ))}
        </g>
      </svg>

      <div className="preloader__center">
        <div className="preloader__emblem-wrap">
          <svg
            className="preloader__gear-ring"
            viewBox="0 0 220 220"
            aria-hidden="true"
          >
            <circle
              cx="110"
              cy="110"
              r="98"
              fill="none"
              stroke="rgba(217, 119, 6, 0.25)"
              strokeWidth="1.5"
            />
            <circle
              cx="110"
              cy="110"
              r="90"
              fill="none"
              stroke="rgba(217, 119, 6, 0.55)"
              strokeWidth="6"
              strokeDasharray="6 11.67"
            />
            <circle
              cx="110"
              cy="110"
              r="80"
              fill="none"
              stroke="rgba(15, 42, 74, 0.14)"
              strokeWidth="1"
            />
          </svg>

          <DynamicImage
            src={vocLogo}
            alt={getText('global', 'preloaderTitle')}
            className="preloader__emblem"
            square
            priority
          />
        </div>

        <div className="preloader__copy">
          <div className="preloader__title">{getText('global', 'preloaderTitle')}</div>
          <div className="preloader__subtitle">{getText('global', 'preloaderSubtitle')}</div>
          <div className="preloader__motto">
            BUILDING LEADERS, SERVING THE COMMUNITY SINCE 1987
          </div>
        </div>
      </div>
    </div>
  );
}
