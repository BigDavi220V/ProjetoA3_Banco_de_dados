/* Diagnóstico DBA do banco CadernetaDigital (somente leitura) */

/* A) Chaves estrangeiras sem índice de suporte na coluna da filha */
SELECT fk.name                                    AS fk,
       OBJECT_SCHEMA_NAME(fk.parent_object_id)     AS esquema,
       OBJECT_NAME(fk.parent_object_id)            AS tabela_filha,
       COL_NAME(fkc.parent_object_id, fkc.parent_column_id) AS coluna,
       OBJECT_NAME(fk.referenced_object_id)        AS tabela_mae,
       (SELECT COUNT(*)
          FROM sys.index_columns ic
          JOIN sys.indexes i ON i.object_id = ic.object_id AND i.index_id = ic.index_id
         WHERE ic.object_id = fk.parent_object_id
           AND ic.column_id = fkc.parent_column_id
           AND ic.key_ordinal = 1)                 AS indice_lider
  FROM sys.foreign_keys fk
  JOIN sys.foreign_key_columns fkc ON fkc.constraint_object_id = fk.object_id
 ORDER BY indice_lider, esquema, tabela_filha, coluna;
GO

/* B) Tabelas sem chave primária (heap) */
SELECT OBJECT_SCHEMA_NAME(t.object_id) AS esquema, t.name AS tabela
  FROM sys.tables t
 WHERE NOT EXISTS (SELECT 1 FROM sys.indexes i
                    WHERE i.object_id = t.object_id AND i.is_primary_key = 1)
 ORDER BY esquema, tabela;
GO

/* C) FK cujo tipo difere do tipo da coluna referenciada (conversão implícita em JOIN) */
SELECT OBJECT_NAME(fkc.parent_object_id)            AS filha,
       COL_NAME(fkc.parent_object_id, fkc.parent_column_id)   AS coluna_filha,
       TYPE_NAME(pc.user_type_id) + '(' + CAST(pc.max_length AS VARCHAR(6)) + ')' AS tipo_filha,
       OBJECT_NAME(fkc.referenced_object_id)        AS mae,
       COL_NAME(fkc.referenced_object_id, fkc.referenced_column_id) AS coluna_mae,
       TYPE_NAME(rc.user_type_id) + '(' + CAST(rc.max_length AS VARCHAR(6)) + ')' AS tipo_mae
  FROM sys.foreign_key_columns fkc
  JOIN sys.columns pc ON pc.object_id = fkc.parent_object_id AND pc.column_id = fkc.parent_column_id
  JOIN sys.columns rc ON rc.object_id = fkc.referenced_object_id AND rc.column_id = fkc.referenced_column_id
 WHERE pc.user_type_id <> rc.user_type_id
    OR pc.max_length <> rc.max_length
    OR pc.precision <> rc.precision
    OR pc.scale <> rc.scale;
GO

/* D) Regras de negócio no banco: quantas CHECK existem por tabela */
SELECT OBJECT_SCHEMA_NAME(t.object_id) AS esquema, t.name AS tabela,
       (SELECT COUNT(*) FROM sys.check_constraints c WHERE c.parent_object_id = t.object_id) AS checks,
       (SELECT COUNT(*) FROM sys.foreign_keys f WHERE f.parent_object_id = t.object_id)      AS fks,
       (SELECT COUNT(*) FROM sys.triggers g WHERE g.parent_id = t.object_id)                 AS triggers
  FROM sys.tables t
 ORDER BY checks, esquema, tabela;
GO

/* E) Índices: uso e tamanho (indica índice morto ou ausente) */
SELECT OBJECT_SCHEMA_NAME(i.object_id) AS esquema, OBJECT_NAME(i.object_id) AS tabela, i.name AS indice,
       i.type_desc, i.is_unique, i.has_filter,
       ISNULL(s.user_seeks,0) AS seeks, ISNULL(s.user_scans,0) AS scans,
       ISNULL(s.user_lookups,0) AS lookups, ISNULL(s.user_updates,0) AS atualizacoes, s.last_user_seek
  FROM sys.indexes i
  LEFT JOIN sys.dm_db_index_usage_stats s
         ON s.object_id = i.object_id AND s.index_id = i.index_id AND s.database_id = DB_ID()
 WHERE i.type > 0 AND i.is_hypothetical = 0
 ORDER BY tabela, indice;
GO

/* F) Colunas BIT anuláveis e CHAR/VARCHAR de tamanho fixo usadas como texto livre */
SELECT OBJECT_SCHEMA_NAME(c.object_id) AS esquema, OBJECT_NAME(c.object_id) AS tabela, c.name AS coluna,
       TYPE_NAME(c.user_type_id) AS tipo, c.max_length, c.is_nullable, c.is_identity
  FROM sys.columns c
 WHERE c.is_nullable = 1
   AND TYPE_NAME(c.user_type_id) = 'bit'
 ORDER BY esquema, tabela, coluna;
GO

/* G) Linhas órfãs: FK não confiável (is_not_trusted) indica dado inserido com a checagem desligada */
SELECT OBJECT_SCHEMA_NAME(parent_object_id) AS esquema, OBJECT_NAME(parent_object_id) AS tabela,
       name AS fk, is_not_trusted, is_disabled
  FROM sys.foreign_keys
 WHERE is_not_trusted = 1 OR is_disabled = 1;
GO

/* H) Estatísticas de atualização: última atualização muito antiga indica plano ruim */
SELECT OBJECT_SCHEMA_NAME(object_id) AS esquema, OBJECT_NAME(object_id) AS tabela, name AS estatistica,
       STATS_DATE(object_id, stats_id) AS ultima_atualizacao
  FROM sys.stats
 WHERE OBJECTPROPERTY(object_id, 'IsUserTable') = 1
 ORDER BY ultima_atualizacao;
GO
