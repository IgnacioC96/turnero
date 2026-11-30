import pg from 'pg';

// Postgres devuelve DATE como objeto Date de JS y eso corre la fecha por la zona horaria.
// Lo dejamos como string 'YYYY-MM-DD'.
pg.types.setTypeParser(1082, (valor) => valor);

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
});