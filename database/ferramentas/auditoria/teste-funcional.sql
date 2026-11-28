/* Teste funcional como app_caderneta. Tudo dentro de transação com ROLLBACK. */

BEGIN TRAN;

/* 1) Trigger cria prontuário e grava auditoria */
DECLARE @g INT = (SELECT TOP 1 gestacao_id FROM clinico.gestacao ORDER BY gestacao_id);
DECLARE @u INT = (SELECT TOP 1 unidade_id FROM cadastro.unidade_saude ORDER BY unidade_id);
DECLARE @p INT = (SELECT TOP 1 profissional_id FROM cadastro.profissional ORDER BY profissional_id);
DECLARE @e INT = (SELECT TOP 1 especialidade_id FROM dominio.especialidade ORDER BY especialidade_id);
DECLARE @c INT;

INSERT INTO cadastro.crianca (gestacao_id, nome, sexo, data_nascimento, unidade_referencia_id)
VALUES (@g, N'TESTE DBA AUDITORIA', 'M', CAST(DATEADD(DAY, -5, SYSDATETIME()) AS DATE), @u);
SET @c = SCOPE_IDENTITY();
SELECT 'crianca_criada' = @c,
       'prontuario_automatico' = (SELECT COUNT(*) FROM clinico.prontuario WHERE crianca_id = @c),
       'log_auditoria' = (SELECT COUNT(*) FROM auditoria.log_auditoria WHERE chave = CAST(@c AS NVARCHAR(50)));

/* 2) CHECK: consulta da 1ª semana sem as três medidas deve ser recusada */
BEGIN TRY
  INSERT INTO atendimento.consulta (crianca_id, profissional_id, especialidade_id, unidade_id, tipo_atendimento)
  VALUES (@c, @p, @e, @u, 'PRIMEIRA_SEMANA');
  SELECT 'ck_consulta_medidas_1sem' = 'FALHA: aceitou sem medidas';
END TRY
BEGIN CATCH
  SELECT 'ck_consulta_medidas_1sem' = 'OK, recusou: ' + ERROR_MESSAGE();
END CATCH;

/* 3) Índice único filtrado: dois agendamentos AGENDADO no mesmo horário */
DECLARE @hora DATETIME2(0) = DATEADD(DAY, 30, SYSDATETIME());
INSERT INTO atendimento.agendamento (crianca_id, profissional_id, especialidade_id, unidade_id, data_hora, tipo_atendimento)
VALUES (@c, @p, @e, @u, @hora, 'PUERICULTURA');
BEGIN TRY
  INSERT INTO atendimento.agendamento (crianca_id, profissional_id, especialidade_id, unidade_id, data_hora, tipo_atendimento)
  VALUES (@c, @p, @e, @u, @hora, 'PUERICULTURA');
  SELECT 'uq_agendamento_profissional_horario' = 'FALHA: aceitou horário duplicado';
END TRY
BEGIN CATCH
  SELECT 'uq_agendamento_profissional_horario' = 'OK, recusou: ' + ERROR_MESSAGE();
END CATCH;

/* 4) Procedure de agendamento funciona com o usuário da aplicação */
BEGIN TRY
  EXEC atendimento.sp_agendar_consulta @crianca_id = @c, @profissional_id = @p, @especialidade_id = @e,
       @unidade_id = @u, @data_hora = '2026-12-20T09:00:00', @tipo = 'PUERICULTURA';
  SELECT 'sp_agendar_consulta' = 'OK, executou';
END TRY
BEGIN CATCH
  SELECT 'sp_agendar_consulta' = 'ERRO: ' + ERROR_MESSAGE();
END CATCH;

/* 5) View de resumo responde */
SELECT TOP 3 'view_ok' = 1, * FROM cadastro.vw_crianca_resumo;

ROLLBACK;
GO
