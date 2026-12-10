const { contextBridge, ipcRenderer } = require('electron');

// Cache simples para dados frequentes
const cache = new Map();
const TTL_DEFAULT = 300000; // 5 minutos

function getCache(key) {
  const item = cache.get(key);
  if (!item) return null;
  if (Date.now() > item.expiry) {
    cache.delete(key);
    return null;
  }
  return item.value;
}

function setCache(key, value, ttl = TTL_DEFAULT) {
  cache.set(key, { value, expiry: Date.now() + ttl });
}

function invalidateCache(prefix) {
  for (const key of cache.keys()) {
    if (key.startsWith(prefix)) {
      cache.delete(key);
    }
  }
}

contextBridge.exposeInMainWorld('cache', {
  invalidate: invalidateCache
});

contextBridge.exposeInMainWorld('auth', {
  login: dados => ipcRenderer.invoke('auth:login', dados),
  abrirPrincipal: () => ipcRenderer.send('auth:abrirPrincipal'),
  sair: () => ipcRenderer.send('auth:sair')
});

contextBridge.exposeInMainWorld('menu', {
  abrir: destino => ipcRenderer.send('menu:abrir', destino),
  inicio: () => ipcRenderer.send('menu:inicio'),
  voltar: () => ipcRenderer.send('menu:inicio')
});

function apiCadastro(pagina) {
  return {
    listar: () => ipcRenderer.invoke(pagina + ':listar'),
    criar: dados => ipcRenderer.invoke(pagina + ':criar', dados),
    atualizar: dados => ipcRenderer.invoke(pagina + ':atualizar', dados),
    excluir: id => ipcRenderer.invoke(pagina + ':excluir', id)
  };
}

contextBridge.exposeInMainWorld('alunos', {
  ...apiCadastro('alunos'),
  criar: async dados => {
    const res = await ipcRenderer.invoke('alunos:criar', dados);
    invalidateCache('alunos:');
    return res;
  },
  atualizar: async dados => {
    const res = await ipcRenderer.invoke('alunos:atualizar', dados);
    invalidateCache('alunos:');
    return res;
  },
  excluir: async id => {
    const res = await ipcRenderer.invoke('alunos:excluir', id);
    invalidateCache('alunos:');
    return res;
  }
});

contextBridge.exposeInMainWorld('cursos', {
  ...apiCadastro('cursos'),
  criar: async dados => {
    const res = await ipcRenderer.invoke('cursos:criar', dados);
    invalidateCache('cursos:');
    return res;
  },
  atualizar: async dados => {
    const res = await ipcRenderer.invoke('cursos:atualizar', dados);
    invalidateCache('cursos:');
    return res;
  },
  excluir: async id => {
    const res = await ipcRenderer.invoke('cursos:excluir', id);
    invalidateCache('cursos:');
    return res;
  }
});

contextBridge.exposeInMainWorld('matriculas', {
  ...apiCadastro('matriculas'),
  criar: async dados => {
    const res = await ipcRenderer.invoke('matriculas:criar', dados);
    invalidateCache('matriculas:');
    return res;
  },
  atualizar: async dados => {
    const res = await ipcRenderer.invoke('matriculas:atualizar', dados);
    invalidateCache('matriculas:');
    return res;
  },
  excluir: async id => {
    const res = await ipcRenderer.invoke('matriculas:excluir', id);
    invalidateCache('matriculas:');
    return res;
  },
  opcoes: () => ipcRenderer.invoke('matriculas:opcoes')
});

contextBridge.exposeInMainWorld('dashboard', {
  totais: () => ipcRenderer.invoke('dashboard:totais'),
  totaisAvancados: () => ipcRenderer.invoke('dashboard:totaisAvancados'),
  matriculasPorCurso: () => ipcRenderer.invoke('dashboard:matriculasPorCurso'),
  alunosSemMatricula: () => ipcRenderer.invoke('dashboard:alunosSemMatricula'),
  cursosSemAlunos: () => ipcRenderer.invoke('dashboard:cursosSemAlunos'),
  buscarMatriculas: (paramsOrNome, cursoId) => {
    const dados = paramsOrNome && typeof paramsOrNome === 'object'
      ? paramsOrNome
      : { nome: paramsOrNome || '', cursoId: cursoId || null };
    return ipcRenderer.invoke('dashboard:buscarMatriculas', dados);
  },
  ocupacaoPorCurso: () => ipcRenderer.invoke('dashboard:ocupacaoPorCurso'),
  atualizarVagas: (cursoId, novasVagas) => ipcRenderer.invoke('dashboard:atualizarVagas', { cursoId, novasVagas }),
  alterarCursoMatricula: (matriculaId, novoCursoId) => ipcRenderer.invoke('dashboard:alterarCursoMatricula', { matriculaId, novoCursoId }),
  opcoes: () => ipcRenderer.invoke('dashboard:opcoes'),
  listarCursos: () => ipcRenderer.invoke('dashboard:listarCursos'),
  criarAluno: dados => ipcRenderer.invoke('dashboard:criarAluno', dados),
  criarMatricula: dados => ipcRenderer.invoke('dashboard:criarMatricula', dados),
  excluirMatricula: id => ipcRenderer.invoke('dashboard:excluirMatricula', id),
  historico: (limite = 50) => ipcRenderer.invoke('dashboard:historico', { limite }),
  registrarAcao: dados => ipcRenderer.invoke('dashboard:registrarAcao', dados),
  tendenciaMatriculas: dados => ipcRenderer.invoke('dashboard:tendenciaMatriculas', dados),
  listarCursosComTurmas: () => ipcRenderer.invoke('dashboard:listarCursosComTurmas'),
  detalhesTurma: dados => ipcRenderer.invoke('dashboard:detalhesTurma', dados)
});

