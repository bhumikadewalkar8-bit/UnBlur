import pg from "pg";

const { Pool } = pg;

export function createPostgresStore(databaseUrl) {
  const pool = new Pool({
    connectionString: databaseUrl,
    ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : false,
  });
  let initialized;

  function initialize() {
    if (!initialized) {
      initialized = pool.query(`
        CREATE TABLE IF NOT EXISTS users (
          email TEXT PRIMARY KEY,
          id UUID NOT NULL UNIQUE,
          name TEXT NOT NULL,
          password JSONB NOT NULL,
          created_at TIMESTAMPTZ NOT NULL
        );

        CREATE TABLE IF NOT EXISTS sessions (
          id UUID PRIMARY KEY,
          user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          expires_at TIMESTAMPTZ NOT NULL
        );

        CREATE INDEX IF NOT EXISTS sessions_expires_at_idx ON sessions(expires_at);
      `);
    }

    return initialized;
  }

  return {
    initialize,
    async getUser(email) {
      const result = await pool.query(
        "SELECT id, email, name, password, created_at AS \"createdAt\" FROM users WHERE email = $1",
        [email],
      );
      return result.rows[0] || null;
    },
    async createUser(user) {
      await pool.query(
        `INSERT INTO users (email, id, name, password, created_at)
         VALUES ($1, $2, $3, $4, $5)`,
        [user.email, user.id, user.name, JSON.stringify(user.password), user.createdAt],
      );
    },
    async createSession(sessionId, userId) {
      await pool.query(
        "INSERT INTO sessions (id, user_id, expires_at) VALUES ($1, $2, NOW() + INTERVAL '1 day')",
        [sessionId, userId],
      );
    },
    async getSessionUserId(sessionId) {
      const result = await pool.query(
        `SELECT user_id AS "userId"
         FROM sessions
         WHERE id = $1 AND expires_at > NOW()`,
        [sessionId],
      );
      return result.rows[0]?.userId || null;
    },
    async close() {
      await pool.end();
    },
  };
}
