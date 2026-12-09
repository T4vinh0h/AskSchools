-- ============================================================
-- MIGRAÇÃO: HISTÓRICO DE AÇÕES (AUDITORIA)
-- Registra adições, alterações, exclusões e movimentações
-- com identificação do usuário responsável
-- ============================================================

USE escola_electron_simples;

CREATE TABLE IF NOT EXISTS historico_acoes (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  uid CHAR(36) NULL UNIQUE,
  usuario VARCHAR(100) NOT NULL,
  acao VARCHAR(30) NOT NULL,
  entidade VARCHAR(30) NOT NULL,
  entidade_id INT UNSIGNED NULL,
  titulo VARCHAR(255) NOT NULL,
  detalhes VARCHAR(500) NOT NULL DEFAULT '',
  cor VARCHAR(20) NOT NULL DEFAULT 'blue',
  icone VARCHAR(40) NOT NULL DEFAULT 'fa-history',
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE = InnoDB;

GRANT SELECT, INSERT ON escola_electron_simples.historico_acoes TO 'escola_app'@'localhost';
FLUSH PRIVILEGES;
