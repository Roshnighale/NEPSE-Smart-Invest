import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon';
import { announcementsApi } from '../../api/adminApi';

/*
 * Slim banner with the newest published announcement (shown on the Home page).
 * Shows nothing if there are no announcements or the request fails.
 */
export default function LatestAnnouncement() {
  const [item, setItem] = useState(null);

  useEffect(() => {
    announcementsApi
      .list({ limit: 1 })
      .then((d) => setItem(d.announcements[0] || null))
      .catch(() => setItem(null));
  }, []);

  if (!item) return null;
  return (
    <div className={`announce-bar announce-bar--${item.type}`} role="status">
      <div className="container announce-bar__inner">
        <Icon name="info" size={16} />
        <span>
          <strong>{item.title}</strong> — {item.body.length > 140 ? `${item.body.slice(0, 140)}…` : item.body}
        </span>
        <Link to="/announcements">All announcements</Link>
      </div>
    </div>
  );
}
