import prisma from './lib/prisma.js';
import { camposUsuario } from './services/auth.js';
import { HttpError } from './services/erros.js';
import { MAX_INT, inteiro } from './services/validacao.js';

const incluir = { produto: true, responsavel: { select: camposUsuario } };

export async function movimentar(dto, usuarioId) {
  const produtoId = inteiro(dto.produtoId, 'Produto');
  const quantidade = inteiro(dto.quantidade, 'Quantidade');
  const tipo = String(dto.tipo ?? '').toUpperCase();
  if (!['ENTRADA', 'SAIDA'].includes(tipo)) {
    throw new HttpError(400, 'Use ENTRADA ou SAIDA para o tipo.');
  }
  const saida = tipo === 'SAIDA';

  return prisma.$transaction(async (tx) => {
    const condicao = saida ? { gte: quantidade } : { lte: MAX_INT - quantidade };
    const alteracao = saida ? { decrement: quantidade } : { increment: quantidade };
    const { count } = await tx.produto.updateMany({
      where: { id: produtoId, quantidade: condicao },
      data: { quantidade: alteracao },
    });
    if (count === 0) {
      const atual = await tx.produto.findUnique({ where: { id: produtoId } });
      if (!atual) throw new HttpError(404, 'Produto não encontrado.');
      if (saida) {
        throw new HttpError(409, 'Saída não permitida: estoque insuficiente. Disponível: ' +
          atual.quantidade + '. Solicitado: ' + quantidade + '.');
      }
      throw new HttpError(409, 'O saldo ultrapassaria o limite suportado.');
    }
    return tx.movimentacao.create({
      data: { tipo, quantidade, produtoId, usuarioId },
      include: incluir,
    });
  });
}

export async function listar(produtoId) {
  return prisma.movimentacao.findMany({
    where: produtoId === undefined ? undefined : { produtoId },
    include: incluir,
    orderBy: [{ dataMovimentacao: 'desc' }, { id: 'desc' }],
  });
}
