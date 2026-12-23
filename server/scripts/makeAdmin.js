/**
 * CodeAlpha Internship, Task 1: E-commerce Store
 * File:   server/scripts/makeAdmin.js
 * Author: YourboyGeoff
 *
 * Usage (from the project root):
 *   node server/scripts/makeAdmin.js admin@example.com
 */
const pool = require('../config/db');

async function main() {
  const email = (process.argv[2] || '').trim().toLowerCase();

  if (!email) {
    console.error('Usage: node server/scripts/makeAdmin.js user@example.com');
    process.exit(1);
  }

  const result = await pool.query(
    `UPDATE users SET role = 'admin' WHERE email = $1
     RETURNING id, full_name, email, role`,
    [email]
  );

  if (result.rows.length === 0) {
    console.error(`No user found with email ${email}. Register the account first.`);
  } else {
    console.log('Promoted to admin:', result.rows[0]);
  }

  await pool.end(); // close the database connection so the script can exit
}

main().catch((err) => {
  console.error('Failed:', err.message);
  process.exit(1);
});