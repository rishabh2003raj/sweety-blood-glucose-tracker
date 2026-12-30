import { useEffect, useState } from 'react';

import { api } from './api';

import {
  SLOTS,
  localToday,
  displayDate,
  formValidation
} from './constants';

import { Brand } from './AuthForm';

const TYPES = [
  'daily',
  'month-to-date',
  'monthly'
];

const emptyForm = (date) => ({
  date,
  slot: 'morning',
  value: ''
});

// Report statistics component

function ReportStats({ report, title }) {
  return (
    <section className="card report-card">

      <h2>{title}</h2>

      <p className="muted date-range">
        {displayDate(report.start)}

        {report.start !== report.end &&
          ' – ' + displayDate(report.end)}
      </p>

      {report.count === 0 ? (
        <div className="empty">
          No readings for this period yet.
        </div>
      ) : (
        <dl className="stats">

          <div>
            <dt>Highest</dt>
            <dd>
              {report.highest}
              <small>mg/dl</small>
            </dd>
          </div>

          <div>
            <dt>Lowest</dt>
            <dd>
              {report.lowest}
              <small>mg/dl</small>
            </dd>
          </div>

          <div>
            <dt>Average</dt>
            <dd>
              {report.average.toFixed(1)}
              <small>mg/dl</small>
            </dd>
          </div>

          <div>
            <dt>Readings</dt>
            <dd>{report.count}</dd>
          </div>

        </dl>
      )}

    </section>
  );
}

// Add and edit reading form

function ReadingForm({
  form,
  setForm,
  editing,
  today,
  busy,
  error,
  onSubmit,
  onCancel,
  full
}) {
  return (
    <section
      className="card form-card"
      id="reading-form"
    >

      <h2>
        {editing ? 'Edit reading' : 'Add a reading'}
      </h2>

      {full && !editing && (
        <p className="notice">
          All 4 slots are recorded for the selected day.
          Edit a reading or select another date.
        </p>
      )}

      <form
        onSubmit={onSubmit}
        noValidate
        className="form-stack"
      >

        <label>
          Date

          <input
            type="date"
            required
            max={today}
            value={form.date}
            onChange={(e) =>
              setForm({
                ...form,
                date: e.target.value
              })
            }
          />
        </label>

        <label>
          Time slot

          <select
            value={form.slot}
            onChange={(e) =>
              setForm({
                ...form,
                slot: e.target.value
              })
            }
          >
            {SLOTS.map(([key, label]) => (
              <option value={key} key={key}>
                {label}
              </option>
            ))}
          </select>
        </label>

        <label>
          Blood glucose (mg/dl)

          <input
            type="number"
            min="40"
            max="600"
            step="1"
            inputMode="numeric"
            placeholder="e.g. 120"
            value={form.value}
            onChange={(e) =>
              setForm({
                ...form,
                value: e.target.value
              })
            }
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
            ? 'Saving…'
            : editing
              ? 'Save changes'
              : 'Add reading'}
        </button>

        {editing && (
          <button
            type="button"
            className="secondary full"
            onClick={onCancel}
            disabled={busy}
          >
            Cancel edit
          </button>
        )}

      </form>

    </section>
  );
}

// Main dashboard component

