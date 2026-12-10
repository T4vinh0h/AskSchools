const path = require('node:path');
const { createHash } = require('node:crypto');
require('dotenv').config({
  path: path.join(__dirname, '../../.env'), quiet: true
});
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'escola_app',
  password: process.env.DB_PASSWORD || 'EscolaDB#2026!',
  database: process.env.DB_NAME || 'escola_electron_simples',
  charset: 'utf8mb4',
  connectionLimit: 3,
  connectTimeout: 5000
});

function erroValidacao(mensagem) {
  const erro = new Error(mensagem);
  erro.code = 'VALIDACAO';
  throw erro;
}

function texto(valor) {
  return typeof valor === 'string' ? valor.trim() : '';
}

function numero(valor) {
  return typeof valor === 'number' ? valor : Number(texto(valor));
}

function validarId(id, mensagem = 'Identificador inválido.') {
  if (!Number.isInteger(id) || id < 1 || id > 4294967295) {
    erroValidacao(mensagem);
  }
  return id;
}

function falhar(texto) {
  erroValidacao(texto);
}

function validarAluno(dados) {
  const nome = texto(dados?.nome);
  const email = texto(dados?.email);
  const telefone = texto(dados?.telefone);
  if (!nome || nome.length > 100) erroValidacao('Nome inválido.');
  if (email.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    erroValidacao('E-mail inválido.');
  }
  if (!telefone || telefone.length > 20) erroValidacao('Telefone inválido.');
  return { nome, email, telefone };
}

async function autenticar(dados) {
  const usuario = texto(dados?.usuario);
  const senha = texto(dados?.senha);
  if (!usuario || usuario.length > 100 ||
    !senha || senha.length > 128) {
    erroValidacao('Informe usuário e senha válidos.');
  }

  const senhaMd5 = createHash('md5')
    .update(senha, 'utf8')
    .digest('hex');
  const [linhas] = await pool.execute(
    'SELECT id, usuario FROM usuarios ' + 'WHERE usuario = ? AND senha = ? LIMIT 1',
    [usuario, senhaMd5]
  );
  if (!linhas.length) {
    erroValidacao('Usuário ou senha inválidos.');
  }
  return linhas[0];
}

// ===== CÓDIGO ATUAL (COMENTADO - ATIVIDADE 4) =====
// async function listar() {
//   const [linhas] = await pool.execute(
//     'SELECT id, nome, email, telefone FROM alunos ORDER BY id DESC'
//   );
//   return linhas;
// }

// async function criar(dados) {
//   const { nome, email, telefone } = validarAluno(dados);
//   const [resultado] = await pool.execute(
//     'INSERT INTO alunos (nome, email, telefone) VALUES (?, ?, ?)',
//     [nome, email, telefone]
//   );
//   return { id: resultado.insertId };
// }

// async function atualizar(dados) {
//   validarId(dados?.id);
//   const { nome, email, telefone } = validarAluno(dados);
//   const [r] = await pool.execute(
//     'UPDATE alunos SET nome = ?, email = ?, telefone = ? WHERE id = ?',
//     [nome, email, telefone, dados.id]
//   );
//   if (!r.affectedRows) erroValidacao('Aluno não encontrado.');
// }

// async function excluir(id) {
//   validarId(id);
//   const [r] = await pool.execute(
//     'DELETE FROM alunos WHERE id = ?', [id]
//   );
//   if (!r.affectedRows) erroValidacao('Aluno não encontrado.');
//   return { id };
// }
// ===== FIM DO CÓDIGO ATUAL =====

// ===== CÓDIGO DA AULA 5 - INÍCIO =====
const alunos = {
  async listar() {
    const [linhas] = await pool.execute(
      'SELECT id, nome, email, telefone FROM alunos ORDER BY id DESC'
    );
    return linhas;
  },
  async obterPorId(id) {
    const idValido = validarId(numero(id));
    const [linhas] = await pool.execute(
      'SELECT id, nome, email, telefone FROM alunos WHERE id = ? LIMIT 1',
      [idValido]
    );
    return linhas[0] || null;
  },
  async criar(dados) {
    const { nome, email, telefone } = validarAluno(dados);
    const [resultado] = await pool.execute(
      'INSERT INTO alunos (nome, email, telefone) VALUES (?, ?, ?)',
      [nome, email, telefone]
    );
    return { id: resultado.insertId };
  }
};
// ===== CÓDIGO DA AULA 5 - FIM =====

// ===== CÓDIGO DA AULA 7/8 - INÍCIO =====
const cursos = {
  async listar() {
    const [linhas] = await pool.execute(
      'SELECT id, nome, carga_horaria, descricao FROM cursos ORDER BY id DESC'
    );
    return linhas;
  },
  async obterPorId(id) {
    const est = await obterEstruturaTabela();
    const idValido = validarId(numero(id));
    const sql = est.temVagas
      ? 'SELECT id, nome, carga_horaria, descricao, vagas FROM cursos WHERE id = ? LIMIT 1'
      : 'SELECT id, nome, carga_horaria, descricao FROM cursos WHERE id = ? LIMIT 1';
    const [linhas] = await pool.execute(sql, [idValido]);
    return linhas[0] || null;
  },
  async criar(dados) {
    const [resultado] = await pool.execute(
      'INSERT INTO cursos (nome, carga_horaria, descricao) VALUES (?, ?, ?)',
      validarCurso(dados)
    );
    return { id: resultado.insertId };
  },
  async atualizar(dados) {
    const id = validarId(dados?.id);
    const [resultado] = await pool.execute(
      'UPDATE cursos SET nome = ?, carga_horaria = ?, descricao = ? WHERE id = ?',
      [...validarCurso(dados), id]
    );
    return confirmarRegistro(resultado, id, 'Curso não encontrado. Atualize a lista.');
  },
  async excluir(id) {
    const [resultado] = await pool.execute('DELETE FROM cursos WHERE id = ?', [validarId(id)]);
    return confirmarRegistro(resultado, id, 'Curso não encontrado. Atualize a lista.');
  },

  async listarComTurmas() {
    const [cursosRows] = await pool.execute(
      'SELECT id, nome, carga_horaria, descricao, vagas, data_inicio, data_formatura FROM cursos ORDER BY nome'
    );

    for (const curso of cursosRows) {
      const [matriculasRows] = await pool.execute(`
        SELECT
          m.id,
          m.aluno_id,
          m.curso_id,
          m.turno,
          m.periodo_letivo,
          a.nome,
          a.email
        FROM matriculas m
        JOIN alunos a ON m.aluno_id = a.id
        WHERE m.curso_id = ? AND m.status = 'ativa'
        ORDER BY a.nome
      `, [curso.id]);

      curso.turmas = matriculasRows;
    }

    return cursosRows;
  },

  async obterTurmaDetalhes(cursoId, turno, periodo) {
    const [cursoRows] = await pool.execute(
      'SELECT id, nome, carga_horaria, descricao, vagas, data_inicio, data_formatura FROM cursos WHERE id = ?',
      [validarId(cursoId)]
    );

    if (!cursoRows.length) {
      return null;
    }

    const curso = cursoRows[0];

    const [alunosRows] = await pool.execute(`
      SELECT
        a.id,
        a.nome,
        a.email,
        m.data_matricula
      FROM matriculas m
      JOIN alunos a ON m.aluno_id = a.id
      WHERE m.curso_id = ? AND m.turno = ? AND m.periodo_letivo = ? AND m.status = 'ativa'
      ORDER BY a.nome
    `, [cursoId, turno, periodo]);

    return {
      curso,
      turma: { turno, periodo },
      alunos: alunosRows
    };
  }
};

