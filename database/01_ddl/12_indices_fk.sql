/* =====================================================================
   12_indices_fk.sql  —  DDL: índices de cobertura para chaves estrangeiras
   ---------------------------------------------------------------------
   Nasceu da auditoria de 28/11/2026 (docs/10-auditoria-banco-dados.md).
   De 49 FKs do modelo, 22 não tinham a coluna da filha como PRIMEIRA
   coluna de nenhuma chave de índice. Sem isso, apagar ou atualizar a
   linha mãe varre a tabela filha inteira, e todo JOIN filha -> mãe vira
   scan.

   Todo bloco é idempotente (IF NOT EXISTS), então o arquivo pode rodar
   tanto no db:setup quanto em uma base que já existe.
   ===================================================================== */
USE CadernetaDigital;
GO
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;   -- obrigatório para índices filtrados e JSON
GO

/* atendimento.agendamento: especialidade hoje só existe como INCLUDE,
   o que não serve para seek */
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_agendamento_especialidade')
    CREATE INDEX ix_agendamento_especialidade ON atendimento.agendamento (especialidade_id);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_agendamento_unidade')
    CREATE INDEX ix_agendamento_unidade ON atendimento.agendamento (unidade_id);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_agendamento_usuario')
    CREATE INDEX ix_agendamento_usuario ON atendimento.agendamento (criado_por_usuario_id)
        WHERE criado_por_usuario_id IS NOT NULL;
GO

/* atendimento.consulta: profissional e unidade sem índice líder;
   especialidade está em posição 2 de ix_consulta_data_especialidade */
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_consulta_profissional')
    CREATE INDEX ix_consulta_profissional ON atendimento.consulta (profissional_id, data_consulta DESC);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_consulta_unidade')
    CREATE INDEX ix_consulta_unidade ON atendimento.consulta (unidade_id);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_consulta_especialidade')
    CREATE INDEX ix_consulta_especialidade ON atendimento.consulta (especialidade_id);
GO

/* atendimento.vacina_aplicada */
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_vacapl_profissional')
    CREATE INDEX ix_vacapl_profissional ON atendimento.vacina_aplicada (profissional_id)
        WHERE profissional_id IS NOT NULL;
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_vacapl_unidade')
    CREATE INDEX ix_vacapl_unidade ON atendimento.vacina_aplicada (unidade_id);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_vacapl_vacina')
    CREATE INDEX ix_vacapl_vacina ON atendimento.vacina_aplicada (vacina_id);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_vacapl_consulta')
    CREATE INDEX ix_vacapl_consulta ON atendimento.vacina_aplicada (consulta_id)
        WHERE consulta_id IS NOT NULL;
GO

/* atendimento.consulta_sinal_alerta: sinal está em posição 2 da PK */
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_consinal_sinal')
    CREATE INDEX ix_consinal_sinal ON atendimento.consulta_sinal_alerta (sinal_alerta_id);
GO

/* cadastro.gestante */
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_gestante_unidade')
    CREATE INDEX ix_gestante_unidade ON cadastro.gestante (unidade_referencia_id);
GO

/* clinico */
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_parto_unidade')
    CREATE INDEX ix_parto_unidade ON clinico.parto (unidade_id);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_prontuario_unidade')
    CREATE INDEX ix_prontuario_unidade ON clinico.prontuario (unidade_id);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_nascimento_assistido')
    CREATE INDEX ix_nascimento_assistido ON clinico.nascimento (assistido_por_id)
        WHERE assistido_por_id IS NOT NULL;
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_nascimento_registrado')
    CREATE INDEX ix_nascimento_registrado ON clinico.nascimento (registrado_por_id)
        WHERE registrado_por_id IS NOT NULL;
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_alta_registrado')
    CREATE INDEX ix_alta_registrado ON clinico.alta_maternidade (registrado_por_id)
        WHERE registrado_por_id IS NOT NULL;
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_triagem_profissional')
    CREATE INDEX ix_triagem_profissional ON clinico.triagem_neonatal (profissional_id)
        WHERE profissional_id IS NOT NULL;
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_intsetor_setor')
    CREATE INDEX ix_intsetor_setor ON clinico.internacao_setor (setor_id);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_sorologia_agravo')
    CREATE INDEX ix_sorologia_agravo ON clinico.sorologia_prenatal (agravo_id);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_vacina_prenatal_vacina')
    CREATE INDEX ix_vacina_prenatal_vacina ON clinico.vacina_prenatal (vacina_id);
GO

/* seguranca.usuario */
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = 'ix_usuario_perfil')
    CREATE INDEX ix_usuario_perfil ON seguranca.usuario (perfil_id);
GO

PRINT 'Índices de chave estrangeira aplicados (22 colunas).';
GO
