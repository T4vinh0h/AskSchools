const { app, BrowserWindow, ipcMain, dialog, Menu, screen } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const cron = require('node-cron');
const db = require('./HTML/JAVASCRIPT/db');
const historico = require('./HTML/JAVASCRIPT/historico');
const paginas = {
  login: pathToFileURL(path.join(__dirname, 'HTML/login.html')).href,
  principal: pathToFileURL(path.join(__dirname, 'HTML/dashboard-executivo.html')).href,
  'dashboard-executivo': pathToFileURL(path.join(__dirname, 'HTML/dashboard-executivo.html')).href,
  alunos: pathToFileURL(path.join(__dirname, 'HTML/alunos.html')).href,
  cursos: pathToFileURL(path.join(__dirname, 'HTML/cursos.html')).href,
  matriculas: pathToFileURL(path.join(__dirname, 'HTML/matriculas.html')).href,
  indicadores: pathToFileURL(path.join(__dirname, 'HTML/indicadores.html')).href,
  pesquisas_filtros: pathToFileURL(path.join(__dirname, 'HTML/pesquisas_filtros.html')).href,
  gestao_vagas: pathToFileURL(path.join(__dirname, 'HTML/gestao_vagas.html')).href,
  notas: pathToFileURL(path.join(__dirname, 'HTML/notas.html')).href,
  frequencia: pathToFileURL(path.join(__dirname, 'HTML/frequencia.html')).href,
  boletim: pathToFileURL(path.join(__dirname, 'HTML/boletim.html')).href,
  professores: pathToFileURL(path.join(__dirname, 'HTML/professores.html')).href,
  grade_horaria: pathToFileURL(path.join(__dirname, 'HTML/grade-horaria.html')).href,
  financeiro: pathToFileURL(path.join(__dirname, 'HTML/financeiro.html')).href
};
let janela;
let sessao = null;

// ===== CÓDIGO DA AULA 4 - INÍCIO =====
const cadastros = ['alunos', 'cursos', 'matriculas', 'indicadores', 'pesquisas_filtros', 'gestao_vagas', 'notas', 'frequencia', 'boletim', 'professores', 'grade_horaria', 'financeiro'];
// ===== CÓDIGO DA AULA 4 - FIM =====

function origemValida(evento, pagina) {
  if (!janela || janela.isDestroyed()) return false;
  if (evento.sender !== janela.webContents) return false;
  if (!evento.senderFrame || evento.senderFrame !== janela.webContents.mainFrame) return false;
  const urlEsperada = paginas[pagina];
  if (!urlEsperada) return false;
  const urlAtual = evento.senderFrame.url;
  return urlAtual === urlEsperada || urlAtual.startsWith(urlEsperada);
}

function mensagemErro(erro) {
  if (erro.code === 'VALIDACAO') return erro.message;
  if (erro.code === 'ER_DUP_ENTRY') return 'E-mail já cadastrado.';
  if (erro.code === 'ER_ACCESS_DENIED_ERROR') return 'Confira usuário e senha.';
  if (erro.code === 'ER_BAD_DB_ERROR' || erro.code === 'ER_NO_SUCH_TABLE') {
    return 'Execute o banco.sql no servidor correto.';
  }
  return 'Confira o serviço MySQL e a configuração no .env.';
}

// ===== CÓDIGO DA AULA 4 - INÍCIO =====
function respostaErro(erro, pagina) {
  console.error(`Erro em ${pagina}:`, erro.code || 'ERRO');
  if (erro.code === 'ER_DUP_ENTRY') {
    const mensagens = {
      alunos: 'E-mail já cadastrado.',
      cursos: 'Já existe um curso com este nome.',
      matriculas: 'Este aluno já está matriculado neste curso.'
    };
    return { ok: false, erro: mensagens[pagina] || 'Registro duplicado.' };
  }
  if (erro.code === 'ER_ROW_IS_REFERENCED_2' || erro.code === 'ER_ROW_IS_REFERENCED') {
    return { ok: false, erro: 'Não é possível excluir: existem registros vinculados.' };
  }
  return { ok: false, erro: mensagemErro(erro) };
}

