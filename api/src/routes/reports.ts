import { Router, Response } from 'express';
import { supabase } from '../lib/supabase';
import { requireAuth, AuthRequest } from '../middleware/auth';

const router = Router();

// GET /api/reportes/usuario/:userId
router.get('/usuario/:userId', requireAuth, async (req: AuthRequest, res: Response) => {
  const userId = parseInt(req.params.userId, 10);

  // Sólo permite ver los reportes del usuario autenticado
  if (userId !== req.userId) {
    res.status(403).json({ message: 'Acceso no autorizado' });
    return;
  }

  const { data, error } = await supabase
    .from('chat_report')
    .select('id, session_id, summary, generated_at')
    .eq('chat_session.user_id', userId)
    .order('generated_at', { ascending: false });

  if (error) {
    res.status(500).json({ message: 'Error al obtener reportes' });
    return;
  }

  const reports = (data ?? []).map((r) => ({
    sessionId:   r.session_id,
    summary:     r.summary,
    generatedAt: r.generated_at,
  }));

  res.json(reports);
});

export default router;