contextBridge.exposeInMainWorld('api', {
  listarAlunos: async () => {
    const cached = getCache('alunos:listar');
    if (cached) return cached;
    const res = await ipcRenderer.invoke('alunos:listar');
    setCache('alunos:listar', res, 300000);
    return res;
  },
  listarCursos: async () => {
    const cached = getCache('cursos:listar');
    if (cached) return cached;
    const res = await ipcRenderer.invoke('cursos:listar');
    setCache('cursos:listar', res, 300000);
    return res;
  },
  listarMatriculas: async () => {
    const cached = getCache('matriculas:listar');
    if (cached) return cached;
    const res = await ipcRenderer.invoke('matriculas:listar');
    setCache('matriculas:listar', res, 300000);
    return res;
  }
});

// Sistema de Notas e Frequência
contextBridge.exposeInMainWorld('disciplinas', {
  ...apiCadastro('disciplinas'),
  porCurso: cursoId => ipcRenderer.invoke('dashboard:disciplinasPorCurso', cursoId)
});

contextBridge.exposeInMainWorld('notas', {
  ...apiCadastro('notas'),
  listar: dados => ipcRenderer.invoke('dashboard:listarNotas', dados),
  mediaAluno: alunoId => ipcRenderer.invoke('dashboard:mediaAluno', alunoId)
});

contextBridge.exposeInMainWorld('frequencia', {
  ...apiCadastro('frequencia'),
  listar: dados => ipcRenderer.invoke('dashboard:listarFrequencia', dados),
  percentual: dados => ipcRenderer.invoke('dashboard:percentualFrequencia', dados)
});

// Calendário Acadêmico
contextBridge.exposeInMainWorld('calendario', {
  listar: dados => ipcRenderer.invoke('dashboard:listarEventos', dados),
  porMes: dados => ipcRenderer.invoke('dashboard:eventosPorMes', dados),
  criar: dados => ipcRenderer.invoke('dashboard:criarEvento', dados),
  atualizar: dados => ipcRenderer.invoke('dashboard:atualizarEvento', dados),
  excluir: id => ipcRenderer.invoke('dashboard:excluirEvento', id)
});

// Gestão de Professores
contextBridge.exposeInMainWorld('professores', {
  listar: () => ipcRenderer.invoke('dashboard:listarProfessores'),
  criar: dados => ipcRenderer.invoke('dashboard:criarProfessor', dados),
  atualizar: dados => ipcRenderer.invoke('dashboard:atualizarProfessor', dados),
  excluir: id => ipcRenderer.invoke('dashboard:excluirProfessor', id),
  disciplinasDoProfessor: professorId => ipcRenderer.invoke('dashboard:disciplinasDoProfessor', professorId)
});

contextBridge.exposeInMainWorld('aulas', {
  listar: dados => ipcRenderer.invoke('dashboard:listarAulas', dados || {}),
  criar: dados => ipcRenderer.invoke('dashboard:criarAula', dados),
  atualizar: dados => ipcRenderer.invoke('dashboard:atualizarAula', dados),
  excluir: id => ipcRenderer.invoke('dashboard:excluirAula', id)
});

// Financeiro Básico
contextBridge.exposeInMainWorld('mensalidades', {
  ...apiCadastro('mensalidades'),
  listar: dados => ipcRenderer.invoke('dashboard:listarMensalidades', dados),
  resumo: () => ipcRenderer.invoke('dashboard:resumoMensalidades'),
  inadimplencia: () => ipcRenderer.invoke('dashboard:inadimplencia')
});

// contextBridge.exposeInMainWorld('auth', {
//   login: dados => ipcRenderer.invoke('auth:login', dados),
//   abrirPrincipal: () => ipcRenderer.send('auth:abrirPrincipal'),
//   sair: () => ipcRenderer.send('auth:sair')
// });
// contextBridge.exposeInMainWorld('navegacao', {
//   abrirAlunos: () => ipcRenderer.send('navegacao:abrirAlunos'),
//   abrirCursos: () => ipcRenderer.send('navegacao:abrirCursos'),
//   abrirMatriculas: () => ipcRenderer.send('navegacao:abrirMatriculas'),
//   voltarMenu: () => ipcRenderer.send('navegacao:voltarMenu')
// });
// contextBridge.exposeInMainWorld('alunos', {
//   listar: () => ipcRenderer.invoke('alunos:listar'),
//   criar: dados => ipcRenderer.invoke('alunos:criar', dados),
//   atualizar: dados => ipcRenderer.invoke('alunos:atualizar', dados),
//   excluir: id => ipcRenderer.invoke('alunos:excluir', id)
// });
// contextBridge.exposeInMainWorld('cursos', {
//   listar: () => ipcRenderer.invoke('cursos:listar'),
//   criar: dados => ipcRenderer.invoke('cursos:criar', dados),
//   atualizar: dados => ipcRenderer.invoke('cursos:atualizar', dados),
//   excluir: id => ipcRenderer.invoke('cursos:excluir', id)
// });
// contextBridge.exposeInMainWorld('matriculas', {
//   listar: () => ipcRenderer.invoke('matriculas:listar'),
//   criar: dados => ipcRenderer.invoke('matriculas:criar', dados),
//   excluir: id => ipcRenderer.invoke('matriculas:excluir', id),
//   listarAlunos: () => ipcRenderer.invoke('matriculas:listarAlunos'),
//   listarCursos: () => ipcRenderer.invoke('matriculas:listarCursos')
// });