function registrar(pagina, operacao, acao) {
  ipcMain.handle(pagina + ':' + operacao, async (evento, dados) => {
    // ===== VERIFICAÇÃO DE SESSÃO COMENTADA =====
    // if (!sessao || !origemValida(evento, pagina)) {
    //   return { ok: false, erro: 'Acesso ao cadastro não autorizado.' };
    // }
    try {
      return { ok: true, dados: await acao(dados, evento) };
    } catch (erro) {
      return respostaErro(erro, pagina);
    }
  });
}
// ===== CÓDIGO DA AULA 4 - FIM =====

function usuarioAtual() {
  return sessao?.usuario || 'sistema';
}

function nomeCapitalizado(nome) {
  return nome ? nome.charAt(0).toUpperCase() + nome.slice(1) : 'Registro';
}

function descreverRegistro(pagina, id, registro) {
  if (pagina === 'alunos') {
    return registro?.nome ? `#${id} - ${registro.nome}` : `#${id}`;
  }
  if (pagina === 'cursos') {
    return registro?.nome ? `#${id} - "${registro.nome}"` : `#${id}`;
  }
  if (pagina === 'matriculas') {
    return registro?.aluno_nome
      ? `#${id} - ${registro.aluno_nome}${registro.curso_nome ? ` (${registro.curso_nome})` : ''}`
      : `#${id}`;
  }
  return `#${id}`;
}

async function registrarHistorico({ usuario = usuarioAtual(), acao, entidade, entidadeId = null, titulo, detalhes = '', cor = 'blue', icone = 'fa-history' }) {
  await historico.registrar(db, {
    usuario,
    acao,
    entidade,
    entidadeId,
    titulo,
    detalhes,
    cor,
    icone
  });
}

async function executarCriacao(pagina, nome, cadastro, dados) {
  const res = await cadastro.criar(dados);
  const criado = await cadastro.obterPorId(res.id).catch(() => null);
  await registrarHistorico({
    acao: 'criacao',
    entidade: pagina,
    entidadeId: res.id,
    titulo: `${nomeCapitalizado(nome)} ${descreverRegistro(pagina, res.id, criado || dados)} adicionado`,
    detalhes: criado?.email || (dados?.carga_horaria ? `Carga horária: ${dados.carga_horaria}h` : ''),
    cor: pagina === 'cursos' ? 'blue' : 'orange',
    icone: pagina === 'cursos' ? 'fa-book' : 'fa-user-plus'
  });
  return res;
}

async function executarAtualizacao(pagina, nome, cadastro, dados) {
  const antes = await cadastro.obterPorId(dados?.id).catch(() => null);
  const res = await cadastro.atualizar(dados);
  const depois = await cadastro.obterPorId(dados?.id).catch(() => null);
  let detalhes = '';
  if (antes && depois) {
    if (pagina === 'alunos' && antes.nome !== depois.nome) {
      detalhes = `Nome: ${antes.nome} → ${depois.nome}`;
    } else if (pagina === 'cursos' && antes.nome !== depois.nome) {
      detalhes = `Curso: ${antes.nome} → ${depois.nome}`;
    } else if (pagina === 'matriculas' && antes.curso_nome !== depois.curso_nome) {
      detalhes = `Curso: ${antes.curso_nome} → ${depois.curso_nome}`;
    }
  }
  await registrarHistorico({
    acao: 'alteracao',
    entidade: pagina,
    entidadeId: Number(dados?.id) || null,
    titulo: `${nomeCapitalizado(nome)} ${descreverRegistro(pagina, dados?.id, depois || dados)} alterado`,
    detalhes,
    cor: 'blue',
    icone: 'fa-pen'
  });
  return res;
}