const matriculas = {
  async opcoes() {
    const [[alunos], [cursos]] = await Promise.all([
      pool.execute('SELECT id, nome FROM alunos ORDER BY nome, id'),
      pool.execute('SELECT id, nome FROM cursos ORDER BY nome, id')
    ]);
    return { alunos, cursos };
  },
  async listar() {
    const [linhas] = await pool.execute(`
      SELECT m.id, m.aluno_id, m.curso_id,
             a.nome AS aluno_nome, a.email AS aluno_email, a.telefone AS aluno_telefone,
             c.nome AS curso_nome,
             DATE_FORMAT(m.data_matricula, '%Y-%m-%d') AS data_matricula,
             DATE_FORMAT(m.data_matricula, '%d/%m/%Y') AS data_formatada
      FROM matriculas AS m
      INNER JOIN alunos AS a ON a.id = m.aluno_id
      INNER JOIN cursos AS c ON c.id = m.curso_id
      ORDER BY m.id DESC
    `);
    return linhas;
  },
  async obterPorId(id) {
    const idValido = validarId(numero(id));
    const [linhas] = await pool.execute(`
      SELECT m.id, m.aluno_id, m.curso_id,
             a.nome AS aluno_nome, c.nome AS curso_nome,
             DATE_FORMAT(m.data_matricula, '%Y-%m-%d') AS data_matricula,
             DATE_FORMAT(m.data_matricula, '%d/%m/%Y') AS data_formatada
      FROM matriculas AS m
      INNER JOIN alunos AS a ON a.id = m.aluno_id
      INNER JOIN cursos AS c ON c.id = m.curso_id
      WHERE m.id = ?
      LIMIT 1
    `, [idValido]);
    return linhas[0] || null;
  },
  async criar(dados) {
    const [resultado] = await pool.execute(
      'INSERT INTO matriculas (aluno_id, curso_id, data_matricula) VALUES (?, ?, ?)',
      validarMatricula(dados)
    );
    return { id: resultado.insertId };
  },
  async atualizar(dados) {
    const id = validarId(dados?.id);
    const [resultado] = await pool.execute(
      'UPDATE matriculas SET aluno_id = ?, curso_id = ?, data_matricula = ? WHERE id = ?',
      [...validarMatricula(dados), id]
    );
    return confirmarRegistro(resultado, id, 'Matrícula não encontrada. Atualize a lista.');
  },
  async excluir(id) {
    const [resultado] = await pool.execute('DELETE FROM matriculas WHERE id = ?', [validarId(id)]);
    return confirmarRegistro(resultado, id, 'Matrícula não encontrada. Atualize a lista.');
  }
};

async function listarAlunosParaSelect() {
  const [linhas] = await pool.execute(
    'SELECT id, nome FROM alunos ORDER BY nome ASC'
  );
  return linhas;
}

async function listarCursosParaSelect() {
  const [linhas] = await pool.execute(
    'SELECT id, nome FROM cursos ORDER BY nome ASC'
  );
  return linhas;
}
// ===== CÓDIGO DA AULA 7/8 - FIM =====

// ===== CÓDIGO DA AULA 6 - INÍCIO =====
function validarCurso(dados) {
  const nome = texto(dados?.nome);
  const cargaHoraria = numero(dados?.carga_horaria);
  const descricao = texto(dados?.descricao);
  if (!nome || nome.length > 100) {
    erroValidacao('Informe um nome de curso de até 100 caracteres.');
  }
  if (!Number.isInteger(cargaHoraria) || cargaHoraria < 1 || cargaHoraria > 10000) {
    erroValidacao('Informe uma carga horária inteira entre 1 e 10.000 horas.');
  }
  if (descricao.length > 200) {
    erroValidacao('Use até 200 caracteres na descrição.');
  }
  return [nome, cargaHoraria, descricao];
}

function validarMatricula(dados) {
  const alunoId = validarId(numero(dados?.aluno_id), 'Selecione um aluno.');
  const cursoId = validarId(numero(dados?.curso_id), 'Selecione um curso.');
  const dataMatricula = texto(dados?.data_matricula);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dataMatricula) || dataMatricula < '1000-01-01') {
    erroValidacao('Informe uma data válida.');
  }
  const data = new Date(dataMatricula + 'T00:00:00Z');
  if (Number.isNaN(data.getTime()) || data.toISOString().slice(0, 10) !== dataMatricula) {
    erroValidacao('Informe uma data válida.');
  }
  return [alunoId, cursoId, dataMatricula];
}

