const { app, BrowserWindow, ipcMain, dialog, Menu } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const db = require('./HTML/JAVASCRIPT/db');
const paginas = {
  login: pathToFileURL(path.join(__dirname, 'HTML/login.html')).href,
  principal: pathToFileURL(path.join(__dirname, 'HTML/dashboard-executivo.html')).href,
  'dashboard-executivo': pathToFileURL(path.join(__dirname, 'HTML/dashboard-executivo.html')).href,
  alunos: pathToFileURL(path.join(__dirname, 'HTML/alunos.html')).href,
  cursos: pathToFileURL(path.join(__dirname, 'HTML/cursos.html')).href,
  matriculas: pathToFileURL(path.join(__dirname, 'HTML/matriculas.html')).href,
  indicadores: pathToFileURL(path.join(__dirname, 'HTML/indicadores.html')).href,
  pesquisas_filtros: pathToFileURL(path.join(__dirname, 'HTML/pesquisas_filtros.html')).href,
  gestao_vagas: pathToFileURL(path.join(__dirname, 'HTML/gestao_vagas.html')).href
};
let janela;
let sessao = null;

// ===== CÓDIGO DA AULA 4 - INÍCIO =====
const cadastros = ['alunos', 'cursos', 'matriculas', 'indicadores', 'pesquisas_filtros', 'gestao_vagas'];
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
    if (!sessao || !origemValida(evento, pagina)) {
      return { ok: false, erro: 'Acesso ao cadastro não autorizado.' };
    }
    try {
      return { ok: true, dados: await acao(dados, evento) };
    } catch (erro) {
      return respostaErro(erro, pagina);
    }
  });
}
// ===== CÓDIGO DA AULA 4 - FIM =====

ipcMain.handle('auth:login', async (evento, dados) => {
  try {
    // ===== LOGIN DESATIVADO TEMPORARIAMENTE =====
    sessao = { usuario: 'admin', id: 1 };
    return { ok: true };
    // ===== FIM DO LOGIN DESATIVADO =====
    
    sessao = null;
    sessao = await db.autenticar(dados);
    return { ok: true };
  } catch (erro) {
    console.error('Falha no login:', erro.code || 'ERRO');
    return { ok: false, erro: mensagemErro(erro) };
  }
});

// ===== CÓDIGO DA AULA 4 - INÍCIO =====
ipcMain.on('auth:abrirPrincipal', evento => {
  if (!sessao) return;
  abrirTela('principal');
});
// ===== CÓDIGO DA AULA 4 - FIM =====

// ===== CÓDIGO DA AULA 4 - INÍCIO =====
function origemApp(evento) {
  return Object.keys(paginas).some(pagina => origemValida(evento, pagina));
}

ipcMain.on('menu:abrir', (evento, destino) => {
  if (sessao && origemApp(evento) && cadastros.includes(destino)) {
    abrirTela(destino);
  }
});

ipcMain.on('menu:inicio', evento => {
  if (sessao && origemApp(evento)) {
    janela.loadFile(path.join(__dirname, 'HTML/dashboard-executivo.html'));
  }
});

ipcMain.on('auth:sair', evento => {
  if (!sessao) return;
  sessao = null;
  // ===== LOGIN DESATIVADO TEMPORARIAMENTE =====
  // janela.loadFile(path.join(__dirname, 'HTML/login.html'));
  sessao = { usuario: 'admin', id: 1 };
  janela.loadFile(path.join(__dirname, 'HTML/dashboard-executivo.html'));
  // ===== FIM DO LOGIN DESATIVADO =====
});

function abrirTela(destino) {
  const nomeArquivo = destino === 'principal' ? 'dashboard-executivo' : destino;
  janela.loadFile(path.join(__dirname, `HTML/${nomeArquivo}.html`));
}
// ===== CÓDIGO DA AULA 4 - FIM =====

// ===== CÓDIGO DA AULA 6 - INÍCIO =====
function registrarCadastro(pagina, nome, cadastro) {
  registrar(pagina, 'listar', cadastro.listar);
  registrar(pagina, 'criar', cadastro.criar);
  registrar(pagina, 'atualizar', cadastro.atualizar);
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
    if (escolha.response !== 1 || sessao !== sessaoAtual || !origemValida(evento, pagina)) {
      return { cancelado: true };
    }
    return cadastro.excluir(id);
  });
}

registrarCadastro('alunos', 'aluno', db.alunos);
registrarCadastro('cursos', 'curso', db.cursos);

registrarCadastro('matriculas', 'matrícula', db.matriculas);
registrar('matriculas', 'opcoes', db.matriculas.opcoes);
// ===== CÓDIGO DA AULA 6 - FIM =====

function registrarDashboard(operacao, acao) {
  ipcMain.handle('dashboard:' + operacao, async (evento, dados) => {
    if (!sessao || !origemApp(evento)) {
      return { ok: false, erro: 'Acesso ao dashboard não autorizado.' };
    }
    try {
      return { ok: true, dados: await acao(dados, evento) };
    } catch (erro) {
      return respostaErro(erro, 'dashboard');
    }
  });
}

registrarDashboard('totais', () => db.dashboard.totais());
registrarDashboard('matriculasPorCurso', () => db.dashboard.matriculasPorCurso());
registrarDashboard('alunosSemMatricula', () => db.dashboard.alunosSemMatricula());
registrarDashboard('cursosSemAlunos', () => db.dashboard.cursosSemAlunos());
registrarDashboard('buscarMatriculas', dados => db.dashboard.buscarMatriculas(dados?.nome, dados?.cursoId));
registrarDashboard('ocupacaoPorCurso', () => db.dashboard.ocupacaoPorCurso());
registrarDashboard('atualizarVagas', dados => db.dashboard.atualizarVagas(dados.cursoId, dados.novasVagas));
registrarDashboard('alterarCursoMatricula', dados => db.dashboard.alterarCursoMatricula(dados.matriculaId, dados.novoCursoId));
registrarDashboard('opcoes', () => db.dashboard.opcoes());
registrarDashboard('listarCursos', () => db.dashboard.listarCursos());
registrarDashboard('criarAluno', dados => db.alunos.criar(dados));
registrarDashboard('criarMatricula', dados => db.matriculas.criar(dados));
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
  if (escolha.response !== 1 || sessao !== sessaoAtual || !origemApp(evento)) {
    return { cancelado: true };
  }
  return db.matriculas.excluir(id);
});

function criarJanela() {
  sessao = null;
  janela = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 700,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      preload: path.join(__dirname, 'HTML/JAVASCRIPT/preload.js')
    }
  });
  janela.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  janela.webContents.on('will-navigate', evento => evento.preventDefault());
  
  // ===== LOGIN DESATIVADO TEMPORARIAMENTE =====
  // janela.loadFile(path.join(__dirname, 'HTML/login.html'));
  sessao = { usuario: 'admin', id: 1 };
  janela.loadFile(path.join(__dirname, 'HTML/dashboard-executivo.html'));
  // ===== FIM DO LOGIN DESATIVADO =====
  
  janela.on('closed', () => {
    sessao = null;
    janela = null;
  });
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  criarJanela();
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
