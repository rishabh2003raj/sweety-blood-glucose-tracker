import { useState } from 'react';

import { api } from './api';

export function Brand() {
  return (
    <div className="brand">
      <span
        className="brand-mark"
        aria-hidden="true"
      >
        S
      </span>

      <span>
        Sweety
        <span className="brand-dot">.</span>
      </span>
    </div>
  );
}

export default function AuthForm({
  onAuthenticated
}) {
  const [register, setRegister] =
    useState(false);

  const [fields, setFields] = useState({
    name: '',
    email: '',
    password: ''
  });

  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function change(event) {
    setFields({
      ...fields,
      [event.target.name]: event.target.value
    });
  }

  async function submit(event) {
    event.preventDefault();

    setError('');
    setBusy(true);

    try {
      const { email, password, name } = fields;

      const session = await api(
        register
          ? '/auth/register'
          : '/auth/login',
        {
          method: 'POST',

          body: {
            email,
            password,
            ...(register ? { name } : {})
          }
        }
      );

      onAuthenticated(session);

    } catch (error) {
      setError(error.message);

    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell">

      <section className="auth-card">

        <Brand />

        <div className="auth-heading">
          <p className="eyebrow">
            PERSONAL GLUCOSE TRACKER
          </p>

          <h1>
            {register
              ? 'Create your account'
              : 'Welcome back'}
          </h1>

          <p>
            Record your daily readings and review
            your progress in one place.
          </p>
        </div>

        <form
          onSubmit={submit}
          className="form-stack"
        >

          {register && (
            <label>
              Full name

              <input
                name="name"
                value={fields.name}
                onChange={change}
                placeholder="Your name"
                autoComplete="name"
                required
                maxLength={100}
              />
            </label>
          )}

          <label>
            Email address

            <input
              name="email"
              type="email"
              value={fields.email}
              onChange={change}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </label>

          <label>
            Password

            <input
              name="password"
              type="password"
              value={fields.password}
              onChange={change}
              placeholder="At least 8 characters"
              autoComplete={
                register
                  ? 'new-password'
                  : 'current-password'
              }
              minLength={8}
              required
            />
          </label>

          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}

          <button
            className="primary full"
            disabled={busy}
          >
            {busy
              ? 'Please wait…'
              : register
                ? 'Create account'
                : 'Log in'}
          </button>
        </form>

        <p className="auth-switch">

          {register
            ? 'Already have an account?'
            : 'New to Sweety?'}

          {' '}

          <button
            className="text-button"
            type="button"
            disabled={busy}
            onClick={() => {
              setRegister(!register);
              setError('');
            }}
          >
            {register ? 'Log in' : 'Sign up'}
          </button>

        </p>

      </section>

    </main>
  );
}