async function executarExclusao(pagina, nome, cadastro, id) {
  const antes = await cadastro.obterPorId(id).catch(() => null);
  const res = await cadastro.excluir(id);
  await registrarHistorico({
    acao: 'exclusao',
    entidade: pagina,
    entidadeId: id,
    titulo: `${nomeCapitalizado(nome)} ${descreverRegistro(pagina, id, antes)} excluído`,
    detalhes: antes?.email || (antes?.carga_horaria ? `Carga horária: ${antes.carga_horaria}h` : ''),
    cor: 'red',
    icone: 'fa-trash'
  });
  return res;
}

ipcMain.handle('auth:login', async (evento, dados) => {
  try {
    sessao = null;
    sessao = await db.autenticar(dados);
    await registrarHistorico({
      usuario: sessao.usuario,
      acao: 'acesso',
      entidade: 'sessao',
      entidadeId: sessao.id,
      titulo: 'Login realizado no sistema',
      cor: 'green',
      icone: 'fa-sign-in-alt'
    });
    return { ok: true };
  } catch (erro) {
    console.error('Falha no login:', erro.code || 'ERRO');
    return { ok: false, erro: mensagemErro(erro) };
  }
});

// ===== CÓDIGO DA AULA 4 - INÍCIO =====
ipcMain.on('auth:abrirPrincipal', evento => {
  // ===== VERIFICAÇÃO DE SESSÃO COMENTADA =====
  // if (!sessao) return;
  abrirTela('principal');
});
// ===== CÓDIGO DA AULA 4 - FIM =====

// ===== CÓDIGO DA AULA 4 - INÍCIO =====
function origemApp(evento) {
  return Object.keys(paginas).some(pagina => origemValida(evento, pagina));
}

ipcMain.on('menu:abrir', (evento, destino) => {
  // ===== VERIFICAÇÃO DE SESSÃO COMENTADA =====
  // if (sessao && origemApp(evento) && cadastros.includes(destino)) {
  //   abrirTela(destino);
  // }
  if (cadastros.includes(destino)) {
    abrirTela(destino);
  }
});

ipcMain.on('menu:inicio', evento => {
  // ===== VERIFICAÇÃO DE SESSÃO COMENTADA =====
  // if (sessao && origemApp(evento)) {
  //   janela.loadFile(path.join(__dirname, 'HTML/dashboard-executivo.html'));
  // }
  janela.loadFile(path.join(__dirname, 'HTML/dashboard-executivo.html'));
});

ipcMain.on('auth:sair', async evento => {
  // ===== VERIFICAÇÃO DE SESSÃO COMENTADA =====
  // if (!sessao) return;
  const usuarioSaindo = sessao?.usuario || 'sistema';
  const idSaindo = sessao?.id || 0;
  sessao = null;
  await registrarHistorico({
    usuario: usuarioSaindo,
    acao: 'acesso',
    entidade: 'sessao',
    entidadeId: idSaindo,
    titulo: 'Sessão encerrada',
    cor: 'red',
    icone: 'fa-sign-out-alt'
  }).catch(() => {});
  if (janela && !janela.isDestroyed()) {
    // ===== LOGIN COMENTADO - VOLTA PARA O DASHBOARD =====
    // janela.loadFile(path.join(__dirname, 'HTML/login.html'));
    janela.loadFile(path.join(__dirname, 'HTML/dashboard-executivo.html'));
  }
});

function abrirTela(destino) {
  const nomeArquivo = destino === 'principal' ? 'dashboard-executivo' : destino;
  janela.loadFile(path.join(__dirname, `HTML/${nomeArquivo}.html`));
}
// ===== CÓDIGO DA AULA 4 - FIM =====