function confirmarRegistro(resultado, id, mensagem) {
  if (!resultado.affectedRows) {
    erroValidacao(mensagem);
  }
  return { id };
}

alunos.atualizar = async function(dados) {
  const id = validarId(dados?.id);
  const { nome, email, telefone } = validarAluno(dados);
  const [resultado] = await pool.execute(
    'UPDATE alunos SET nome = ?, email = ?, telefone = ? WHERE id = ?',
    [nome, email, telefone, id]
  );
  return confirmarRegistro(resultado, id, 'Aluno não encontrado. Atualize a lista.');
};

alunos.excluir = async function(id) {
  const [resultado] = await pool.execute('DELETE FROM alunos WHERE id = ?', [validarId(id)]);
  return confirmarRegistro(resultado, id, 'Aluno não encontrado. Atualize a lista.');
};
// ===== CÓDIGO DA AULA 6 - FIM =====

function fechar() { return pool.end(); }

let estruturaCache = null;

async function obterEstruturaTabela() {
  if (estruturaCache) return estruturaCache;
  try {
    const [colunas] = await pool.execute(`
      SELECT TABLE_NAME, COLUMN_NAME
      FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME IN ('alunos', 'cursos', 'matriculas', 'historico_acoes')
    `);
    const tem = (tabela, coluna) =>
      colunas.some(c => c.TABLE_NAME === tabela && c.COLUMN_NAME === coluna);
    estruturaCache = {
      temCpf: tem('alunos', 'cpf'),
      temVagas: tem('cursos', 'vagas'),
      temStatus: tem('matriculas', 'status'),
      temTurno: tem('matriculas', 'turno'),
      temModalidade: tem('matriculas', 'modalidade'),
      temPeriodo: tem('matriculas', 'periodo_letivo'),
      temHistorico: tem('historico_acoes', 'id'),
      temHistoricoUid: tem('historico_acoes', 'uid')
    };
  } catch {
    estruturaCache = {
      temCpf: false,
      temVagas: false,
      temStatus: false,
      temTurno: false,
      temModalidade: false,
      temPeriodo: false,
      temHistorico: false,
      temHistoricoUid: false
    };
  }
  return estruturaCache;
}

let tentouCriarHistorico = false;

async function garantirTabelaHistorico() {
  let est = await obterEstruturaTabela();
  if (est.temHistorico || tentouCriarHistorico) return est;
  tentouCriarHistorico = true;
  try {
    await pool.execute(`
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
      ) ENGINE = InnoDB
    `);
    estruturaCache = null;
    est = await obterEstruturaTabela();
  } catch {
    // Usuário do banco pode não ter permissão CREATE; fallback JSON garante persistência.
  }
  return est;
}

