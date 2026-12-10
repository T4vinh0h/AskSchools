-- Migration para Gestão de Professores
-- Execute: mysql -u escola_app -p escola_electron_simples < Data/migration_professores.sql

USE escola_electron_simples;

-- Tabela de professores
CREATE TABLE IF NOT EXISTS professores (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  telefone VARCHAR(20) NOT NULL DEFAULT '',
  cpf VARCHAR(14) DEFAULT '',
  especialidade VARCHAR(100) DEFAULT ''
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabela de vínculo professor-disciplina-periodo
CREATE TABLE IF NOT EXISTS disciplina_professor (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  disciplina_id INT UNSIGNED NOT NULL,
  professor_id INT UNSIGNED NOT NULL,
  periodo_letivo VARCHAR(7) NOT NULL,
  UNIQUE KEY uq_disciplina_professor_periodo (disciplina_id, professor_id, periodo_letivo),
  FOREIGN KEY (disciplina_id) REFERENCES disciplinas(id) ON DELETE CASCADE,
  FOREIGN KEY (professor_id) REFERENCES professores(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabela de aulas/grade horária
CREATE TABLE IF NOT EXISTS aulas (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Inserir alguns professores de exemplo
INSERT INTO professores (nome, email, telefone, cpf, especialidade) VALUES
('Prof. João Silva', 'joao.silva@escola.com', '(11) 99999-0001', '123.456.789-00', 'Matemática'),
('Prof. Maria Santos', 'maria.santos@escola.com', '(11) 99999-0002', '987.654.321-00', 'Português'),
('Prof. Pedro Oliveira', 'pedro.oliveira@escola.com', '(11) 99999-0003', '456.789.123-00', 'História'),
('Prof. Ana Costa', 'ana.costa@escola.com', '(11) 99999-0004', '789.123.456-00', 'Geografia')
ON DUPLICATE KEY UPDATE nome=VALUES(nome);

-- Vincular professores às disciplinas (assumindo que disciplinas existem)
INSERT INTO disciplina_professor (disciplina_id, professor_id, periodo_letivo)
SELECT d.id, p.id, '2026/1'
FROM disciplinas d
JOIN professores p ON d.nome LIKE CONCAT('%', p.especialidade, '%')
WHERE p.especialidade IS NOT NULL AND p.especialidade != ''
ON DUPLICATE KEY UPDATE disciplina_id=VALUES(disciplina_id);
