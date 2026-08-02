export default () => ({
  // Server
  port: parseInt(process.env['API_PORT'] ?? '4000', 10),
  corsOrigin: process.env['API_CORS_ORIGIN'] ?? 'http://localhost:3000',

  // Database
  database: {
    host: process.env['DB_HOST'] ?? 'localhost',
    port: parseInt(process.env['DB_PORT'] ?? '5432', 10),
    username: process.env['DB_USERNAME'] ?? 'bughunt',
    password: process.env['DB_PASSWORD'] ?? 'bughunt',
    name: process.env['DB_NAME'] ?? 'bughunt',
  },

  // JWT
  jwt: {
    accessSecret: process.env['JWT_ACCESS_SECRET'] ?? 'dev-access-secret-change-me',
    accessExpiresIn: process.env['JWT_ACCESS_EXPIRES_IN'] ?? '15m',
    refreshSecret: process.env['JWT_REFRESH_SECRET'] ?? 'dev-refresh-secret-change-me',
    refreshExpiresInMs: parseInt(
      process.env['JWT_REFRESH_EXPIRES_IN_MS'] ?? String(7 * 24 * 60 * 60 * 1000),
      10,
    ),
  },

  // Bcrypt
  bcryptRounds: parseInt(process.env['BCRYPT_ROUNDS'] ?? '12', 10),

  // Throttle (rate limiting)
  throttle: {
    login: { ttl: 60_000, limit: 5 },
    register: { ttl: 3_600_000, limit: 3 },
  },
});