// ===== CÓDIGO DA AULA 6 - INÍCIO =====
function registrarCadastro(pagina, nome, cadastro) {
  registrar(pagina, 'listar', cadastro.listar);
  registrar(pagina, 'criar', dados => executarCriacao(pagina, nome, cadastro, dados));
  registrar(pagina, 'atualizar', dados => executarAtualizacao(pagina, nome, cadastro, dados));
  registrar(pagina, 'excluir', async (id, evento) => {
    if (!Number.isInteger(id) || id <= 0 || id > 4294967295) {
      return { cancelado: true };
    }
    const sessaoAtual = sessao;
    const escolha = await dialog.showMessageBox(janela, {
      type: 'question',
      title: 'Excluir ' + nome,
      message: `Excluir ${nome} de código ${id}?`,
      buttons: ['Cancelar', 'Excluir'],
      defaultId: 0,
      cancelId: 0
    });
    // ===== VERIFICAÇÃO DE SESSÃO COMENTADA =====
    // if (escolha.response !== 1 || sessao !== sessaoAtual || !origemValida(evento, pagina)) {
    //   return { cancelado: true };
    // }
    if (escolha.response !== 1) {
      return { cancelado: true };
    }
    return executarExclusao(pagina, nome, cadastro, id);
  });
}

registrarCadastro('alunos', 'aluno', db.alunos);
registrarCadastro('cursos', 'curso', db.cursos);

registrarCadastro('matriculas', 'matrícula', db.matriculas);
registrar('matriculas', 'opcoes', db.matriculas.opcoes);
registrarCadastro('disciplinas', 'disciplina', db.disciplinas);
registrarCadastro('notas', 'nota', db.notas);
registrarCadastro('frequencia', 'frequência', db.frequencia);
registrarCadastro('professores', 'professor', db.professores);
registrarCadastro('aulas', 'aula', db.aulas);
registrarCadastro('mensalidades', 'mensalidade', db.mensalidades);
// ===== CÓDIGO DA AULA 6 - FIM =====

function registrarDashboard(operacao, acao) {
  ipcMain.handle('dashboard:' + operacao, async (evento, dados) => {
    // ===== VERIFICAÇÃO DE SESSÃO COMENTADA =====
    // if (!sessao || !origemApp(evento)) {
    //   return { ok: false, erro: 'Acesso ao dashboard não autorizado.' };
    // }
    try {
      return { ok: true, dados: await acao(dados, evento) };
    } catch (erro) {
      return respostaErro(erro, 'dashboard');
    }
  });
}