// ===== QUERIES DE DASHBOARD =====
const dashboard = {
  async totais() {
    const [[alunos], [cursos], [matriculas]] = await Promise.all([
      pool.execute('SELECT COUNT(*) as total FROM alunos'),
      pool.execute('SELECT COUNT(*) as total FROM cursos'),
      pool.execute('SELECT COUNT(*) as total FROM matriculas')
    ]);
    return {
      alunos: alunos[0].total,
      cursos: cursos[0].total,
      matriculas: matriculas[0].total
    };
  },
  async totaisAvancados() {
    const est = await obterEstruturaTabela();
    const queryAtivas = est.temStatus
      ? "SELECT COUNT(*) as total FROM matriculas WHERE status = 'ativa'"
      : 'SELECT COUNT(*) as total FROM matriculas';
    const queryPendentes = est.temStatus
      ? "SELECT COUNT(*) as total FROM matriculas WHERE status = 'pendente'"
      : 'SELECT COUNT(*) as total FROM alunos a LEFT JOIN matriculas m ON a.id = m.aluno_id WHERE m.id IS NULL';
    const queryVagas = est.temVagas
      ? 'SELECT GREATEST(CAST(c.vagas AS SIGNED) - COUNT(m.id), 0) as vagas FROM cursos c LEFT JOIN matriculas m ON c.id = m.curso_id GROUP BY c.id, c.vagas'
      : 'SELECT GREATEST(50 - COUNT(m.id), 0) as vagas FROM cursos c LEFT JOIN matriculas m ON c.id = m.curso_id GROUP BY c.id';

    const [[ativas], [pendentes], [novasMes], [vagas]] = await Promise.all([
      pool.execute(queryAtivas),
      pool.execute(queryPendentes),
      pool.execute(`SELECT COUNT(*) as total FROM matriculas
                    WHERE YEAR(data_matricula) = YEAR(CURDATE())
                    AND MONTH(data_matricula) = MONTH(CURDATE())`),
      pool.execute(queryVagas)
    ]);
    const totalVagas = vagas.reduce((sum, row) => sum + Number(row.vagas || 0), 0);
    return {
      matriculas_ativas: ativas[0].total,
      pendencias: pendentes[0].total,
      novas_matriculas: novasMes[0].total,
      vagas_disponiveis: totalVagas
    };
  },
  async matriculasPorCurso(filtros = {}) {
    let query = `
      SELECT c.id, c.nome as curso_nome, COUNT(m.id) as total_matriculas
      FROM cursos c
      LEFT JOIN matriculas m ON c.id = m.curso_id
    `;
    const conditions = [];
    const params = [];

    if (filtros.curso_id) {
      conditions.push('c.id = ?');
      params.push(filtros.curso_id);
    }

    if (filtros.status) {
      conditions.push('(m.status = ? OR m.status IS NULL)');
      params.push(filtros.status);
    }

    if (filtros.turno) {
      conditions.push('(m.turno = ? OR m.turno IS NULL)');
      params.push(filtros.turno);
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    query += `
      GROUP BY c.id, c.nome
      ORDER BY total_matriculas DESC
    `;

    const [linhas] = await pool.execute(query, params);
    return linhas;
  },
  async alunosSemMatricula() {
    const [linhas] = await pool.execute(`
      SELECT a.id, a.nome
      FROM alunos a
      LEFT JOIN matriculas m ON a.id = m.aluno_id
      WHERE m.id IS NULL
      ORDER BY a.nome
    `);
    return linhas;
  },
  async cursosSemAlunos() {
    const [linhas] = await pool.execute(`
      SELECT c.id, c.nome
      FROM cursos c
      LEFT JOIN matriculas m ON c.id = m.curso_id
      WHERE m.id IS NULL
      ORDER BY c.nome
    `);
    return linhas;
  },
  async buscarMatriculas(paramsOrNome = {}, cursoIdArg = null) {
    const est = await obterEstruturaTabela();
    const params = paramsOrNome && typeof paramsOrNome === 'object'
      ? paramsOrNome
      : { busca: paramsOrNome || '', cursoId: cursoIdArg };

    const termoBusca = texto(params.busca ?? params.nome ?? '');
    const cursoId = params.cursoId || null;
    const status = params.status || null;
    const turno = params.turno || null;
    const modalidade = params.modalidade || null;
    const periodoLetivo = params.periodoLetivo || null;

    let query = `
      SELECT m.id, a.id as aluno_id, a.nome as aluno_nome, a.email as aluno_email, a.telefone as aluno_telefone,
             ${est.temCpf ? 'a.cpf' : "''"} as aluno_cpf,
             c.nome as curso_nome, c.id as curso_id,
             DATE_FORMAT(m.data_matricula, '%d/%m/%Y') as data_formatada,
             ${est.temStatus ? 'm.status' : "'ativa'"} as status,
             ${est.temTurno ? 'm.turno' : "'manha'"} as turno,
             ${est.temModalidade ? 'm.modalidade' : "'presencial'"} as modalidade,
             ${est.temPeriodo ? 'm.periodo_letivo' : "'2026/1'"} as periodo_letivo
      FROM matriculas m
      INNER JOIN alunos a ON m.aluno_id = a.id
      INNER JOIN cursos c ON m.curso_id = c.id
    `;
    const queryParams = [];
    const conditions = [];

    if (termoBusca) {
      const buscaParam = `%${termoBusca}%`;
      if (est.temCpf) {
        conditions.push('(a.nome LIKE ? OR a.cpf LIKE ? OR a.email LIKE ? OR CAST(m.id AS CHAR) LIKE ?)');
        queryParams.push(buscaParam, buscaParam, buscaParam, buscaParam);
      } else {
        conditions.push('(a.nome LIKE ? OR a.email LIKE ? OR CAST(m.id AS CHAR) LIKE ?)');
        queryParams.push(buscaParam, buscaParam, buscaParam);
      }
    }
    if (cursoId) {
      conditions.push('c.id = ?');
      queryParams.push(cursoId);
    }
    if (status && est.temStatus) {
      conditions.push('m.status = ?');
      queryParams.push(status);
    }
    if (turno && est.temTurno) {
      conditions.push('m.turno = ?');
      queryParams.push(turno);
    }
    if (modalidade && est.temModalidade) {
      conditions.push('m.modalidade = ?');
      queryParams.push(modalidade);
    }
    if (periodoLetivo && est.temPeriodo) {
      conditions.push('m.periodo_letivo = ?');
      queryParams.push(periodoLetivo);
    }

    if (conditions.length) {
      query += ' WHERE ' + conditions.join(' AND ');
    }
    query += ' ORDER BY a.nome';
    const [linhas] = await pool.execute(query, queryParams);
    return linhas;
  },
  async ocupacaoPorCurso() {
    const est = await obterEstruturaTabela();
    const [linhas] = await pool.execute(
      est.temVagas
        ? `
          SELECT c.id, c.nome, COUNT(m.id) as ocupadas, c.vagas as vagas_oferecidas
          FROM cursos c
          LEFT JOIN matriculas m ON c.id = m.curso_id
          GROUP BY c.id, c.nome, c.vagas
          ORDER BY ocupadas DESC
        `
        : `
          SELECT c.id, c.nome, COUNT(m.id) as ocupadas, 50 as vagas_oferecidas
          FROM cursos c
          LEFT JOIN matriculas m ON c.id = m.curso_id
          GROUP BY c.id, c.nome
          ORDER BY ocupadas DESC
        `
    );
    return linhas;
  },
  async atualizarVagas(cursoId, novasVagas) {
    const est = await obterEstruturaTabela();
    if (!est.temVagas) {
      erroValidacao('Coluna "vagas" ausente na tabela cursos. Execute o Data/banco_completo.sql atualizado.');
    }
    const id = validarId(numero(cursoId));
    const vagas = numero(novasVagas);
    if (!Number.isInteger(vagas) || vagas < 0 || vagas > 200) {
      erroValidacao('Número de vagas deve ser entre 0 e 200.');
    }
    const [resultado] = await pool.execute(
      'UPDATE cursos SET vagas = ? WHERE id = ?',
      [vagas, id]
    );
    if (!resultado.affectedRows) {
      erroValidacao('Curso não encontrado.');
    }
    return { id, vagas };
  },
  async alterarCursoMatricula(matriculaId, novoCursoId) {
    const id = validarId(numero(matriculaId));
    const cursoId = validarId(numero(novoCursoId));
    const [resultado] = await pool.execute(
      'UPDATE matriculas SET curso_id = ? WHERE id = ?',
      [cursoId, id]
    );
    if (!resultado.affectedRows) {
      erroValidacao('Matrícula não encontrada.');
    }
    return { id, novo_curso_id: cursoId };
  },
  async listarCursos() {
    const [linhas] = await pool.execute(
      'SELECT id, nome FROM cursos ORDER BY nome ASC'
    );
    return linhas;
  },
  async opcoes() {
    const [alunos, cursos] = await Promise.all([
      listarAlunosParaSelect(),
      listarCursosParaSelect()
    ]);
    return { alunos, cursos };
  }
};

// ===== CÓDIGO ATUAL (COMENTADO - ATIVIDADE 4) =====
// Funções para cursos
// function validarCurso(dados) {
//   const nome = texto(dados?.nome);
//   const carga_horaria = numero(dados?.carga_horaria);
//   const descricao = texto(dados?.descricao);
//   if (!nome || nome.length > 100) erroValidacao('Nome inválido.');
//   if (!carga_horaria || carga_horaria <= 0 || carga_horaria > 4294967295) erroValidacao('Carga horária inválida.');
//   if (descricao.length > 2000) erroValidacao('Descrição muito longa (máximo 2000 caracteres).');
//   return { nome, carga_horaria, descricao };
// }

// async function listarCursos() {
//   const [linhas] = await pool.execute(
//     'SELECT id, nome, carga_horaria, descricao FROM cursos ORDER BY id DESC'
//   );
//   return linhas;
// }

// async function criarCurso(dados) {
//   const { nome, carga_horaria, descricao } = validarCurso(dados);
//   const [resultado] = await pool.execute(
//     'INSERT INTO cursos (nome, carga_horaria, descricao) VALUES (?, ?, ?)',
//     [nome, carga_horaria, descricao]
//   );
//   return { id: resultado.insertId };
// }

// async function atualizarCurso(dados) {
//   validarId(dados?.id);
//   const { nome, carga_horaria, descricao } = validarCurso(dados);
//   const [r] = await pool.execute(
//     'UPDATE cursos SET nome = ?, carga_horaria = ?, descricao = ? WHERE id = ?',
//     [nome, carga_horaria, descricao, dados.id]
//   );
//   if (!r.affectedRows) erroValidacao('Curso não encontrado.');
// }

// async function excluirCurso(id) {
//   validarId(id);
//   const [r] = await pool.execute(
//     'DELETE FROM cursos WHERE id = ?', [id]
//   );
//   if (!r.affectedRows) erroValidacao('Curso não encontrado.');
//   return { id };
// }

// function validarMatricula(dados) {
//   const aluno_id = numero(dados?.aluno_id);
//   const curso_id = numero(dados?.curso_id);
//   const data_matricula = texto(dados?.data_matricula);
//   if (!aluno_id || aluno_id <= 0) erroValidacao('Aluno inválido.');
//   if (!curso_id || curso_id <= 0) erroValidacao('Curso inválido.');
//   if (!data_matricula) erroValidacao('Data da matrícula inválida.');
//   return { aluno_id, curso_id, data_matricula };
// }

// async function listarMatriculas() {
//   const [linhas] = await pool.execute(
//     `SELECT m.id, m.aluno_id, a.nome as aluno_nome, m.curso_id, c.nome as curso_nome, m.data_matricula
//      FROM matriculas m
//      JOIN alunos a ON m.aluno_id = a.id
//      JOIN cursos c ON m.curso_id = c.id
//      ORDER BY m.id DESC`
//   );
//   return linhas;
// }

// async function criarMatricula(dados) {
//   const { aluno_id, curso_id, data_matricula } = validarMatricula(dados);
//   const [resultado] = await pool.execute(
//     'INSERT INTO matriculas (aluno_id, curso_id, data_matricula) VALUES (?, ?, ?)',
//     [aluno_id, curso_id, data_matricula]
//   );
//   return { id: resultado.insertId };
// }

// async function excluirMatricula(id) {
//   validarId(id);
//   const [r] = await pool.execute(
//     'DELETE FROM matriculas WHERE id = ?', [id]
//   );
//   if (!r.affectedRows) erroValidacao('Matrícula não encontrada.');
//   return { id };
// }

// async function listarAlunosParaSelect() {
//   const [linhas] = await pool.execute(
//     'SELECT id, nome FROM alunos ORDER BY nome ASC'
//   );
//   return linhas;
// }

// async function listarCursosParaSelect() {
//   const [linhas] = await pool.execute(
//     'SELECT id, nome FROM cursos ORDER BY nome ASC'
//   );
//   return linhas;
// }

// module.exports = {
//   listar, criar, atualizar, excluir, autenticar, fechar,
//   listarCursos, criarCurso, atualizarCurso, excluirCurso,
//   listarMatriculas, criarMatricula, excluirMatricula,
//   listarAlunosParaSelect, listarCursosParaSelect
// };

function formatarDataMysql(iso) {
  const data = iso ? new Date(iso) : new Date();
  if (Number.isNaN(data.getTime())) return null;
  const pad = n => String(n).padStart(2, '0');
  return `${data.getFullYear()}-${pad(data.getMonth() + 1)}-${pad(data.getDate())} ${pad(data.getHours())}:${pad(data.getMinutes())}:${pad(data.getSeconds())}`;
}

const historico = {
  async registrar(registro) {
    const est = await garantirTabelaHistorico();
    if (!est.temHistorico) return null;
    const entidadeId = Number.isInteger(registro.entidadeId) && registro.entidadeId > 0
      ? registro.entidadeId
      : null;
    const criadoMysql = formatarDataMysql(registro.criadoEm);
    if (est.temHistoricoUid && registro.uid) {
      const [resultado] = await pool.execute(
        `INSERT IGNORE INTO historico_acoes
           (uid, usuario, acao, entidade, entidade_id, titulo, detalhes, cor, icone${criadoMysql ? ', criado_em' : ''})
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?${criadoMysql ? ', ?' : ''})`,
        [
          texto(registro.uid).slice(0, 36),
          texto(registro.usuario).slice(0, 100) || 'sistema',
          texto(registro.acao).slice(0, 30) || 'acao',
          texto(registro.entidade).slice(0, 30) || 'sistema',
          entidadeId,
          texto(registro.titulo).slice(0, 255),
          texto(registro.detalhes).slice(0, 500),
          texto(registro.cor).slice(0, 20) || 'blue',
          texto(registro.icone).slice(0, 40) || 'fa-history',
          ...(criadoMysql ? [criadoMysql] : [])
        ]
      );
      return { id: resultado.insertId || 0 };
    }
    const [resultado] = await pool.execute(
      `INSERT INTO historico_acoes
         (usuario, acao, entidade, entidade_id, titulo, detalhes, cor, icone${criadoMysql ? ', criado_em' : ''})
       VALUES (?, ?, ?, ?, ?, ?, ?, ?${criadoMysql ? ', ?' : ''})`,
      [
        texto(registro.usuario).slice(0, 100) || 'sistema',
        texto(registro.acao).slice(0, 30) || 'acao',
        texto(registro.entidade).slice(0, 30) || 'sistema',
        entidadeId,
        texto(registro.titulo).slice(0, 255),
        texto(registro.detalhes).slice(0, 500),
        texto(registro.cor).slice(0, 20) || 'blue',
        texto(registro.icone).slice(0, 40) || 'fa-history',
        ...(criadoMysql ? [criadoMysql] : [])
      ]
    );
    return { id: resultado.insertId };
  },
  async listar(limite = 50) {
    const est = await garantirTabelaHistorico();
    if (!est.temHistorico) return null;
    const lim = Math.min(Math.max(parseInt(limite, 10) || 50, 1), 200);
    const colunaUid = est.temHistoricoUid ? 'uid, ' : '';
    const [linhas] = await pool.execute(`
      SELECT id, ${colunaUid}usuario, acao, entidade, entidade_id, titulo, detalhes, cor, icone,
             DATE_FORMAT(criado_em, '%Y-%m-%dT%H:%i:%s') AS criado_em
      FROM historico_acoes
      ORDER BY criado_em DESC, id DESC
      LIMIT ${lim}
    `);
    return linhas;
  }
};

// ===== HISTÓRICO DE MATRÍCULAS POR CURSO =====
const historicoMatriculas = {
  async registrarSnapshot() {
    try {
      const est = await obterEstruturaTabela();
      // Verificar se a tabela de histórico existe
      const [tabelas] = await pool.execute(`
        SELECT TABLE_NAME
        FROM INFORMATION_SCHEMA.TABLES
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'historico_matriculas_curso'
      `);
      if (!tabelas.length) return null;

      const hoje = new Date().toISOString().slice(0, 10);
      const [cursos] = await pool.execute('SELECT id FROM cursos');

      for (const curso of cursos) {
        const [contagem] = await pool.execute(
          'SELECT COUNT(*) as total FROM matriculas WHERE curso_id = ?',
          [curso.id]
        );
        await pool.execute(
          `INSERT INTO historico_matriculas_curso (curso_id, data_registro, total_matriculas)
           VALUES (?, ?, ?)
           ON DUPLICATE KEY UPDATE total_matriculas = VALUES(total_matriculas)`,
          [curso.id, hoje, contagem[0].total]
        );
      }
      return { ok: true };
    } catch (erro) {
      console.error('Erro ao registrar snapshot:', erro);
      return null;
    }
  },
  async tendenciaPorCurso(dias = 7) {
    try {
      const est = await obterEstruturaTabela();
      const [tabelas] = await pool.execute(`
        SELECT TABLE_NAME
        FROM INFORMATION_SCHEMA.TABLES
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'historico_matriculas_curso'
      `);
      if (!tabelas.length) return [];

      const diasNum = Math.min(Math.max(parseInt(dias, 10) || 7, 3), 90);
      const [linhas] = await pool.execute(`
        SELECT
          hmc.curso_id,
          c.nome as curso_nome,
          hmc.data_registro,
          hmc.total_matriculas
        FROM historico_matriculas_curso hmc
        INNER JOIN cursos c ON c.id = hmc.curso_id
        WHERE hmc.data_registro >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
        ORDER BY hmc.curso_id, hmc.data_registro ASC
      `, [diasNum]);

      // Agrupar por curso
      const porCurso = {};
      for (const linha of linhas) {
        if (!porCurso[linha.curso_id]) {
          porCurso[linha.curso_id] = {
            curso_id: linha.curso_id,
            curso_nome: linha.curso_nome,
            dados: []
          };
        }
        porCurso[linha.curso_id].dados.push({
          data: linha.data_registro,
          total: linha.total_matriculas
        });
      }

      return Object.values(porCurso);
    } catch (erro) {
      console.error('Erro ao buscar tendência:', erro);
      return [];
    }
  }
};

// Disciplinas
const disciplinas = {
  async listar() {
    const [linhas] = await pool.execute(`
      SELECT d.*, c.nome as curso_nome
      FROM disciplinas d
      JOIN cursos c ON d.curso_id = c.id
      ORDER BY c.nome, d.nome
    `);
    return linhas;
  },
  async porCurso(cursoId) {
    const [linhas] = await pool.execute(`
      SELECT * FROM disciplinas WHERE curso_id = ? ORDER BY nome
    `, [cursoId]);
    return linhas;
  },
  async criar(dados) {
    const [resultado] = await pool.execute(`
      INSERT INTO disciplinas (curso_id, nome, carga_horaria)
      VALUES (?, ?, ?)
    `, [dados.curso_id, dados.nome, dados.carga_horaria]);
    return resultado.insertId;
  },
  async atualizar(id, dados) {
    await pool.execute(`
      UPDATE disciplinas SET curso_id = ?, nome = ?, carga_horaria = ?
      WHERE id = ?
    `, [dados.curso_id, dados.nome, dados.carga_horaria, id]);
  },
  async excluir(id) {
    await pool.execute('DELETE FROM disciplinas WHERE id = ?', [id]);
  }
};

// Notas
const notas = {
  async listar(dados = {}) {
    let query = `
      SELECT n.*, a.nome as aluno_nome, d.nome as disciplina_nome, c.nome as curso_nome
      FROM notas n
      JOIN alunos a ON n.aluno_id = a.id
      JOIN disciplinas d ON n.disciplina_id = d.id
      JOIN cursos c ON d.curso_id = c.id
    `;
    const conditions = [];
    const params = [];

    if (dados.aluno_id) {
      conditions.push('n.aluno_id = ?');
      params.push(dados.aluno_id);
    }
    if (dados.disciplina_id) {
      conditions.push('n.disciplina_id = ?');
      params.push(dados.disciplina_id);
    }
    if (dados.bimestre) {
      conditions.push('n.bimestre = ?');
      params.push(dados.bimestre);
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    query += ' ORDER BY n.bimestre, d.nome';

    const [linhas] = await pool.execute(query, params);
    return linhas;
  },
  async criar(dados) {
    const [resultado] = await pool.execute(`
      INSERT INTO notas (aluno_id, disciplina_id, matricula_id, bimestre, nota)
      VALUES (?, ?, ?, ?, ?)
    `, [dados.aluno_id, dados.disciplina_id, dados.matricula_id, dados.bimestre, dados.nota]);
    return resultado.insertId;
  },
  async atualizar(id, dados) {
    await pool.execute(`
      UPDATE notas SET nota = ? WHERE id = ?
    `, [dados.nota, id]);
  },
  async excluir(id) {
    await pool.execute('DELETE FROM notas WHERE id = ?', [id]);
  },
  async mediaPorAluno(alunoId) {
    const [linhas] = await pool.execute(`
      SELECT aluno_id, AVG(nota) as media
      FROM notas
      WHERE aluno_id = ?
      GROUP BY aluno_id
    `, [alunoId]);
    return linhas[0] || null;
  }
};

// Frequência
const frequencia = {
  async listar(dados = {}) {
    let query = `
      SELECT f.*, a.nome as aluno_nome, d.nome as disciplina_nome
      FROM frequencia f
      JOIN alunos a ON f.aluno_id = a.id
      JOIN disciplinas d ON f.disciplina_id = d.id
    `;
    const conditions = [];
    const params = [];

    if (dados.aluno_id) {
      conditions.push('f.aluno_id = ?');
      params.push(dados.aluno_id);
    }
    if (dados.disciplina_id) {
      conditions.push('f.disciplina_id = ?');
      params.push(dados.disciplina_id);
    }
    if (dados.data_inicio) {
      conditions.push('f.data_aula >= ?');
      params.push(dados.data_inicio);
    }
    if (dados.data_fim) {
      conditions.push('f.data_aula <= ?');
      params.push(dados.data_fim);
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    query += ' ORDER BY f.data_aula DESC';

    const [linhas] = await pool.execute(query, params);
    return linhas;
  },
  async criar(dados) {
    const [resultado] = await pool.execute(`
      INSERT INTO frequencia (aluno_id, disciplina_id, data_aula, presente)
      VALUES (?, ?, ?, ?)
    `, [dados.aluno_id, dados.disciplina_id, dados.data_aula, dados.presente]);
    return resultado.insertId;
  },
  async atualizar(id, dados) {
    await pool.execute(`
      UPDATE frequencia SET presente = ? WHERE id = ?
    `, [dados.presente, id]);
  },
  async percentualPorAlunoDisciplina(alunoId, disciplinaId) {
    const [linhas] = await pool.execute(`
      SELECT
        COUNT(*) as total_aulas,
        SUM(CASE WHEN presente = TRUE THEN 1 ELSE 0 END) as aulas_presentes
      FROM frequencia
      WHERE aluno_id = ? AND disciplina_id = ?
    `, [alunoId, disciplinaId]);
    const row = linhas[0] || { total_aulas: 0, aulas_presentes: 0 };
    if (row.total_aulas === 0) return 0;
    return Math.round((row.aulas_presentes / row.total_aulas) * 100);
  }
};

// Calendário Acadêmico
const calendario = {
  async listar(dados = {}) {
    let query = `
      SELECT e.*, c.nome as curso_nome
      FROM eventos_calendario e
      LEFT JOIN cursos c ON e.curso_id = c.id
    `;
    const conditions = [];
    const params = [];

    if (dados.data_inicio) {
      conditions.push('e.data_inicio >= ?');
      params.push(dados.data_inicio);
    }
    if (dados.data_fim) {
      conditions.push('e.data_inicio <= ?');
      params.push(dados.data_fim);
    }
    if (dados.tipo) {
      conditions.push('e.tipo = ?');
      params.push(dados.tipo);
    }
    if (dados.curso_id) {
      conditions.push('e.curso_id = ?');
      params.push(dados.curso_id);
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    query += ' ORDER BY e.data_inicio ASC';

    const [linhas] = await pool.execute(query, params);
    return linhas;
  },
  async criar(dados) {
    const [resultado] = await pool.execute(`
      INSERT INTO eventos_calendario (titulo, descricao, data_inicio, data_fim, tipo, curso_id)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [dados.titulo, dados.descricao, dados.data_inicio, dados.data_fim, dados.tipo, dados.curso_id || null]);
    return resultado.insertId;
  },
  async atualizar(id, dados) {
    await pool.execute(`
      UPDATE eventos_calendario SET titulo = ?, descricao = ?, data_inicio = ?, data_fim = ?, tipo = ?, curso_id = ?
      WHERE id = ?
    `, [dados.titulo, dados.descricao, dados.data_inicio, dados.data_fim, dados.tipo, dados.curso_id || null, id]);
  },
  async excluir(id) {
    await pool.execute('DELETE FROM eventos_calendario WHERE id = ?', [id]);
  },
  async porMes(ano, mes) {
    const dataInicio = `${ano}-${String(mes).padStart(2, '0')}-01`;
    const dataFim = `${ano}-${String(mes).padStart(2, '0')}-31`;

    const [linhas] = await pool.execute(`
      SELECT e.*, c.nome as curso_nome
      FROM eventos_calendario e
      LEFT JOIN cursos c ON e.curso_id = c.id
      WHERE e.data_inicio >= ? AND e.data_inicio <= ?
      ORDER BY e.data_inicio ASC
    `, [dataInicio, dataFim]);
    return linhas;
  }
};

// Professores
const professores = {
  async listar() {
    const [linhas] = await pool.execute(`
      SELECT p.*, COUNT(dp.id) as total_disciplinas
      FROM professores p
      LEFT JOIN disciplina_professor dp ON p.id = dp.professor_id
      GROUP BY p.id
      ORDER BY p.nome
    `);
    return linhas;
  },
  async criar(dados) {
    const [resultado] = await pool.execute(`
      INSERT INTO professores (nome, email, telefone, cpf, especialidade)
      VALUES (?, ?, ?, ?, ?)
    `, [dados.nome, dados.email, dados.telefone || '', dados.cpf || '', dados.especialidade || '']);
    return resultado.insertId;
  },
  async atualizar(id, dados) {
    await pool.execute(`
      UPDATE professores SET nome = ?, email = ?, telefone = ?, cpf = ?, especialidade = ?
      WHERE id = ?
    `, [dados.nome, dados.email, dados.telefone || '', dados.cpf || '', dados.especialidade || '', id]);
  },
  async excluir(id) {
    await pool.execute('DELETE FROM professores WHERE id = ?', [id]);
  },
  async disciplinasDoProfessor(professorId) {
    const [linhas] = await pool.execute(`
      SELECT d.*, c.nome as curso_nome, dp.periodo_letivo
      FROM disciplina_professor dp
      JOIN disciplinas d ON dp.disciplina_id = d.id
      JOIN cursos c ON d.curso_id = c.id
      WHERE dp.professor_id = ?
      ORDER BY c.nome, d.nome
    `, [professorId]);
    return linhas;
  }
};

// Aulas/Grade Horária
const aulas = {
  async listar(dados = {}) {
    let query = `
      SELECT a.*, p.nome as professor_nome, d.nome as disciplina_nome, c.nome as curso_nome
      FROM aulas a
      JOIN professores p ON a.professor_id = p.id
      JOIN disciplinas d ON a.disciplina_id = d.id
      JOIN cursos c ON d.curso_id = c.id
    `;
    const conditions = [];
    const params = [];

    if (dados.professor_id) {
      conditions.push('a.professor_id = ?');
      params.push(dados.professor_id);
    }
    if (dados.disciplina_id) {
      conditions.push('a.disciplina_id = ?');
      params.push(dados.disciplina_id);
    }
    if (dados.data_inicio) {
      conditions.push('a.data_aula >= ?');
      params.push(dados.data_inicio);
    }
    if (dados.data_fim) {
      conditions.push('a.data_aula <= ?');
      params.push(dados.data_fim);
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    query += ' ORDER BY a.data_aula, a.horario_inicio';

    const [linhas] = await pool.execute(query, params);
    return linhas;
  },
  async criar(dados) {
    const [resultado] = await pool.execute(`
      INSERT INTO aulas (disciplina_id, professor_id, turma_identificador, data_aula, horario_inicio, horario_fim, sala)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [dados.disciplina_id, dados.professor_id, dados.turma_identificador, dados.data_aula, dados.horario_inicio, dados.horario_fim, dados.sala || '']);
    return resultado.insertId;
  },
  async atualizar(id, dados) {
    await pool.execute(`
      UPDATE aulas SET disciplina_id = ?, professor_id = ?, turma_identificador = ?, data_aula = ?, horario_inicio = ?, horario_fim = ?, sala = ?
      WHERE id = ?
    `, [dados.disciplina_id, dados.professor_id, dados.turma_identificador, dados.data_aula, dados.horario_inicio, dados.horario_fim, dados.sala || '', id]);
  },
  async excluir(id) {
    await pool.execute('DELETE FROM aulas WHERE id = ?', [id]);
  }
};

// Financeiro - Mensalidades
const mensalidades = {
  async listar(dados = {}) {
    let query = `
      SELECT m.*, a.nome as aluno_nome, c.nome as curso_nome
      FROM mensalidades m
      JOIN matriculas mat ON m.matricula_id = mat.id
      JOIN alunos a ON mat.aluno_id = a.id
      JOIN cursos c ON mat.curso_id = c.id
    `;
    const conditions = [];
    const params = [];

    if (dados.matricula_id) {
      conditions.push('m.matricula_id = ?');
      params.push(dados.matricula_id);
    }
    if (dados.status) {
      conditions.push('m.status = ?');
      params.push(dados.status);
    }
    if (dados.mes_referencia) {
      conditions.push('m.mes_referencia = ?');
      params.push(dados.mes_referencia);
    }

    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    query += ' ORDER BY m.data_vencimento DESC';

    const [linhas] = await pool.execute(query, params);
    return linhas;
  },
  async criar(dados) {
    const [resultado] = await pool.execute(`
      INSERT INTO mensalidades (matricula_id, mes_referencia, valor, data_vencimento, status)
      VALUES (?, ?, ?, ?, ?)
    `, [dados.matricula_id, dados.mes_referencia, dados.valor, dados.data_vencimento, dados.status || 'pendente']);
    return resultado.insertId;
  },
  async atualizar(id, dados) {
    await pool.execute(`
      UPDATE mensalidades SET status = ?, data_pagamento = ?, metodo_pagamento = ?
      WHERE id = ?
    `, [dados.status, dados.data_pagamento || null, dados.metodo_pagamento || null, id]);
  },
  async excluir(id) {
    await pool.execute('DELETE FROM mensalidades WHERE id = ?', [id]);
  },
  async resumo() {
    const [linhas] = await pool.execute(`
      SELECT
        status,
        COUNT(*) as total,
        SUM(valor) as valor_total
      FROM mensalidades
      GROUP BY status
    `);
    return linhas;
  },
  async inadimplencia() {
    const [linhas] = await pool.execute(`
      SELECT m.*, a.nome as aluno_nome, c.nome as curso_nome
      FROM mensalidades m
      JOIN matriculas mat ON m.matricula_id = mat.id
      JOIN alunos a ON mat.aluno_id = a.id
      JOIN cursos c ON mat.curso_id = c.id
      WHERE m.status IN ('pendente', 'atrasado')
        AND m.data_vencimento < CURDATE()
      ORDER BY m.data_vencimento ASC
    `);
    return linhas;
  }
};

module.exports = {
  autenticar,
  alunos,
  cursos,
  matriculas,
  listarAlunosParaSelect,
  listarCursosParaSelect,
  dashboard,
  historico,
  historicoMatriculas,
  disciplinas,
  notas,
  frequencia,
  calendario,
  professores,
  aulas,
  mensalidades,
  fechar
};
