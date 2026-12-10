-- ============================================================
-- SCRIPT COMPLETO DO SISTEMA ACADÊMICO
-- Banco de dados, tabelas, alunos, cursos e matrículas
-- ============================================================

-- 1. CRIAÇÃO DO BANCO DE DADOS
CREATE DATABASE IF NOT EXISTS escola_electron_simples
CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE escola_electron_simples;

-- 2. CRIAÇÃO DAS TABELAS
DROP TABLE IF EXISTS mensalidades;
DROP TABLE IF EXISTS disciplina_professor;
DROP TABLE IF EXISTS professores;
DROP TABLE IF EXISTS eventos_calendario;
DROP TABLE IF EXISTS frequencia;
DROP TABLE IF EXISTS notas;
DROP TABLE IF EXISTS disciplinas;
DROP TABLE IF EXISTS historico_matriculas_curso;
DROP TABLE IF EXISTS historico_acoes;
DROP TABLE IF EXISTS matriculas;
DROP TABLE IF EXISTS cursos;
DROP TABLE IF EXISTS alunos;
DROP TABLE IF EXISTS usuarios;

CREATE TABLE usuarios (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario VARCHAR(100) NOT NULL UNIQUE,
  senha CHAR(32) NOT NULL
) ENGINE = InnoDB;

CREATE TABLE alunos (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  telefone VARCHAR(20) NOT NULL DEFAULT '',
  cpf VARCHAR(14) DEFAULT ''
) ENGINE = InnoDB;

CREATE TABLE cursos (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(100) NOT NULL UNIQUE,
  carga_horaria INT UNSIGNED NOT NULL,
  descricao VARCHAR(2000) NOT NULL DEFAULT '',
  vagas INT UNSIGNED NOT NULL DEFAULT 50,
  data_inicio DATE NOT NULL DEFAULT '2026-01-15',
  data_formatura DATE NOT NULL DEFAULT '2026-12-15'
) ENGINE = InnoDB;

CREATE TABLE matriculas (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  aluno_id INT UNSIGNED NOT NULL,
  curso_id INT UNSIGNED NOT NULL,
  data_matricula DATE NOT NULL,
  status ENUM('ativa', 'trancada', 'concluida', 'cancelada', 'pendente') DEFAULT 'ativa',
  turno ENUM('manha', 'tarde', 'noite') DEFAULT 'manha',
  modalidade ENUM('presencial', 'ead') DEFAULT 'presencial',
  periodo_letivo VARCHAR(7) DEFAULT '2026/1',
  CONSTRAINT uq_matricula_aluno_curso UNIQUE (aluno_id, curso_id),
  CONSTRAINT Fk_matriculas_aluno FOREIGN KEY (aluno_id)
  REFERENCES alunos (id) ON DELETE RESTRICT,
  CONSTRAINT Fk_matriculas_curso FOREIGN KEY (curso_id)
  REFERENCES cursos (id) ON DELETE RESTRICT
) ENGINE = InnoDB;

