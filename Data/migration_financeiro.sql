-- Migration para Financeiro Básico
-- Execute: mysql -u escola_app -p escola_electron_simples < Data/migration_financeiro.sql

USE escola_electron_simples;

-- Tabela de mensalidades
CREATE TABLE IF NOT EXISTS mensalidades (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  matricula_id INT UNSIGNED NOT NULL,
  mes_referencia VARCHAR(7) NOT NULL,
  valor DECIMAL(10,2) NOT NULL,
  data_vencimento DATE NOT NULL,
  data_pagamento DATE NULL,
  status ENUM('pendente', 'pago', 'atrasado', 'cancelado') DEFAULT 'pendente',
  metodo_pagamento VARCHAR(50) NULL,
  UNIQUE KEY uq_matricula_mes (matricula_id, mes_referencia),
  FOREIGN KEY (matricula_id) REFERENCES matriculas(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Inserir algumas mensalidades de exemplo para matrículas ativas
INSERT INTO mensalidades (matricula_id, mes_referencia, valor, data_vencimento, status)
SELECT m.id, '2026-01', 500.00, '2026-01-10', 'pago'
FROM matriculas m WHERE m.status = 'ativa' LIMIT 10
ON DUPLICATE KEY UPDATE valor=VALUES(valor);

INSERT INTO mensalidades (matricula_id, mes_referencia, valor, data_vencimento, status)
SELECT m.id, '2026-02', 500.00, '2026-02-10', 'pendente'
FROM matriculas m WHERE m.status = 'ativa' LIMIT 10
ON DUPLICATE KEY UPDATE valor=VALUES(valor);
