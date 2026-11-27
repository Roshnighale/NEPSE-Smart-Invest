import { createContext } from 'react';

// Kept in its own file so React fast-refresh works for AuthContext.jsx.
export const AuthContext = createContext(null);
