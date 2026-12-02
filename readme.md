# Revisão de estoque

Base do professor Vitor Lima Santana:
https://github.com/VitorLimaSantana/EstoqueAPIPROVA (b6c6866).

O projeto mantém Express, Prisma, produtos e movimentações. Nesta adaptação, o
banco usa SQLite para executar a revisão sem um servidor MySQL. O arquivo
.env.example contém apenas as opções de desenvolvimento.

## Rodar localmente

1. Instale Node.js 22.13 ou superior e execute npm ci.
2. Copie .env.example para .env.
3. Execute npm run prisma:generate e depois npm run db:deploy.
4. Defina as variáveis ADMIN_NOME, ADMIN_EMAIL e ADMIN_SENHA no terminal.
   Use dados fictícios para a demonstração e uma senha de pelo menos 8 caracteres.
5. Execute npm run admin:create. Em seguida, execute npm start.

No PowerShell, use a sintaxe $env:ADMIN_EMAIL = 'admin@example.test' para definir
uma variável nesta sessão. Defina o nome e a senha do mesmo modo.

## Uso da API

| Método e rota | Função |
|---|---|
| POST /auth/login | Recebe email e senha. Retorna token e perfil. |
| POST /auth/usuarios | Administrador cadastra nome, email, senha e perfil ADMINISTRADOR ou OPERADOR. |
| POST /auth/logout | Invalida o token usado. |
| GET /produtos | Lista com paginação e filtros por nome e data de cadastro. |
| POST /produtos | Recebe nome, quantidade e limiteMinimo. |
| GET /produtos/:id | Mostra um produto. |
| PUT /produtos/:id | Altera nome e limiteMinimo. |
| DELETE /produtos/:id | Administrador exclui produto sem histórico. |
| GET /produtos/baixo-estoque | Lista produtos no limite ou abaixo dele. |
| POST /movimentacoes | Recebe produtoId, tipo ENTRADA ou SAIDA e quantidade inteira positiva. |
| GET /movimentacoes/produto/:id | Mostra histórico do produto. |
| GET /movimentacoes | Mostra histórico geral com responsáveis e data/hora. |

Após o login, envie Authorization: Bearer SEU_TOKEN em cada operação protegida.
Exemplo de filtro: /produtos?nome=luva&pagina=1&limite=5&inicio=2026-12-01&fim=2026-12-02.
O último dia do filtro é incluído e as datas do filtro seguem UTC.
Operador pode consultar, cadastrar e atualizar. Alterações de saldo passam pelas
movimentações para gravar o responsável. A saída tem atualização condicional e
registra seu histórico na mesma transação.

## Testes

Execute npm test após npm run prisma:generate. O teste cria um banco temporário,
faz requisições HTTP locais e verifica autorização, saldo, histórico e paginação.
Os três cenários de saída estão descritos em docs/plano_testes.docx. As evidências
estão em docs/testes e a conclusão de cada cenário está em resultados.docx.
