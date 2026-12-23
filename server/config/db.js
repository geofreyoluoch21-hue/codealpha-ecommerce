// Creates one shared "pool" of database connections.
// A pool reuses connections, which is faster than opening a new one per request.
const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // Supabase requires an encrypted (SSL) connection.
  ssl: { rejectUnauthorized: false },
});

module.exports = pool;