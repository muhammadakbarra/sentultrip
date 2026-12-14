/**
 * Buat atau reset akun admin.
 *
 *   bun scripts/create-admin.ts <username> <password>
 *
 * Membaca DB_URL dari .env (bun memuatnya otomatis). Kalau username sudah ada, password-nya diganti.
 */
import crypto from "crypto";
import { Pool } from "pg";

const [username, password] = process.argv.slice(2);

if (!username || !password) {
  console.error("Pemakaian: bun scripts/create-admin.ts <username> <password>");
  process.exit(1);
}
if (password.length < 10) {
  console.error("Password minimal 10 karakter.");
  process.exit(1);
}
if (!process.env.DB_URL) {
  console.error("DB_URL belum diset.");
  process.exit(1);
}

// Format hash harus sama dengan createPasswordHash di lib/admin-auth.ts
const salt = crypto.randomBytes(16).toString("hex");
const hash = crypto.scryptSync(password, salt, 64).toString("hex");
const passwordHash = `scrypt:${salt}:${hash}`;

const pool = new Pool({ connectionString: process.env.DB_URL });
try {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id SERIAL PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await pool.query(
    `INSERT INTO admin_users (username, password_hash, updated_at) VALUES ($1, $2, NOW())
     ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash, updated_at = NOW()`,
    [username, passwordHash],
  );
  console.log(`Admin "${username}" tersimpan.`);
} finally {
  await pool.end();
}
