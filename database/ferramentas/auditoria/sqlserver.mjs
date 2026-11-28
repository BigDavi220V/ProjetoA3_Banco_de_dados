// Executa lotes T-SQL no SQL Server local do projeto A3 e imprime resultado em JSON.
// Uso: node sqlserver.mjs "<sql>"            -> banco master
//      node sqlserver.mjs @arquivo.sql [db]  -> executa arquivo (lotes separados por GO)
// Senha lida de .env.isolado; nunca impressa.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const RAIZ = '/home/henrique/idevicerestore/ProjetoA3_Banco_de_dados';
const requireBackend = createRequire(path.join(RAIZ, 'backend', 'package.json'));
const sql = requireBackend('mssql');

function lerSenha() {
  const env = fs.readFileSync(path.join(RAIZ, '.env.isolado'), 'utf8');
  const m = env.match(/^MSSQL_SA_PASSWORD=(.*)$/m);
  if (!m) throw new Error('MSSQL_SA_PASSWORD ausente');
  return m[1].trim().replace(/^['"]|['"]$/g, '');
}

function lerCredenciaisApp() {
  const env = fs.readFileSync(path.join(RAIZ, 'backend', '.env'), 'utf8');
  const pega = (k) => {
    const m = env.match(new RegExp(`^${k}=(.*)$`, 'm'));
    return m ? m[1].trim() : null;
  };
  return { user: pega('DB_USER'), password: pega('DB_PASSWORD'), database: pega('DB_NAME') };
}

function lotes(texto) {
  return texto
    .split(/^\s*GO\s*$/im)
    .map((b) => b.trim())
    .filter((b) => b && !/^-{2,}\s*$/.test(b));
}

async function main() {
  const arg = process.argv[2] || '';
  const credApp = lerCredenciaisApp();
  const dbInicial = process.argv[3] || credApp.database || 'master';
  const pool = await new sql.ConnectionPool({
    server: '127.0.0.1',
    port: 1433,
    user: credApp.user || 'sa',
    password: credApp.password || lerSenha(),
    database: dbInicial,
    options: { trustServerCertificate: true, encrypt: false },
    requestTimeout: 120000,
  }).connect();

  try {
    let texto;
    if (arg.startsWith('@')) texto = fs.readFileSync(arg.slice(1), 'utf8');
    else texto = arg;

    const partes = lotes(texto);
    for (let i = 0; i < partes.length; i += 1) {
      const corpo = partes[i];
      const rotulo = corpo.split('\n').find((l) => l.trim() && !l.trim().startsWith('--')) || '';
      try {
        const r = await pool.request().query(corpo);
        const conjuntos = r.recordsets || [];
        if (conjuntos.length) {
          console.log(`--- lote ${i + 1} OK: ${rotulo.slice(0, 70)}`);
          conjuntos.forEach((rs) => {
            if (rs.length) console.log(JSON.stringify(rs.slice(0, 50)));
          });
        }
      } catch (e) {
        console.log(`### ERRO lote ${i + 1}: ${rotulo.slice(0, 90)}`);
        console.log(`###   ${e.message}`);
        const trecho = corpo.split('\n').slice(0, 25).join('\n');
        console.log(`###   trecho:\n${trecho}`);
        process.exitCode = 1;
        return;
      }
    }
    console.log('TODOS OS LOTES EXECUTARAM');
  } finally {
    await pool.close();
  }
}

main().catch((e) => {
  console.error('FALHA DE CONEXAO:', e.message);
  process.exitCode = 2;
});
