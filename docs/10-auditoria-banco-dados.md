# Auditoria de banco de dados: Projeto A3 Caderneta Digital

Data: 28/11/2026
Alvo: base `CadernetaDigital` (Microsoft SQL Server 2022, instância local, porta 1433) e scripts em `database/`.
Método: leitura do schema aplicado pelo catálogo do próprio banco (`sys.*`), execução real das consultas e procedimentos, teste de integridade dos dados e comparação entre o DDL do repositório e o banco em uso.

## 1. Resultado em uma linha

O modelo está acima da média de um trabalho acadêmico: 33 tabelas normalizadas em 7 schemas, 49 chaves estrangeiras todas confiáveis, 85 CHECK constraints, zero linha órfã, zero inconsistência clínica nos dados, e os 20 comandos de consulta mais 5 procedures e 4 funções executam de verdade. As lacunas reais são de operação, não de modelagem: 22 chaves estrangeiras sem índice líder, uma senha de login escrita em arquivo versionado, e o dicionário de dados que não enxerga o script de `ALTER TABLE`.

## 2. O que foi executado (evidência)

Conexão real com `app_caderneta` (o mesmo usuário da aplicação, não `sa`), em 28/11/2026:

| Verificação | Resultado |
|---|---|
| Objetos publicados | 7 schemas, 33 tabelas, 5 views, 4 funções escalares, 5 procedures, 9 triggers, 1 sequence |
| `database/04_dql/*.sql` | 20 consultas (Q1 a Q20) executadas sem erro |
| Procedures | `sp_agendar_consulta`, `sp_registrar_consulta`, `sp_cancelar_agendamento`, `sp_inativar_crianca`, `sp_atendimentos_por_especialidade` responderam corretamente |
| Funções | `fn_idade_em_dias`, `fn_classificar_peso_ig`, `fn_resultado_triagem`, `fn_resultado_oximetria` retornaram valor válido |
| Trigger `trg_crianca_abrir_prontuario` | inserção de criança criou prontuário e linha de auditoria no mesmo comando |
| Trigger de auditoria | gravou `I` em `auditoria.log_auditoria` com JSON válido para o usuário da aplicação (cadeia de propriedade do `dbo` funciona) |
| CHECK `ck_consulta_medidas_1sem` | recusou consulta da 1ª semana sem as três medidas |
| Índice único filtrado `uq_agendamento_profissional_horario` | recusou dois agendamentos AGENDADO no mesmo horário |
| Regra de cancelamento | `sp_cancelar_agendamento` recusou motivo em branco |
| Integridade referencial | 0 FK não confiável, 0 FK desabilitada, 0 tabela sem PK, 0 heap |
| Consistência clínica | 0 criança ativa sem prontuário, 0 triagem realizada sem data, 0 triagem de lateralidade sem resultado, 0 oximetria sem aferição, 0 consulta antes do nascimento, 0 vacina com data impossível, 0 gestação com criança e sem parto, 0 divergência entre data do parto e nascimento, 0 divergência de IG contra a DUM |
| Backend | `npm run check` lista as rotas, `node --test` passa 3 de 3 |

Dimensão da base: 72 MB de dados, 8 MB de log, `compatibility_level` 160 (SQL Server 2022), collation `Latin1_General_CI_AI`, `page_verify_option` CHECKSUM, recovery model FULL, RCSI desligado.

## 3. Achados, por gravidade

### A1 (alto): 22 chaves estrangeiras sem índice líder

`sys.foreign_key_columns` contra `sys.index_columns`: de 49 FKs, 22 não têm a coluna da filha como primeira coluna de nenhuma chave de índice. Em 16 delas não existe índice algum; em 4 a coluna está só em posição 2 de uma PK composta; em 2 ela está apenas como coluna `INCLUDE`, o que não serve para busca.

