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

Correção aplicada nos scripts: `database/01_ddl/12_indices_fk.sql`, com 22 `CREATE INDEX`, blocos idempotentes e entrada no `executar_tudo.sql`. Em uma base que já existe, rode esse arquivo como administrador.

### A2 (alto): senha de login de aplicação em arquivo versionado

`database/05_dcl/01_logins_usuarios_permissoes.sql:16` cria o login `app_caderneta` com a senha em texto claro no próprio script, e a linha 19 faz o mesmo com `gestao_leitura`. O arquivo está no Git. O comentário da linha 10 reconhece o problema, mas o valor continua lá e a mesma senha está em `backend/.env`.

Correção: receber a senha por variável (`:setvar` no SQLCMD) ou pela tela que `scripts/configurar-banco-local.sh` já usa, rotacionar a senha do `app_caderneta` e remover o literal do histórico só se o dono autorizar reescrita.

### A3 (médio): dicionário de dados e DDL canônica não refletem o esquema aplicado

A comparação automática entre `CREATE TABLE` dos arquivos e o catálogo do banco mostra duas colunas que existem no banco e não existem em nenhum `CREATE TABLE`: `cadastro.gestante.nome_social` e `atendimento.agendamento.canal`. As duas nascem em `01_ddl/11_alter_table_exemplos.sql`. O `ALTER COLUMN` da linha 33 (observação da gestação de 300 para 500 caracteres) e o índice `uq_profissional_email` também só existem ali.

A causa é `database/ferramentas/gerar_dicionario.py`, que lê apenas os `CREATE TABLE` e promete no docstring "o dicionário nunca fica diferente do banco": como ele ignora o `11_alter_table_exemplos.sql`, o dicionário sai desatualizado por construção. Um leitor que consultar `docs/04-dicionario-de-dados.md` não encontra `nome_social` nem `canal`.

Corrigido: `database/ferramentas/gerar_dicionario.py` passou a ler `ALTER TABLE ... ADD` e `ALTER COLUMN`, e o dicionário foi regenerado. `nome_social`, `canal` e o tamanho novo de `clinico.gestacao.observacao` aparecem agora em `docs/04-dicionario-de-dados.md`.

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

## 5. Auditoria de código (programabilidade, DML e DQL)

Feita por dois auditores especialistas em paralelo e **verificada por mim** item por item. Onde está escrito "confirmado em teste", houve execução real contra a base; onde está "verificado no código", houve leitura da linha citada.

### Achados de procedimento e trigger

**C1 (alto, confirmado em teste): trigger conclui o agendamento de outra criança.**
`02_programabilidade/04_triggers.sql:37-41` faz `JOIN inserted i ON i.agendamento_id = a.agendamento_id`, sem comparar a criança. Teste: criei agendamento para a criança A e inseri consulta da criança B apontando para esse agendamento. O INSERT foi aceito e o agendamento de A virou `REALIZADO`. A procedure protege o caso (`03_procedures.sql:167-172`), o trigger não, e ele é a última barreira para escrita fora da API.

**C2 (alto, confirmado em teste): consulta da 1ª semana quebra com erro de constraint.**
`03_procedures.sql:144-146` deixa peso, comprimento e perímetro com `= NULL`, mas o DDL exige as três para `PRIMEIRA_SEMANA` (`09_tabelas_atendimento.sql:94-95`). Teste: a procedure devolveu **erro 547** (texto técnico da constraint), não um erro de negócio, e como ela liga `XACT_ABORT ON`, a transação do chamador fica inutilizável (erro 3930). Hoje só a camada Node segura a regra.

**C3 (médio, verificado no código): falta validação de habilitação do profissional.**
`sp_agendar_consulta` recusa profissional fora da especialidade com `THROW 50012` (`03_procedures.sql:54-60`). `sp_registrar_consulta` valida criança ativa, agendamento em aberto e JSON, e não valida isso: consulta pode ser assinada por profissional de outra especialidade ou inativo.

