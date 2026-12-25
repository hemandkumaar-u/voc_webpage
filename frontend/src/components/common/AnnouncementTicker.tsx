import { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { announcementService } from '../../services/announcement.service';
import type { AnnouncementItem } from '../../types/domain.types';
import './AnnouncementTicker.css';

export function AnnouncementTicker() {
  const [items, setItems] = useState<AnnouncementItem[]>([]);

  useEffect(() => {
    let active = true;
    announcementService
      .listActive()
      .then((data) => {
        if (active) {
          setItems(data);
        }
      })
      .catch(() => {
        if (active) {
          setItems([]);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  if (items.length === 0) {
    return null;
  }

  const loopItems = [...items, ...items];

  return (
    <div className="ticker" role="region" aria-label="Live Announcements">
      <div className="container ticker__inner">
        <span className="ticker__badge">
          <Bell size={14} fill="currentColor" aria-hidden="true" />
          <span className="ticker__badge-label">Notice:</span>
        </span>
        <div className="ticker__viewport">
          <div className="ticker__track">
            {loopItems.map((item, idx) => (
              <span key={`${item._id}-${idx}`} className="ticker__item">
                <strong>{item.title}</strong>
                <span>•</span>
                <span>{item.message}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
