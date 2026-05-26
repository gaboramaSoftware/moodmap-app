import express from 'express';
import cors from 'cors';
import authRouter    from './routes/auth';
import userRouter    from './routes/user';
import chatRouter    from './routes/chat';
import reportsRouter from './routes/reports';

const app = express();

app.use(cors());
app.use(express.json());

// Rutas que replica el backend original (Spring Boot)
app.use('/',             authRouter);    // POST /register  POST /login  POST /reset-password
app.use('/user',         userRouter);    // GET/PUT /user/profile
app.use('/api/chat',     chatRouter);    // POST /api/chat  POST /api/chat/cerrar-sesion/:id
app.use('/api/reportes', reportsRouter); // GET /api/reportes/usuario/:userId

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

export default app;