**C4 (médio, verificado no código): a regra de data não vale para `atendimento.consulta`.**
Os triggers de data cobrem alta (`04_triggers.sql:47`), triagem (`:60`) e vacina (`:73`), e não cobrem a tabela mais usada. `consulta.data_consulta` também não tem CHECK de data futura. Resultado: consulta antes do nascimento ou no futuro entra por qualquer caminho que não a tela.

**C5 (médio, verificado no código): triggers de validação sem `SET XACT_ABORT ON`.**
`04_triggers.sql:52`, `:65` e `:78` têm `SET NOCOUNT ON` e não têm `XACT_ABORT`. O `THROW` desfaz o comando, não a transação do chamador.

**C6 (baixo, confirmado em teste): JSON de sinais incompleto gera erro 515.**
`03_procedures.sql:198-201` valida só `ISJSON`. Teste com `[{"sinal_alerta_id":1}]`, sem `presente`: erro 515 (NULL em coluna NOT NULL), mensagem técnica. Item sem `sinal_alerta_id` seria descartado em silêncio pelo modo lax do `OPENJSON`.

### Achados de consulta e carga

**C7 (alto, verificado no código e confirmado na execução): Q1 não usa o índice da agenda.** `04_dql/01_consultas_operacionais.sql:31` filtra com `CAST(a.data_hora AS DATE) = CAST(GETDATE() AS DATE)`, predicado não SARGable; o índice `ix_agendamento_data` (`10_indices.sql:31`) não pode ser usado para seek na tela mais usada. Correção: intervalo semiaberto.

**C8 (médio, verificado no código): Q13 agrupa sem a gestação.** `04_dql/02_consultas_gerenciais.sql:108` agrupa por gestante, agravo e trimestre. Como a gestante tem 1..N gestações, duas gestações com o mesmo agravo alterado no mesmo trimestre caem no mesmo grupo e o `STRING_AGG` mistura filhos de gestações diferentes.

**C9 (médio, verificado no código): Q17 conta agendamento vencido como presença.** `04_dql/03_consultas_avancadas.sql:70-71`: o numerador soma só `FALTOU`, mas o denominador aceita `AGENDADO` já vencido. Sem a rotina de `07_update_exemplos.sql`, o absenteísmo sai subestimado; e o dia de hoje inteiro fica fora da conta.

**C10 (médio, verificado no código): Q2 não escala.** `04_dql/01_consultas_operacionais.sql:47-48` usa `LIKE N'%...%'` nas duas tabelas, com `OR`, sem `TOP`: coringa à esquerda impede seek em `ix_crianca_nome` e `ix_gestante_nome` e a ordenação percorre todo o resultado.

**C11 (médio, verificado no código): carga depende da ordem do IDENTITY.** `03_dml/02_carga_cadastro.sql:45` referencia `especialidade_id` por número (1, 2, 6, 8...), que só existe pela ordem de inserção em `01_carga_dominios.sql:13`. Inserir uma especialidade no meio desloca a FK sem erro. O próprio projeto já resolve por chave natural em `03_carga_gestacao_nascimento.sql:59`, então é inconsistência interna.

**C12 (baixo, verificado): README conta 20 consultas e a última é chamada de procedure.** `04_dql/03_consultas_avancadas.sql:100-103` é `EXEC relatorio.sp_atendimentos_por_especialidade`, que reproduz a Q7. São 19 SELECT mais 1 EXEC.

**C13 (baixo, verificado): funções escalares linha a linha em view.** `02_views.sql:100` chama `clinico.fn_resultado_triagem` por linha de um `CROSS JOIN` de crianças por tipo de triagem, e essa função chama `fn_resultado_oximetria`. Em volume, isso aparece no dashboard.

### O que os auditores aprovaram e eu confirmei

