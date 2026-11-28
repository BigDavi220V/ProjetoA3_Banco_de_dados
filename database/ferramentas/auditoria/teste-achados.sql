/* Verificação empírica, um caso por lote, com ROLLBACK em qualquer saída. */

/* CASO 1: procedure da consulta aceita 1ª semana sem as três medidas? */
BEGIN TRAN;
DECLARE @u1 INT = (SELECT TOP 1 unidade_id FROM cadastro.unidade_saude ORDER BY unidade_id);
DECLARE @p1 INT = (SELECT TOP 1 profissional_id FROM cadastro.profissional ORDER BY profissional_id);
DECLARE @e1 INT = (SELECT TOP 1 especialidade_id FROM dominio.especialidade ORDER BY especialidade_id);
DECLARE @g1 INT = (SELECT TOP 1 gestacao_id FROM clinico.gestacao ORDER BY gestacao_id);
DECLARE @c1 INT, @cons1 INT;
INSERT INTO cadastro.crianca (gestacao_id, nome, sexo, data_nascimento, unidade_referencia_id)
VALUES (@g1, N'TESTE DBA FILHO A', 'M', CAST(DATEADD(DAY, -8, SYSDATETIME()) AS DATE), @u1);
SET @c1 = SCOPE_IDENTITY();
BEGIN TRY
  EXEC atendimento.sp_registrar_consulta
       @crianca_id = @c1, @profissional_id = @p1, @especialidade_id = @e1, @unidade_id = @u1,
       @tipo_atendimento = 'PRIMEIRA_SEMANA', @consulta_id = @cons1 OUTPUT;
  SELECT 'caso1_procedure_1sem' = 'FALHA: procedure aceitou sem medidas';
  IF @@TRANCOUNT > 0 ROLLBACK;
END TRY
BEGIN CATCH
  SELECT 'caso1_procedure_1sem' = 'recusou com erro ' + CAST(ERROR_NUMBER() AS VARCHAR(10)) + ': ' + ERROR_MESSAGE();
  IF @@TRANCOUNT > 0 ROLLBACK;
END CATCH;
GO

/* CASO 2: consulta de outra criança conclui o agendamento da criança dona? */
BEGIN TRAN;
DECLARE @u2 INT = (SELECT TOP 1 unidade_id FROM cadastro.unidade_saude ORDER BY unidade_id);
DECLARE @p2 INT = (SELECT TOP 1 profissional_id FROM cadastro.profissional ORDER BY profissional_id);
DECLARE @e2 INT = (SELECT TOP 1 especialidade_id FROM dominio.especialidade ORDER BY especialidade_id);
DECLARE @g2 INT = (SELECT TOP 1 gestacao_id FROM clinico.gestacao ORDER BY gestacao_id);
DECLARE @cA INT, @cB INT, @agA INT;
INSERT INTO cadastro.crianca (gestacao_id, nome, sexo, data_nascimento, unidade_referencia_id)
VALUES (@g2, N'TESTE DBA DONO', 'M', CAST(DATEADD(DAY, -8, SYSDATETIME()) AS DATE), @u2);
SET @cA = SCOPE_IDENTITY();
INSERT INTO cadastro.crianca (gestacao_id, nome, sexo, data_nascimento, unidade_referencia_id)
VALUES (@g2, N'TESTE DBA INTRUSO', 'F', CAST(DATEADD(DAY, -8, SYSDATETIME()) AS DATE), @u2);
SET @cB = SCOPE_IDENTITY();
EXEC atendimento.sp_agendar_consulta
     @crianca_id = @cA, @profissional_id = @p2, @especialidade_id = @e2, @unidade_id = @u2,
     @data_hora = '2026-12-27T08:00:00', @tipo_atendimento = 'PUERICULTURA', @agendamento_id = @agA OUTPUT;
BEGIN TRY
  INSERT INTO atendimento.consulta
        (crianca_id, profissional_id, especialidade_id, unidade_id, agendamento_id,
         tipo_atendimento, peso_g, comprimento_cm, perimetro_cefalico_cm)
  VALUES (@cB, @p2, @e2, @u2, @agA, 'PUERICULTURA', 3400, 50.0, 35.0);
  SELECT 'caso2_trigger_crianca_trocada' = 'INSERT aceito',
         'agendamento_da_crianca_A' = (SELECT status FROM atendimento.agendamento WHERE agendamento_id = @agA);
  IF @@TRANCOUNT > 0 ROLLBACK;
END TRY
BEGIN CATCH
  SELECT 'caso2_trigger_crianca_trocada' = 'recusou: ' + ERROR_MESSAGE();
  IF @@TRANCOUNT > 0 ROLLBACK;
END CATCH;
GO
