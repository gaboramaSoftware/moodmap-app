import { Router, Response } from 'express';
import { supabase } from '../lib/supabase';
import { requireAuth, AuthRequest } from '../middleware/auth';

const router = Router();

const AI_DISABLED_MSG =
  'Hola 👋 Esta es la versión portfolio de MoodMap. ' +
  'El servicio de IA no está activo, pero el chat guarda tus mensajes normalmente.';

// POST /api/chat
router.post('/', requireAuth, async (req: AuthRequest, res: Response) => {
  const { userId, sessionId: existingSessionId, messages } = req.body;
  const userMessage: string = messages?.[0]?.content ?? '';

  // Abre sesión si no existe
  let sessionId: number = existingSessionId;
  if (!sessionId) {
    const { data, error } = await supabase
      .from('chat_session')
      .insert({ user_id: userId ?? req.userId, started_at: new Date().toISOString() })
      .select('id')
      .single();

    if (error || !data) {
      res.status(500).json({ message: 'Error al crear sesión' });
      return;
    }
    sessionId = data.id;
  }

  // Guarda el mensaje del usuario
  if (userMessage) {
    await supabase.from('chat_message').insert({
      session_id: sessionId,
      message:    userMessage,
      from_user:  true,
      timestamp:  new Date().toISOString(),
    });
  }

  // Guarda la respuesta del bot (mensaje fijo – sin IA)
  await supabase.from('chat_message').insert({
    session_id: sessionId,
    message:    AI_DISABLED_MSG,
    from_user:  false,
    timestamp:  new Date().toISOString(),
  });

  res.json({ response: AI_DISABLED_MSG, sessionId });
});

// POST /api/chat/cerrar-sesion/:sessionId
router.post('/cerrar-sesion/:sessionId', requireAuth, async (req: AuthRequest, res: Response) => {
  const sessionId = parseInt(req.params.sessionId, 10);
  if (isNaN(sessionId)) {
    res.status(400).json({ message: 'sessionId inválido' });
    return;
  }

  // Cierra la sesión
  await supabase
    .from('chat_session')
    .update({ ended_at: new Date().toISOString() })
    .eq('id', sessionId);

  // Crea un reporte simple (sin IA)
  const { data: msgs } = await supabase
    .from('chat_message')
    .select('message, from_user')
    .eq('session_id', sessionId)
    .eq('from_user', true)
    .order('timestamp', { ascending: true });

  const summary =
    msgs && msgs.length > 0
      ? `Sesión con ${msgs.length} mensaje(s). Primer mensaje: "${msgs[0].message?.slice(0, 100)}"`
      : 'Sesión sin mensajes.';

  await supabase.from('chat_report').upsert({
    session_id:   sessionId,
    summary,
    generated_at: new Date().toISOString(),
  }, { onConflict: 'session_id' });

  res.json({ message: 'Sesión cerrada y reporte generado' });
});

export default router;
