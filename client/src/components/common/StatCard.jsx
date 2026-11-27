import Icon from './Icon';

/*
 * Small statistic tile used on dashboards.
 *   <StatCard icon="clock" label="Total logins" value="12" note="Since you joined" tone="green" />
 * tone: green | blue | gold | red | grey
 */
export default function StatCard({ icon, label, value, note, tone = 'green' }) {
  return (
    <div className={`stat-card stat-card--${tone}`}>
      {icon && (
        <span className="stat-card__icon">
          <Icon name={icon} size={20} />
        </span>
      )}
      <div>
        <p className="stat-card__label">{label}</p>
        <p className="stat-card__value">{value}</p>
        {note && <p className="stat-card__note">{note}</p>}
      </div>
    </div>
  );
}
