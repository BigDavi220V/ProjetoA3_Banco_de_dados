# Ferramentas de auditoria do banco

Scripts usados na auditoria de 28/11/2026 (relatório em `docs/10-auditoria-banco-dados.md`). Todos leem credenciais de `backend/.env` e conectam como `app_caderneta`, o mesmo usuário da aplicação. Nenhum aplica DDL.

| Arquivo | Para que serve |
|---|---|
| `sqlserver.mjs` | Executa um comando ou um arquivo `.sql` (lotes separados por `GO`) e imprime o resultado em JSON |
| `drift.py` | Compara os `CREATE TABLE` do repositório com o catálogo do banco e lista colunas divergentes |
| `diagnostico.sql` | FKs sem índice líder, heaps, tipo de FK divergente, CHECK por tabela, FKs não confiáveis |
| `diagnostico2.sql` | Inventário de índices, BIT anuláveis, triggers, permissões por role, usuários |
| `integridade.sql` | Contagens de estrutura e invariantes de dados (prontuário, triagem, telefone, conselho) |
| `integridade2.sql` | Consistência clínica entre parto, nascimento, gestação, consulta e vacina |
| `teste-funcional.sql` | Trigger de prontuário e auditoria, CHECK da 1ª semana, horário duplicado, view de resumo |
| `teste-achados.sql` | Prova os dois achados de maior impacto: consulta da 1ª semana sem medidas (erro 547) e consulta de outra criança concluindo o agendamento (status vira REALIZADO), com `ROLLBACK` |
| `teste-funcional2.sql` | As 5 procedures e as 4 funções, com `ROLLBACK` no fim |

Uso:

```bash
node database/ferramentas/auditoria/sqlserver.mjs @database/ferramentas/auditoria/integridade.sql
python3 database/ferramentas/auditoria/drift.py
```

Aviso: `teste-funcional*.sql` escreve dentro de transação e termina com `ROLLBACK`. Não rode esses arquivos editados sem o `ROLLBACK` em ambiente com dado real.
