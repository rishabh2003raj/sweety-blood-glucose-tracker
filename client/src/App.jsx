import {
  useCallback,
  useEffect,
  useState
} from 'react';

import AuthForm from './AuthForm';
import Dashboard from './Dashboard';

const storageKey = 'sweety.session';

function getSession() {
  try {
    const session = JSON.parse(
      localStorage.getItem(storageKey)
    );

    return session?.token &&
      session?.user?.name
        ? session
        : null;

  } catch {
    return null;
  }
}

export default function App() {
  const [session, setSession] =
    useState(getSession);

  function updateSession(next) {
    setSession(next);

    try {
      if (next) {
        localStorage.setItem(
          storageKey,
          JSON.stringify(next)
        );
      } else {
        localStorage.removeItem(storageKey);
      }
    } catch {
      // Session remains available in memory.
    }
  }

  const logout = useCallback(() => {
    updateSession(null);
  }, []);

  useEffect(() => {
    document.title = session
      ? 'Sweety | My readings'
      : 'Sweety | Welcome';
  }, [session]);

  return session ? (
    <Dashboard
      session={session}
      onLogout={logout}
    />
  ) : (
    <AuthForm
      onAuthenticated={updateSession}
    />
  );
}