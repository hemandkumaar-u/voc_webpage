import { Link } from 'react-router-dom';
import { Clock, ExternalLink, Mail, MapPin, Phone } from 'lucide-react';
import { vocLogo } from '../../assets';
import { useSiteContent } from '../../hooks/useSiteContent';
import { DynamicImage } from './DynamicImage';
import './Footer.css';

export function Footer() {
  const { getText } = useSiteContent();
  const address = getText('global', 'footerAddress');
  const mapEmbedUrl = getText('global', 'footerMapEmbedUrl');
  const mapLinkUrl = getText('global', 'footerMapUrl');

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="footer-brand">
              <DynamicImage
                src={vocLogo}
                alt={getText('global', 'brandTitle')}
                className="footer-brand__logo"
                square
              />
              <span className="footer-brand__title">{getText('global', 'brandTitle')}</span>
            </div>
            <p className="footer-about">{getText('global', 'footerAbout')}</p>
          </div>

          <div>
            <h4 className="footer-heading">Explore</h4>
            <ul className="footer-links">
              <li><Link to="/about">About & Heritage</Link></li>
              <li><Link to="/sections">Our Sections</Link></li>
              <li><Link to="/patrols">Patrol Leaderboard</Link></li>
              <li><Link to="/events-gallery">Events & Gallery</Link></li>
              <li><Link to="/achievements">Hall of Fame</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="footer-heading">Resources & Portal</h4>
            <ul className="footer-links">
              <li><Link to="/resources">Badge & Quartermaster Hub</Link></li>
              <li><Link to="/travel">Railway Camp Concessions</Link></li>
              <li><Link to="/tech-team">Tech Team & Credits</Link></li>
              <li><Link to="/join">Join VOC Scout Group</Link></li>
              <li><Link to="/login">Member & Admin Portal</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="footer-heading">Contact & HQ</h4>
            <div className="footer-contact-item">
              <MapPin size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{address}</span>
            </div>
            <div className="footer-contact-item">
              <Phone size={16} aria-hidden="true" style={{ flexShrink: 0 }} />
              <span>{getText('global', 'footerPhone')}</span>
            </div>
            <div className="footer-contact-item">
              <Mail size={16} aria-hidden="true" style={{ flexShrink: 0 }} />
              <span>{getText('global', 'footerEmail')}</span>
            </div>
            <div className="footer-contact-item">
              <Clock size={16} aria-hidden="true" style={{ flexShrink: 0 }} />
              <span>{getText('global', 'footerSchedule')}</span>
            </div>

            {mapEmbedUrl && (
              <div className="footer-map-wrap">
                <iframe
                  title="VOC Scout Group Den Location Map"
                  src={mapEmbedUrl}
                  className="footer-map-frame"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              </div>
            )}
            {mapLinkUrl && (
              <a
                href={mapLinkUrl}
                target="_blank"
                rel="noreferrer"
                className="footer-map-link"
              >
                Open Den in Google Maps <ExternalLink size={12} />
              </a>
            )}
          </div>
        </div>

        <div className="footer-bottom">
          <span>{getText('global', 'footerCopyright')}</span>
          <span>{getText('global', 'utilityRight')}</span>
        </div>
      </div>
    </footer>
  );
}
