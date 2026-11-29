import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

// Global styles — order matters: tokens first, then base, layout, components, pages.
import './styles/variables.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/pages.css';
import './styles/auth.css';
import './styles/dashboard.css';
import './styles/learn.css';
import './styles/market.css';
import './styles/analysis.css';
import './styles/trading.css';
import './styles/portfolio.css';
import './styles/admin.css';

import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
