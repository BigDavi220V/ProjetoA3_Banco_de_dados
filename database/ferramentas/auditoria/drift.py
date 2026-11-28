#!/usr/bin/env python3
"""Compara o schema definido nos arquivos DDL do repositório com o banco vivo.

Leitura apenas. Saída: tabelas/colunas ausentes em um dos lados.
"""
import json
import os
import re
import subprocess

RAIZ = "/home/henrique/idevicerestore/ProjetoA3_Banco_de_dados/database"
AQUI = os.path.dirname(os.path.abspath(__file__))
ARQUIVOS = [
    "01_ddl/04_tabelas_dominio.sql",
    "01_ddl/05_tabelas_cadastro.sql",
    "01_ddl/06_tabelas_gestacao_parto.sql",
    "01_ddl/07_tabelas_crianca_neonatal.sql",
    "01_ddl/08_tabelas_seguranca.sql",
    "01_ddl/09_tabelas_atendimento.sql",
]

SQL = (
    "SELECT OBJECT_SCHEMA_NAME(c.object_id) AS esquema, OBJECT_NAME(c.object_id) AS tabela, "
    "c.name AS coluna FROM sys.columns c JOIN sys.tables t ON t.object_id = c.object_id "
    "ORDER BY esquema, tabela, c.column_id FOR JSON PATH"
)


def catalogo_vivo():
    saida = subprocess.run(
        ["node", os.path.join(AQUI, "sqlserver.mjs"), SQL],
        capture_output=True, text=True, check=True,
    ).stdout
    linha = [l for l in saida.splitlines() if l.startswith("[{")][0]
    dados = json.loads(linha)[0]
    valor = list(dados.values())[0]
    return json.loads(valor)


def repositorio():
    tabelas = {}
    for nome in ARQUIVOS:
        texto = open(os.path.join(RAIZ, nome), encoding="utf-8").read()
        texto = re.sub(r"/\*.*?\*/", "", texto, flags=re.S)
        texto = "\n".join(l.split("--")[0] for l in texto.splitlines())
        for m in re.finditer(r"CREATE TABLE\s+(\w+)\.(\w+)\s*\((.*?)\n\);", texto, flags=re.S | re.I):
            esquema, tabela, corpo = m.group(1), m.group(2), m.group(3)
            colunas = []
            for linha in corpo.splitlines():
                linha = linha.strip().rstrip(",")
                if not linha or linha.upper().startswith("CONSTRAINT"):
                    continue
                col = linha.split()[0]
                if re.match(r"^\w+$", col) and col.upper() not in {"OR","AND","CONSTRAINT","PRIMARY","FOREIGN","UNIQUE","CHECK","DEFAULT","NOT","NULL"}:
                    colunas.append(col)
            tabelas[(esquema, tabela)] = (colunas, nome)
    return tabelas


def main():
    vivo = {}
    for r in catalogo_vivo():
        vivo.setdefault((r["esquema"], r["tabela"]), []).append(r["coluna"])
    repo = repositorio()

    so_repo = sorted(set(repo) - set(vivo))
    so_banco = sorted(set(vivo) - set(repo))
    print(f"tabelas no repositorio: {len(repo)}")
    print(f"tabelas no banco: {len(vivo)}")
    print(f"somente no repositorio: {so_repo}")
    print(f"somente no banco: {so_banco}")

    for chave in sorted(set(repo) & set(vivo)):
        col_repo = repo[chave][0]
        col_db = vivo[chave]
        faltam_no_banco = [c for c in col_repo if c not in col_db]
        faltam_no_repo = [c for c in col_db if c not in col_repo]
        if faltam_no_banco or faltam_no_repo:
            print(f"\n{chave[0]}.{chave[1]}")
            if faltam_no_banco:
                print("  colunas no DDL e ausentes no banco:", faltam_no_banco)
            if faltam_no_repo:
                print("  colunas no banco e ausentes no DDL:", faltam_no_repo)


if __name__ == "__main__":
    main()
