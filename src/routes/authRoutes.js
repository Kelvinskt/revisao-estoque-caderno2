import { Router } from 'express';
import { exigirAdministrador, exigirLogin } from '../middlewares/autorizacao.js';
import { autenticar, cadastrarUsuario, encerrarSessao } from '../services/auth.js';

const router = Router();

router.post('/login', async (req, res) => {
  const { email, senha } = req.body ?? {};
  res.json(await autenticar(email, senha));
});

router.post('/usuarios', exigirLogin, exigirAdministrador, async (req, res) => {
  res.status(201).json(await cadastrarUsuario(req.body ?? {}));
});

router.post('/logout', exigirLogin, async (req, res) => {
  await encerrarSessao(req.sessao.tokenHash);
  res.status(204).end();
});

export default router;
