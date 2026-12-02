import express from 'express';
import cors from 'cors';
import authRoutes from './routes/authRoutes.js';
import produtoRoutes from './routes/produtoRoutes.js';
import movimentacaoRoutes from './routes/movimentacaoRoutes.js';
import { exigirLogin } from './middlewares/autorizacao.js';
import { errorHandler } from './middlewares/errorHandler.js';

const app = express();

app.use(cors());
app.use(express.json({ limit: '32kb' }));
app.get('/', (req, res) => res.send('API de controle de estoque'));
app.get('/teste', (req, res) => res.send('API funcionando'));

app.use('/auth', authRoutes);
app.use('/produtos', exigirLogin, produtoRoutes);
app.use('/movimentacoes', exigirLogin, movimentacaoRoutes);
app.use(errorHandler);

export default app;
