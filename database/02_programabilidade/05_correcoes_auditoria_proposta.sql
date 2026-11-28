/* =====================================================================
   05_correcoes_auditoria_proposta.sql  —  PROPOSTA, NÃO APLICADA
   ---------------------------------------------------------------------
   Correções sugeridas pela auditoria de 28/11/2026
   (relatório em docs/10-auditoria-banco-dados.md, seção 6).
   Este arquivo NÃO entra no executar_tudo.sql e não foi executado no
   banco: o usuário da aplicação não tem permissão de DDL e alterar
   regra de negócio é decisão do dono.

   Para aplicar: rodar como administrador, em base de teste primeiro,
   depois repetir a suíte de testes funcionais.

   Ordem sugerida: 1) triggers, 2) procedure, 3) views, 4) consultas.
   ===================================================================== */
USE CadernetaDigital;
GO
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

/* ---------------------------------------------------------------------
   1) Trigger que conclui o agendamento usa só agendamento_id.
      Hoje uma consulta de OUTRA criança marca o agendamento como
      REALIZADO (confirmado em teste: INSERT aceito, status virou
      REALIZADO). Correção: exigir a mesma criança e ligar XACT_ABORT.
   --------------------------------------------------------------------- */
CREATE OR ALTER TRIGGER atendimento.trg_consulta_conclui_agendamento
ON atendimento.consulta
AFTER INSERT
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;

    UPDATE a
       SET a.status = 'REALIZADO'
    FROM atendimento.agendamento a
    JOIN inserted i
      ON i.agendamento_id = a.agendamento_id
     AND i.crianca_id     = a.crianca_id
    WHERE a.status = 'AGENDADO';
END;
GO

/* ---------------------------------------------------------------------
   2) Triggers de data sem SET XACT_ABORT ON: o THROW desfaz só o
      comando, não a transação do chamador. Correção nos três.
   --------------------------------------------------------------------- */
CREATE OR ALTER TRIGGER clinico.trg_alta_valida_data
ON clinico.alta_maternidade
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    IF EXISTS (SELECT 1 FROM inserted i
               JOIN cadastro.crianca c ON c.crianca_id = i.crianca_id
               WHERE i.data_alta < c.data_nascimento)
        THROW 50050, N'A data da alta não pode ser anterior ao nascimento.', 1;
END;
GO

CREATE OR ALTER TRIGGER clinico.trg_triagem_valida_data
ON clinico.triagem_neonatal
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    IF EXISTS (SELECT 1 FROM inserted i
               JOIN cadastro.crianca c ON c.crianca_id = i.crianca_id
               WHERE i.data_realizacao < c.data_nascimento)
        THROW 50051, N'A data da triagem não pode ser anterior ao nascimento.', 1;
END;
GO

CREATE OR ALTER TRIGGER atendimento.trg_vacina_valida_data
ON atendimento.vacina_aplicada
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    IF EXISTS (SELECT 1 FROM inserted i
               JOIN cadastro.crianca c ON c.crianca_id = i.crianca_id
               WHERE i.data_aplicacao < c.data_nascimento
                  OR i.data_aplicacao > CAST(GETDATE() AS DATE))
        THROW 50052, N'Data de aplicação da vacina inválida (antes do nascimento ou no futuro).', 1;
END;
GO

/* ---------------------------------------------------------------------
   3) NOVO: a regra "data não pode ser anterior ao nascimento" existe
      para alta, triagem e vacina, mas não para atendimento.consulta,
      que é a tabela mais usada. Trigger novo cobre qualquer caminho,
      inclusive INSERT direto fora da API.
   --------------------------------------------------------------------- */
CREATE OR ALTER TRIGGER atendimento.trg_consulta_valida_data
ON atendimento.consulta
AFTER INSERT, UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;
    IF EXISTS (SELECT 1 FROM inserted i
               JOIN cadastro.crianca c ON c.crianca_id = i.crianca_id
               WHERE i.data_consulta < c.data_nascimento
                  OR i.data_consulta > DATEADD(DAY, 1, CAST(GETDATE() AS DATE)))
        THROW 50053, N'A data da consulta não pode ser anterior ao nascimento nem futura.', 1;
END;
GO

/* ---------------------------------------------------------------------
   4) PROCEDURE sp_registrar_consulta
      Faltam duas validações que sp_agendar_consulta já faz:
      (a) a 1ª semana exige peso, comprimento e perímetro cefálico,
          hoje o INSERT quebra com erro 547 de constraint;
      (b) o profissional precisa estar habilitado na especialidade.
      Inserir os dois blocos logo DEPOIS da validação de ISJSON
      (THROW 50022) e ANTES do BEGIN TRANSACTION.
   --------------------------------------------------------------------- */
