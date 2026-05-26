import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { supabase } from '../lib/supabase';

const router = Router();

// POST /register
router.post('/register', async (req: Request, res: Response) => {
  const { firstName, lastName, username, password, secretQuestion, secretAnswer } = req.body;

  if (!username || !password) {
    res.status(400).json({ message: 'Usuario y contraseña son requeridos' });
    return;
  }

  const normalizedUsername = String(username).trim().toLowerCase();
  const hash = await bcrypt.hash(String(password), 10);

  const { data, error } = await supabase
    .from('users')
    .insert({
      first_name: firstName ? String(firstName) : null,
      last_name:  lastName  ? String(lastName)  : null,
      username:   normalizedUsername,
      password:   hash,
      secret_question: secretQuestion ? String(secretQuestion) : null,
      secret_answer:   secretAnswer   ? String(secretAnswer)   : null,
    })
    .select('id, username, first_name, last_name')
    .single();

  if (error) {
    const isDuplicate = error.code === '23505';
    res.status(isDuplicate ? 409 : 500).json({
      message: isDuplicate ? 'El usuario ya existe' : 'Error al registrar',
    });
    return;
  }

  res.status(201).json({
    message: 'Usuario registrado correctamente',
    user: {
      id:        data.id,
      username:  data.username,
      firstName: data.first_name,
      lastName:  data.last_name,
    },
  });
});

// POST /login
router.post('/login', async (req: Request, res: Response) => {
  const { username, password } = req.body;

  if (!username || !password) {
    res.status(400).json({ message: 'Usuario y contraseña son requeridos' });
    return;
  }

  const normalizedUsername = String(username).trim().toLowerCase();

  const { data: user, error } = await supabase
    .from('users')
    .select('id, username, first_name, last_name, password')
    .eq('username', normalizedUsername)
    .single();

  if (error || !user) {
    res.status(401).json({ message: 'Credenciales incorrectas' });
    return;
  }

  const valid = await bcrypt.compare(String(password), user.password);
  if (!valid) {
    res.status(401).json({ message: 'Credenciales incorrectas' });
    return;
  }

  const token = jwt.sign(
    { id: user.id, username: user.username },
    process.env.JWT_SECRET!,
    { expiresIn: '7d' }
  );

  res.json({
    token,
    user: {
      id:        String(user.id),
      username:  user.username,
      firstName: user.first_name ?? '',
      lastName:  user.last_name  ?? '',
    },
  });
});

// POST /auth/reset-password  (por pregunta secreta, sin email)
router.post('/reset-password', async (req: Request, res: Response) => {
  const { username, secretQuestion, secretAnswer, newPassword } = req.body;

  if (!username || !secretAnswer || !newPassword) {
    res.status(400).json({ message: 'Faltan campos requeridos' });
    return;
  }

  const { data: user, error } = await supabase
    .from('users')
    .select('id, secret_question, secret_answer')
    .eq('username', String(username).trim().toLowerCase())
    .single();

  if (error || !user) {
    res.status(404).json({ message: 'Usuario no encontrado' });
    return;
  }

  if (user.secret_answer?.toLowerCase() !== String(secretAnswer).trim().toLowerCase()) {
    res.status(401).json({ message: 'Respuesta incorrecta' });
    return;
  }

  const hash = await bcrypt.hash(String(newPassword), 10);
  await supabase.from('users').update({ password: hash }).eq('id', user.id);

  res.json({ message: 'Contraseña actualizada correctamente' });
});

export default router;
