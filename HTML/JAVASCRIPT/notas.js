(function () {
  let notas = [];
  let disciplinas = [];
  let cursos = [];
  let alunos = [];
  let editando = false;

  async function carregarDados() {
    const caption = document.getElementById('resumo');
    if (caption) {
      caption.innerHTML = '<div class="skeleton skeleton-text"></div>Carregando registros...';
    }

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
      if (caption) {
        caption.textContent = `${notas.length} registro(s) encontrado(s)`;
      }
    } catch (erro) {
      console.error('Erro ao carregar dados:', erro);
      if (caption) {
        caption.textContent = 'Erro ao carregar dados.';
      }
    }
  }

  function preencherSelects() {
    const alunoSelect = document.getElementById('aluno');
    const disciplinaSelect = document.getElementById('disciplina');

    if (alunoSelect) {
      alunoSelect.innerHTML = '<option value="">Selecione um aluno</option>';
      alunos.forEach(aluno => {
        const option = document.createElement('option');
        option.value = aluno.id;
        option.textContent = aluno.nome;
        alunoSelect.appendChild(option);
      });
    }

    if (disciplinaSelect) {
      disciplinaSelect.innerHTML = '<option value="">Selecione uma disciplina</option>';
      disciplinas.forEach(disciplina => {
        const option = document.createElement('option');
        option.value = disciplina.id;
        option.textContent = disciplina.nome;
        disciplinaSelect.appendChild(option);
      });
    }
  }

  function renderizarTabela() {
    const tbody = document.getElementById('lista');
    if (!tbody) return;

    if (notas.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align: center; padding: 40px; color: var(--text-secondary);">
            Nenhuma nota encontrada.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = notas.map(nota => `
      <tr>
        <td>${nota.id}</td>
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

  function limparFormulario() {
    const form = document.getElementById('formulario');
    if (form) {
      form.reset();
    }
    document.getElementById('tituloFormulario').textContent = 'Nova Nota';
    document.getElementById('salvar').textContent = 'Cadastrar';
    document.getElementById('cancelar').hidden = true;
    editando = false;
  }

  function editarNota(id) {
    const nota = notas.find(n => n.id === id);
    if (!nota) return;

    const form = document.getElementById('formulario');
    document.getElementById('tituloFormulario').textContent = 'Editar Nota';
    document.getElementById('aluno').value = nota.aluno_id;
    document.getElementById('disciplina').value = nota.disciplina_id;
    document.getElementById('bimestre').value = nota.bimestre;
    document.getElementById('nota').value = nota.nota;
    document.getElementById('salvar').textContent = 'Salvar alterações';
    document.getElementById('cancelar').hidden = false;
    editando = true;

    form.dataset.id = id;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function salvar(e) {
    e.preventDefault();

    const form = e.target;
    const id = form.dataset.id;
    const aluno_id = form.aluno_id.value;
    const disciplina_id = form.disciplina_id.value;
    const bimestre = form.bimestre.value;
    const nota = parseFloat(form.nota.value);

    if (nota < 0 || nota > 10) {
      const mensagem = document.getElementById('mensagem');
      mensagem.textContent = 'A nota deve estar entre 0 e 10.';
      mensagem.style.color = 'var(--accent-red)';
      return;
    }

    try {
      const matriculasRes = await window.matriculas.listar();
      if (matriculasRes.ok) {
        const matricula = matriculasRes.dados.find(m => m.aluno_id == aluno_id);
        if (!matricula) {
          const mensagem = document.getElementById('mensagem');
          mensagem.textContent = 'Aluno não possui matrícula ativa.';
          mensagem.style.color = 'var(--accent-red)';
          return;
        }

        const dados = {
          aluno_id: parseInt(aluno_id),
          disciplina_id: parseInt(disciplina_id),
          matricula_id: matricula.id,
          bimestre,
          nota
        };

        const mensagem = document.getElementById('mensagem');

        if (id) {
          await window.notas.atualizar({ id: parseInt(id), ...dados });
          mensagem.textContent = 'Nota atualizada com sucesso!';
          mensagem.style.color = 'var(--accent-green)';
        } else {
          await window.notas.criar(dados);
          mensagem.textContent = 'Nota cadastrada com sucesso!';
          mensagem.style.color = 'var(--accent-green)';
        }

        limparFormulario();
        delete form.dataset.id;
        carregarDados();

        setTimeout(() => {
          mensagem.textContent = '';
        }, 3000);
      }
    } catch (erro) {
      console.error('Erro ao salvar nota:', erro);
      const mensagem = document.getElementById('mensagem');
      mensagem.textContent = 'Erro ao salvar nota. Verifique se já existe uma nota para este aluno/disciplina/bimestre.';
      mensagem.style.color = 'var(--accent-red)';
    }
  }

  async function excluirNota(id) {
    if (!confirm('Tem certeza que deseja excluir esta nota?')) return;

    const mensagem = document.getElementById('mensagem');

    try {
      await window.notas.excluir(id);
      mensagem.textContent = 'Nota excluída com sucesso!';
      mensagem.style.color = 'var(--accent-green)';
      carregarDados();

      setTimeout(() => {
        mensagem.textContent = '';
      }, 3000);
    } catch (erro) {
      console.error('Erro ao excluir nota:', erro);
      mensagem.textContent = 'Erro ao excluir nota.';
      mensagem.style.color = 'var(--accent-red)';
    }
  }

  function exportarCSV() {
    if (notas.length === 0) {
      alert('Não há dados para exportar.');
      return;
    }

    const cabecalho = ['ID', 'Aluno', 'Disciplina', 'Curso', 'Bimestre', 'Nota'];
    const linhas = notas.map(n => [
      n.id,
      `"${n.aluno_nome}"`,
      `"${n.disciplina_nome}"`,
      `"${n.curso_nome}"`,
      n.bimestre,
      n.nota
    ]);

    const csv = [cabecalho.join(','), ...linhas.map(l => l.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'notas.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  function imprimirRelatorio() {
    window.print();
  }

  // Event Listeners
  document.addEventListener('DOMContentLoaded', () => {
    carregarDados();

    const form = document.getElementById('formulario');
    if (form) {
      form.addEventListener('submit', salvar);
    }

    const cancelarBtn = document.getElementById('cancelar');
    if (cancelarBtn) {
      cancelarBtn.addEventListener('click', limparFormulario);
    }

    const recarregarBtn = document.getElementById('recarregar');
    if (recarregarBtn) {
      recarregarBtn.addEventListener('click', carregarDados);
    }

    const exportarCSVBtn = document.getElementById('exportarCSV');
    if (exportarCSVBtn) {
      exportarCSVBtn.addEventListener('click', exportarCSV);
    }

    const imprimirRelatorioBtn = document.getElementById('imprimirRelatorio');
    if (imprimirRelatorioBtn) {
      imprimirRelatorioBtn.addEventListener('click', imprimirRelatorio);
    }
  });

  // Expor funções globalmente
  window.editarNota = editarNota;
  window.excluirNota = excluirNota;
})();
