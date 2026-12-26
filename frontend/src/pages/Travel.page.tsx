import { Link } from 'react-router-dom';
import { TrainFront } from 'lucide-react';
import { useSiteContent } from '../hooks/useSiteContent';
import './Travel.css';

export function TravelPage() {
  const { getText } = useSiteContent();

  const steps = [
    getText('events', 'travelStep1'),
    getText('events', 'travelStep2'),
    getText('events', 'travelStep3'),
  ];

  return (
    <div>
      <section className="page-hero-band">
        <div className="container">
          <div className="page-breadcrumb">
            <Link to="/">Home</Link>
            <span>/</span>
            <Link to="/events-gallery">Events</Link>
            <span>/</span>
            <span>Railway Travel</span>
          </div>
          <h1>{getText('events', 'travelTitle')}</h1>
          <p>{getText('events', 'travelSubtitle')}</p>
        </div>
      </section>

      <section className="page-section">
        <div className="container-narrow stack-lg">
          <div className="card card-padded flex-row" style={{ alignItems: 'flex-start' }}>
            <TrainFront size={28} color="var(--color-navy)" />
            <p style={{ flex: 1, color: 'var(--text-secondary)' }}>{getText('events', 'travelIntro')}</p>
          </div>

          <div className="stack-md">
            {steps.map((text, idx) => (
              <div key={idx} className="travel-step">
                <span className="travel-step__num">{idx + 1}</span>
                <div>
                  <h3 style={{ color: 'var(--color-navy)', marginBottom: 4 }}>Step {idx + 1}</h3>
                  <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)' }}>{text}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex-row">
            <Link to="/events-gallery" className="btn btn-primary">
              Browse Upcoming Camps
            </Link>
            <Link to="/dashboard" className="btn btn-outline">
              Open Member Portal
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
