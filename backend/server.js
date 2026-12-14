import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import filmesRoutes from './routes/filmes.js';
import { rotaNaoEncontrada, tratarErros } from './middlewares/erros.js';

const app = express();

// middlewares
app.use(cors({ origin: process.env.CORS_ORIGIN.split(',') }));
app.use(express.json());

// rotas
app.use('/auth', authRoutes);
app.use('/filmes', filmesRoutes);

// 404 e erros (sempre no final)
app.use(rotaNaoEncontrada);
app.use(tratarErros);

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Servidor rodando em http://localhost:${port}`);
});