/*
    IF @tipo_atendimento = 'PRIMEIRA_SEMANA'
       AND (@peso_g IS NULL OR @comprimento_cm IS NULL OR @perimetro_cefalico_cm IS NULL)
        THROW 50023, N'A consulta da 1ª semana exige peso, comprimento e perímetro cefálico.', 1;

    IF NOT EXISTS (SELECT 1
                   FROM cadastro.profissional_especialidade pe
                   JOIN cadastro.profissional p ON p.profissional_id = pe.profissional_id
                   WHERE pe.profissional_id = @profissional_id
                     AND pe.especialidade_id = @especialidade_id
                     AND p.ativo = 1)
        THROW 50024, N'O profissional informado não atende nesta especialidade (ou está inativo).', 1;
*/

/* ---------------------------------------------------------------------
   5) VIEW cadastro.vw_crianca_resumo expõe CPF da mãe para qualquer
      login da aplicação, sem filtro por unidade.
      Correção mínima e cirúrgica, sem reescrever a view inteira (ela
      tem dois CROSS APPLY de alerta): trocar uma linha.
      Em 02_programabilidade/02_views.sql, linha 35, onde está

          ge.cpf                                                       AS mae_cpf,

      passar a:

          LEFT(ge.cpf, 3) + N'******' + RIGHT(ge.cpf, 2)               AS mae_cpf,

      Filtro por unidade exige a API preencher SESSION_CONTEXT
      ('unidade_id') junto com 'usuario_id'
      (backend/src/config/db.js:126) e a view ganhar

          WHERE c.ativo = 1
            AND c.unidade_referencia_id = TRY_CAST(SESSION_CONTEXT(N'unidade_id') AS INT);
   --------------------------------------------------------------------- */

/* ---------------------------------------------------------------------
   6) CONSULTAS

   Q1 (01_consultas_operacionais.sql:31): CAST na coluna mata o índice
   ix_agendamento_data. Intervalo semiaberto resolve.
   --------------------------------------------------------------------- */
/*
WHERE a.data_hora >= CAST(GETDATE() AS DATE)
  AND a.data_hora <  DATEADD(DAY, 1, CAST(GETDATE() AS DATE))
ORDER BY a.data_hora;
*/

/*   Q13 (02_consultas_gerenciais.sql:106-108): agrupar sem gestacao_id
     mistura duas gestações da mesma mãe no mesmo agravo e trimestre. */
/*
SELECT  ge.nome AS gestante,
        g.gestacao_id,
        a.cid10, a.nome AS agravo,
        s.trimestre,
        STRING_AGG(c.nome, N', ') AS filhos
FROM clinico.sorologia_prenatal s
JOIN dominio.agravo     a  ON a.agravo_id    = s.agravo_id
JOIN clinico.gestacao   g  ON g.gestacao_id  = s.gestacao_id
JOIN cadastro.gestante  ge ON ge.gestante_id = g.gestante_id
LEFT JOIN cadastro.crianca c ON c.gestacao_id = g.gestacao_id
WHERE s.resultado = 'ALT'
GROUP BY g.gestacao_id, ge.nome, a.cid10, a.nome, s.trimestre
ORDER BY ge.nome, g.gestacao_id, a.cid10;
*/

/*   Q17 (03_consultas_avancadas.sql:70-71): o denominador aceita
     agendamento vencido que continua AGENDADO, o que conta como
     comparecimento e derruba o percentual. */
/*
SELECT  u.nome AS unidade,
        COUNT(*) AS agendamentos_passados,
        SUM(CASE WHEN a.status = 'FALTOU'
                   OR (a.status = 'AGENDADO' AND a.data_hora < SYSDATETIME())
                 THEN 1 ELSE 0 END) AS faltas,
        CAST(100.0 * SUM(CASE WHEN a.status = 'FALTOU'
                                OR (a.status = 'AGENDADO' AND a.data_hora < SYSDATETIME())
                              THEN 1 ELSE 0 END) / COUNT(*) AS DECIMAL(5,1)) AS absenteismo_pct
FROM atendimento.agendamento a
JOIN cadastro.unidade_saude u ON u.unidade_id = a.unidade_id
WHERE a.data_hora < SYSDATETIME()
  AND a.status <> 'CANCELADO'
GROUP BY u.nome;
*/

PRINT 'Arquivo de proposta: nada foi aplicado.';
GO
