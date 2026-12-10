(function () {
  const loadedScripts = new Set();

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      if (loadedScripts.has(src)) {
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.src = src;
      script.defer = true;

      script.onload = () => {
        loadedScripts.add(src);
        resolve();
      };

      script.onerror = () => {
        reject(new Error(`Failed to load script: ${src}`));
      };

      document.head.appendChild(script);
    });
  }

  async function loadModule(moduleName) {
    const scriptMap = {
      'notas': 'JAVASCRIPT/notas.js',
      'frequencia': 'JAVASCRIPT/frequencia.js',
      'boletim': 'JAVASCRIPT/boletim.js',
      'professores': 'JAVASCRIPT/professores.js',
      'grade-horaria': 'JAVASCRIPT/grade-horaria.js',
      'financeiro': 'JAVASCRIPT/financeiro.js',
      'calendario': 'JAVASCRIPT/calendario.js',
      'command-palette': 'JAVASCRIPT/command-palette.js',
      'exportador': 'JAVASCRIPT/exportador.js',
      'cache': 'JAVASCRIPT/cache.js',
      'virtual-scroll': 'JAVASCRIPT/virtual-scroll.js',
      'logger': 'JAVASCRIPT/logger.js'
    };

    const src = scriptMap[moduleName];
    if (!src) {
      console.warn(`Módulo não encontrado: ${moduleName}`);
      return;
    }

    try {
      await loadScript(src);
    } catch (erro) {
      console.error(`Erro ao carregar módulo ${moduleName}:`, erro);
    }
  }

  function loadPageScripts(pageName) {
    const pageScripts = {
      'notas': ['notas'],
      'frequencia': ['frequencia'],
      'boletim': ['boletim'],
      'professores': ['professores'],
      'grade_horaria': ['grade-horaria'],
      'financeiro': ['financeiro'],
      'dashboard-executivo': ['calendario', 'command-palette', 'cursos-dashboard'],
      'alunos': ['exportador'],
      'cursos': ['exportador'],
      'matriculas': ['exportador'],
      'indicadores': ['cache']
    };

    const scripts = pageScripts[pageName] || [];
    scripts.forEach(script => loadModule(script));
  }

  window.lazyLoader = {
    loadScript,
    loadModule,
    loadPageScripts
  };
})();
