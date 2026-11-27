import Icon from './Icon';
import { DISCLAIMER_TEXT } from '../../data/siteConfig';

/*
 * Small reusable feedback components used on every page:
 *   <Alert type="success|error|info|warning" title="...">message</Alert>
 *   <Loader text="Loading companies…" />
 *   <EmptyState icon="inbox" title="..." text="..." action={<button/>} />
 *   <Disclaimer compact />
 */

const alertIcons = { success: 'check', error: 'alert', warning: 'alert', info: 'info' };

export function Alert({ type = 'info', title, children }) {
  return (
    <div className={`alert alert--${type}`} role={type === 'error' ? 'alert' : 'status'}>
      <Icon name={alertIcons[type]} size={18} className="alert__icon" />
      <div>
        {title && <strong>{title}</strong>}
        {children}
      </div>
    </div>
  );
}

export function Loader({ text = 'Loading…' }) {
  return (
    <div className="loader" role="status" aria-live="polite">
      <span className="loader__spinner" />
      <span>{text}</span>
    </div>
  );
}

export function EmptyState({ icon = 'inbox', title, text, action }) {
  return (
    <div className="empty-state">
      <Icon name={icon} size={48} strokeWidth={1.5} className="empty-state__icon" />
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

export function Disclaimer({ compact = false }) {
  return (
    <aside className={`disclaimer ${compact ? 'disclaimer--compact' : ''}`} aria-label="Disclaimer">
      <Icon name="shield" size={compact ? 18 : 28} />
      <div>
        {!compact && <h3>Educational use only</h3>}
        <p>{DISCLAIMER_TEXT}</p>
      </div>
    </aside>
  );
}
