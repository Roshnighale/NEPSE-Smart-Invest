import Icon from '../../components/common/Icon';

/*
 * Shared two-column layout for login / register / password pages:
 * a green information panel on the left and the form on the right.
 */
const benefits = [
  'Track your progress through every lesson',
  'Practise trading with NPR 1,00,000 virtual cash',
  'Build a watchlist and a trading journal',
  'Free — and no real money is ever involved',
];

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="auth">
      <div className="container auth__inner">
        <aside className="auth__panel" aria-hidden="true">
          <h2>Learn, analyse and practise — risk-free.</h2>
          <ul>
            {benefits.map((b) => (
              <li key={b}>
                <Icon name="check" size={18} /> {b}
              </li>
            ))}
          </ul>
          <p className="auth__note">Educational platform. Not financial advice.</p>
        </aside>

        <section className="auth__card">
          <h1>{title}</h1>
          {subtitle && <p className="auth__subtitle">{subtitle}</p>}
          {children}
          {footer && <div className="auth__footer">{footer}</div>}
        </section>
      </div>
    </div>
  );
}
