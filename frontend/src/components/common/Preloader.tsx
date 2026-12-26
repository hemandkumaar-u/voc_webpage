import { useEffect, useState } from 'react';
import { vocLogo } from '../../assets';
import { useSiteContent } from '../../hooks/useSiteContent';
import { DynamicImage } from './DynamicImage';
import './Preloader.css';

let hasShownPreloader = false;

export function Preloader() {
  const { getText } = useSiteContent();
  const [mounted, setMounted] = useState<boolean>(() => !hasShownPreloader);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (!mounted) {
      return;
    }

    const fadeTimer = window.setTimeout(() => setLeaving(true), 1200);
    const removeTimer = window.setTimeout(() => {
      hasShownPreloader = true;
      setMounted(false);
    }, 1600);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(removeTimer);
    };
  }, [mounted]);

  if (!mounted) {
    return null;
  }

  return (
    <div className={`preloader ${leaving ? 'preloader--leaving' : ''}`} role="status" aria-label="Loading VOC Scout Group">
      <DynamicImage
        src={vocLogo}
        alt={getText('global', 'preloaderTitle')}
        className="preloader__emblem"
        square
        priority
      />
      <div className="preloader__title">{getText('global', 'preloaderTitle')}</div>
      <div className="preloader__subtitle">{getText('global', 'preloaderSubtitle')}</div>
      <div className="preloader__track">
        <div className="preloader__bar" />
      </div>
    </div>
  );
}
