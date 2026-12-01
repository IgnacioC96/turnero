import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { pool } from './db/pool.js';
import serviciosRouter from './routes/servicios.js';
import disponibilidadRouter from './routes/disponibilidad.js';
import turnosRouter from './routes/turnos.js';
import authRouter from './routes/auth.js';
import adminRouter from './routes/admin.js';

const app = express();

app.use(cors({
  origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : true,
}));
app.use(express.json());

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, db: 'conectada' });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message || err.code || String(err) });
  }
});

// Rutas (SIEMPRE antes del 404)
app.use('/api/servicios', serviciosRouter);
app.use('/api/disponibilidad', disponibilidadRouter);
app.use('/api/turnos', turnosRouter);
app.use('/api/auth', authRouter);
app.use('/api/admin', adminRouter);

// 404: si ninguna ruta de arriba respondió
app.use((req, res) => {
  res.status(404).json({ error: 'Ruta no encontrada' });
});

// Manejador de errores (siempre último)
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Error interno' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor en http://localhost:${PORT}`));