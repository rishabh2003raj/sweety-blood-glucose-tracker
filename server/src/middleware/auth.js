import jwt from 'jsonwebtoken';
import { ApiError } from '../validation.js';

export function requireAuth(secret) {
  return (req, res, next) => {
    const header = req.get('authorization') || '';

    if (!header.startsWith('Bearer ')) {
      return next(
        new ApiError(401, 'Please log in.')
      );
    }

    try {
      const token = header.slice(7);

      const payload = jwt.verify(token, secret, {
        algorithms: ['HS256']
      });

      if (
        !Number.isInteger(payload.userId) ||
        payload.userId < 1
      ) {
        throw new Error('Invalid token');
      }

      req.userId = payload.userId;

      next();
    } catch {
      next(
        new ApiError(
          401,
          'Your session has expired. Please log in again.'
        )
      );
    }
  };
}