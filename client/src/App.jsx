import { BrowserRouter } from 'react-router-dom';
import AppRoutes from './routes/AppRoutes';

/*
 * Root component. BrowserRouter enables page navigation without reloads.
 * (Phase 3 will wrap this in <AuthProvider> for login state.)
 */
export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
