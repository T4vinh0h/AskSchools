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
             a.nome AS aluno_nome, c.nome AS curso_nome,
             DATE_FORMAT(m.data_matricula, '%Y-%m-%d') AS data_matricula,
             DATE_FORMAT(m.data_matricula, '%d/%m/%Y') AS data_formatada
      FROM matriculas AS m
      INNER JOIN alunos AS a ON a.id = m.aluno_id
      INNER JOIN cursos AS c ON c.id = m.curso_id
      ORDER BY m.id DESC
    `);
    return linhas;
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
  async matriculasPorCurso() {
    const [linhas] = await pool.execute(`
      SELECT c.id, c.nome as curso_nome, COUNT(m.id) as total_matriculas
      FROM cursos c
      LEFT JOIN matriculas m ON c.id = m.curso_id
      GROUP BY c.id, c.nome
      ORDER BY total_matriculas DESC
    `);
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
  async buscarMatriculas(nome = '', cursoId = null) {
    let query = `
      SELECT m.id, a.id as aluno_id, a.nome as aluno_nome, m.curso_id, c.nome as curso_nome,
             DATE_FORMAT(m.data_matricula, '%d/%m/%Y') as data_formatada
      FROM matriculas m
      INNER JOIN alunos a ON m.aluno_id = a.id
      INNER JOIN cursos c ON m.curso_id = c.id
    `;
    const params = [];
    const conditions = [];
    if (nome) {
      conditions.push('a.nome LIKE ?');
      params.push(`%${nome}%`);
    }
    if (cursoId) {
      conditions.push('c.id = ?');
      params.push(cursoId);
    }
    if (conditions.length) {
      query += ' WHERE ' + conditions.join(' AND ');
    }
    query += ' ORDER BY a.nome';
    const [linhas] = await pool.execute(query, params);
    return linhas;
  },
  async ocupacaoPorCurso() {
    const [linhas] = await pool.execute(`
      SELECT c.id, c.nome, COUNT(m.id) as ocupadas, c.vagas as vagas_oferecidas
      FROM cursos c
      LEFT JOIN matriculas m ON c.id = m.curso_id
      GROUP BY c.id, c.nome, c.vagas
      ORDER BY ocupadas DESC
    `);
    return linhas;
  },
  async atualizarVagas(cursoId, novasVagas) {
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

module.exports = {
  autenticar,
  alunos,
  cursos,
  matriculas,
  listarAlunosParaSelect,
  listarCursosParaSelect,
  dashboard,
  fechar
};
