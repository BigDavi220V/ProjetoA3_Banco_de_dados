/* Consistência clínica entre parto, nascimento e gestação (checagens corrigidas) */

/* 1) IG do nascimento contra a DUM: parto - DUM deve bater com a IG informada (tolerância 14 dias) */
SELECT 'ig_vs_dum_divergente' AS checagem, COUNT(*) AS achados
  FROM clinico.nascimento n
  JOIN cadastro.crianca c ON c.crianca_id = n.crianca_id
  JOIN clinico.parto  p ON p.gestacao_id = c.gestacao_id
  JOIN clinico.gestacao g ON g.gestacao_id = c.gestacao_id
 WHERE g.dum IS NOT NULL AND n.ig_semanas IS NOT NULL
   AND ABS(DATEDIFF(DAY, g.dum, p.data_parto) - (n.ig_semanas * 7 + ISNULL(n.ig_dias, 0))) > 14;
GO

/* 2) Data de nascimento da criança diferente da data do parto da mãe */
SELECT 'nascimento_x_parto' AS checagem, COUNT(*) AS achados
  FROM cadastro.crianca c
  JOIN clinico.parto p ON p.gestacao_id = c.gestacao_id
 WHERE c.data_nascimento <> p.data_parto;
GO

/* 3) Gestação com criança mas sem registro de parto (buraco de consistência) */
SELECT 'gestacao_com_crianca_sem_parto' AS checagem, COUNT(*) AS achados
  FROM clinico.gestacao g
 WHERE EXISTS (SELECT 1 FROM cadastro.crianca c WHERE c.gestacao_id = g.gestacao_id)
   AND NOT EXISTS (SELECT 1 FROM clinico.parto p WHERE p.gestacao_id = g.gestacao_id);
GO

/* 4) Parto gemelar: quantas gestações com mais de uma criança */
SELECT 'gestacoes_multiplas' AS checagem, COUNT(*) AS achados FROM (
  SELECT gestacao_id FROM cadastro.crianca GROUP BY gestacao_id HAVING COUNT(*) > 1) x;
GO

/* 5) Consulta registrada em data anterior ao nascimento da criança (erro clínico grave) */
SELECT 'consulta_antes_do_nascimento' AS checagem, COUNT(*) AS achados
  FROM atendimento.consulta c
  JOIN cadastro.crianca k ON k.crianca_id = c.crianca_id
 WHERE CAST(c.data_consulta AS DATE) < k.data_nascimento;
GO

/* 6) Vacina aplicada antes do nascimento ou no futuro */
SELECT 'vacina_data_impossivel' AS checagem, COUNT(*) AS achados
  FROM atendimento.vacina_aplicada v
  JOIN cadastro.crianca k ON k.crianca_id = v.crianca_id
 WHERE v.data_aplicacao < k.data_nascimento OR v.data_aplicacao > CAST(SYSDATETIME() AS DATE);
GO

/* 7) Prontuário aberto antes do nascimento */
SELECT 'prontuario_antes_do_nascimento' AS checagem, COUNT(*) AS achados
  FROM clinico.prontuario p
  JOIN cadastro.crianca k ON k.crianca_id = p.crianca_id
 WHERE p.data_abertura < k.data_nascimento;
GO

/* 8) Esquemas existentes no banco */
SELECT name AS esquema FROM sys.schemas WHERE name NOT IN ('sys','INFORMATION_SCHEMA','guest','db_owner','db_accessadmin','db_securityadmin','db_ddladmin','db_backupoperator','db_datareader','db_datawriter','db_denydatareader','db_denydatawriter') ORDER BY name;
GO
