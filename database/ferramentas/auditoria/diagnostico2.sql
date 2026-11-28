/* Continuação do diagnóstico: sem DMV (usuário app não tem VIEW SERVER STATE) */

/* E2) Inventário de índices (sem estatísticas de uso) */
SELECT OBJECT_SCHEMA_NAME(i.object_id) AS esquema, OBJECT_NAME(i.object_id) AS tabela, i.name AS indice,
       i.type_desc, i.is_unique, i.has_filter, i.filter_definition,
       STUFF((SELECT ',' + COL_NAME(ic.object_id, ic.column_id)
                FROM sys.index_columns ic
               WHERE ic.object_id = i.object_id AND ic.index_id = i.index_id AND ic.is_included_column = 0
               ORDER BY ic.key_ordinal
               FOR XML PATH('')), 1, 1, '') AS colunas_chave
  FROM sys.indexes i
 WHERE i.object_id IN (SELECT object_id FROM sys.tables)
   AND i.name IS NOT NULL
 ORDER BY tabela, indice;
GO

/* F) BIT anulável (três estados: sim, não, não informado) por tabela */
SELECT OBJECT_SCHEMA_NAME(c.object_id) AS esquema, OBJECT_NAME(c.object_id) AS tabela, c.name AS coluna,
       TYPE_NAME(c.user_type_id) AS tipo
  FROM sys.columns c
 WHERE TYPE_NAME(c.user_type_id) = 'bit' AND c.is_nullable = 1
 ORDER BY esquema, tabela, coluna;
GO

/* G) FK não confiável ou desabilitada */
SELECT OBJECT_SCHEMA_NAME(parent_object_id) AS esquema, OBJECT_NAME(parent_object_id) AS tabela,
       name AS fk, is_not_trusted, is_disabled
  FROM sys.foreign_keys
 WHERE is_not_trusted = 1 OR is_disabled = 1;
GO

/* H) Inventário de triggers, incluindo de banco de dados */
SELECT OBJECT_SCHEMA_NAME(t.parent_id) AS esquema_pai, OBJECT_NAME(t.parent_id) AS tabela_pai,
       t.name AS trigger_name, t.is_disabled, t.is_instead_of_trigger,
       STUFF((SELECT ',' + te.type_desc FROM sys.trigger_events te WHERE te.object_id = t.object_id FOR XML PATH('')),1,1,'') AS eventos
  FROM sys.triggers t
 WHERE t.is_ms_shipped = 0
 ORDER BY tabela_pai;
GO

/* I) Procedures e funções: quem executa, se tem EXECUTE AS e quando mudou */
SELECT OBJECT_SCHEMA_NAME(o.object_id) AS esquema, o.name, o.type_desc, o.create_date, o.modify_date
  FROM sys.objects o
 WHERE o.type IN ('V','P','FN','IF','TF','TR') AND o.is_ms_shipped = 0
 ORDER BY o.type_desc, esquema, o.name;
GO

/* J) Permissões efetivas dos usuários de aplicação (DCL aplicada) */
SELECT dp.name AS principal, dp.type_desc, o.name AS objeto, p.permission_name, p.state_desc
  FROM sys.database_permissions p
  JOIN sys.database_principals dp ON dp.principal_id = p.grantee_principal_id
  LEFT JOIN sys.objects o ON o.object_id = p.major_id
 WHERE dp.name NOT IN ('public','dbo','sys','INFORMATION_SCHEMA')
 ORDER BY dp.name, o.name, p.permission_name;
GO

/* K) Usuários de banco e roles atribuídas */
SELECT dp.name AS usuario, dp.type_desc, r.name AS role
  FROM sys.database_principals dp
  LEFT JOIN sys.database_role_members m ON m.member_principal_id = dp.principal_id
  LEFT JOIN sys.database_principals r ON r.principal_id = m.role_principal_id
 WHERE dp.type IN ('S','U','G')
 ORDER BY dp.name, r.name;
GO

/* L) Colunas com tamanho fixo usadas como texto livre (CHAR onde deveria ser VARCHAR/NVARCHAR) */
SELECT OBJECT_SCHEMA_NAME(c.object_id) AS esquema, OBJECT_NAME(c.object_id) AS tabela, c.name AS coluna,
       TYPE_NAME(c.user_type_id) AS tipo, c.max_length
  FROM sys.columns c
 WHERE TYPE_NAME(c.user_type_id) IN ('char','varchar')
   AND c.max_length > 3
   AND c.name NOT IN ('cpf','cns','cep','uf','uf_conselho','ddd')
 ORDER BY esquema, tabela, coluna;
GO
