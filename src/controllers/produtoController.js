import * as produtos from '../produtoService.js';
import { inteiro } from '../services/validacao.js';

export async function cadastrar(req, res) {
  res.status(201).json(await produtos.cadastrar(req.body ?? {}, req.sessao.usuario.id));
}

export async function listar(req, res) {
  res.json(await produtos.listar(req.query));
}

export async function buscarPorId(req, res) {
  res.json(await produtos.buscarPorId(inteiro(req.params.id, 'Produto')));
}

export async function atualizar(req, res) {
  res.json(await produtos.atualizar(inteiro(req.params.id, 'Produto'), req.body ?? {}));
}

export async function deletar(req, res) {
  await produtos.deletar(inteiro(req.params.id, 'Produto'));
  res.status(204).end();
}

export async function listarAbaixoDoLimite(req, res) {
  res.json(await produtos.listarAbaixoDoLimite());
}