CREATE TABLE historico_acoes (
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

-- 3. USUÁRIO ADMIN
INSERT INTO usuarios (usuario, senha)
VALUES ('admin', 'cf54e6f852321931d48c57bb9761f8db')
ON DUPLICATE KEY UPDATE id = id;



-- 4. CRIAÇÃO DO USUÁRIO DO BANCO E PERMISSÕES
CREATE USER IF NOT EXISTS 'escola_app'@'localhost'
IDENTIFIED BY 'EscolaDB#2026!';
GRANT SELECT ON escola_electron_simples.usuarios TO 'escola_app'@'localhost';
GRANT SELECT, INSERT, UPDATE, DELETE ON escola_electron_simples.alunos TO 'escola_app'@'localhost';
GRANT SELECT, INSERT, UPDATE, DELETE ON escola_electron_simples.cursos TO 'escola_app'@'localhost';
GRANT SELECT, INSERT, UPDATE, DELETE ON escola_electron_simples.matriculas TO 'escola_app'@'localhost';
GRANT SELECT, INSERT ON escola_electron_simples.historico_acoes TO 'escola_app'@'localhost';

-- 5. INSERÇÃO DE ALUNOS (192 alunos)
INSERT INTO alunos (nome, email, telefone) VALUES
('Ana Silva', 'ana.silva@email.com', '11987654321'),
('Bruno Santos', 'bruno.santos@email.com', '11987654322'),
('Carla Oliveira', 'carla.oliveira@email.com', '11987654323'),
('Daniel Costa', 'daniel.costa@email.com', '11987654324'),
('Eduardo Lima', 'eduardo.lima@email.com', '11987654325'),
('Fernanda Pereira', 'fernanda.pereira@email.com', '11987654326'),
('Gabriel Rodrigues', 'gabriel.rodrigues@email.com', '11987654327'),
('Helena Almeida', 'helena.almeida@email.com', '11987654328'),
('Igor Ferreira', 'igor.ferreira@email.com', '11987654329'),
('Juliana Carvalho', 'juliana.carvalho@email.com', '11987654330'),
('Kleber Rocha', 'kleber.rocha@email.com', '11987654331'),
('Larissa Martins', 'larissa.martins@email.com', '11987654332'),
('Marcos Gomes', 'marcos.gomes@email.com', '11987654333'),
('Natalia Barbosa', 'natalia.barbosa@email.com', '11987654334'),
('Otavio Nunes', 'otavio.nunes@email.com', '11987654335'),
('Patricia Araujo', 'patricia.araujo@email.com', '11987654336'),
('Quiteria Neves', 'quiteria.neves@email.com', '11987654337'),
('Rafael Mendes', 'rafael.mendes@email.com', '11987654338'),
('Sofia Moreira', 'sofia.moreira@email.com', '11987654339'),
('Thiago Vieira', 'thiago.vieira@email.com', '11987654340'),
('Ursula Cardoso', 'ursula.cardoso@email.com', '11987654341'),
('Vinicius Peixoto', 'vinicius.peixoto@email.com', '11987654342'),
('Wagner Ribeiro', 'wagner.ribeiro@email.com', '11987654343'),
('Xavier Souza', 'xavier.souza@email.com', '11987654344'),
('Yara Dias', 'yara.dias@email.com', '11987654345'),
('Zuleika Tavares', 'zuleika.tavares@email.com', '11987654346'),
('Adriana Fonseca', 'adriana.fonseca@email.com', '11987654347'),
('Beatriz Macedo', 'beatriz.macedo@email.com', '11987654348'),
('Carlos Eduardo', 'carlos.eduardo@email.com', '11987654349'),
('Diana Ferreira', 'diana.ferreira@email.com', '11987654350'),
('Elias Goncalves', 'elias.goncalves@email.com', '11987654351'),
('Fatima Ramos', 'fatima.ramos@email.com', '11987654352'),
('Gustavo Lopes', 'gustavo.lopes@email.com', '11987654353'),
('Helena Borges', 'helena.borges@email.com', '11987654354'),
('Ivan Monteiro', 'ivan.monteiro@email.com', '11987654355'),
('Julio Cesar', 'julio.cesar@email.com', '11987654356'),
('Kamila Santos', 'kamila.santos@email.com', '11987654357'),
('Lucas Gabriel', 'lucas.gabriel@email.com', '11987654358'),
('Mariana Clara', 'mariana.clara@email.com', '11987654359'),
('Nicolas Henrique', 'nicolas.henrique@email.com', '11987654360'),
('Olivia Maria', 'olivia.maria@email.com', '11987654361'),
('Paulo Ricardo', 'paulo.ricardo@email.com', '11987654362'),
('Quezia Samara', 'quezia.samara@email.com', '11987654363'),
('Ricardo Luis', 'ricardo.luis@email.com', '11987654364'),
('Suelen Beatriz', 'suelen.beatriz@email.com', '11987654365'),
('Tiago Miguel', 'tiago.miguel@email.com', '11987654366'),
('Valentina Sofia', 'valentina.sofia@email.com', '11987654367'),
('William Arthur', 'william.arthur@email.com', '11987654368'),
('Ximenes Pedro', 'ximenes.pedro@email.com', '11987654369'),
('Yasmin Luana', 'yasmin.luana@email.com', '11987654370'),
('Zeca Pagodinho', 'zeca.pagodinho@email.com', '11987654371'),
('Alberto Silva', 'alberto.silva@email.com', '11987654372'),
('Bianca Costa', 'bianca.costa@email.com', '11987654373'),
('Cristiano Ronaldo', 'cristiano.ronaldo@email.com', '11987654374'),
('Diego Souza', 'diego.souza@email.com', '11987654375'),
('Ester Lima', 'ester.lima@email.com', '11987654376'),
('Felipe Melo', 'felipe.melo@email.com', '11987654377'),
('Gisele Bundchen', 'gisele.bundchen@email.com', '11987654378'),
('Henrique Viana', 'henrique.viana@email.com', '11987654379'),
('Iracema Fontes', 'iracema.fontes@email.com', '11987654380'),
('Joao Pedro', 'joao.pedro@email.com', '11987654381'),
('Katarina Witt', 'katarina.witt@email.com', '11987654382'),
('Leonardo DiCaprio', 'leonardo.dicaprio@email.com', '11987654383'),
('Monica Geller', 'monica.geller@email.com', '11987654384'),
('Neymar Junior', 'neymar.junior@email.com', '11987654385'),
('Oscar Wilde', 'oscar.wilde@email.com', '11987654386'),
('Penelope Cruz', 'penelope.cruz@email.com', '11987654387'),
('Quentin Tarantino', 'quentin.tarantino@email.com', '11987654388'),
('Robert Downey', 'robert.downey@email.com', '11987654389'),
('Scarlett Johansson', 'scarlett.johansson@email.com', '11987654390'),
('Tom Cruise', 'tom.cruise@email.com', '11987654391'),
('Uma Thurman', 'uma.thurman@email.com', '11987654392'),
('Vin Diesel', 'vin.diesel@email.com', '11987654393'),
('Will Smith', 'will.smith@email.com', '11987654394'),
('Xuxa Meneghel', 'xuxa.meneghel@email.com', '11987654395'),
('Yuri Gagarin', 'yuri.gagarin@email.com', '11987654396'),
('Zinedine Zidane', 'zinedine.zidane@email.com', '11987654397'),
('Aaron Paul', 'aaron.paul@email.com', '11987654398'),
('Britney Spears', 'britney.spears@email.com', '11987654399'),
('Charlie Brown', 'charlie.brown@email.com', '11987654400'),
('Demi Moore', 'demi.moore@email.com', '11987654401'),
('Eminem Marshall', 'eminem.marshall@email.com', '11987654402'),
('Frank Sinatra', 'frank.sinatra@email.com', '11987654403'),
('George Clooney', 'george.clooney@email.com', '11987654404'),
('Halle Berry', 'halle.berry@email.com', '11987654405'),
('Idris Elba', 'idris.elba@email.com', '11987654406'),
('Jennifer Lopez', 'jennifer.lopez@email.com', '11987654407'),
('Kevin Hart', 'kevin.hart@email.com', '11987654408'),
('Lady Gaga', 'lady.gaga@email.com', '11987654409'),
('Michael Jackson', 'michael.jackson@email.com', '11987654410'),
('Natalie Portman', 'natalie.portman@email.com', '11987654411'),
('Oprah Winfrey', 'oprah.winfrey@email.com', '11987654412'),
('Prince Rogers', 'prince.rogers@email.com', '11987654413'),
('Queen Latifah', 'queen.latifah@email.com', '11987654414'),
('Robert De Niro', 'robert.deniro@email.com', '11987654415'),
('Sylvester Stallone', 'sylvester.stallone@email.com', '11987654416'),
('Taylor Swift', 'taylor.swift@email.com', '11987654417'),
('Usher Raymond', 'usher.raymond@email.com', '11987654418'),
('Vanessa Williams', 'vanessa.williams@email.com', '11987654419'),
('Whitney Houston', 'whitney.houston@email.com', '11987654420'),
('Xzibit Joiner', 'xzibit.joiner@email.com', '11987654421'),
('Yoko Ono', 'yoko.ono@email.com', '11987654422'),
('Zack Snyder', 'zack.snyder@email.com', '11987654423'),
('Alexandre Pires', 'alexandre.pires@email.com', '11987654424'),
('Bruna Marquezine', 'bruna.marquezine@email.com', '11987654425'),
('Caio Castro', 'caio.castro@email.com', '11987654426'),
('Debora Nascimento', 'debora.nascimento@email.com', '11987654427'),
('Enrique Iglesias', 'enrique.iglesias@email.com', '11987654428'),
('Fernanda Montenegro', 'fernanda.montenegro@email.com', '11987654429'),
('Gloria Groove', 'gloria.groove@email.com', '11987654430'),
('Humberto Gessinger', 'humberto.gessinger@email.com', '11987654431'),
('Ivete Sangalo', 'ivete.sangalo@email.com', '11987654432'),
('Jorge Ben', 'jorge.ben@email.com', '11987654433'),
('Karol Conka', 'karol.conka@email.com', '11987654434'),
('Luan Santana', 'luan.santana@email.com', '11987654435'),
('Marisa Monte', 'marisa.monte@email.com', '11987654436'),
('Neymar Santos', 'neymar.santos@email.com', '11987654437'),
('Oswaldo Montenegro', 'oswaldo.montenegro@email.com', '11987654438'),
('Pabllo Vittar', 'pabllo.vittar@email.com', '11987654439'),
('Raul Seixas', 'raul.seixas@email.com', '11987654440'),
('Sandra de Sa', 'sandra.desa@email.com', '11987654441'),
('Tim Maia', 'tim.maia@email.com', '11987654442'),
('Umberto Tavares', 'umberto.tavares@email.com', '11987654443'),
('Valesca Popozuda', 'valesca.popozuda@email.com', '11987654444'),
('Wesley Safadao', 'wesley.safadao@email.com', '11987654445'),
('Xuxa Meneghel', 'xuxa.meneghel2@email.com', '11987654446'),
('Yasmin Brunet', 'yasmin.brunet@email.com', '11987654447'),
('Zeze Di Camargo', 'zeze.dicamargo@email.com', '11987654448'),
('Abel Ferreira', 'abel.ferreira@email.com', '11987654449'),
('Bia Araujo', 'bia.araujo@email.com', '11987654450'),
('Carol Biazin', 'carol.biazin@email.com', '11987654451'),
('Duda Beat', 'duda.beat@email.com', '11987654452'),
('Emicida Leite', 'emicida.leite@email.com', '11987654453'),
('Flay Vianna', 'flay.vianna@email.com', '11987654454'),
('Gloria Groove', 'gloria.groove2@email.com', '11987654455'),
('Hungria HipHop', 'hungria.hiphop@email.com', '11987654456'),
('Igor Kannario', 'igor.kannario@email.com', '11987654457'),
('Joao Gomes', 'joao.gomes@email.com', '11987654458'),
('Kevinho Chris', 'kevinho.chris@email.com', '11987654459'),
('Ludmilla Bezerra', 'ludmilla.bezerra@email.com', '11987654460'),
('Mc Kevinho', 'mc.kevinho@email.com', '11987654461'),
('Nathy Azevedo', 'nathy.azevedo@email.com', '11987654462'),
('Oruam Ribeiro', 'oruam.ribeiro@email.com', '11987654463'),
('Priscila Alcantara', 'priscila.alcantara@email.com', '11987654464'),
('Quiago Nogueira', 'quiago.nogueira@email.com', '11987654465'),
('Rafael Portugal', 'rafael.portugal@email.com', '11987654466'),
('Sofia Reis', 'sofia.reis@email.com', '11987654467'),
('Tete Espindola', 'tete.espindola@email.com', '11987654468'),
('Uiara Azevedo', 'uiara.azevedo@email.com', '11987654469'),
('Veiga Filho', 'veiga.filho@email.com', '11987654470'),
('Wesley Safadao', 'wesley.safadao2@email.com', '11987654471'),
('Xande de Pilares', 'xande.pilares@email.com', '11987654472'),
('Yuri Martin', 'yuri.martin@email.com', '11987654473'),
('Zezo di Camargo', 'zezo.dicamargo@email.com', '11987654474'),
('Aline Silva', 'aline.silva@email.com', '11987654475'),
('Beto Jamaica', 'beto.jamaica@email.com', '11987654476'),
('Cacau Veloso', 'cacau.veloso@email.com', '11987654477'),
('Dedé Santos', 'dede.santos@email.com', '11987654478'),
('Edmundo Castro', 'edmundo.castro@email.com', '11987654479'),
('Fenando Pereira', 'fenando.pereira@email.com', '11987654480'),
('Gaucho Neto', 'gaucho.neto@email.com', '11987654481'),
('Helio Castroneves', 'helio.castroneves@email.com', '11987654482'),
('Irineu Meira', 'irineu.meira@email.com', '11987654483'),
('Jorge Amado', 'jorge.amado@email.com', '11987654484'),
('Kaka Belo', 'kaka.belo@email.com', '11987654485'),
('Lima Barreto', 'lima.barreto@email.com', '11987654486'),
('Mario Zagallo', 'mario.zagallo@email.com', '11987654487'),
('Nelson Piquet', 'nelson.piquet@email.com', '11987654488'),
('Oswaldo Filho', 'oswaldo.filho@email.com', '11987654489'),
('Pele Santos', 'pele.santos@email.com', '11987654490'),
('Quique Lima', 'quique.lima@email.com', '11987654491'),
('Romario Souza', 'romario.souza@email.com', '11987654492'),
('Senna Ayrton', 'senna.ayrton@email.com', '11987654493'),
('Tite Santos', 'tite.santos@email.com', '11987654494'),
('Umberto Silva', 'umberto.silva@email.com', '11987654495'),
('Vanderlei Luxemburgo', 'vanderlei.luxemburgo@email.com', '11987654496'),
('Washington Bezerra', 'washington.bezerra@email.com', '11987654497'),
('Xuxa Pagode', 'xuxa.pagode@email.com', '11987654498'),
('Yuri Alberto', 'yuri.alberto@email.com', '11987654499'),
('Ze Roberto', 'ze.roberto@email.com', '11987654500');

-- 6. INSERÇÃO DE CURSOS (13 cursos)
INSERT IGNORE INTO cursos (nome, carga_horaria, descricao, data_inicio, data_formatura) VALUES
('Desenvolvimento de Sistemas', 100, 'O Técnico em Desenvolvimento de Sistemas do Senac-RS é uma formação profissionalizante voltada para capacitar estudantes a criar, testar e manter softwares completos.', '2026-01-15', '2026-12-15'),
('Análise e Desenvolvimento de Sistemas', 1200, 'Formação para análise, projeto, desenvolvimento e manutenção de sistemas de informação.', '2026-01-15', '2026-12-15'),
('Ciência da Computação', 3200, 'Bacharelado focado em fundamentos teóricos e práticos da computação e algoritmos.', '2026-01-15', '2026-12-15'),
('Engenharia de Software', 3600, 'Formação para projetar, construir e gerenciar sistemas de software complexos.', '2026-01-15', '2026-12-15'),
('Banco de Dados', 400, 'Curso técnico em modelagem, administração e otimização de bancos de dados.', '2026-01-15', '2026-12-15'),
('Redes de Computadores', 400, 'Formação em infraestrutura, protocolos e segurança de redes de computadores.', '2026-01-15', '2026-12-15'),
('Segurança da Informação', 400, 'Curso sobre proteção de dados, criptografia e auditoria de sistemas.', '2026-01-15', '2026-12-15'),
('Inteligência Artificial', 400, 'Estudo de machine learning, redes neurais e aplicações de IA.', '2026-01-15', '2026-12-15'),
('Desenvolvimento Web', 600, 'Curso prático de front-end e back-end para aplicações web modernas.', '2026-01-15', '2026-12-15'),
('Desenvolvimento Mobile', 600, 'Criação de aplicativos para Android e iOS com frameworks modernos.', '2026-01-15', '2026-12-15'),
('DevOps', 400, 'Automação de deploy, integração contínua e infraestrutura como código.', '2026-01-15', '2026-12-15'),
('Cibersegurança', 400, 'Defesa contra ataques cibernéticos, pentest e resposta a incidentes.', '2026-01-15', '2026-12-15'),
('Análise de Dados', 600, 'Coleta, tratamento e visualização de dados para tomada de decisão.', '2026-01-15', '2026-12-15');

-- 7. INSERÇÃO DE MATRÍCULAS (explícitas)
-- Bruno (id 2) vinculado ao curso 1
INSERT IGNORE INTO matriculas (aluno_id, curso_id, data_matricula)
VALUES (2, 1, '2026-01-15');

-- Demais alunos distribuídos nos cursos 2 a 13
INSERT IGNORE INTO matriculas (aluno_id, curso_id, data_matricula) VALUES
(1, 2, '2026-01-15'), (3, 3, '2026-01-15'), (4, 4, '2026-01-15'), (5, 5, '2026-01-15'),
(6, 6, '2026-01-15'), (7, 7, '2026-01-15'), (8, 8, '2026-01-15'), (9, 9, '2026-01-15'),
(10, 10, '2026-01-15'), (11, 11, '2026-01-15'), (12, 12, '2026-01-15'), (13, 13, '2026-01-15'),
(14, 2, '2026-01-15'), (15, 3, '2026-01-15'), (16, 4, '2026-01-15'), (17, 5, '2026-01-15'),
(18, 6, '2026-01-15'), (19, 7, '2026-01-15'), (20, 8, '2026-01-15'), (21, 9, '2026-01-15'),
(22, 10, '2026-01-15'), (23, 11, '2026-01-15'), (24, 12, '2026-01-15'), (25, 13, '2026-01-15'),
(26, 2, '2026-01-15'), (27, 3, '2026-01-15'), (28, 4, '2026-01-15'), (29, 5, '2026-01-15'),
(30, 6, '2026-01-15'), (31, 7, '2026-01-15'), (32, 8, '2026-01-15'), (33, 9, '2026-01-15'),
(34, 10, '2026-01-15'), (35, 11, '2026-01-15'), (36, 12, '2026-01-15'), (37, 13, '2026-01-15'),
(38, 2, '2026-01-15'), (39, 3, '2026-01-15'), (40, 4, '2026-01-15'), (41, 5, '2026-01-15'),
(42, 6, '2026-01-15'), (43, 7, '2026-01-15'), (44, 8, '2026-01-15'), (45, 9, '2026-01-15'),
(46, 10, '2026-01-15'), (47, 11, '2026-01-15'), (48, 12, '2026-01-15'), (49, 13, '2026-01-15'),
(50, 2, '2026-01-15'), (51, 3, '2026-01-15'), (52, 4, '2026-01-15'), (53, 5, '2026-01-15'),
(54, 6, '2026-01-15'), (55, 7, '2026-01-15'), (56, 8, '2026-01-15'), (57, 9, '2026-01-15'),
(58, 10, '2026-01-15'), (59, 11, '2026-01-15'), (60, 12, '2026-01-15'), (61, 13, '2026-01-15'),
(62, 2, '2026-01-15'), (63, 3, '2026-01-15'), (64, 4, '2026-01-15'), (65, 5, '2026-01-15'),
(66, 6, '2026-01-15'), (67, 7, '2026-01-15'), (68, 8, '2026-01-15'), (69, 9, '2026-01-15'),
(70, 10, '2026-01-15'), (71, 11, '2026-01-15'), (72, 12, '2026-01-15'), (73, 13, '2026-01-15'),
(74, 2, '2026-01-15'), (75, 3, '2026-01-15'), (76, 4, '2026-01-15'), (77, 5, '2026-01-15'),
(78, 6, '2026-01-15'), (79, 7, '2026-01-15'), (80, 8, '2026-01-15'), (81, 9, '2026-01-15'),
(82, 10, '2026-01-15'), (83, 11, '2026-01-15'), (84, 12, '2026-01-15'), (85, 13, '2026-01-15'),
(86, 2, '2026-01-15'), (87, 3, '2026-01-15'), (88, 4, '2026-01-15'), (89, 5, '2026-01-15'),
(90, 6, '2026-01-15'), (91, 7, '2026-01-15'), (92, 8, '2026-01-15'), (93, 9, '2026-01-15'),
(94, 10, '2026-01-15'), (95, 11, '2026-01-15'), (96, 12, '2026-01-15'), (97, 13, '2026-01-15'),
(98, 2, '2026-01-15'), (99, 3, '2026-01-15'), (100, 4, '2026-01-15'), (101, 5, '2026-01-15'),
(102, 6, '2026-01-15'), (103, 7, '2026-01-15'), (104, 8, '2026-01-15'), (105, 9, '2026-01-15'),
(106, 10, '2026-01-15'), (107, 11, '2026-01-15'), (108, 12, '2026-01-15'), (109, 13, '2026-01-15'),
(110, 2, '2026-01-15'), (111, 3, '2026-01-15'), (112, 4, '2026-01-15'), (113, 5, '2026-01-15'),
(114, 6, '2026-01-15'), (115, 7, '2026-01-15'), (116, 8, '2026-01-15'), (117, 9, '2026-01-15'),
(118, 10, '2026-01-15'), (119, 11, '2026-01-15'), (120, 12, '2026-01-15'), (121, 13, '2026-01-15'),
(122, 2, '2026-01-15'), (123, 3, '2026-01-15'), (124, 4, '2026-01-15'), (125, 5, '2026-01-15'),
(126, 6, '2026-01-15'), (127, 7, '2026-01-15'), (128, 8, '2026-01-15'), (129, 9, '2026-01-15'),
(130, 10, '2026-01-15'), (131, 11, '2026-01-15'), (132, 12, '2026-01-15'), (133, 13, '2026-01-15'),
(134, 2, '2026-01-15'), (135, 3, '2026-01-15'), (136, 4, '2026-01-15'), (137, 5, '2026-01-15'),
(138, 6, '2026-01-15'), (139, 7, '2026-01-15'), (140, 8, '2026-01-15'), (141, 9, '2026-01-15'),
(142, 10, '2026-01-15'), (143, 11, '2026-01-15'), (144, 12, '2026-01-15'), (145, 13, '2026-01-15'),
(146, 2, '2026-01-15'), (147, 3, '2026-01-15'), (148, 4, '2026-01-15'), (149, 5, '2026-01-15'),
(150, 6, '2026-01-15'), (151, 7, '2026-01-15'), (152, 8, '2026-01-15'), (153, 9, '2026-01-15'),
(154, 10, '2026-01-15'), (155, 11, '2026-01-15'), (156, 12, '2026-01-15'), (157, 13, '2026-01-15'),
(158, 2, '2026-01-15'), (159, 3, '2026-01-15'), (160, 4, '2026-01-15'), (161, 5, '2026-01-15'),
(162, 6, '2026-01-15'), (163, 7, '2026-01-15'), (164, 8, '2026-01-15'), (165, 9, '2026-01-15'),
(166, 10, '2026-01-15'), (167, 11, '2026-01-15'), (168, 12, '2026-01-15'), (169, 13, '2026-01-15'),
(170, 2, '2026-01-15'), (171, 3, '2026-01-15'), (172, 4, '2026-01-15'), (173, 5, '2026-01-15'),
(174, 6, '2026-01-15'), (175, 7, '2026-01-15'), (176, 8, '2026-01-15'), (177, 9, '2026-01-15'),
(178, 10, '2026-01-15'), (179, 11, '2026-01-15'), (180, 12, '2026-01-15'), (181, 13, '2026-01-15'),
(182, 2, '2026-01-15'), (183, 3, '2026-01-15'), (184, 4, '2026-01-15'), (185, 5, '2026-01-15'),
(186, 6, '2026-01-15'), (187, 7, '2026-01-15'), (188, 8, '2026-01-15'), (189, 9, '2026-01-15'),
(190, 10, '2026-01-15'), (191, 11, '2026-01-15'), (192, 12, '2026-01-15');

-- 8. HISTÓRICO DE MATRÍCULAS POR CURSO (para gráficos de tendência)
CREATE TABLE IF NOT EXISTS historico_matriculas_curso (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  curso_id INT UNSIGNED NOT NULL,
  data_registro DATE NOT NULL,
  total_matriculas INT UNSIGNED NOT NULL DEFAULT 0,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_curso_data (curso_id, data_registro),
  CONSTRAINT fk_historico_curso FOREIGN KEY (curso_id)
    REFERENCES cursos (id) ON DELETE CASCADE
) ENGINE = InnoDB;

-- Conceder permissões ao usuário do banco
GRANT SELECT, INSERT, UPDATE ON escola_electron_simples.historico_matriculas_curso TO 'escola_app'@'localhost';

-- Criar índices para consultas de tendência
CREATE INDEX idx_data_registro ON historico_matriculas_curso (data_registro);
CREATE INDEX idx_curso_data ON historico_matriculas_curso (curso_id, data_registro);

-- Inserir dados históricos simulados para os últimos 30 dias
-- Isso garante que os gráficos funcionem imediatamente após a criação do banco
INSERT INTO historico_matriculas_curso (curso_id, data_registro, total_matriculas)
SELECT 
  c.id as curso_id,
  DATE_SUB(CURDATE(), INTERVAL n DAY) as data_registro,
  FLOOR(
    (SELECT COUNT(*) FROM matriculas m WHERE m.curso_id = c.id) * 
    (0.7 + (RAND() * 0.4))  -- Variação entre 70% e 110% do valor atual
  ) as total_matriculas
FROM cursos c
CROSS JOIN (
  SELECT 0 as n UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4
  UNION SELECT 5 UNION SELECT 6 UNION SELECT 7 UNION SELECT 8 UNION SELECT 9
  UNION SELECT 10 UNION SELECT 11 UNION SELECT 12 UNION SELECT 13 UNION SELECT 14
  UNION SELECT 15 UNION SELECT 16 UNION SELECT 17 UNION SELECT 18 UNION SELECT 19
  UNION SELECT 20 UNION SELECT 21 UNION SELECT 22 UNION SELECT 23 UNION SELECT 24
  UNION SELECT 25 UNION SELECT 26 UNION SELECT 27 UNION SELECT 28 UNION SELECT 29
) dias
WHERE c.id IN (SELECT DISTINCT curso_id FROM matriculas)
ON DUPLICATE KEY UPDATE total_matriculas = VALUES(total_matriculas);

-- 10. SISTEMA DE NOTAS E FREQUÊNCIA
CREATE TABLE IF NOT EXISTS disciplinas (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  curso_id INT UNSIGNED NOT NULL,
  nome VARCHAR(100) NOT NULL,
  carga_horaria INT UNSIGNED NOT NULL,
  FOREIGN KEY (curso_id) REFERENCES cursos(id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS notas (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  aluno_id INT UNSIGNED NOT NULL,
  disciplina_id INT UNSIGNED NOT NULL,
  matricula_id INT UNSIGNED NOT NULL,
  bimestre ENUM('1', '2', '3', '4') NOT NULL,
  nota DECIMAL(5,2) NOT NULL CHECK (nota >= 0 AND nota <= 10),
  UNIQUE KEY uq_aluno_disciplina_bimestre (aluno_id, disciplina_id, bimestre),
  FOREIGN KEY (aluno_id) REFERENCES alunos(id) ON DELETE CASCADE,
  FOREIGN KEY (disciplina_id) REFERENCES disciplinas(id) ON DELETE CASCADE,
  FOREIGN KEY (matricula_id) REFERENCES matriculas(id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS frequencia (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  aluno_id INT UNSIGNED NOT NULL,
  disciplina_id INT UNSIGNED NOT NULL,
  data_aula DATE NOT NULL,
  presente BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE KEY uq_aluno_disciplina_data (aluno_id, disciplina_id, data_aula),
  FOREIGN KEY (aluno_id) REFERENCES alunos(id) ON DELETE CASCADE,
  FOREIGN KEY (disciplina_id) REFERENCES disciplinas(id) ON DELETE CASCADE
) ENGINE = InnoDB;

-- Inserir disciplinas de exemplo para o curso de Administração (id=1)
INSERT INTO disciplinas (curso_id, nome, carga_horaria) VALUES
(1, 'Matemática', 80),
(1, 'Português', 80),
(1, 'História', 60),
(1, 'Geografia', 60)
ON DUPLICATE KEY UPDATE nome=VALUES(nome);

-- 12. CALENDÁRIO ACADÊMICO INTERATIVO
CREATE TABLE IF NOT EXISTS eventos_calendario (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  titulo VARCHAR(200) NOT NULL,
  descricao TEXT,
  data_inicio DATETIME NOT NULL,
  data_fim DATETIME,
  tipo ENUM('prova', 'feriado', 'inicio_periodo', 'fim_periodo', 'prazo_matricula', 'trancamento', 'outro') NOT NULL,
  curso_id INT UNSIGNED NULL,
  criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (curso_id) REFERENCES cursos(id) ON DELETE SET NULL
) ENGINE = InnoDB;

-- Inserir eventos de exemplo
INSERT INTO eventos_calendario (titulo, descricao, data_inicio, data_fim, tipo, curso_id) VALUES
('Início do Período Letivo', 'Início das aulas do primeiro semestre', '2026-02-01 08:00:00', '2026-02-01 12:00:00', 'inicio_periodo', NULL),
('Feriado Nacional', 'Carnaval', '2026-02-16 00:00:00', '2026-02-17 23:59:59', 'feriado', NULL),
('Prova de Matemática', 'Prova do 1º bimestre', '2026-03-15 08:00:00', '2026-03-15 10:00:00', 'prova', 1),
('Prazo de Matrícula', 'Último dia para matrículas no primeiro semestre', '2026-02-28 23:59:59', NULL, 'prazo_matricula', NULL),
('Fim do Período Letivo', 'Encerramento do primeiro semestre', '2026-06-30 18:00:00', '2026-06-30 20:00:00', 'fim_periodo', NULL)
ON DUPLICATE KEY UPDATE titulo=VALUES(titulo);

-- 13. GESTÃO DE PROFESSORES
CREATE TABLE IF NOT EXISTS professores (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nome VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  telefone VARCHAR(20) NOT NULL DEFAULT '',
  cpf VARCHAR(14) DEFAULT '',
  especialidade VARCHAR(100) DEFAULT ''
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS disciplina_professor (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  disciplina_id INT UNSIGNED NOT NULL,
  professor_id INT UNSIGNED NOT NULL,
  periodo_letivo VARCHAR(7) NOT NULL,
  UNIQUE KEY uq_disciplina_professor_periodo (disciplina_id, professor_id, periodo_letivo),
  FOREIGN KEY (disciplina_id) REFERENCES disciplinas(id) ON DELETE CASCADE,
  FOREIGN KEY (professor_id) REFERENCES professores(id) ON DELETE CASCADE
) ENGINE = InnoDB;

-- Inserir professores de exemplo
INSERT INTO professores (nome, email, telefone, cpf, especialidade) VALUES
('Prof. João Silva', 'joao.silva@escola.com', '(11) 99999-0001', '123.456.789-00', 'Matemática'),
('Prof. Maria Santos', 'maria.santos@escola.com', '(11) 99999-0002', '987.654.321-00', 'Português'),
('Prof. Pedro Oliveira', 'pedro.oliveira@escola.com', '(11) 99999-0003', '456.789.123-00', 'História'),
('Prof. Ana Costa', 'ana.costa@escola.com', '(11) 99999-0004', '789.123.456-00', 'Geografia')
ON DUPLICATE KEY UPDATE nome=VALUES(nome);

-- Vincular professores a disciplinas
INSERT INTO disciplina_professor (disciplina_id, professor_id, periodo_letivo) VALUES
(1, 1, '2026.1'), (2, 2, '2026.1'), (3, 3, '2026.1'), (4, 4, '2026.1'),
(5, 1, '2026.1'), (6, 2, '2026.1'), (7, 3, '2026.1'), (8, 4, '2026.1')
ON DUPLICATE KEY UPDATE periodo_letivo=VALUES(periodo_letivo);

-- 15. FINANCEIRO BÁSICO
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
) ENGINE = InnoDB;

-- Inserir mensalidades de exemplo
INSERT INTO mensalidades (matricula_id, mes_referencia, valor, data_vencimento, status)
SELECT m.id, '2026-01', 500.00, '2026-01-10', 'pago'
FROM matriculas m WHERE m.status = 'ativa' LIMIT 10
ON DUPLICATE KEY UPDATE valor=VALUES(valor);

INSERT INTO mensalidades (matricula_id, mes_referencia, valor, data_vencimento, status)
SELECT m.id, '2026-02', 500.00, '2026-02-10', 'pendente'
FROM matriculas m WHERE m.status = 'ativa' LIMIT 10
ON DUPLICATE KEY UPDATE valor=VALUES(valor);

-- 16. PERMISSÕES PARA NOVAS TABELAS
GRANT SELECT, INSERT, UPDATE, DELETE ON escola_electron_simples.disciplinas TO 'escola_app'@'localhost';
GRANT SELECT, INSERT, UPDATE, DELETE ON escola_electron_simples.notas TO 'escola_app'@'localhost';
GRANT SELECT, INSERT, UPDATE, DELETE ON escola_electron_simples.frequencia TO 'escola_app'@'localhost';
GRANT SELECT, INSERT, UPDATE, DELETE ON escola_electron_simples.eventos_calendario TO 'escola_app'@'localhost';
GRANT SELECT, INSERT, UPDATE, DELETE ON escola_electron_simples.professores TO 'escola_app'@'localhost';
GRANT SELECT, INSERT, UPDATE, DELETE ON escola_electron_simples.disciplina_professor TO 'escola_app'@'localhost';
GRANT SELECT, INSERT, UPDATE, DELETE ON escola_electron_simples.mensalidades TO 'escola_app'@'localhost';

-- 17. VERIFICAÇÃO DE DADOS
SELECT '=== TOTAIS ===' AS info;
SELECT 
    (SELECT COUNT(*) FROM alunos) AS total_alunos,
    (SELECT COUNT(*) FROM cursos) AS total_cursos,
    (SELECT COUNT(*) FROM matriculas) AS total_matriculas;

SELECT '=== MATRÍCULAS POR CURSO ===' AS info;
SELECT curso_id, COUNT(*) AS total_alunos
FROM matriculas
GROUP BY curso_id
ORDER BY curso_id;

SELECT '=== ALUNOS SEM MATRÍCULA ===' AS info;
SELECT a.id, a.nome
FROM alunos a
LEFT JOIN matriculas m ON a.id = m.aluno_id
WHERE m.id IS NULL
ORDER BY a.nome;

SELECT '=== CURSOS SEM ALUNOS ===' AS info;
SELECT c.id, c.nome
FROM cursos c
LEFT JOIN matriculas m ON c.id = m.curso_id
WHERE m.id IS NULL
ORDER BY c.nome;
