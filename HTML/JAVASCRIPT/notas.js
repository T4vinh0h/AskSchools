(function () {
  let notas = [];
  let disciplinas = [];
  let cursos = [];
  let alunos = [];

  async function carregarDados() {
    try {
      const [notasRes, disciplinasRes, cursosRes, alunosRes] = await Promise.all([
        window.notas.listar(),
        window.disciplinas.listar(),
        window.api.listarCursos(),
        window.api.listarAlunos()
      ]);

      if (notasRes.ok) notas = notasRes.dados;
      if (disciplinasRes.ok) disciplinas = disciplinasRes.dados;
      if (cursosRes.ok) cursos = cursosRes.dados;
      if (alunosRes.ok) alunos = alunosRes.dados;

      preencherSelects();
      renderizarTabela();
    } catch (erro) {
      console.error('Erro ao carregar dados:', erro);
    }
  }

  function preencherSelects() {
    const filtroCurso = document.getElementById('filtroCurso');
    const filtroDisciplina = document.getElementById('filtroDisciplina');
    const notaAluno = document.getElementById('notaAluno');
    const notaDisciplina = document.getElementById('notaDisciplina');

    // Preencher cursos
    if (filtroCurso) {
      filtroCurso.innerHTML = '<option value="">Selecione um curso</option>';
      cursos.forEach(curso => {
        const option = document.createElement('option');
        option.value = curso.id;
        option.textContent = curso.nome;
        filtroCurso.appendChild(option);
      });
    }

    // Preencher disciplinas
    if (filtroDisciplina) {
      filtroDisciplina.innerHTML = '<option value="">Todas as disciplinas</option>';
      disciplinas.forEach(disciplina => {
        const option = document.createElement('option');
        option.value = disciplina.id;
        option.textContent = disciplina.nome;
        filtroDisciplina.appendChild(option);
      });
    }

    // Preencher alunos no modal
    if (notaAluno) {
      notaAluno.innerHTML = '<option value="">Selecione um aluno</option>';
      alunos.forEach(aluno => {
        const option = document.createElement('option');
        option.value = aluno.id;
        option.textContent = aluno.nome;
        notaAluno.appendChild(option);
      });
    }

    // Preencher disciplinas no modal
    if (notaDisciplina) {
      notaDisciplina.innerHTML = '<option value="">Selecione uma disciplina</option>';
      disciplinas.forEach(disciplina => {
        const option = document.createElement('option');
        option.value = disciplina.id;
        option.textContent = disciplina.nome;
        notaDisciplina.appendChild(option);
      });
    }
  }

  function renderizarTabela(filtros = {}) {
    const tbody = document.getElementById('tabelaNotas');
    if (!tbody) return;

    let notasFiltradas = [...notas];

    if (filtros.curso_id) {
      notasFiltradas = notasFiltradas.filter(n => n.curso_id == filtros.curso_id);
    }
    if (filtros.disciplina_id) {
      notasFiltradas = notasFiltradas.filter(n => n.disciplina_id == filtros.disciplina_id);
    }
    if (filtros.bimestre) {
      notasFiltradas = notasFiltradas.filter(n => n.bimestre == filtros.bimestre);
    }

    if (notasFiltradas.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" style="text-align: center; padding: 40px; color: var(--text-secondary);">
            Nenhuma nota encontrada.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = notasFiltradas.map(nota => `
      <tr>
        <td>${nota.aluno_nome}</td>
        <td>${nota.disciplina_nome}</td>
        <td>${nota.curso_nome}</td>
        <td>${nota.bimestre}º Bimestre</td>
        <td><strong>${nota.nota}</strong></td>
        <td>
          <button class="btn btn-secondary" style="padding: 4px 8px; font-size: 12px;" onclick="editarNota(${nota.id})" data-tooltip="Editar nota">
            <i class="fas fa-edit"></i>
          </button>
          <button class="btn btn-secondary" style="padding: 4px 8px; font-size: 12px; background: var(--accent-red);" onclick="excluirNota(${nota.id})" data-tooltip="Excluir nota">
            <i class="fas fa-trash"></i>
          </button>
        </td>
      </tr>
    `).join('');
  }

  function abrirModalNota(nota = null) {
    const modal = document.getElementById('modalNota');
    const title = document.getElementById('modalNotaTitle');
    const form = document.getElementById('formNota');

    if (nota) {
      title.textContent = 'Editar Nota';
      document.getElementById('notaId').value = nota.id;
      document.getElementById('notaAluno').value = nota.aluno_id;
      document.getElementById('notaDisciplina').value = nota.disciplina_id;
      document.getElementById('notaBimestre').value = nota.bimestre;
      document.getElementById('notaValor').value = nota.nota;
    } else {
      title.textContent = 'Nova Nota';
      form.reset();
      document.getElementById('notaId').value = '';
    }

    modal.classList.add('active');
  }

  function fecharModalNota() {
    const modal = document.getElementById('modalNota');
    modal.classList.remove('active');
  }

  async function salvarNota(e) {
    e.preventDefault();

    const id = document.getElementById('notaId').value;
    const aluno_id = document.getElementById('notaAluno').value;
    const disciplina_id = document.getElementById('notaDisciplina').value;
    const bimestre = document.getElementById('notaBimestre').value;
    const nota = parseFloat(document.getElementById('notaValor').value);

    if (nota < 0 || nota > 10) {
      alert('A nota deve estar entre 0 e 10.');
      return;
    }

    try {
      // Buscar matrícula do aluno
      const matriculasRes = await window.matriculas.listar();
      if (matriculasRes.ok) {
        const matricula = matriculasRes.dados.find(m => m.aluno_id == aluno_id);
        if (!matricula) {
          alert('Aluno não possui matrícula ativa.');
          return;
        }

        const dados = {
          aluno_id,
          disciplina_id,
          matricula_id: matricula.id,
          bimestre,
          nota
        };

        if (id) {
          await window.notas.atualizar({ id, ...dados });
        } else {
          await window.notas.criar(dados);
        }

        fecharModalNota();
        carregarDados();
      }
    } catch (erro) {
      console.error('Erro ao salvar nota:', erro);
      alert('Erro ao salvar nota. Verifique se já existe uma nota para este aluno/disciplina/bimestre.');
    }
  }

  function editarNota(id) {
    const nota = notas.find(n => n.id === id);
    if (nota) {
      abrirModalNota(nota);
    }
  }

  async function excluirNota(id) {
    if (!confirm('Tem certeza que deseja excluir esta nota?')) return;

    try {
      await window.notas.excluir(id);
      carregarDados();
    } catch (erro) {
      console.error('Erro ao excluir nota:', erro);
      alert('Erro ao excluir nota.');
    }
  }

  // Event Listeners
  document.addEventListener('DOMContentLoaded', () => {
    carregarDados();

    const recarregarBtn = document.getElementById('recarregar');
    if (recarregarBtn) {
      recarregarBtn.addEventListener('click', carregarDados);
    }

    const aplicarFiltrosBtn = document.getElementById('aplicarFiltros');
    if (aplicarFiltrosBtn) {
      aplicarFiltrosBtn.addEventListener('click', () => {
        const filtros = {
          curso_id: document.getElementById('filtroCurso').value,
          disciplina_id: document.getElementById('filtroDisciplina').value,
          bimestre: document.getElementById('filtroBimestre').value
        };
        renderizarTabela(filtros);
      });
    }

    const limparFiltrosBtn = document.getElementById('limparFiltros');
    if (limparFiltrosBtn) {
      limparFiltrosBtn.addEventListener('click', () => {
        document.getElementById('filtroCurso').value = '';
        document.getElementById('filtroDisciplina').value = '';
        document.getElementById('filtroBimestre').value = '';
        renderizarTabela();
      });
    }

    const formNota = document.getElementById('formNota');
    if (formNota) {
      formNota.addEventListener('submit', salvarNota);
    }

    // Botão nova nota (adicionar ao header)
    const pageHeader = document.querySelector('.page-header .actions');
    if (pageHeader) {
      const novaNotaBtn = document.createElement('button');
      novaNotaBtn.type = 'button';
      novaNotaBtn.className = 'btn btn-primary';
      novaNotaBtn.innerHTML = '<i class="fas fa-plus"></i> Nova Nota';
      novaNotaBtn.addEventListener('click', () => abrirModalNota());
      pageHeader.insertBefore(novaNotaBtn, pageHeader.firstChild);
    }
  });

  // Expor funções globalmente
  window.editarNota = editarNota;
  window.excluirNota = excluirNota;
  window.fecharModalNota = fecharModalNota;
})();
