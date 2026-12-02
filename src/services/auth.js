import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import prisma from '../lib/prisma.js';
import { HttpError } from './erros.js';

const perfis = ['OPERADOR', 'ADMINISTRADOR'];
export const camposUsuario = { id: true, nome: true, email: true, perfil: true };

export async function cadastrarUsuario(dados) {
  const nome = typeof dados.nome === 'string' ? dados.nome.trim() : '';
  const email = normalizarEmail(dados.email);
  if (!nome || nome.length > 120 || !email || !perfis.includes(dados.perfil)) {
    throw new HttpError(400, 'Informe nome, e-mail e um perfil válido.');
  }
  if (typeof dados.senha !== 'string' || dados.senha.length < 8 || dados.senha.length > 128) {
    throw new HttpError(400, 'A senha precisa ter entre 8 e 128 caracteres.');
  }

  const sal = randomBytes(16);
  const hash = scryptSync(dados.senha, sal, 64);
  return prisma.usuario.create({
    data: {
      nome,
      email,
      perfil: dados.perfil,
      senhaHash: sal.toString('hex') + ':' + hash.toString('hex'),
    },
    select: camposUsuario,
  });
}

export async function autenticar(email, senha) {
  const login = normalizarEmail(email);
  const usuario = login ? await prisma.usuario.findUnique({ where: { email: login } }) : null;
  if (typeof senha !== 'string' || senha.length > 128) {
    throw new HttpError(401, 'E-mail ou senha incorretos.');
  }
  const [sal, esperado] = usuario?.senhaHash.split(':') ?? ['00'.repeat(16), '00'.repeat(64)];
  const tentativa = scryptSync(senha, Buffer.from(sal, 'hex'), 64);
  const valido = timingSafeEqual(tentativa, Buffer.from(esperado, 'hex'));
  if (!usuario || !valido) {
    throw new HttpError(401, 'E-mail ou senha incorretos.');
  }

  const token = randomBytes(32).toString('hex');
  const expiraEm = new Date(Date.now() + 8 * 60 * 60 * 1000);
  const dados = { tokenHash: hashToken(token), expiraEm, usuarioId: usuario.id };
  await prisma.sessao.create({ data: dados });
  const { id, nome, email: endereco, perfil } = usuario;
  return { token, expiraEm, usuario: { id, nome, email: endereco, perfil } };
}

export async function carregarSessao(token) {
  if (!/^[a-f0-9]{64}$/.test(token)) {
    throw new HttpError(401, 'Informe um token de sessão válido.');
  }
  const sessao = await prisma.sessao.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { usuario: { select: camposUsuario } },
  });
  if (!sessao || sessao.expiraEm <= new Date()) {
    throw new HttpError(401, 'Sessão inválida ou expirada.');
  }
  return sessao;
}

export async function encerrarSessao(tokenHash) {
  await prisma.sessao.deleteMany({ where: { tokenHash } });
}

function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

function normalizarEmail(valor) {
  const email = typeof valor === 'string' ? valor.trim().toLowerCase() : '';
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}
