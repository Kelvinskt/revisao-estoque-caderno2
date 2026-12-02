import { carregarSessao } from '../services/auth.js';
import { HttpError } from '../services/erros.js';

export async function exigirLogin(req, res, next) {
  const token = req.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) throw new HttpError(401, 'Faça login para acessar a API.');
  req.sessao = await carregarSessao(token);
  next();
}

export function exigirAdministrador(req, res, next) {
  if (req.sessao.usuario.perfil !== 'ADMINISTRADOR') {
    throw new HttpError(403, 'Acesso reservado ao administrador.');
  }
  next();
}
