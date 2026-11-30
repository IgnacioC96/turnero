import 'dotenv/config';
import fs from 'fs';
import bcrypt from 'bcryptjs';
import { pool } from './pool.js';

const schema = fs.readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');

try {
  await pool.query(schema);
  console.log('Tablas creadas');

  await pool.query(`
    INSERT INTO servicios (nombre, duracion_min, precio) VALUES
      ('Corte de pelo', 30, 8000),
      ('Corte + barba', 60, 12000),
      ('Coloración', 90, 25000)
  `);

  // Lunes a viernes de 9 a 18, sábados de 9 a 13
  await pool.query(`
    INSERT INTO horarios_atencion (dia_semana, hora_inicio, hora_fin) VALUES
      (1, '09:00', '18:00'), (2, '09:00', '18:00'), (3, '09:00', '18:00'),
      (4, '09:00', '18:00'), (5, '09:00', '18:00'), (6, '09:00', '13:00')
  `);

  const email = process.env.ADMIN_EMAIL || 'admin@turnero.com';
  const password = process.env.ADMIN_PASSWORD || 'admin123';
  const hash = await bcrypt.hash(password, 10);
  await pool.query(
    'INSERT INTO admins (email, password_hash, nombre) VALUES ($1, $2, $3)',
    [email, hash, 'Administrador']
  );

  console.log(`Seed cargado. Admin: ${email} / ${password}`);
} catch (err) {
  console.error('Error inicializando la base:', err.message);
} finally {
  await pool.end();
}