import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import { supabase } from '../lib/supabase';
import { requireAuth, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /user/profile
router.get('/profile', requireAuth, async (req: AuthRequest, res: Response) => {
  const { data: user, error } = await supabase
    .from('users')
    .select('id, username, first_name, last_name, secret_question, secret_answer')
    .eq('id', req.userId!)
    .single();

  if (error || !user) {
    res.status(404).json({ message: 'Usuario no encontrado' });
    return;
  }

  res.json({
    id:             user.id,
    username:       user.username,
    firstName:      user.first_name   ?? '',
    lastName:       user.last_name    ?? '',
    secretQuestion: user.secret_question ?? '',
    secretAnswer:   user.secret_answer   ?? '',
    // password nunca se expone
    password: '',
  });
});

// PUT /user/profile
router.put('/profile', requireAuth, async (req: AuthRequest, res: Response) => {
  const { firstName, lastName, username, password, secretQuestion, secretAnswer } = req.body;

  const updates: Record<string, unknown> = {
    first_name:      firstName      ? String(firstName)      : undefined,
    last_name:       lastName       ? String(lastName)       : undefined,
    username:        username       ? String(username).trim().toLowerCase() : undefined,
    secret_question: secretQuestion ? String(secretQuestion) : undefined,
    secret_answer:   secretAnswer   ? String(secretAnswer)   : undefined,
  };

  // Solo actualiza password si viene un valor nuevo
  if (password && String(password).length > 0) {
    updates.password = await bcrypt.hash(String(password), 10);
  }

  // Limpia undefined para no pisar campos existentes
  Object.keys(updates).forEach((k) => updates[k] === undefined && delete updates[k]);

  const { error } = await supabase
    .from('users')
    .update(updates)
    .eq('id', req.userId!);

  if (error) {
    const isDuplicate = error.code === '23505';
    res.status(isDuplicate ? 409 : 500).json({
      message: isDuplicate ? 'Ese nombre de usuario ya existe' : 'Error al actualizar perfil',
    });
    return;
  }

  res.json({ message: 'Perfil actualizado correctamente' });
});

export default router;
