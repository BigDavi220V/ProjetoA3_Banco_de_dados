/* Integridade de dados e contagens de estrutura */

SELECT 'fks' AS metrica, COUNT(*) AS valor FROM sys.foreign_keys
UNION ALL SELECT 'fks_sem_indice_lider', COUNT(*) FROM (
  SELECT fkc.parent_object_id, fkc.parent_column_id
    FROM sys.foreign_key_columns fkc
   WHERE NOT EXISTS (SELECT 1 FROM sys.index_columns ic
                      JOIN sys.indexes i ON i.object_id = ic.object_id AND i.index_id = ic.index_id
                     WHERE ic.object_id = fkc.parent_object_id
                       AND ic.column_id = fkc.parent_column_id
                       AND ic.key_ordinal = 1)
   GROUP BY fkc.parent_object_id, fkc.parent_column_id) x
UNION ALL SELECT 'indices_nao_pk', COUNT(*) FROM sys.indexes WHERE object_id IN (SELECT object_id FROM sys.tables) AND is_primary_key = 0 AND name IS NOT NULL
UNION ALL SELECT 'check_constraints', COUNT(*) FROM sys.check_constraints
UNION ALL SELECT 'default_constraints', COUNT(*) FROM sys.default_constraints
UNION ALL SELECT 'unique_constraints_ou_indices', COUNT(*) FROM sys.indexes WHERE object_id IN (SELECT object_id FROM sys.tables) AND is_unique = 1;
GO

/* Crianças ativas sem prontuário (o trigger deveria garantir) */
SELECT 'crianca_ativa_sem_prontuario' AS checagem, COUNT(*) AS achados
  FROM cadastro.crianca c
 WHERE c.ativo = 1 AND NOT EXISTS (SELECT 1 FROM clinico.prontuario p WHERE p.crianca_id = c.crianca_id);
GO

/* Triagem marcada como realizada sem data de realização */
SELECT 'triagem_realizada_sem_data' AS checagem, COUNT(*) AS achados
  FROM clinico.triagem_neonatal WHERE realizada = 1 AND data_realizacao IS NULL;
GO

/* Triagem de lateralidade realizada sem resultado por lado registrado */
SELECT 'triagem_lado_sem_resultado' AS checagem, COUNT(*) AS achados
  FROM clinico.triagem_neonatal t
  JOIN dominio.tipo_triagem d ON d.tipo_triagem_id = t.tipo_triagem_id
 WHERE d.avalia_lateralidade = 1 AND t.realizada = 1
   AND NOT EXISTS (SELECT 1 FROM clinico.triagem_resultado_lado l WHERE l.triagem_id = t.triagem_id);
GO

/* Triagem de oximetria realizada sem nenhuma aferição */
SELECT 'oximetria_sem_afericao' AS checagem, COUNT(*) AS achados
  FROM clinico.triagem_neonatal t
  JOIN dominio.tipo_triagem d ON d.tipo_triagem_id = t.tipo_triagem_id
 WHERE d.codigo = 'OXIMETRIA' AND t.realizada = 1
   AND NOT EXISTS (SELECT 1 FROM clinico.oximetria_afericao o WHERE o.triagem_id = t.triagem_id);
GO

/* Gestante sem nenhum telefone (aviso de consulta fica impossível) */
SELECT 'gestante_sem_telefone' AS checagem, COUNT(*) AS achados
  FROM cadastro.gestante g
 WHERE NOT EXISTS (SELECT 1 FROM cadastro.gestante_telefone t WHERE t.gestante_id = g.gestante_id);
GO

/* Profissional de categoria que exige conselho, mas sem registro */
SELECT 'profissional_sem_registro_conselho' AS checagem, COUNT(*) AS achados
  FROM cadastro.profissional p
  JOIN dominio.categoria_profissional c ON c.categoria_id = p.categoria_id
 WHERE c.conselho <> 'NENHUM' AND p.registro_conselho IS NULL;
GO

/* Gestação sem parto registrado (pode ser legítima: ainda gestante) */
SELECT 'gestacao_sem_parto' AS checagem, COUNT(*) AS achados
  FROM clinico.gestacao g WHERE NOT EXISTS (SELECT 1 FROM clinico.parto p WHERE p.gestacao_id = g.gestacao_id);
GO

/* Nascimento com IG fora do plausível para a data de parto (consistência clínica) */
SELECT 'nascimento_ig_inconsistente' AS checagem, COUNT(*) AS achados
  FROM clinico.nascimento n
  JOIN cadastro.crianca c ON c.crianca_id = n.crianca_id
  JOIN clinico.parto p ON p.gestacao_id = c.gestacao_id
 WHERE n.ig_semanas IS NOT NULL
   AND DATEDIFF(DAY, DATEADD(WEEK, n.ig_semanas, DATEADD(DAY, -n.ig_dias, p.data_parto)), p.data_parto) <> 0;
GO

/* Consulta sem agendamento, mas o agendamento do mesmo dia existe (duplicidade de registro) */
SELECT 'consulta_sem_vinculo_mas_agenda_existe' AS checagem, COUNT(*) AS achados
  FROM atendimento.consulta c
 WHERE c.agendamento_id IS NULL
   AND EXISTS (SELECT 1 FROM atendimento.agendamento a
                WHERE a.crianca_id = c.crianca_id
                  AND CAST(a.data_hora AS DATE) = CAST(c.data_consulta AS DATE));
GO

/* Log de auditoria: volume por tabela e período coberto */
SELECT tabela, operacao, COUNT(*) AS registros, MIN(data_hora) AS primeiro, MAX(data_hora) AS ultimo
  FROM auditoria.log_auditoria GROUP BY tabela, operacao ORDER BY registros DESC;
GO
