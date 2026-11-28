// Aplica as correções da auditoria de 28/11/2026 no banco SQL Server do projeto A3.
//
//   node scripts/aplicar-correcoes-banco.mjs --verificar   (só mede, usa o usuário da aplicação)
//   node scripts/aplicar-correcoes-banco.mjs               (aplica, exige administrador)
//
// A senha do administrador vem de, nesta ordem: variável MSSQL_SA_PASSWORD,
// arquivo ~/.config/a3-sqlserver-sa.env (modo 600) ou digitação oculta no terminal.
// Nunca é impressa, nem gravada em log.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const RAIZ = path.resolve(import.meta.dirname, '..');
const requireBackend = createRequire(path.join(RAIZ, 'backend', 'package.json'));
const sql = requireBackend('mssql');

const ARQUIVO_SENHA = path.join(os.homedir(), '.config', 'a3-sqlserver-sa.env');
const PARA_APLICAR = [
  'database/02_programabilidade/01_funcoes.sql',
  'database/02_programabilidade/02_views.sql',
  'database/02_programabilidade/03_procedures.sql',
  'database/02_programabilidade/04_triggers.sql',
  'database/01_ddl/12_indices_fk.sql',
];

function lerEnv(caminho) {
  if (!fs.existsSync(caminho)) return null;
  const env = fs.readFileSync(caminho, 'utf8');
  const pega = (k) => {
    const m = env.match(new RegExp(`^${k}=(.*)$`, 'm'));
    return m ? m[1].trim() : null;
  };
  return { user: pega('DB_USER'), password: pega('DB_PASSWORD'), database: pega('DB_NAME') };
}

function senhaAdministrador() {
  if (fs.existsSync(ARQUIVO_SENHA)) {
    const t = fs.readFileSync(ARQUIVO_SENHA, 'utf8');
    const m = t.match(/^MSSQL_SA_PASSWORD=(.*)$/m);
    if (m && m[1].trim()) return m[1].trim();
  }
  if (process.env.MSSQL_SA_PASSWORD) return process.env.MSSQL_SA_PASSWORD;
  throw new Error(
    'senha do administrador ausente. Crie o arquivo com modo 600 antes de rodar:\n' +
    '  umask 077 && printf \'MSSQL_SA_PASSWORD=%s\\n\' "SUA_SENHA" > ~/.config/a3-sqlserver-sa.env'
  );
}

function lotes(texto) {
  return texto
    .split(/^\s*GO\s*$/im)
    .map((b) => b.trim())
    .filter((b) => b && !/^-{2,}\s*$/.test(b));
}

async function medir(pool) {
  const { recordset } = await pool.request().query(`
    SELECT
      (SELECT COUNT(*) FROM sys.foreign_keys) AS fks,
      (SELECT COUNT(*) FROM (
         SELECT fkc.parent_object_id, fkc.parent_column_id
           FROM sys.foreign_key_columns fkc
          WHERE NOT EXISTS (SELECT 1 FROM sys.index_columns ic
                             JOIN sys.indexes i ON i.object_id = ic.object_id AND i.index_id = ic.index_id
                            WHERE ic.object_id = fkc.parent_object_id
                              AND ic.column_id = fkc.parent_column_id
                              AND ic.key_ordinal = 1)
          GROUP BY fkc.parent_object_id, fkc.parent_column_id) x) AS fks_sem_indice,
      (SELECT COUNT(*) FROM sys.triggers WHERE is_ms_shipped = 0) AS triggers,
      (SELECT COUNT(*) FROM sys.objects WHERE is_ms_shipped = 0 AND type IN ('V','P','FN')) AS objetos`);
  return recordset[0];
}

async function main() {
  const verificar = process.argv.includes('--verificar');
  const credApp = lerEnv(path.join(RAIZ, 'backend', '.env'));

  let config;
  if (verificar) {
    if (!credApp) throw new Error('backend/.env não encontrado para o modo --verificar');
    config = { user: credApp.user, password: credApp.password, database: credApp.database || 'CadernetaDigital' };
  } else {
    config = { user: 'sa', password: senhaAdministrador(), database: 'CadernetaDigital' };
  }

  const pool = await new sql.ConnectionPool({
    server: '127.0.0.1',
    port: 1433,
    ...config,
    options: { trustServerCertificate: true, encrypt: false },
    requestTimeout: 120000,
  }).connect();

  try {
    const antes = await medir(pool);
    console.log('ANTES :', JSON.stringify(antes));

    if (verificar) {
      console.log('Modo --verificar: nenhuma alteração aplicada.');
      return;
    }

    for (const relativo of PARA_APLICAR) {
      const caminho = path.join(RAIZ, relativo);
      const partes = lotes(fs.readFileSync(caminho, 'utf8'));
      let aplicados = 0;
      for (const corpo of partes) {
        await pool.request().query(corpo);
        aplicados += 1;
      }
      console.log(`aplicado ${relativo} (${aplicados} lote(s))`);
    }

    const depois = await medir(pool);
    console.log('DEPOIS:', JSON.stringify(depois));
    const ok = depois.fks_sem_indice === 0 && depois.triggers === antes.triggers + 1;
    console.log(ok
      ? 'RESULTADO: correções aplicadas, nenhuma FK sem índice líder, um trigger novo.'
      : `RESULTADO: confira. FKs sem índice: ${depois.fks_sem_indice} (esperado 0), triggers ${antes.triggers} -> ${depois.triggers} (esperado +1).`);
    process.exitCode = ok ? 0 : 1;
  } finally {
    await pool.close();
  }
}

main().catch((e) => {
  console.error('FALHA:', e.message);
  process.exitCode = 2;
});
