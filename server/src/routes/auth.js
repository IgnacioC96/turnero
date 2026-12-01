import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../db/pool.js';
import { ah, httpError } from '../utils/http.js';

const router = Router();

// POST /api/auth/login
router.post('/login', ah(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw httpError(400, 'Email y contraseña requeridos');

  const { rows } = await pool.query('SELECT * FROM admins WHERE email = $1', [email.toLowerCase()]);
  const admin = rows[0];

  // Mismo mensaje si falla el email o la contraseña: no le damos pistas a un atacante
  if (!admin || !(await bcrypt.compare(password, admin.password_hash))) {
    throw httpError(401, 'Credenciales inválidas');
  }

  const token = jwt.sign(
    { id: admin.id, email: admin.email, nombre: admin.nombre },
    process.env.JWT_SECRET,
    { expiresIn: '8h' }
  );

  res.json({ token, admin: { nombre: admin.nombre, email: admin.email } });
}));

export default router;