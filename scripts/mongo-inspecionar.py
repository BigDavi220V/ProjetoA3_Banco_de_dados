#!/usr/bin/env python3
"""Inspeciona o MongoDB Atlas do projeto A3 sem expor credenciais.

Lê MONGO_URI/MONGODB_URI e MONGO_DATABASE de .env.isolado (modo 600).
Imprime: latência, versão do servidor, bases visíveis, coleções da base do
projeto, contagem por coleção, índices e o formato de um documento de cada.
"""
import os
import re
import sys
import time

from pymongo import MongoClient

ENV = "/home/henrique/idevicerestore/ProjetoA3_Banco_de_dados/.env.isolado"


def ler_env(caminho):
    valores = {}
    with open(caminho, encoding="utf-8") as f:
        for linha in f:
            linha = linha.strip()
            if not linha or linha.startswith("#") or "=" not in linha:
                continue
            chave, valor = linha.split("=", 1)
            valores[chave.strip()] = valor.strip().strip('"').strip("'")
    return valores


def mascarado(uri):
    # mostra só o host, nunca usuário nem senha
    m = re.search(r"@([^/?]+)", uri or "")
    return m.group(1) if m else "(sem host legível)"


def main():
    env = ler_env(ENV)
    uri = env.get("MONGO_URI") or env.get("MONGODB_URI")
    base = env.get("MONGO_DATABASE") or env.get("MONGODB_DATABASE") or "caderneta_digital"
    if not uri:
        sys.exit("MONGO_URI ausente no .env.isolado")

    print(f"host: {mascarado(uri)}")
    print(f"base pedida: {base}")
    print(f"usuario no URI: {'sim' if '@' in uri else 'nao'} | esquema: {uri.split(':', 1)[0]}")

    inicio = time.time()
    cliente = MongoClient(uri, serverSelectionTimeoutMS=15000, appname="hermes-auditoria-a3")
    try:
        cliente.admin.command("ping")
        print(f"conexao: OK em {round((time.time() - inicio) * 1000)} ms")

        build = cliente.admin.command("buildInfo")
        print(f"servidor: MongoDB {build.get('version')}")

        bases = [b for b in cliente.list_database_names() if b not in ("admin", "local", "config")]
        print(f"bases visiveis: {bases}")

        if base not in bases:
            print(f"ATENCAO: {base} nao aparece na lista de bases do usuário")
            return

        db = cliente[base]
        colecoes = sorted(db.list_collection_names())
        print(f"colecoes em {base}: {len(colecoes)} -> {colecoes}")
        for nome in colecoes:
            col = db[nome]
            total = col.estimated_document_count()
            indices = [i["name"] for i in col.list_indexes()]
            print(f"  {nome}: ~{total} documento(s) | indices: {indices}")
            exemplo = col.find_one()
            if exemplo:
                campos = sorted(exemplo.keys())
                print(f"    campos: {campos}")
    finally:
        cliente.close()


if __name__ == "__main__":
    main()
