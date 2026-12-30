import 'dotenv/config';

export function getConfig() {
  const config = {
    port: Number(process.env.PORT || 4000),
    databaseUrl: process.env.DATABASE_URL,
    jwtSecret: process.env.JWT_SECRET,
    clientOrigin:
      process.env.CLIENT_ORIGIN || 'http://localhost:5173',
    timeZone:
      process.env.APP_TIME_ZONE || 'Asia/Kolkata'
  };

  if (!config.databaseUrl) {
    throw new Error('DATABASE_URL is required.');
  }

  if (!config.jwtSecret || config.jwtSecret.length < 32) {
    throw new Error(
      'JWT_SECRET must be at least 32 characters.'
    );
  }

  new Intl.DateTimeFormat('en-CA', {
    timeZone: config.timeZone
  }).format();

  return config;
}