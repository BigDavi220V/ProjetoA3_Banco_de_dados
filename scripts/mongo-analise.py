#!/usr/bin/env python3
"""Análise do conteúdo do MongoDB de produção do A3 (somente leitura)."""
import collections
import sys
import time

from pymongo import MongoClient

ENV = "/home/henrique/idevicerestore/ProjetoA3_Banco_de_dados/.env.isolado"


def ler_env(caminho):
    v = {}
    for linha in open(caminho, encoding="utf-8"):
        linha = linha.strip()
        if linha and not linha.startswith("#") and "=" in linha:
            k, val = linha.split("=", 1)
            v[k.strip()] = val.strip().strip('"').strip("'")
    return v


def main():
    env = ler_env(ENV)
    uri = env.get("MONGODB_URI")
    base = env.get("MONGO_DATABASE", "caderneta_digital")
    cli = MongoClient(uri, serverSelectionTimeoutMS=20000, appname="hermes-analise-a3")
    db = cli[base]
    try:
        print("== contagem exata por coleção")
        for nome in sorted(db.list_collection_names()):
            print(f"  {nome}: {db[nome].count_documents({})}")

        print("\n== eventos_integracao: distribuição")
        status = collections.Counter(d.get("processing_status") for d in db.eventos_integracao.find({}, {"processing_status": 1}))
        tipos = collections.Counter(d.get("event_type") for d in db.eventos_integracao.find({}, {"event_type": 1}))
        fontes = collections.Counter(d.get("source_system") for d in db.eventos_integracao.find({}, {"source_system": 1}))
        print("  status:", dict(status))
        print("  tipos:", dict(tipos))
        print("  origem:", dict(fontes))
        ids = [d.get("event_id") for d in db.eventos_integracao.find({}, {"event_id": 1})]
        print(f"  event_id distintos: {len(set(ids))} de {len(ids)} (duplicidade: {'nenhuma' if len(set(ids)) == len(ids) else 'EXISTE'})")
        ultimo = db.eventos_integracao.find_one(sort=[("occurred_at", -1)])
        if ultimo:
            print("  último evento:", ultimo.get("event_type"), "| ocorrido em", ultimo.get("occurred_at"), "| recebido em", ultimo.get("received_at"))
            hist = ultimo.get("history") or []
            print("  histórico do último evento:", len(hist), "entrada(s)")

        print("\n== monitoramentos")
        st = collections.Counter(d.get("status") for d in db.monitoramentos.find({}, {"status": 1}))
        pri = collections.Counter(d.get("priority") for d in db.monitoramentos.find({}, {"priority": 1}))
        regras = {d.get("rule_id") for d in db.regras_monitoramento.find({}, {"rule_id": 1})}
        usadas = collections.Counter(d.get("rule_id") for d in db.monitoramentos.find({}, {"rule_id": 1}))
        print("  status:", dict(st))
        print("  prioridade:", dict(pri))
        print("  regras cadastradas:", len(regras), "| regras usadas:", dict(usadas))
        orfas = [r for r in usadas if r not in regras]
        print("  monitoramento apontando para regra inexistente:", orfas or "nenhum")

        print("\n== integridade entre coleções")
        criancas = {d.get("external_id") for d in db.criancas.find({}, {"external_id": 1})}
        refs = set()
        for col, campo in [("eventos_integracao", "child_external_id"), ("monitoramentos", "child_external_id")]:
            vals = {d.get(campo) for d in db[col].find({}, {campo: 1}) if d.get(campo)}
            refs |= vals
            faltando = vals - criancas
            print(f"  {col}.{campo} sem criança correspondente: {sorted(faltando) if faltando else 'nenhum'}")
        print("  crianças na base:", sorted(criancas))
        eventos_ids = {d.get("event_id") for d in db.eventos_integracao.find({}, {"event_id": 1})}
        recs = {d.get("event_id") for d in db.recebimentos_integracao.find({}, {"event_id": 1})}
        print("  recebimento sem evento de origem:", sorted(recs - eventos_ids) or "nenhum")
        print("  evento sem recibo de recebimento:", sorted(eventos_ids - recs) or "nenhum")

        print("\n== usuarios")
        for u in db.usuarios.find({}, {"username": 1, "role": 1, "active": 1, "password": 1, "created_at": 1}):
            senha = u.get("password") or ""
            esquema = ("bcrypt" if senha.startswith("$2") else
                       "argon2" if senha.startswith("$argon2") else
                       "pbkdf2/sha" if senha.startswith("$pbkdf2") or senha.startswith("sha") else
                       "TEXTO PURO (suspeito)")
            print(f"  {u.get('username')} | papel {u.get('role')} | ativo {u.get('active')} | senha: {esquema}, {len(senha)} chars")

        print("\n== crianças: formato da projeção")
        for c in db.criancas.find({}, {"external_id": 1, "source_system": 1, "unit_external_id": 1, "projections": 1, "birth_event_received": 1}):
            proj = c.get("projections") or {}
            print(f"  {c.get('external_id')} | origem {c.get('source_system')} | unidade {c.get('unit_external_id')} | "
                  f"projeções: {sorted(proj.keys()) if isinstance(proj, dict) else type(proj).__name__}")

        print("\n== índices (verificação de ensure_indexes)")
        for nome in sorted(db.list_collection_names()):
            idx = [i["name"] for i in db[nome].list_indexes()]
            print(f"  {nome}: {len(idx)} índice(s)")
    finally:
        cli.close()


if __name__ == "__main__":
    main()
