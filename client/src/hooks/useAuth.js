import { useContext } from 'react';
import { AuthContext } from '../context/authContextObject';

/** Access the logged-in user and auth actions from any component. */
export default function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
