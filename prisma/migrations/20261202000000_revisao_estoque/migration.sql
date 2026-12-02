-- CreateTable
CREATE TABLE "produto" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nome" TEXT NOT NULL,
    "quantidade" INTEGER NOT NULL,
    "limite_minimo" INTEGER NOT NULL,
    "criado_em" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "movimentacao" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "tipo" TEXT NOT NULL,
    "quantidade" INTEGER NOT NULL,
    "data_movimentacao" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "produto_id" INTEGER NOT NULL,
    "usuario_id" INTEGER,
    CONSTRAINT "movimentacao_produto_id_fkey" FOREIGN KEY ("produto_id") REFERENCES "produto" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "movimentacao_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuario" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "usuario" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "senha_hash" TEXT NOT NULL,
    "perfil" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "sessao" (
    "token_hash" TEXT NOT NULL PRIMARY KEY,
    "expira_em" DATETIME NOT NULL,
    "usuario_id" INTEGER NOT NULL,
    CONSTRAINT "sessao_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuario" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "produto_criado_em_id_idx" ON "produto"("criado_em", "id");

-- CreateIndex
CREATE INDEX "movimentacao_produto_id_idx" ON "movimentacao"("produto_id");

-- CreateIndex
CREATE INDEX "movimentacao_usuario_id_idx" ON "movimentacao"("usuario_id");

-- CreateIndex
CREATE UNIQUE INDEX "usuario_email_key" ON "usuario"("email");

-- CreateIndex
CREATE INDEX "sessao_usuario_id_idx" ON "sessao"("usuario_id");

