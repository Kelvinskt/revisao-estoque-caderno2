import 'dotenv/config';
import { execFileSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { isAbsolute, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const url = process.env.DATABASE_URL;
if (!url?.startsWith('file:') || url.includes('?')) {
  console.error('Configure DATABASE_URL com um arquivo SQLite, por exemplo file:./estoque.db.');
  process.exit(1);
}

const caminho = url.slice(5);
const pastaPrisma = fileURLToPath(new URL('../prisma/', import.meta.url));
const arquivo = caminho.startsWith('//')
  ? fileURLToPath(url)
  : isAbsolute(caminho) ? caminho : resolve(pastaPrisma, caminho);

if (!existsSync(arquivo) || statSync(arquivo).size === 0) {
  const banco = new DatabaseSync(arquivo);
  banco.exec('PRAGMA user_version=0');
  banco.close();
}

const cli = fileURLToPath(new URL('../node_modules/prisma/build/index.js', import.meta.url));
execFileSync(process.execPath, [cli, 'migrate', 'deploy'], { stdio: 'inherit' });