export default function Dashboard({
  session,
  onLogout
}) {
  const [today, setToday] =
    useState(localToday);

  const [selectedDate, setSelectedDate] =
    useState(localToday);

  const [form, setForm] = useState(
    () => emptyForm(localToday())
  );

  const [editing, setEditing] = useState(null);
  const [reports, setReports] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const [pending, setPending] = useState(true);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const [pageError, setPageError] = useState('');
  const [message, setMessage] = useState('');

  const token = session.token;

  // Load today's date from server

  useEffect(() => {
    const controller = new AbortController();

    api('/health', {
      signal: controller.signal
    })
      .then((data) => {
        if (data.today) {
          setToday(data.today);
          setSelectedDate(data.today);
          setForm(emptyForm(data.today));
        }
      })
      .catch(() => {});

    return () => controller.abort();
  }, []);

  // Load all three reports

  useEffect(() => {
    const controller = new AbortController();

    setPending(true);
    setReports(null);
    setPageError('');

    Promise.all(
      TYPES.map((type) =>
        api(
          '/reports/' +
          type +
          '?date=' +
          encodeURIComponent(selectedDate),
          {
            token,
            signal: controller.signal
          }
        )
      )
    )
      .then(([daily, monthToDate, monthly]) => {
        if (!controller.signal.aborted) {
          setReports({
            daily,
            monthToDate,
            monthly
          });
        }
      })
      .catch((error) => {
        if (controller.signal.aborted) {
          return;
        }

        if (error.status === 401) {
          onLogout();
        } else {
          setPageError(error.message);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setPending(false);
        }
      });

    return () => controller.abort();

  }, [token, selectedDate, refresh, onLogout]);

  // Change report date

  function selectDate(date) {
    if (!date) {
      return;
    }

    if (date > today) {
      setPageError(
        'Date cannot be in the future.'
      );

      return;
    }

    setSelectedDate(date);
    setForm(emptyForm(date));
    setEditing(null);
    setFormError('');
    setMessage('');
  }

  // Add or update reading

  async function saveReading(event) {
    event.preventDefault();

    setFormError('');
    setMessage('');

    const error = formValidation(form, today);

    if (error) {
      setFormError(error);
      return;
    }

    setBusy(true);

    try {
      await api(
        editing
          ? '/readings/' + editing
          : '/readings',
        {
          method: editing ? 'PUT' : 'POST',

          token,

          body: {
            date: form.date,
            slot: form.slot,
            value: Number(form.value)
          }
        }
      );

      setMessage(
        editing
          ? 'Reading updated.'
          : 'Reading added.'
      );

      setSelectedDate(form.date);
      setEditing(null);
      setForm(emptyForm(form.date));
      setRefresh((n) => n + 1);

    } catch (error) {
      if (error.status === 401) {
        onLogout();
      } else {
        setFormError(error.message);
      }

    } finally {
      setBusy(false);
    }
  }

  // Load selected reading into edit form

  function startEditing(reading) {
    setEditing(reading.id);

    setForm({
      date: reading.date,
      slot: reading.slot,
      value: String(reading.value)
    });

    setFormError('');
    setMessage('');

    document
      .getElementById('reading-form')
      ?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest'
      });
  }

  // Delete a reading

  async function deleteReading(reading) {
    const confirmed = window.confirm(
      'Delete this glucose reading? This cannot be undone.'
    );

    if (!confirmed) {
      return;
    }

    setBusy(true);
    setMessage('');
    setPageError('');

    try {
      await api(
        '/readings/' + reading.id,
        {
          method: 'DELETE',
          token
        }
      );

      if (editing === reading.id) {
        setEditing(null);
        setForm(emptyForm(selectedDate));
      }

      setMessage('Reading deleted.');
      setRefresh((n) => n + 1);

    } catch (error) {
      if (error.status === 401) {
        onLogout();
      } else {
        setPageError(error.message);
      }

    } finally {
      setBusy(false);
    }
  }

  const daily = reports?.daily;

  const bySlot = new Map(
    (daily?.readings || []).map((reading) => [
      reading.slot,
      reading
    ])
  );

  return (
    <>

      <header className="topbar">

        <div className="topbar-inner">

          <Brand />

          <div className="user">

            <span
              className="user-avatar"
              aria-hidden="true"
            >
              {session.user.name[0]?.toUpperCase()}
            </span>

            <span className="user-name">
              {session.user.name}
            </span>

            <button
              className="secondary"
              onClick={onLogout}
            >
              Log out
            </button>

          </div>

        </div>

      </header>

      <main className="dashboard">

        <div className="page-heading">

          <div>
            <h1>Blood glucose tracker</h1>

            <p className="muted">
              View your readings and reports for any day.
            </p>
          </div>

          <label className="date-filter">

            Report date

            <input
              aria-label="Report date"
              type="date"
              max={today}
              value={selectedDate}
              onChange={(e) =>
                selectDate(e.target.value)
              }
              disabled={busy}
            />

          </label>

        </div>

        {message && (
          <p className="success" role="status">
            {message}
          </p>
        )}

        {pageError && (
          <div className="error" role="alert">

            {pageError}

            <button
              className="text-button"
              onClick={() =>
                setRefresh((n) => n + 1)
              }
            >
              Retry
            </button>

          </div>
        )}

        <div className="main-grid">

          <section className="card day-card">

            <div className="section-heading">

              <div>
                <h2>Daily readings</h2>

                <p className="muted">
                  {displayDate(selectedDate)}
                </p>
              </div>

              {daily && (
                <span className="count-pill">
                  {daily.count} / 4 recorded
                </span>
              )}

            </div>

            {pending ? (
              <p className="muted" role="status">
                Loading readings…
              </p>
            ) : daily ? (
              <>

                <div
                  className="progress"
                  aria-label={
                    daily.count +
                    ' of 4 readings recorded'
                  }
                >
                  {SLOTS.map(([key]) => (
                    <span
                      key={key}
                      className={
                        bySlot.has(key)
                          ? 'filled'
                          : ''
                      }
                    />
                  ))}
                </div>

                {daily.count === 0 && (
                  <p className="notice">
                    No readings yet. Add your first
                    reading using the form.
                  </p>
                )}

                <div className="reading-list">

                  {SLOTS.map(([key, label]) => {
                    const reading = bySlot.get(key);

                    return (
                      <div
                        className="reading-row"
                        key={key}
                      >

                        <div>
                          <strong>{label}</strong>

                          <span
                            className="reading-caption"
                          >
                            {reading
                              ? 'Recorded'
                              : 'Not recorded'}
                          </span>
                        </div>

                        <div className="reading-value">

                          {reading ? (
                            <>
                              {reading.value}
                              {' '}
                              <small>mg/dl</small>
                            </>
                          ) : '—'}

                        </div>

                        <div
                          className="reading-actions"
                        >

                          {reading ? (
                            <>

                              <button
                                className="text-button"
                                disabled={busy}
                                onClick={() =>
                                  startEditing(reading)
                                }
                                aria-label={
                                  'Edit ' + label
                                }
                              >
                                Edit
                              </button>

                              <button
                                className="delete-button"
                                disabled={busy}
                                onClick={() =>
                                  deleteReading(reading)
                                }
                                aria-label={
                                  'Delete ' + label
                                }
                              >
                                Delete
                              </button>

                            </>
                          ) : (
                            <button
                              className="text-button"
                              disabled={busy}
                              onClick={() => {
                                setEditing(null);

                                setForm({
                                  date: selectedDate,
                                  slot: key,
                                  value: ''
                                });

                                setFormError('');

                                document
                                  .getElementById(
                                    'reading-form'
                                  )
                                  ?.scrollIntoView({
                                    behavior: 'smooth',
                                    block: 'nearest'
                                  });
                              }}
                              aria-label={
                                'Add ' + label
                              }
                            >
                              Add
                            </button>
                          )}

                        </div>

                      </div>
                    );
                  })}

                </div>

              </>
            ) : (
              <p className="muted">
                Readings unavailable.
              </p>
            )}

          </section>

          <ReadingForm
            form={form}
            setForm={setForm}
            today={today}
            busy={busy}
            editing={editing}
            error={formError}
            onSubmit={saveReading}
            full={
              daily?.count === 4 &&
              form.date === selectedDate
            }
            onCancel={() => {
              setEditing(null);
              setForm(emptyForm(selectedDate));
              setFormError('');
            }}
          />

        </div>

        <h2 className="reports-heading">
          Reports
        </h2>

        {pending ? (
          <p className="muted" role="status">
            Calculating reports…
          </p>
        ) : reports && (
          <div className="reports-grid">

            <ReportStats
              title="Daily report"
              report={reports.daily}
            />

            <ReportStats
              title="Month-to-date"
              report={reports.monthToDate}
            />

            <ReportStats
              title="Previous month"
              report={reports.monthly}
            />

          </div>
        )}

        <p className="footer-note">
          Sweety records glucose values; it is not
          a medical diagnosis or treatment tool.
        </p>

      </main>

    </>
  );
}