Exemplos: `atendimento.consulta.profissional_id`, `atendimento.vacina_aplicada.unidade_id`, `clinico.parto.unidade_id`, `clinico.prontuario.unidade_id`, `clinico.nascimento.registrado_por_id`, `cadastro.gestante.unidade_referencia_id`, `seguranca.usuario.perfil_id`.

Por que importa: toda vez que se apaga ou atualiza a linha mãe (unidade, profissional, usuário, agravos, vacinas) o SQL Server varre a tabela filha inteira para validar a FK; e todo JOIN filha para mãe vira scan. Com 12 crianças isso não aparece, com 30 mil atendimentos de uma rede municipal aparece. O cabeçalho de `database/01_ddl/10_indices.sql` promete exatamente isso ("colunas de FK usadas em JOIN"), mas o arquivo cobre 11 das 49.

Correção: `database/01_ddl/12_indices_fk_proposta.sql`, já escrito e comentado, com 22 `CREATE INDEX`. Não foi aplicado: DDL de produto é decisão do dono. Rode primeiro em base de teste.

### A2 (alto): senha de login de aplicação em arquivo versionado

`database/05_dcl/01_logins_usuarios_permissoes.sql:16` cria o login `app_caderneta` com a senha em texto claro no próprio script, e a linha 19 faz o mesmo com `gestao_leitura`. O arquivo está no Git. O comentário da linha 10 reconhece o problema, mas o valor continua lá e a mesma senha está em `backend/.env`.

Correção: receber a senha por variável (`:setvar` no SQLCMD) ou pela tela que `scripts/configurar-banco-local.sh` já usa, rotacionar a senha do `app_caderneta` e remover o literal do histórico só se o dono autorizar reescrita.

### A3 (médio): dicionário de dados e DDL canônica não refletem o esquema aplicado

A comparação automática entre `CREATE TABLE` dos arquivos e o catálogo do banco mostra duas colunas que existem no banco e não existem em nenhum `CREATE TABLE`: `cadastro.gestante.nome_social` e `atendimento.agendamento.canal`. As duas nascem em `01_ddl/11_alter_table_exemplos.sql`. O `ALTER COLUMN` da linha 33 (observação da gestação de 300 para 500 caracteres) e o índice `uq_profissional_email` também só existem ali.

A causa é `database/ferramentas/gerar_dicionario.py`, que lê apenas os `CREATE TABLE` e promete no docstring "o dicionário nunca fica diferente do banco": como ele ignora o `11_alter_table_exemplos.sql`, o dicionário sai desatualizado por construção. Um leitor que consultar `docs/04-dicionario-de-dados.md` não encontra `nome_social` nem `canal`.

Correção: ensinar o gerador a ler também `ALTER TABLE ... ADD` e regenerar o dicionário, ou registrar as duas colunas no próprio `11_alter` com um bloco que atualize a doc.

### A4 (médio): log de auditoria sem política de retenção

`auditoria.log_auditoria` guarda `dados_antes` e `dados_depois` como `NVARCHAR(MAX)` e não tem rotina de purga. A aplicação tem `DENY UPDATE, DELETE` no schema (correto), então ninguém apaga nada, inclusive o que já cumpriu prazo. Em uso contínuo a tabela cresce sem limite, e cada escrita clínica carrega dois JSON completos.

Correção: rotina mensal de expurgo por idade rodando com usuário administrativo (não o da aplicação), por exemplo 24 meses, ou arquivamento em tabela histórica. Padrão de referência para dado clínico: guardar só os campos alterados, não o registro inteiro.

### A5 (médio): recovery model FULL sem backup de log evidenciado

O banco está em FULL, mas não há evidência de rotina de backup de log (o usuário da aplicação não tem permissão para ler `msdb`, então isso é limite de verificação, não prova de ausência). Em um protótipo, FULL sem backup só faz o log crescer; em uso real, FULL errado significa perda de dados na queda.