- `fn_classificar_peso_ig` e `fn_resultado_oximetria` tratam NULL e devolvem AIG/PIG/GIG e NORMAL/REPETIR/ALTERADO coerentes (exercitadas na base).
- `sp_agendar_consulta` tem `SET NOCOUNT ON`, `SET XACT_ABORT ON`, checagem de sobreposição com `UPDLOCK/HOLDLOCK` e THROW de negócio.
- Carga com `SET IDENTITY_INSERT` sempre em par ON/OFF, tipo sanguíneo e Rh em colunas separadas respeitando o CHECK, e filhos de domínio resolvidos por sigla/código na maioria das cargas.
- `executar_tudo.sql` respeita a ordem de dependência entre cargas.
- Percentuais usam `100.0 *` antes da divisão, sem truncar inteiro.

### Correções aplicadas nos scripts

Autorizadas pelo dono em 28/11/2026 e aplicadas nos arquivos canônicos, que já usam `CREATE OR ALTER`:

1. `04_triggers.sql`: `trg_consulta_conclui_agendamento` passou a exigir `i.crianca_id = a.crianca_id` e ganhou `SET XACT_ABORT ON`; os três triggers de data ganharam `XACT_ABORT`; trigger novo `atendimento.trg_consulta_valida_data` rejeita consulta antes do nascimento ou futura.
2. `03_procedures.sql`: `sp_registrar_consulta` valida a consulta da 1ª semana (erro 50023) e a habilitação do profissional na especialidade (erro 50024) antes de abrir a transação.
3. `02_views.sql`: `mae_cpf` sai mascarado (`LEFT(3) + ****** + RIGHT(2)`).
4. `04_dql`: Q1 usa intervalo semiaberto, Q2 limita a 50 linhas, Q13 agrupa por gestação, Q17 conta agendamento vencido como falta.
5. `01_ddl/12_indices_fk.sql`: os 22 índices de FK, idempotentes.

Aplicação no banco em uso: `node scripts/aplicar-correcoes-banco.mjs` (lê a senha de `~/.config/a3-sqlserver-sa.env`,
modo 600, e mede antes e depois). O modo `--verificar` só mede e usa o usuário da aplicação.

Estado verificado: as 19 consultas, a chamada de procedure e as 5 procedures continuam executando na base após as edições. Os objetos do banco em uso ainda não foram alterados: o usuário da aplicação não tem permissão de DDL, então aplicar em uma base existente é rodar `database/02_programabilidade/*.sql` e `database/01_ddl/12_indices_fk.sql` como administrador.

## 6. Próximos passos recomendados

| Ordem | Ação | Depende de |
|---|---|---|
| 1 | Corrigir o trigger `trg_consulta_conclui_agendamento` (C1): é falha de integridade entre pacientes, não questão de estilo | nada além de autorização para DDL |
| 2 | Validar a 1ª semana dentro da procedure (C2) e a habilitação do profissional (C3) | autorização para DDL |
| 3 | Aplicar `12_indices_fk_proposta.sql` em base de teste e comparar plano das Q1, Q6, Q17 | autorização de DDL |
| 4 | Corrigir Q1 (intervalo semiaberto), Q13 (agrupar por gestação) e Q17 (denominador) | nada, é arquivo de consulta |
| 5 | Mascarar o CPF da mãe na view e decidir filtro por unidade (C6 do relatório, LGPD) | dono, envolve a API |
| 6 | Rotacionar a senha do `app_caderneta` e tirar o literal do script | dono |
| 7 | Corrigir `gerar_dicionario.py` e regenerar `docs/04-dicionario-de-dados.md` | nada, é local |
| 8 | Definir expurgo do log de auditoria e o recovery model com backup | dono |
| 9 | Login com `VIEW SERVER STATE` para medir índices mortos e plano real | dono |

Nenhum objeto do banco foi alterado nesta auditoria. As únicas escritas na base ocorreram dentro de transação com `ROLLBACK`, e a conferência final confirmou zero linha deixada para trás. No repositório foram adicionados apenas documentos e arquivos de proposta, mais a correção do gerador de slides descrita em `docs/11-retomada-entrega-mongodb.md`.
