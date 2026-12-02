import { HttpError } from '../services/erros.js';

export function errorHandler(erro, req, res, next) {
  if (res.headersSent) return next(erro);
  if (erro instanceof HttpError) return res.status(erro.status).json({ erro: erro.message });
  if (erro.code === 'P2025') return res.status(404).json({ erro: 'Registro não encontrado.' });
  if (erro.code === 'P2002') return res.status(409).json({ erro: 'Já existe um registro com esse identificador.' });
  if (erro.code === 'P2003') {
    return res.status(409).json({ erro: 'O registro possui histórico vinculado e não pode ser excluído.' });
  }
  if (erro.status === 400 || erro.status === 413) {
    return res.status(erro.status).json({ erro: 'Corpo da requisição inválido ou grande demais.' });
  }
  console.error('Erro interno da API.', erro.code ?? erro.name);
  return res.status(500).json({ erro: 'Erro interno da API.' });
}
