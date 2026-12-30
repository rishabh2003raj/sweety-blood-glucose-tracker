import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

import {
  ApiError,
  validateCredentials
} from '../validation.js';

export function authRoutes(db, config) {
  const router = Router();

  const session = (user) => ({
    user: {
      id: user.id,
      name: user.name,
      email: user.email
    },

    token: jwt.sign(
      { userId: user.id },
      config.jwtSecret,
      {
        algorithm: 'HS256',
        expiresIn: '12h'
      }
    )
  });

  // User registration
  router.post('/register', async (req, res) => {
    const { name, email, password } =
      validateCredentials(req.body, true);

    const passwordHash = await bcrypt.hash(
      password,
      12
    );

    try {
      const { rows } = await db.query(
        `INSERT INTO users
         (name, email, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id, name, email`,
        [name, email, passwordHash]
      );

      res.status(201).json(session(rows[0]));
    } catch (error) {
      if (error.code === '23505') {
        throw new ApiError(
          409,
          'This email is already registered. Please log in.'
        );
      }

      throw error;
    }
  });

  // User login
  router.post('/login', async (req, res) => {
    const { email, password } =
      validateCredentials(req.body);

    const { rows } = await db.query(
      `SELECT id, name, email, password_hash
       FROM users
       WHERE email = $1`,
      [email]
    );

    const user = rows[0];

    if (
      !user ||
      !(await bcrypt.compare(
        password,
        user.password_hash
      ))
    ) {
      throw new ApiError(
        401,
        'Incorrect email or password.'
      );
    }

    res.json(session(user));
  });

  return router;
}