registrarDashboard('totais', () => db.dashboard.totais());
registrarDashboard('totaisAvancados', () => db.dashboard.totaisAvancados());
registrarDashboard('matriculasPorCurso', (filtros) => db.dashboard.matriculasPorCurso(filtros));
registrarDashboard('alunosSemMatricula', () => db.dashboard.alunosSemMatricula());
registrarDashboard('cursosSemAlunos', () => db.dashboard.cursosSemAlunos());
registrarDashboard('buscarMatriculas', dados => db.dashboard.buscarMatriculas(dados));
registrarDashboard('ocupacaoPorCurso', () => db.dashboard.ocupacaoPorCurso());
registrarDashboard('atualizarVagas', async dados => {
  const antes = await db.cursos.obterPorId(dados.cursoId).catch(() => null);
  const res = await db.dashboard.atualizarVagas(dados.cursoId, dados.novasVagas);
  await registrarHistorico({
    acao: 'alteracao',
    entidade: 'vagas',
    entidadeId: res.id,
    titulo: `Vagas de "${antes?.nome || `Curso #${res.id}`}" alteradas`,
    detalhes: antes && antes.vagas !== undefined ? `${antes.vagas} → ${res.vagas} vagas` : `${res.vagas} vagas`,
    cor: 'green',
    icone: 'fa-door-open'
  });
  return res;
});
registrarDashboard('alterarCursoMatricula', async dados => {
  const antes = await db.matriculas.obterPorId(dados.matriculaId).catch(() => null);
  const res = await db.dashboard.alterarCursoMatricula(dados.matriculaId, dados.novoCursoId);
  const depois = await db.matriculas.obterPorId(dados.matriculaId).catch(() => null);
  await registrarHistorico({
    acao: 'alteracao',
    entidade: 'matriculas',
    entidadeId: res.id,
    titulo: `Matrícula #${res.id} transferida${depois?.aluno_nome ? ` (${depois.aluno_nome})` : ''}`,
    detalhes: antes && depois ? `${antes.curso_nome} → ${depois.curso_nome}` : '',
    cor: 'blue',
    icone: 'fa-exchange-alt'
  });
  return res;
});
registrarDashboard('opcoes', () => db.dashboard.opcoes());
registrarDashboard('listarCursos', () => db.dashboard.listarCursos());
registrarDashboard('criarAluno', dados => executarCriacao('alunos', 'aluno', db.alunos, dados));
registrarDashboard('criarMatricula', dados => executarCriacao('matriculas', 'matrícula', db.matriculas, dados));
registrarDashboard('excluirMatricula', async (id, evento) => {
  id = Number(id);
  if (!Number.isInteger(id) || id <= 0 || id > 4294967295) {
    return { cancelado: true };
  }
  const sessaoAtual = sessao;
  const escolha = await dialog.showMessageBox(janela, {
    type: 'question',
    title: 'Excluir matrícula',
    message: `Excluir matrícula de código ${id}?`,
    buttons: ['Cancelar', 'Excluir'],
    defaultId: 0,
    cancelId: 0
  });
  // ===== VERIFICAÇÃO DE SESSÃO COMENTADA =====
  // if (escolha.response !== 1 || sessao !== sessaoAtual || !origemApp(evento)) {
  //   return { cancelado: true };
  // }
  if (escolha.response !== 1) {
    return { cancelado: true };
  }
  return executarExclusao('matriculas', 'matrícula', db.matriculas, id);
});
registrarDashboard('historico', dados => historico.listar(db, dados?.limite || 50));
registrarDashboard('registrarAcao', async dados => {
  const acao = ['criacao', 'alteracao', 'exclusao', 'acesso', 'configuracao'].includes(dados?.acao)
    ? dados.acao
    : 'configuracao';
  return registrarHistorico({
    acao,
    entidade: String(dados?.entidade || 'sistema').slice(0, 30),
    titulo: String(dados?.titulo || '').slice(0, 255),
    detalhes: String(dados?.detalhes || '').slice(0, 500),
    cor: ['orange', 'green', 'blue', 'red'].includes(dados?.cor) ? dados.cor : 'blue',
    icone: String(dados?.icone || 'fa-cog').slice(0, 40)
  });
});
registrarDashboard('tendenciaMatriculas', dados => db.historicoMatriculas.tendenciaPorCurso(dados?.dias || 7));
registrarDashboard('listarCursosComTurmas', () => db.cursos.listarComTurmas());
registrarDashboard('detalhesTurma', dados => db.cursos.obterTurmaDetalhes(dados.cursoId, dados.turno, dados.periodo));

// Handlers para Sistema de Notas e Frequência
registrarDashboard('listarDisciplinas', dados => db.disciplinas.listar());
registrarDashboard('disciplinasPorCurso', cursoId => db.disciplinas.porCurso(cursoId));
registrarDashboard('criarDisciplina', dados => db.disciplinas.criar(dados));
registrarDashboard('atualizarDisciplina', dados => db.disciplinas.atualizar(dados.id, dados));
registrarDashboard('excluirDisciplina', id => db.disciplinas.excluir(id));

registrarDashboard('listarNotas', dados => db.notas.listar(dados));
registrarDashboard('criarNota', dados => db.notas.criar(dados));
registrarDashboard('atualizarNota', dados => db.notas.atualizar(dados.id, dados));
registrarDashboard('excluirNota', id => db.notas.excluir(id));
registrarDashboard('mediaAluno', alunoId => db.notas.mediaPorAluno(alunoId));

registrarDashboard('listarFrequencia', dados => db.frequencia.listar(dados));
registrarDashboard('criarFrequencia', dados => db.frequencia.criar(dados));
registrarDashboard('atualizarFrequencia', dados => db.frequencia.atualizar(dados.id, dados));
registrarDashboard('percentualFrequencia', dados => db.frequencia.percentualPorAlunoDisciplina(dados.aluno_id, dados.disciplina_id));

