#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../backend"
if [ -e .env ]; then
  echo 'backend/.env já existe. Nenhuma alteração foi feita.' >&2
  exit 1
fi
read -r -s -p 'Senha sa do SQL Server (não aparece na tela): ' DB_ADMIN_PASSWORD
printf '\n'
export DB_ADMIN_PASSWORD
export DB_SERVER=127.0.0.1
export DB_ADMIN_USER=sa
node <<'NODE'
const sql = require('mssql');
(async () => {
  const pool = await new sql.ConnectionPool({server: '127.0.0.1', user: 'sa', password: process.env.DB_ADMIN_PASSWORD, database: 'master', options: {encrypt: false, trustServerCertificate: true}}).connect();
  const result = await pool.request().query("SELECT DB_ID(N'CadernetaDigital') AS id");
  await pool.close();
  if (result.recordset[0].id !== null) {
    console.error('CadernetaDigital já existe. Interrompido para preservar os dados.');
    process.exit(1);
  }
  console.log('Conexão administrativa confirmada; banco ainda não existe.');
})().catch(e => { console.error('Não foi possível conectar ao SQL Server:', e.message); process.exit(1); });
NODE
node <<'NODE'
const fs = require('fs');
const crypto = require('crypto');
const config = ['PORT=3001', 'DB_SERVER=127.0.0.1', 'DB_PORT=1433', 'DB_NAME=CadernetaDigital', 'DB_ENCRYPT=false', 'DB_USER=app_caderneta', 'DB_PASSWORD=Caderneta@A3_2026', `JWT_SECRET=${crypto.randomBytes(32).toString('hex')}`, 'JWT_EXPIRES_IN=8h', ''].join('\n');
fs.writeFileSync('.env', config, {mode: 0o600, flag: 'wx'});
NODE
npm run db:setup
unset DB_ADMIN_PASSWORD
echo 'Carga concluída. Reinicie o backend para aplicar a configuração.'
