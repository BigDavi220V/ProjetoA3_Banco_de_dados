/* Teste funcional 2: procedures e funções como app_caderneta. ROLLBACK no fim. */
BEGIN TRAN;

DECLARE @g INT = (SELECT TOP 1 gestacao_id FROM clinico.gestacao ORDER BY gestacao_id);
DECLARE @u INT = (SELECT TOP 1 unidade_id FROM cadastro.unidade_saude ORDER BY unidade_id);
DECLARE @p INT = (SELECT TOP 1 profissional_id FROM cadastro.profissional ORDER BY profissional_id);
DECLARE @e INT = (SELECT TOP 1 especialidade_id FROM dominio.especialidade ORDER BY especialidade_id);
DECLARE @c INT, @ag INT, @cons INT;

INSERT INTO cadastro.crianca (gestacao_id, nome, sexo, data_nascimento, unidade_referencia_id)
VALUES (@g, N'TESTE DBA PROC', 'F', CAST(DATEADD(DAY, -10, SYSDATETIME()) AS DATE), @u);
SET @c = SCOPE_IDENTITY();

/* Funções */
SELECT 'fn_idade_em_dias' = clinico.fn_idade_em_dias(CAST(DATEADD(DAY, -10, SYSDATETIME()) AS DATE), CAST(SYSDATETIME() AS DATE)),
       'fn_classificar_3250g_39s_M' = clinico.fn_classificar_peso_ig(3250, 39, 'M'),
       'fn_classificar_2100g_34s_F' = clinico.fn_classificar_peso_ig(2100, 34, 'F');

/* sp_agendar_consulta */
EXEC atendimento.sp_agendar_consulta
     @crianca_id = @c, @profissional_id = @p, @especialidade_id = @e, @unidade_id = @u,
     @data_hora = '2026-12-21T09:00:00', @tipo_atendimento = 'PUERICULTURA',
     @agendamento_id = @ag OUTPUT;
SELECT 'sp_agendar_consulta' = CASE WHEN @ag IS NULL THEN 'ERRO: sem id' ELSE 'OK id=' + CAST(@ag AS VARCHAR(10)) END;

/* sp_registrar_consulta a partir do agendamento */
BEGIN TRY
  EXEC atendimento.sp_registrar_consulta
       @crianca_id = @c, @profissional_id = @p, @especialidade_id = @e, @unidade_id = @u,
       @tipo_atendimento = 'PUERICULTURA', @agendamento_id = @ag,
       @peso_g = 3400, @comprimento_cm = 50.5, @perimetro_cefalico_cm = 35.0, @aleitamento = 'LME',
       @consulta_id = @cons OUTPUT;
  SELECT 'sp_registrar_consulta' = CASE WHEN @cons IS NULL THEN 'ERRO: sem id' ELSE 'OK id=' + CAST(@cons AS VARCHAR(10)) END,
         'status_agendamento_apos_consulta' = (SELECT status FROM atendimento.agendamento WHERE agendamento_id = @ag);
END TRY
BEGIN CATCH
  SELECT 'sp_registrar_consulta' = 'ERRO: ' + ERROR_MESSAGE();
END CATCH;

/* sp_cancelar_agendamento */
BEGIN TRY
  EXEC atendimento.sp_agendar_consulta @crianca_id = @c, @profissional_id = @p, @especialidade_id = @e,
       @unidade_id = @u, @data_hora = '2026-12-22T10:00:00', @tipo_atendimento = 'PUERICULTURA', @agendamento_id = @ag OUTPUT;
  EXEC atendimento.sp_cancelar_agendamento @agendamento_id = @ag, @motivo = N'Teste automático do DBA';
  SELECT 'sp_cancelar_agendamento' = 'OK',
         'status' = (SELECT status FROM atendimento.agendamento WHERE agendamento_id = @ag),
         'motivo' = (SELECT motivo_cancelamento FROM atendimento.agendamento WHERE agendamento_id = @ag);
END TRY
BEGIN CATCH
  SELECT 'sp_cancelar_agendamento' = 'ERRO: ' + ERROR_MESSAGE();
END CATCH;

/* Regra: cancelar sem motivo deve falhar */
BEGIN TRY
  EXEC atendimento.sp_agendar_consulta @crianca_id = @c, @profissional_id = @p, @especialidade_id = @e,
       @unidade_id = @u, @data_hora = '2026-12-23T11:00:00', @tipo_atendimento = 'PUERICULTURA', @agendamento_id = @ag OUTPUT;
  EXEC atendimento.sp_cancelar_agendamento @agendamento_id = @ag, @motivo = N'   ';
  SELECT 'cancelar_sem_motivo' = 'FALHA: aceitou motivo vazio';
END TRY
BEGIN CATCH
  SELECT 'cancelar_sem_motivo' = 'OK, recusou: ' + ERROR_MESSAGE();
END CATCH;

/* sp_inativar_crianca */
BEGIN TRY
  EXEC cadastro.sp_inativar_crianca @crianca_id = @c, @motivo = N'Mudança de município';
  SELECT 'sp_inativar_crianca' = 'OK', 'ativo' = (SELECT ativo FROM cadastro.crianca WHERE crianca_id = @c),
         'motivo' = (SELECT motivo_inativacao FROM cadastro.crianca WHERE crianca_id = @c);
END TRY
BEGIN CATCH
  SELECT 'sp_inativar_crianca' = 'ERRO: ' + ERROR_MESSAGE();
END CATCH;

/* sp de relatório */
BEGIN TRY
  EXEC relatorio.sp_atendimentos_por_especialidade @inicio = '2026-01-01', @fim = '2026-12-31';
  SELECT 'sp_atendimentos_por_especialidade' = 'OK, executou';
END TRY
BEGIN CATCH
  SELECT 'sp_atendimentos_por_especialidade' = 'ERRO: ' + ERROR_MESSAGE();
END CATCH;

ROLLBACK;
GO