// Handlers para Calendário Acadêmico
registrarDashboard('listarEventos', dados => db.calendario.listar(dados));
registrarDashboard('criarEvento', dados => db.calendario.criar(dados));
registrarDashboard('atualizarEvento', dados => db.calendario.atualizar(dados.id, dados));
registrarDashboard('excluirEvento', id => db.calendario.excluir(id));
registrarDashboard('eventosPorMes', dados => db.calendario.porMes(dados.ano, dados.mes));

// Handlers para Gestão de Professores
registrarDashboard('listarProfessores', () => db.professores.listar());
registrarDashboard('criarProfessor', dados => db.professores.criar(dados));
registrarDashboard('atualizarProfessor', dados => db.professores.atualizar(dados.id, dados));
registrarDashboard('excluirProfessor', id => db.professores.excluir(id));
registrarDashboard('disciplinasDoProfessor', professorId => db.professores.disciplinasDoProfessor(professorId));

registrarDashboard('listarAulas', dados => db.aulas.listar(dados));
registrarDashboard('criarAula', dados => db.aulas.criar(dados));
registrarDashboard('atualizarAula', dados => db.aulas.atualizar(dados.id, dados));
registrarDashboard('excluirAula', id => db.aulas.excluir(id));

// Handlers para Financeiro Básico
registrarDashboard('listarMensalidades', dados => db.mensalidades.listar(dados));
registrarDashboard('criarMensalidade', dados => db.mensalidades.criar(dados));
registrarDashboard('atualizarMensalidade', dados => db.mensalidades.atualizar(dados.id, dados));
registrarDashboard('excluirMensalidade', id => db.mensalidades.excluir(id));
registrarDashboard('resumoMensalidades', () => db.mensalidades.resumo());
registrarDashboard('inadimplencia', () => db.mensalidades.inadimplencia());

function criarJanela() {
  // ===== CÓDIGO DE LOGIN COMENTADO - ACESSO DIRETO AO DASHBOARD =====
  // sessao = null;
  const { width: larguraTela, height: alturaTela } =
    screen.getPrimaryDisplay().workAreaSize;
  janela = new BrowserWindow({
    width: Math.round(larguraTela * 0.92),
    height: Math.round(alturaTela * 0.92),
    minWidth: 700,
    minHeight: 500,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      preload: path.join(__dirname, 'HTML/JAVASCRIPT/preload.js')
    }
  });
  janela.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  janela.webContents.on('will-navigate', evento => evento.preventDefault());
  // janela.loadFile(path.join(__dirname, 'HTML/login.html'));
  janela.loadFile(path.join(__dirname, 'HTML/dashboard-executivo.html'));
  janela.on('closed', () => {
    sessao = null;
    janela = null;
  });
}

app.whenReady().then(() => {
  historico.configurar(path.join(__dirname, 'Data'), app.getPath('userData'));
  Menu.setApplicationMenu(null);
  criarJanela();

  // Snapshot diário de matrículas às 12:00
  cron.schedule('0 12 * * *', async () => {
    console.log('Executando snapshot diário de matrículas...');
    try {
      await db.historicoMatriculas.registrarSnapshot();
      console.log('Snapshot diário concluído com sucesso.');
    } catch (erro) {
      console.error('Erro ao executar snapshot diário:', erro);
    }
  });

  // Snapshot ao iniciar a aplicação (se não tiver snapshot do dia atual)
  setTimeout(async () => {
    console.log('Verificando snapshot do dia atual...');
    try {
      await db.historicoMatriculas.registrarSnapshot();
      console.log('Snapshot inicial concluído.');
    } catch (erro) {
      console.error('Erro ao executar snapshot inicial:', erro);
    }
  }, 5000); // Aguarda 5 segundos para garantir que o banco esteja pronto
});
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    criarJanela();
  }
});

let encerrando = false;
app.on('before-quit', evento => {
  if (encerrando) return;
  evento.preventDefault();
  encerrando = true;
  db.fechar().catch(() => {}).finally(() => app.quit());
});

