import { Pool } from "pg";

// Satu pool untuk seluruh app (disimpan di globalThis supaya tidak berlipat saat hot-reload dev).
const globalForDb = globalThis as unknown as {
  __sentultripPool?: Pool;
  __sentultripSchemas?: Map<string, Promise<void>>;
};

export function getPool(): Pool {
  if (!globalForDb.__sentultripPool) {
    if (!process.env.DB_URL) throw new Error("DB_URL belum diset");
    globalForDb.__sentultripPool = new Pool({ connectionString: process.env.DB_URL, max: 10 });
  }
  return globalForDb.__sentultripPool;
}

/** Jalankan migrasi skema sekali per proses (bukan di setiap query). Gagal → dicoba lagi di panggilan berikutnya. */
export function ensureOnce(key: string, migrate: (pool: Pool) => Promise<void>): Promise<void> {
  const schemas = (globalForDb.__sentultripSchemas ??= new Map());
  let pending = schemas.get(key);
  if (!pending) {
    pending = migrate(getPool()).catch((error) => {
      schemas.delete(key);
      throw error;
    });
    schemas.set(key, pending);
  }
  return pending;
}