Correção: se for base de estudo e demonstração, `ALTER DATABASE CadernetaDigital SET RECOVERY SIMPLE` com `CHECKPOINT`. Se for produção, agendar backup de log e testar restauração.

### A6 (baixo): dois controles que dependem de documentação, não do banco

- 14 colunas `BIT` anuláveis representam três estados (sim, não, não informado). É intencional e está correto para formulário clínico, mas só se lê corretamente com o dicionário atualizado.
- `atendimento.agendamento`, `atendimento.consulta` e `atendimento.vacina_aplicada` usam `VARCHAR` com `CHECK IN (...)` em vez de tabela de domínio (`status`, `tipo_atendimento`, `canal`, `dose`, `aleitamento`). Para o escopo acadêmico o CHECK resolve e está bem escrito; em produto, tabela de domínio evita `ALTER TABLE` a cada valor novo.

### A7 (limite de verificação, não defeito): estatística de uso de índice indisponível

`app_caderneta` não tem `VIEW SERVER STATE`, então as DMVs (`sys.dm_db_index_usage_stats`, `dm_db_missing_index_details`) retornam erro de permissão. Consequência: não foi possível provar quais índices são mortos nem medir plano real. Para isso é preciso um login com permissão, o que depende do dono.

## 4. O que está correto (verificado, não elogio genérico)

1. Modelagem: 3FN respeitada nos pontos que costumam falhar. Sorologia em grade virou linha (`clinico.sorologia_prenatal` com PK gestação + agravo + trimestre); telefone multivalorado virou tabela; AIG/PIG/GIG é derivado por função em vez de armazenado (`clinico.fn_classificar_peso_ig`), o que evita dependência transitiva.
2. Relacionamentos: 1:1 garantido por `UNIQUE` na FK (`clinico.parto`, `clinico.prontuario`, `clinico.nascimento`, `clinico.alta_maternidade`, `clinico.internacao_neonatal`), gêmeos modelados como N nascimentos para 1 parto.
3. Unicidade opcional feita do jeito certo: índice único filtrado em `cpf`, `cns`, `email` e `usuario.profissional_id`, porque `UNIQUE` comum recusaria vários `NULL`.
4. Regras de negócio no banco, não só na aplicação: 85 CHECK, incluindo `ck_parto_cesarea`, `ck_gestacao_prenatal`, `ck_triagem_data`, `ck_consulta_medidas_1sem`.
5. Segurança: a aplicação não conecta como `sa`, o acesso é por role e por schema, `DENY UPDATE, DELETE` em `auditoria`, `DENY SELECT` em `seguranca` para o perfil de relatório, e a senha de usuário é hash bcrypt validado por CHECK.
6. Auditoria por trigger com `ISJSON` obrigatório nos dois campos, invisível para quem escreve no schema.
7. Procedures devolvem erro de negócio com mensagem em português (`THROW 50000, N'Informe o motivo do cancelamento.', 1`), não erro de SQL cru, e `sp_registrar_consulta` fecha o agendamento como REALIZADO na mesma transação.
8. Nenhuma inconsistência nos dados reais da carga: as nove checagens clínicas rodaram com zero achados.

## 5. Próximos passos recomendados

| Ordem | Ação | Depende de |
|---|---|---|
| 1 | Aplicar `12_indices_fk_proposta.sql` em base de teste e comparar plano das Q1, Q6, Q17 | autorização de DDL |
| 2 | Rotacionar a senha do `app_caderneta` e tirar o literal do script | dono |
| 3 | Corrigir `gerar_dicionario.py` e regenerar `docs/04-dicionario-de-dados.md` | nada, é local |
| 4 | Definir expurgo do log de auditoria | dono |
| 5 | Decidir recovery model e backup | dono |
| 6 | Login com `VIEW SERVER STATE` para medir índices mortos | dono |

Nada de produção foi alterado nesta auditoria. As únicas escritas foram dentro de transação com `ROLLBACK` e a criação e remoção dos arquivos de diagnóstico fora do repositório.