// function registrar(canal, acao, paginaOrigem) {
//   ipcMain.handle(canal, async (evento, dados) => {
//     if (!sessao) {
//       return { ok: false, erro: 'Faça login para continuar.' };
//     }
//     if (paginaOrigem && !origemValida(evento, paginaOrigem)) {
//       return { ok: false, erro: 'Origem não autorizada.' };
//     }
//     try {
//       return { ok: true, dados: await acao(dados) };
//     } catch (erro) {
//       console.error('Falha no CRUD:', erro.code || 'ERRO');
//       return { ok: false, erro: mensagemErro(erro) };
//     }
//   });
// }

// ipcMain.on('auth:abrirPrincipal', evento => {
//   if (!sessao) return;
//   janela.loadFile(path.join(__dirname, 'HTML/principal.html'));
// });

// ipcMain.on('navegacao:abrirAlunos', evento => {
//   if (!sessao) return;
//   janela.loadFile(path.join(__dirname, 'HTML/index.html'));
// });
// ipcMain.on('navegacao:abrirCursos', evento => {
//   if (!sessao) return;
//   janela.loadFile(path.join(__dirname, 'HTML/cursos.html'));
// });
// ipcMain.on('navegacao:abrirMatriculas', evento => {
//   if (!sessao) return;
//   janela.loadFile(path.join(__dirname, 'HTML/matriculas.html'));
// });
// ipcMain.on('navegacao:voltarMenu', evento => {
//   if (!sessao) return;
//   janela.loadFile(path.join(__dirname, 'HTML/principal.html'));
// });
// ipcMain.on('auth:sair', evento => {
//   if (!sessao) return;
//   sessao = null;
//   janela.loadFile(path.join(__dirname, 'HTML/login.html'));
// });

// registrar('alunos:listar', () => db.listar(), 'alunos');
// registrar('alunos:criar', dados => db.criar(dados), 'alunos');
// registrar('alunos:atualizar', dados => db.atualizar(dados), 'alunos');
// registrar('alunos:excluir', async id => {
//   const resposta = await dialog.showMessageBox(janela, {
//     type: 'question', buttons: ['Cancelar', 'Excluir'],
//     defaultId: 0, cancelId: 0,
//     message: `Excluir o aluno de código ${id}?`
//   });
//   if (resposta.response !== 1) return { cancelado: true };
//   return db.excluir(id);
// }, 'alunos');

// registrar('cursos:listar', () => db.listarCursos(), 'cursos');
// registrar('cursos:criar', dados => db.criarCurso(dados), 'cursos');
// registrar('cursos:atualizar', dados => db.atualizarCurso(dados), 'cursos');
// registrar('cursos:excluir', async id => {
//   const resposta = await dialog.showMessageBox(janela, {
//     type: 'question', buttons: ['Cancelar', 'Excluir'],
//     defaultId: 0, cancelId: 0,
//     message: `Excluir o curso de código ${id}?`
//   });
//   if (resposta.response !== 1) return { cancelado: true };
//   return db.excluirCurso(id);
// }, 'cursos');

// registrar('matriculas:listar', () => db.listarMatriculas(), 'matriculas');
// registrar('matriculas:criar', dados => db.criarMatricula(dados), 'matriculas');
// registrar('matriculas:excluir', async id => {
//   const resposta = await dialog.showMessageBox(janela, {
//     type: 'question', buttons: ['Cancelar', 'Excluir'],
//     defaultId: 0, cancelId: 0,
//     message: `Excluir a matrícula de código ${id}?`
//   });
//   if (resposta.response !== 1) return { cancelado: true };
//   return db.excluirMatricula(id);
// }, 'matriculas');
// registrar('matriculas:listarAlunos', () => db.listarAlunosParaSelect(), null);
// registrar('matriculas:listarCursos', () => db.listarCursosParaSelect(), null);

// registrar('alunos', 'listar', db.alunos.listar);
// registrar('alunos', 'criar', db.alunos.criar);
