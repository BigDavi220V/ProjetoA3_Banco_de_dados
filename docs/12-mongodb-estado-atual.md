# Estado do MongoDB de produção (verificado em 28/11/2026)

Projeto no Atlas: organização **Organização do Davi**, projeto **Caderneta_Digital**, cluster **Cadernet digital**
(M0 gratuito, MongoDB 8.0.39, AWS `sa-east-1`, conjunto de réplicas de 3 nós).
Host do URI: `cadernetadigital.nw1lwjt.mongodb.net`. Base usada pela aplicação: `caderneta_digital`.

## O que estava errado e foi corrigido

O cluster recusava toda conexão desta máquina: `openssl s_client` e dois drivers (`pymongo` 4.20 e driver
Node 6.22) recebiam **TLS alert 80 (internal error)** nos três shards, em TLS 1.2 e 1.3. Não era senha nem
cliente: o IP `179.237.229.213` não estava na lista de acesso do projeto. Foi adicionado como
`179.237.229.213/32` na IP Access List (o painel mostrou `Pending` e passou a `Active`). O cluster não estava
pausado: o painel mostrava "monitoramento pausado", que retoma sozinho na primeira conexão.

## Provas de funcionamento

| Verificação | Resultado |
|---|---|
| Conexão direta (`pymongo`) | OK em 969 ms, servidor MongoDB 8.0.39-patch |
| Bases visíveis ao usuário | `caderneta_digital`, `sample_mflix` |
| `GET /api/health` com a API real apontada ao Atlas | `{"ok":true,"service":"caderneta-digital","database":"caderneta_digital"}` (a rota executa `db.command("ping")`) |
| `GET /api/v1/integracao/registros/demo-rn-001-nascimento` com `X-API-Key` | HTTP 200 com o registro |
| `POST /api/v1/auth/login` + `GET /api/v1/dashboard` | HTTP 200, métricas reais (8 chaves, 5 tipos de evento, 2 unidades, 2 status, 1 prioridade) |
| Suíte da plataforma (`pytest -q tests`) | 14 testes passando |
| Build de produção da interface (`npm run build`) | `Compiled successfully` em 364 ms, TypeScript sem erro, 2 rotas estáticas geradas (28/11/2026) |

## Conteúdo atual da base

| Coleção | Documentos |
|---|---|
| `criancas` | 2 (`DEMO-RN-001`, `DEMO-RN-002`) |
| `eventos_integracao` | 8, todos `PROJETADO` |
| `recebimentos_integracao` | 8 |
| `monitoramentos` | 9 (7 `NOVO`, 2 `RESOLVIDO`, todos prioridade `BAIXA`) |
| `regras_monitoramento` | 6 |
| `usuarios` | 1 (`admin`, papel `ADMIN`) |
| `auditoria` | 0 |
| `resumos_alta` | 0 |

Integridade conferida: nenhum `event_id` duplicado, nenhum `child_external_id` órfão em eventos ou
monitoramentos, nenhum monitoramento apontando para regra inexistente, 8 eventos para 8 recibos. Os índices
criados por `ensure_indexes` estão todos aplicados, incluindo os únicos de idempotência.

Tudo é dado sintético de demonstração (`source_system: demo_caderneta_digital`). A senha do usuário é
PBKDF2-HMAC-SHA256 com 310.000 iterações e sal por registro (`api/services.py:140`), não é hash simples.

## Achado corrigido no código

`scripts/seed_demo.py` gravava o evento de agendamento com `occurred_at = now + 1 dia`, o que colocava um
evento no futuro na coleção e no topo da lista ordenada por `occurred_at`. A consulta é amanhã, mas o evento
acontece agora: `occurred_at` passou a ser `now`, e `data_hora` continua `now + 1`. Corrigido e publicado no
repositório da plataforma (commit `9eb5d1b`), com a suíte passando.

## Pendências de operação

1. O IP residencial é dinâmico: quando o provedor trocar o endereço, a conexão volta a falhar com o mesmo
   erro de TLS. O caminho é repetir o passo "Adicionar endereço IP atual" no painel do projeto.
2. `auditoria` e `resumos_alta` estão vazias porque o seed não gera esses eventos; não é defeito, é falta de
   massa.
3. O `.env.isolado` tem uma linha de exemplo com `mongodb+srv://` sem `=` (linha 21) que quebra `source` do
   arquivo em shell. O carregamento correto é por parser de `.env`, como o próprio backend faz.

## Como repetir a verificação

```bash
# análise somente leitura (contagens, integridade, índices)
python3 mongo-analise.py

# API real contra o Atlas
set -a; . ./.env.isolado; set +a
uvicorn api.index:app --host 127.0.0.1 --port 3077
curl -s http://127.0.0.1:3077/api/health
```
