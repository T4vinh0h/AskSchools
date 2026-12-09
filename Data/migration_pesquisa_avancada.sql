-- ============================================================
-- MIGRAÇÃO: TELA DE PESQUISA E FILTRO AVANÇADA
-- Adiciona campos necessários para os novos recursos
-- ============================================================

USE escola_electron_simples;

-- Adicionar CPF à tabela alunos
ALTER TABLE alunos 
ADD COLUMN cpf VARCHAR(14) AFTER telefone;

-- Adicionar campos à tabela matriculas
ALTER TABLE matriculas 
ADD COLUMN status ENUM('ativa', 'trancada', 'concluida', 'cancelada', 'pendente') DEFAULT 'ativa' AFTER data_matricula,
ADD COLUMN turno ENUM('manha', 'tarde', 'noite') DEFAULT 'manha' AFTER status,
ADD COLUMN modalidade ENUM('presencial', 'ead') DEFAULT 'presencial' AFTER turno,
ADD COLUMN periodo_letivo VARCHAR(7) DEFAULT '2026/1' AFTER modalidade;

-- Atualizar registros existentes com valores padrão
UPDATE alunos SET cpf = CONCAT('000.', LPAD(FLOOR(RAND() * 1000), 3, '0'), '.', LPAD(FLOOR(RAND() * 1000), 3, '0'), '-', LPAD(FLOOR(RAND() * 100), 2, '0')) WHERE cpf IS NULL OR cpf = '';
UPDATE matriculas SET status = 'ativa' WHERE status IS NULL;
UPDATE matriculas SET turno = 'manha' WHERE turno IS NULL;
UPDATE matriculas SET modalidade = 'presencial' WHERE modalidade IS NULL;
UPDATE matriculas SET periodo_letivo = '2026/1' WHERE periodo_letivo IS NULL;
