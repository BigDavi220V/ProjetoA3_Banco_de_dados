/* =====================================================================
   Proposta de índices para as chaves estrangeiras sem índice líder
   ---------------------------------------------------------------------
   Gerado pela auditoria DBA de 28/11/2026 sobre o banco CadernetaDigital
   em produção local. Nada aqui foi aplicado: DDL de produto é decisão do
   dono do banco. Rode em base de teste primeiro.

   Regra: toda FK precisa de índice em que a coluna da filha seja a
   PRIMEIRA coluna da chave. Servem para (a) JOIN filha -> mãe,
   (b) verificação de DELETE/UPDATE na mãe, (c) relatórios por dimensão.
   ===================================================================== */
USE CadernetaDigital;
GO

/* atendimento.agendamento: 3 FKs sem índice líder
   (especialidade hoje só existe como INCLUDE, o que não serve para seek) */
CREATE INDEX ix_agendamento_especialidade ON atendimento.agendamento (especialidade_id);
CREATE INDEX ix_agendamento_unidade       ON atendimento.agendamento (unidade_id);
CREATE INDEX ix_agendamento_usuario       ON atendimento.agendamento (criado_por_usuario_id) WHERE criado_por_usuario_id IS NOT NULL;
GO

/* atendimento.consulta: profissional e unidade sem índice líder
   (especialidade está em posição 2 de ix_consulta_data_especialidade) */
CREATE INDEX ix_consulta_profissional ON atendimento.consulta (profissional_id, data_consulta DESC);
CREATE INDEX ix_consulta_unidade      ON atendimento.consulta (unidade_id);
CREATE INDEX ix_consulta_especialidade ON atendimento.consulta (especialidade_id);
GO

/* atendimento.vacina_aplicada: 3 FKs sem índice líder */
CREATE INDEX ix_vacapl_profissional ON atendimento.vacina_aplicada (profissional_id) WHERE profissional_id IS NOT NULL;
CREATE INDEX ix_vacapl_unidade      ON atendimento.vacina_aplicada (unidade_id);
CREATE INDEX ix_vacapl_vacina       ON atendimento.vacina_aplicada (vacina_id);
CREATE INDEX ix_vacapl_consulta     ON atendimento.vacina_aplicada (consulta_id) WHERE consulta_id IS NOT NULL;
GO

/* atendimento.consulta_sinal_alerta: sinal está em posição 2 da PK */
CREATE INDEX ix_consinal_sinal ON atendimento.consulta_sinal_alerta (sinal_alerta_id);
GO

/* cadastro.gestante: unidade de referência */
CREATE INDEX ix_gestante_unidade ON cadastro.gestante (unidade_referencia_id);
GO

/* clinico: parto, prontuario, nascimento, alta, triagem, internacao_setor, sorologia, vacina_prenatal */
CREATE INDEX ix_parto_unidade        ON clinico.parto (unidade_id);
CREATE INDEX ix_prontuario_unidade   ON clinico.prontuario (unidade_id);
CREATE INDEX ix_nascimento_assistido ON clinico.nascimento (assistido_por_id) WHERE assistido_por_id IS NOT NULL;
CREATE INDEX ix_nascimento_registrado ON clinico.nascimento (registrado_por_id) WHERE registrado_por_id IS NOT NULL;
CREATE INDEX ix_alta_registrado      ON clinico.alta_maternidade (registrado_por_id) WHERE registrado_por_id IS NOT NULL;
CREATE INDEX ix_triagem_profissional ON clinico.triagem_neonatal (profissional_id) WHERE profissional_id IS NOT NULL;
CREATE INDEX ix_intsetor_setor       ON clinico.internacao_setor (setor_id);
CREATE INDEX ix_sorologia_agravo     ON clinico.sorologia_prenatal (agravo_id);
CREATE INDEX ix_vacina_prenatal_vacina ON clinico.vacina_prenatal (vacina_id);
GO

/* seguranca.usuario: perfil */
CREATE INDEX ix_usuario_perfil ON seguranca.usuario (perfil_id);
GO

PRINT 'Proposta aplicada (confira antes o plano das consultas mais pesadas).';
GO
