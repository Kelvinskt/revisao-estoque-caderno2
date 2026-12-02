import 'dotenv/config';
import prisma from '../src/lib/prisma.js';
import { cadastrarUsuario } from '../src/services/auth.js';

const { ADMIN_NOME, ADMIN_EMAIL, ADMIN_SENHA } = process.env;
try {
  await cadastrarUsuario({
    nome: ADMIN_NOME,
    email: ADMIN_EMAIL,
    senha: ADMIN_SENHA,
    perfil: 'ADMINISTRADOR',
  });
  console.log('Administrador criado.');
} catch (erro) {
  if (erro.code === 'P2002') console.error('Já existe um usuário com o e-mail informado.');
  else console.error(erro.status === 400 ? erro.message : 'Não foi possível criar o administrador.');
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
