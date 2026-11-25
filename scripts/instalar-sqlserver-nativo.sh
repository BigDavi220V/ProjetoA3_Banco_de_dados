#!/usr/bin/env bash
# Instalação nativa experimental do SQL Server 2022 no Ubuntu 26.04.
# Executar em terminal interativo: sudo bash scripts/instalar-sqlserver-nativo.sh
set -euo pipefail

if [ "$(id -u)" -ne 0 ]; then
  echo 'Execute este arquivo com sudo em um terminal.' >&2
  exit 1
fi
if [ "$(uname -m)" != x86_64 ]; then
  echo 'O SQL Server requer arquitetura x86_64.' >&2
  exit 1
fi
if systemctl list-unit-files mssql-server.service --no-legend | grep -q '^mssql-server.service'; then
  echo 'Já existe um serviço SQL Server. Nenhuma alteração foi feita.'
  systemctl status mssql-server --no-pager || true
  exit 1
fi
if [ -e /var/opt/mssql ] || [ -e /opt/mssql ]; then
  echo 'Encontrados arquivos SQL Server existentes. Nenhuma alteração foi feita.' >&2
  exit 1
fi
if ss -H -ltn '( sport = :1433 )' | grep -q .; then
  echo 'A porta 1433 já está em uso. Nenhuma alteração foi feita.' >&2
  exit 1
fi
available=$(awk '/MemAvailable:/ {print $2}' /proc/meminfo)
if [ "$available" -lt 2097152 ]; then
  echo 'Menos de 2 GiB de memória disponíveis. Libere memória antes de continuar.' >&2
  exit 1
fi

echo 'ATENÇÃO: SQL Server 2022 em Ubuntu 26.04 não é uma combinação documentada pela Microsoft.'
echo 'Será adicionado o repositório oficial Microsoft de Ubuntu 22.04 e instalado mssql-server.'
echo 'O instalador pedirá edição e senha do administrador sa; escolha Developer para desenvolvimento.'
read -r -p 'Digite SIM para continuar: ' confirmation
if [ "${confirmation^^}" != SIM ]; then
  echo 'Cancelado sem alterações.'
  exit 1
fi

apt-get update
apt-get install -y curl ca-certificates gnupg
keyfile=$(mktemp)
trap 'rm -f "$keyfile"' EXIT
curl -fsSL https://packages.microsoft.com/keys/microsoft.asc -o "$keyfile"
gpg --batch --yes --dearmor -o /usr/share/keyrings/microsoft-sqlserver-2022.gpg "$keyfile"
printf '%s\n' 'deb [arch=amd64 signed-by=/usr/share/keyrings/microsoft-sqlserver-2022.gpg] https://packages.microsoft.com/ubuntu/22.04/mssql-server-2022 jammy main' > /etc/apt/sources.list.d/mssql-server-2022.list
apt-get update
apt-get install -y mssql-server
/opt/mssql/bin/mssql-conf setup
systemctl status mssql-server --no-pager
