import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const fakeAdmin = { nome: 'Admin de teste', email: 'admin@example.test', senha: 'Admin-demo-123' };
const fakeOperador = { nome: 'Operadora de teste', email: 'operador@example.test', senha: 'Operadora-demo-123' };

test('API de estoque protege rotas, registra saídas e mantém o saldo', async (t) => {
  const temp = mkdtempSync(join(process.cwd(), '.tmp-estoque-'));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  process.env.DATABASE_URL = 'file:' + join(temp, 'teste.db').replaceAll('\\', '/');
  const cli = fileURLToPath(new URL('../scripts/migrate.js', import.meta.url));
  execFileSync(process.execPath, ['--disable-warning=ExperimentalWarning', cli], { stdio: 'pipe' });
  const { default: app } = await import('../src/app.js');
  const { default: prisma } = await import('../src/lib/prisma.js');
  const { cadastrarUsuario } = await import('../src/services/auth.js');
  await cadastrarUsuario({ ...fakeAdmin, perfil: 'ADMINISTRADOR' });

  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const endereco = 'http://127.0.0.1:' + server.address().port;

  async function api(path, metodo = 'GET', token, dados) {
    const headers = {};
    if (token) headers.authorization = 'Bearer ' + token;
    if (dados !== undefined) headers['content-type'] = 'application/json';
    const resposta = await fetch(endereco + path, {
      method: metodo,
      headers,
      body: JSON.stringify(dados),
    });
    return {
      status: resposta.status,
      dados: resposta.status === 204 ? null : await resposta.json(),
    };
  }

  try {
    assert.equal((await api('/produtos')).status, 401);
    const adminLogin = await api('/auth/login', 'POST', null, fakeAdmin);
    assert.equal(adminLogin.status, 200);
    const admin = adminLogin.dados.token;
    const criada = await api('/auth/usuarios', 'POST', admin, { ...fakeOperador, perfil: 'OPERADOR' });
    assert.equal(criada.status, 201);
    assert.equal('senhaHash' in criada.dados, false);
    const operadorLogin = await api('/auth/login', 'POST', null, fakeOperador);
    assert.equal(operadorLogin.status, 200);
    const operador = operadorLogin.dados.token;
    const negado = await api('/auth/usuarios', 'POST', operador, { ...fakeAdmin, perfil: 'ADMINISTRADOR' });
    assert.equal(negado.status, 403);

    const cenarios = [
      { id: 1, nome: 'Luva', inicial: 5, retirar: 6, status: 409, final: 5 },
      { id: 2, nome: 'Sabonete', inicial: 5, retirar: 5, status: 201, final: 0 },
      { id: 3, nome: 'Detergente', inicial: 5, retirar: 2, status: 201, final: 3 },
    ];

    for (const caso of cenarios) {
      const produto = await api('/produtos', 'POST', operador, {
        nome: caso.nome, quantidade: caso.inicial, limiteMinimo: 1,
      });
      assert.equal(produto.status, 201);
      const id = produto.dados.id;
      const saida = await api('/movimentacoes', 'POST', operador, {
        produtoId: id, tipo: 'SAIDA', quantidade: caso.retirar,
      });
      assert.equal(saida.status, caso.status);
      const saldo = await api('/produtos/' + id, 'GET', operador);
      assert.equal(saldo.dados.quantidade, caso.final);
      const historico = await api('/movimentacoes/produto/' + id, 'GET', operador);
      const registrosSaida = historico.dados.filter((item) => item.tipo === 'SAIDA');
      if (caso.status === 201) {
        assert.equal(registrosSaida.length, 1);
        assert.equal(registrosSaida[0].usuarioId, criada.dados.id);
        assert.ok(registrosSaida[0].dataMovimentacao);
        assert.equal('senhaHash' in registrosSaida[0].responsavel, false);
      } else {
        assert.equal(registrosSaida.length, 0);
        assert.equal(saida.dados.erro, 'Saída não permitida: estoque insuficiente. Disponível: 5. Solicitado: 6.');
      }

      const resumo = {
        produto: caso.nome,
        saldoInicial: caso.inicial,
        quantidadeSolicitada: caso.retirar,
        http: saida.status,
        saldoFinal: saldo.dados.quantidade,
        saidasRegistradas: registrosSaida.length,
        responsavelRegistrado: registrosSaida[0]?.responsavel.nome ?? null,
        dataHoraRegistrada: registrosSaida[0]?.dataMovimentacao ?? null,
        mensagem: saida.dados.erro ?? 'Saída registrada.',
      };
      if (process.env.EVIDENCIAS_TESTE === '1') {
        mkdirSync('docs/testes', { recursive: true });
        writeFileSync('docs/testes/cenario' + caso.id + '.txt', JSON.stringify(resumo, null, 2) + '\n');
      }
    }

    const filtros = await api('/produtos?nome=Sabonete&pagina=1&limite=1&data=' + new Date().toISOString().slice(0, 10), 'GET', operador);
    assert.equal(filtros.status, 200);
    assert.equal(filtros.dados.total, 1);
    assert.equal(filtros.dados.itens[0].nome, 'Sabonete');
    assert.equal((await api('/produtos?data=2026-02-30', 'GET', operador)).status, 400);
    assert.equal((await api('/produtos/baixo-estoque', 'GET', operador)).dados.length, 1);
    assert.equal((await api('/produtos/1', 'PUT', operador, { nome: 'Luva nova', limiteMinimo: 2 })).status, 200);
    assert.equal((await api('/produtos/1', 'PUT', operador, { quantidade: 99 })).status, 400);

    const descartavel = await api('/produtos', 'POST', operador, {
      nome: 'Produto sem histórico', quantidade: 0, limiteMinimo: 0,
    });
    const apagar = '/produtos/' + descartavel.dados.id;
    assert.equal((await api(apagar, 'DELETE', operador)).status, 403);
    assert.equal((await api(apagar, 'DELETE', admin)).status, 204);
    assert.equal((await api('/produtos/1', 'DELETE', admin)).status, 409);
    assert.equal((await api('/auth/logout', 'POST', operador)).status, 204);
    assert.equal((await api('/produtos', 'GET', operador)).status, 401);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await prisma.$disconnect();
  }
});
