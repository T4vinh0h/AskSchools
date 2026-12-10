(function () {
  const commandPalette = document.getElementById('commandPalette');
  const commandInput = document.getElementById('commandInput');
  const commandResults = document.querySelector('.command-results');

  if (!commandPalette || !commandInput || !commandResults) return;

  let isOpen = false;
  let selectedIndex = 0;
  let alunos = [];
  let cursos = [];
  let matriculas = [];

  function toggleCommandPalette() {
    isOpen = !isOpen;
    if (isOpen) {
      commandPalette.classList.add('active');
      commandInput.focus();
      selectedIndex = 0;
    } else {
      commandPalette.classList.remove('active');
      commandInput.value = '';
      commandResults.innerHTML = '';
    }
  }

  function closeCommandPalette() {
    isOpen = false;
    commandPalette.classList.remove('active');
    commandInput.value = '';
    commandResults.innerHTML = '';
  }

  async function carregarDados() {
    try {
      const [alunosRes, cursosRes, matriculasRes] = await Promise.all([
        window.api.listarAlunos(),
        window.api.listarCursos(),
        window.api.listarMatriculas()
      ]);

      if (alunosRes.ok) alunos = alunosRes.dados;
      if (cursosRes.ok) cursos = cursosRes.dados;
      if (matriculasRes.ok) matriculas = matriculasRes.dados;
    } catch (error) {
      console.error('Erro ao carregar dados para busca:', error);
    }
  }

  function fuzzySearch(termo, lista, campos) {
    const termoLower = termo.toLowerCase();
    return lista.filter(item => {
      return campos.some(campo => {
        const valor = String(item[campo] || '').toLowerCase();
        return valor.includes(termoLower);
      });
    });
  }

  function renderizarResultados(termo) {
    if (!termo || termo.length < 2) {
      commandResults.innerHTML = `
        <div class="command-item">
          <div class="command-item-icon">
            <i class="fas fa-search"></i>
          </div>
          <div class="command-item-text">
            <div class="command-item-title">Buscar Aluno</div>
            <div class="command-item-subtitle">Digite CPF, RA ou nome</div>
          </div>
          <div class="command-shortcut">Ctrl+K</div>
        </div>
        <div class="command-item">
          <div class="command-item-icon">
            <i class="fas fa-plus"></i>
          </div>
          <div class="command-item-text">
            <div class="command-item-title">Nova Matrícula</div>
            <div class="command-item-subtitle">Criar nova matrícula</div>
          </div>
        </div>
      `;
      return;
    }

    const alunosEncontrados = fuzzySearch(termo, alunos, ['nome', 'email', 'cpf']);
    const cursosEncontrados = fuzzySearch(termo, cursos, ['nome', 'descricao']);
    const matriculasEncontrados = fuzzySearch(termo, matriculas, ['aluno_nome', 'curso_nome']);

    let html = '';

    if (alunosEncontrados.length > 0) {
      html += `<div class="command-category">Alunos (${alunosEncontrados.length})</div>`;
      alunosEncontrados.slice(0, 5).forEach((aluno, idx) => {
        html += `
          <div class="command-item" data-type="aluno" data-id="${aluno.id}" data-index="${idx}">
            <div class="command-item-icon">
              <i class="fas fa-user"></i>
            </div>
            <div class="command-item-text">
              <div class="command-item-title">${aluno.nome}</div>
              <div class="command-item-subtitle">${aluno.email || ''}</div>
            </div>
          </div>
        `;
      });
    }

    if (cursosEncontrados.length > 0) {
      html += `<div class="command-category">Cursos (${cursosEncontrados.length})</div>`;
      cursosEncontrados.slice(0, 5).forEach((curso, idx) => {
        html += `
          <div class="command-item" data-type="curso" data-id="${curso.id}" data-index="${idx}">
            <div class="command-item-icon">
              <i class="fas fa-book"></i>
            </div>
            <div class="command-item-text">
              <div class="command-item-title">${curso.nome}</div>
              <div class="command-item-subtitle">${curso.carga_horaria}h</div>
            </div>
          </div>
        `;
      });
    }

    if (matriculasEncontrados.length > 0) {
      html += `<div class="command-category">Matrículas (${matriculasEncontrados.length})</div>`;
      matriculasEncontrados.slice(0, 5).forEach((matricula, idx) => {
        html += `
          <div class="command-item" data-type="matricula" data-id="${matricula.id}" data-index="${idx}">
            <div class="command-item-icon">
              <i class="fas fa-id-card"></i>
            </div>
            <div class="command-item-text">
              <div class="command-item-title">${matricula.aluno_nome}</div>
              <div class="command-item-subtitle">${matricula.curso_nome}</div>
            </div>
          </div>
        `;
      });
    }

    if (!html) {
      html = `
        <div class="command-item">
          <div class="command-item-icon">
            <i class="fas fa-info-circle"></i>
          </div>
          <div class="command-item-text">
            <div class="command-item-title">Nenhum resultado</div>
            <div class="command-item-subtitle">Tente outro termo</div>
          </div>
        </div>
      `;
    }

    commandResults.innerHTML = html;
    selectedIndex = 0;
    atualizarSelecao();
  }

  function atualizarSelecao() {
    const items = commandResults.querySelectorAll('.command-item[data-type]');
    items.forEach((item, idx) => {
      if (idx === selectedIndex) {
        item.classList.add('selected');
      } else {
        item.classList.remove('selected');
      }
    });
  }

  function selecionarItem() {
    const items = commandResults.querySelectorAll('.command-item[data-type]');
    if (selectedIndex >= 0 && selectedIndex < items.length) {
      const item = items[selectedIndex];
      const type = item.dataset.type;
      const id = item.dataset.id;

      if (type === 'aluno') {
        window.location.href = 'alunos.html';
      } else if (type === 'curso') {
        window.location.href = 'cursos.html';
      } else if (type === 'matricula') {
        window.location.href = 'matriculas.html';
      }

      closeCommandPalette();
    }
  }

  commandInput.addEventListener('input', (e) => {
    renderizarResultados(e.target.value);
  });

  commandInput.addEventListener('keydown', (e) => {
    const items = commandResults.querySelectorAll('.command-item[data-type]');

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      selectedIndex = Math.min(selectedIndex + 1, items.length - 1);
      atualizarSelecao();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      selectedIndex = Math.max(selectedIndex - 1, 0);
      atualizarSelecao();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      selecionarItem();
    } else if (e.key === 'Escape') {
      closeCommandPalette();
    }
  });

  commandResults.addEventListener('click', (e) => {
    const item = e.target.closest('.command-item[data-type]');
    if (item) {
      const type = item.dataset.type;
      const id = item.dataset.id;

      if (type === 'aluno') {
        window.location.href = 'alunos.html';
      } else if (type === 'curso') {
        window.location.href = 'cursos.html';
      } else if (type === 'matricula') {
        window.location.href = 'matriculas.html';
      }

      closeCommandPalette();
    }
  });

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
      e.preventDefault();
      toggleCommandPalette();
    }
  });

  commandPalette.addEventListener('click', (e) => {
    if (e.target === commandPalette) {
      closeCommandPalette();
    }
  });

  carregarDados();
})();
