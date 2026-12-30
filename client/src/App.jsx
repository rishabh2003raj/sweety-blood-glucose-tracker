import { useEffect, useState } from 'react';

import AuthForm, {
  Brand
} from './AuthForm';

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

  useEffect(() => {
    document.title = session
      ? 'Sweety | Welcome'
      : 'Sweety | Login';
  }, [session]);

  if (!session) {
    return (
      <AuthForm
        onAuthenticated={updateSession}
      />
    );
  }

  return (
    <main className="auth-shell">

      <section className="auth-card">

        <Brand />

        <div className="auth-heading">

          <h1>
            Welcome, {session.user.name}
          </h1>

          <p>
            You have successfully logged in.
          </p>

        </div>

        <button
          className="secondary full"
          onClick={() => updateSession(null)}
        >
          Log out
        </button>

      </section>

    </main>
  );
}