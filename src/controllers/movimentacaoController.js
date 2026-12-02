import * as movimentos from '../movimentacaoService.js';
import { inteiro } from '../services/validacao.js';

export async function movimentar(req, res) {
  res.status(201).json(await movimentos.movimentar(req.body ?? {}, req.sessao.usuario.id));
}

export async function listar(req, res) {
  res.json(await movimentos.listar());
}

export async function listarPorProduto(req, res) {
  res.json(await movimentos.listar(inteiro(req.params.produtoId, 'Produto')));
}
