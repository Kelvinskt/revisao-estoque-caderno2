import prisma from './lib/prisma.js';
import { HttpError } from './services/erros.js';
import { inicioDoDia, inteiro } from './services/validacao.js';

function validarNome(valor) {
  const nome = typeof valor === 'string' ? valor.trim() : '';
  if (!nome || nome.length > 120) throw new HttpError(400, 'Informe o nome do produto.');
  return nome;
}

export async function cadastrar(dto, usuarioId) {
  const nome = validarNome(dto.nome);
  const quantidade = inteiro(dto.quantidade, 'Quantidade', 0);
  const limiteMinimo = inteiro(dto.limiteMinimo, 'Limite mínimo', 0);
  return prisma.produto.create({
    data: {
      nome,
      quantidade,
      limiteMinimo,
      movimentacoes: quantidade > 0
        ? { create: { tipo: 'ENTRADA', quantidade, usuarioId } }
        : undefined,
    },
  });
}

export async function listar(filtros) {
  const pagina = inteiro(filtros.pagina ?? 1, 'Página');
  const limite = inteiro(filtros.limite ?? 10, 'Limite', 1, 100);
  const where = {};
  if (filtros.nome !== undefined) {
    if (typeof filtros.nome !== 'string') throw new HttpError(400, 'Filtro de nome inválido.');
    const nome = filtros.nome.trim();
    if (nome) where.nome = { contains: nome };
  }
  if (filtros.data !== undefined || filtros.inicio !== undefined || filtros.fim !== undefined) {
    const inicio = filtros.data ?? filtros.inicio;
    const fim = filtros.data ?? filtros.fim;
    const gte = inicio === undefined ? undefined : inicioDoDia(inicio, 'início');
    const ate = fim === undefined ? undefined : inicioDoDia(fim, 'fim');
    if (gte && ate && gte > ate) throw new HttpError(400, 'A data inicial é posterior à final.');
    const lt = ate ? new Date(ate.getTime() + 86400000) : undefined;
    where.criadoEm = { gte, lt };
  }
  const [itens, total] = await prisma.$transaction([
    prisma.produto.findMany({ where, orderBy: { id: 'asc' }, skip: (pagina - 1) * limite, take: limite }),
    prisma.produto.count({ where }),
  ]);
  return { itens, pagina, limite, total, totalPaginas: Math.ceil(total / limite) };
}

export async function buscarPorId(id) {
  const produto = await prisma.produto.findUnique({ where: { id } });
  if (!produto) throw new HttpError(404, 'Produto não encontrado.');
  return produto;
}

export async function atualizar(id, dto) {
  const atual = await buscarPorId(id);
  if (dto.quantidade !== undefined && inteiro(dto.quantidade, 'Quantidade', 0) !== atual.quantidade) {
    throw new HttpError(400, 'Use a rota de movimentações para alterar o saldo com registro.');
  }
  const nome = dto.nome === undefined ? atual.nome : validarNome(dto.nome);
  const limiteMinimo = dto.limiteMinimo === undefined
    ? atual.limiteMinimo
    : inteiro(dto.limiteMinimo, 'Limite mínimo', 0);
  return prisma.produto.update({ where: { id }, data: { nome, limiteMinimo } });
}

export async function deletar(id) {
  await prisma.produto.delete({ where: { id } });
}

export async function listarAbaixoDoLimite() {
  return prisma.$queryRaw`
    SELECT id, nome, quantidade, limite_minimo AS limiteMinimo
    FROM produto WHERE quantidade <= limite_minimo ORDER BY id
  `;
}
