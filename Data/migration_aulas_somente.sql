-- Script separado para criar apenas a tabela aulas e dados de exemplo
-- Execute no MySQL: mysql -u escola_app -p escola_electron_simples < migration_aulas_somente.sql

USE escola_electron_simples;

-- Excluir tabela aulas se existir
DROP TABLE IF EXISTS aulas;

-- Criar tabela aulas
CREATE TABLE aulas (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  disciplina_id INT UNSIGNED NOT NULL,
  professor_id INT UNSIGNED NOT NULL,
  turma_identificador VARCHAR(50) NOT NULL,
  data_aula DATE NOT NULL,
  horario_inicio TIME NOT NULL,
  horario_fim TIME NOT NULL,
  sala VARCHAR(50) DEFAULT '',
  FOREIGN KEY (disciplina_id) REFERENCES disciplinas(id) ON DELETE CASCADE,
  FOREIGN KEY (professor_id) REFERENCES professores(id) ON DELETE CASCADE
) ENGINE = InnoDB;

-- Vincular professores a disciplinas
INSERT INTO disciplina_professor (disciplina_id, professor_id, periodo_letivo) VALUES
(1, 1, '2026.1'), (2, 2, '2026.1'), (3, 3, '2026.1'), (4, 4, '2026.1'),
(5, 1, '2026.1'), (6, 2, '2026.1'), (7, 3, '2026.1'), (8, 4, '2026.1')
ON DUPLICATE KEY UPDATE periodo_letivo=VALUES(periodo_letivo);

-- Inserir aulas de exemplo
INSERT INTO aulas (disciplina_id, professor_id, turma_identificador, data_aula, horario_inicio, horario_fim, sala) VALUES
(1, 1, 'Turma A', '2026-01-15', '08:00:00', '09:30:00', 'Sala 101'),
(2, 2, 'Turma A', '2026-01-15', '10:00:00', '11:30:00', 'Sala 102'),
(3, 3, 'Turma B', '2026-01-16', '08:00:00', '09:30:00', 'Sala 103'),
(4, 4, 'Turma B', '2026-01-16', '10:00:00', '11:30:00', 'Sala 104'),
(5, 1, 'Turma C', '2026-01-17', '14:00:00', '15:30:00', 'Sala 105'),
(6, 2, 'Turma C', '2026-01-17', '16:00:00', '17:30:00', 'Sala 106')
ON DUPLICATE KEY UPDATE data_aula=VALUES(data_aula);

-- Garantir permissões
GRANT SELECT, INSERT, UPDATE, DELETE ON escola_electron_simples.aulas TO 'escola_app'@'localhost';
