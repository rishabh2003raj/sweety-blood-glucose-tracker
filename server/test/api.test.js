import 'dotenv/config';

import test from 'node:test';
import assert from 'node:assert/strict';

import { readFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';

import pg from 'pg';

import { createApp } from '../src/app.js';

const { Pool } = pg;

const connectionString =
  process.env.TEST_DATABASE_URL;

test(
  'PostgreSQL API integration tests',
  async (t) => {

    assert.ok(
      connectionString,
      'Set TEST_DATABASE_URL in server/.env.'
    );

    const schema =
      'test_' + randomBytes(8).toString('hex');

    const admin = new Pool({
      connectionString
    });

    let db;
    let server;
    let schemaCreated = false;

    // Clean up test resources
    t.after(async () => {
      try {
        if (server) {
          await new Promise((resolve) =>
            server.close(resolve)
          );
        }

        if (db) {
          await db.end();
        }

        if (schemaCreated) {
          await admin.query(
            `DROP SCHEMA ${schema} CASCADE`
          );
        }
      } finally {
        await admin.end();
      }
    });

    // Create isolated test schema
    await admin.query(
      `CREATE SCHEMA ${schema}`
    );

    schemaCreated = true;

    db = new Pool({
      connectionString,
      options: '-c search_path=' + schema
    });

    // Create tables
    await db.query(
      await readFile(
        new URL(
          '../db/schema.sql',
          import.meta.url
        ),
        'utf8'
      )
    );

    const config = {
      jwtSecret:
        'integration-test-only-secret-long-enough',
      clientOrigin: 'http://localhost:5173',
      timeZone: 'Asia/Kolkata'
    };

    // Use a randomly available server port
    server = createApp(db, config).listen(0);

    await new Promise((resolve, reject) =>
      server
        .once('listening', resolve)
        .once('error', reject)
    );

    const base =
      'http://127.0.0.1:' +
      server.address().port +
      '/api';

    // Helper for API requests
    async function call(
      path,
      {
        method = 'GET',
        token,
        body
      } = {}
    ) {
      const response = await fetch(base + path, {
        method,

        headers: {
          ...(body
            ? {
                'Content-Type':
                  'application/json'
              }
            : {}),

          ...(token
            ? {
                Authorization: 'Bearer ' + token
              }
            : {})
        },

        ...(body
          ? {
              body: JSON.stringify(body)
            }
          : {})
      });

      return {
        status: response.status,
        body:
          response.status === 204
            ? null
            : await response.json()
      };
    }

    let a;
    let b;
    let firstId;

    const date = '2024-10-15';

    const reading = {
      date,
      slot: 'morning',
      value: 100
    };

    // TEST 1:
    // Registration, bcrypt, login and JWT
    await t.test(
      'registration, bcrypt hashing, login and authentication',
      async () => {

        const credentials = {
          name: 'Alice',
          email: 'alice@example.test',
          password: 'Password123!'
        };

        const registered = await call(
          '/auth/register',
          {
            method: 'POST',
            body: credentials
          }
        );

        assert.equal(registered.status, 201);

        a = registered.body.token;

        assert.equal(
          registered.body.user.password,
          undefined
        );

        const { rows } = await db.query(
          `SELECT password_hash
           FROM users
           WHERE email = $1`,
          [credentials.email]
        );

        assert.notEqual(
          rows[0].password_hash,
          credentials.password
        );

        assert.match(
          rows[0].password_hash,
          /^\$2[aby]\$/
        );

        const duplicate = await call(
          '/auth/register',
          {
            method: 'POST',
            body: credentials
          }
        );

        assert.equal(duplicate.status, 409);

        const wrongPassword = await call(
          '/auth/login',
          {
            method: 'POST',
            body: {
              ...credentials,
              password: 'incorrect1'
            }
          }
        );

        assert.equal(
          wrongPassword.status,
          401
        );

        const login = await call(
          '/auth/login',
          {
            method: 'POST',
            body: credentials
          }
        );

        assert.equal(login.status, 200);
        assert.ok(login.body.token);

        const second = await call(
          '/auth/register',
          {
            method: 'POST',
            body: {
              ...credentials,
              name: 'Bob',
              email: 'bob@example.test'
            }
          }
        );

        assert.equal(second.status, 201);

        b = second.body.token;

        const unauthorized =
          await call('/readings');

        assert.equal(
          unauthorized.status,
          401
        );
      }
    );

    const add = (body, token = a) =>
      call('/readings', {
        method: 'POST',
        token,
        body
      });

    // TEST 2:
    // Reading validation and maximum four slots
    await t.test(
      'validates readings and prevents duplicate slots',
      async () => {

        for (const data of [
          { ...reading, value: '' },
          { ...reading, value: 39 },
          { ...reading, value: 601 },
          { ...reading, value: 100.5 },
          { ...reading, date: '9999-01-01' }
        ]) {
          const invalid = await add(data);

          assert.equal(invalid.status, 400);
        }

        const created = await add(reading);

        assert.equal(created.status, 201);

        firstId = created.body.id;

        const duplicate = await add(reading);

        assert.equal(duplicate.status, 409);

        assert.match(
          duplicate.body.message,
          /already have/
        );

        const breakfast = await add({
          ...reading,
          slot: 'after_breakfast',
          value: 120
        });

        assert.equal(breakfast.status, 201);

        const lunch = await add({
          ...reading,
          slot: 'after_lunch',
          value: 123
        });

        assert.equal(lunch.status, 201);

        const dinner = await add({
          ...reading,
          slot: 'after_dinner',
          value: 110
        });

        assert.equal(dinner.status, 201);

        const fifth = await add({
          ...reading,
          slot: 'after_dinner'
        });

        assert.equal(fifth.status, 409);

        const list = await call(
          '/readings?date=' + date,
          { token: a }
        );

        assert.equal(list.body.total, 4);
      }
    );

    // TEST 3:
    // Reports and date ranges
    await t.test(
      'reports correct dates, statistics and empty states',
      async () => {

        await add({
          date: '2024-10-01',
          slot: 'morning',
          value: 90
        });

        await add({
          date: '2024-10-16',
          slot: 'morning',
          value: 500
        });

        await add({
          date: '2024-09-30',
          slot: 'morning',
          value: 80
        });

        const daily = (
          await call(
            '/reports/daily?date=' + date,
            { token: a }
          )
        ).body;

        assert.equal(daily.count, 4);
        assert.equal(daily.highest, 123);
        assert.equal(daily.lowest, 100);
        assert.equal(daily.average, 113.3);

        assert.equal(
          daily.readings[0].slot,
          'morning'
        );

        const mtd = (
          await call(
            '/reports/month-to-date?date=' + date,
            { token: a }
          )
        ).body;

        assert.equal(mtd.count, 5);
        assert.equal(mtd.highest, 123);

        const monthly = (
          await call(
            '/reports/monthly?date=' + date,
            { token: a }
          )
        ).body;

        assert.deepEqual(
          [
            monthly.start,
            monthly.end,
            monthly.count,
            monthly.average
          ],
          [
            '2024-09-01',
            '2024-09-30',
            1,
            80
          ]
        );

        const empty = await call(
          '/reports/daily?date=2024-10-14',
          { token: a }
        );

        assert.equal(empty.body.count, 0);
      }
    );

    // TEST 4:
    // User isolation, editing, deletion and pagination
    await t.test(
      'protects account data and supports editing and deletion',
      async () => {

        const bobReadings = await call(
          '/readings',
          { token: b }
        );

        assert.equal(
          bobReadings.body.total,
          0
        );

        const bobReport = await call(
          '/reports/daily?date=' + date,
          { token: b }
        );

        assert.equal(
          bobReport.body.count,
          0
        );

        const unauthorizedEdit = await call(
          '/readings/' + firstId,
          {
            method: 'PUT',
            token: b,
            body: reading
          }
        );

        assert.equal(
          unauthorizedEdit.status,
          404
        );

        const unauthorizedDelete = await call(
          '/readings/' + firstId,
          {
            method: 'DELETE',
            token: b
          }
        );

        assert.equal(
          unauthorizedDelete.status,
          404
        );

        assert.equal(
          (await add(reading, b)).status,
          201
        );

        const duplicateEdit = await call(
          '/readings/' + firstId,
          {
            method: 'PUT',
            token: a,
            body: {
              ...reading,
              slot: 'after_lunch'
            }
          }
        );

        assert.equal(
          duplicateEdit.status,
          409
        );

        const edited = await call(
          '/readings/' + firstId,
          {
            method: 'PUT',
            token: a,
            body: {
              ...reading,
              value: 111
            }
          }
        );

        assert.equal(edited.status, 200);
        assert.equal(edited.body.value, 111);

        const paginated = await call(
          '/readings?page=1&limit=2',
          { token: a }
        );

        assert.equal(
          paginated.body.readings.length,
          2
        );

        const deleted = await call(
          '/readings/' + firstId,
          {
            method: 'DELETE',
            token: a
          }
        );

        assert.equal(deleted.status, 204);

        const aliceReport = await call(
          '/reports/daily?date=' + date,
          { token: a }
        );

        assert.equal(
          aliceReport.body.count,
          3
        );

        const finalBobReport = await call(
          '/reports/daily?date=' + date,
          { token: b }
        );

        assert.equal(
          finalBobReport.body.count,
          1
        );
      }
    );
  }
);