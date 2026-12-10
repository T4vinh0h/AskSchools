(function () {
  let frequencias = [];
  let disciplinas = [];
  let alunos = [];
  let editando = false;

  async function carregarDados() {
    const caption = document.getElementById('resumo');
    if (caption) {
      caption.innerHTML = '<div class="skeleton skeleton-text"></div>Carregando registros...';
    }

    try {
      const [frequenciasRes, disciplinasRes, alunosRes] = await Promise.all([
        window.frequencia.listar(),
        window.disciplinas.listar(),
        window.api.listarAlunos()
      ]);

      if (frequenciasRes.ok) frequencias = frequenciasRes.dados;
      if (disciplinasRes.ok) disciplinas = disciplinasRes.dados;
      if (alunosRes.ok) alunos = alunosRes.dados;

      preencherSelects();
      renderizarTabela();
      if (caption) {
        caption.textContent = `${frequencias.length} registro(s) encontrado(s)`;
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

    if (frequencias.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" style="text-align: center; padding: 40px; color: var(--text-secondary);">
            Nenhum registro de frequência encontrado.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = frequencias.map(freq => `
      <tr>
        <td>${freq.id}</td>
        <td>${freq.aluno_nome}</td>
        <td>${freq.disciplina_nome}</td>
        <td>${new Date(freq.data_aula).toLocaleDateString('pt-BR')}</td>
        <td>
          <span style="color: ${freq.presente ? 'var(--accent-green)' : 'var(--accent-red)'}; font-weight: 600;">
            ${freq.presente ? 'Presente' : 'Ausente'}
          </span>
        </td>
        <td>
          <button class="btn btn-secondary" style="padding: 4px 8px; font-size: 12px;" onclick="editarFrequencia(${freq.id})" data-tooltip="Editar frequência">
            <i class="fas fa-edit"></i>
          </button>
          <button class="btn btn-secondary" style="padding: 4px 8px; font-size: 12px; background: var(--accent-red);" onclick="excluirFrequencia(${freq.id})" data-tooltip="Excluir frequência">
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
    document.getElementById('tituloFormulario').textContent = 'Nova Frequência';
    document.getElementById('salvar').textContent = 'Cadastrar';
    document.getElementById('cancelar').hidden = true;
    editando = false;
  }

  function editarFrequencia(id) {
    const frequencia = frequencias.find(f => f.id === id);
    if (!frequencia) return;

    const form = document.getElementById('formulario');
    document.getElementById('tituloFormulario').textContent = 'Editar Frequência';
    document.getElementById('aluno').value = frequencia.aluno_id;
    document.getElementById('disciplina').value = frequencia.disciplina_id;
    document.getElementById('data_aula').value = frequencia.data_aula;
    document.getElementById('presente').value = frequencia.presente.toString();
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
    const data_aula = form.data_aula.value;
    const presente = form.presente.value === 'true';

    const dados = {
      aluno_id: parseInt(aluno_id),
      disciplina_id: parseInt(disciplina_id),
      data_aula,
      presente
    };

    const mensagem = document.getElementById('mensagem');

    try {
      if (id) {
        await window.frequencia.atualizar({ id: parseInt(id), ...dados });
        mensagem.textContent = 'Frequência atualizada com sucesso!';
        mensagem.style.color = 'var(--accent-green)';
      } else {
        await window.frequencia.criar(dados);
        mensagem.textContent = 'Frequência cadastrada com sucesso!';
        mensagem.style.color = 'var(--accent-green)';
      }

      limparFormulario();
      delete form.dataset.id;
      carregarDados();

      setTimeout(() => {
        mensagem.textContent = '';
      }, 3000);
    } catch (erro) {
      console.error('Erro ao salvar frequência:', erro);
      mensagem.textContent = 'Erro ao salvar frequência. Verifique se já existe um registro para este aluno/disciplina/data.';
      mensagem.style.color = 'var(--accent-red)';
    }
  }

  async function excluirFrequencia(id) {
    if (!confirm('Tem certeza que deseja excluir este registro de frequência?')) return;

    const mensagem = document.getElementById('mensagem');

    try {
      await window.frequencia.excluir(id);
      mensagem.textContent = 'Frequência excluída com sucesso!';
      mensagem.style.color = 'var(--accent-green)';
      carregarDados();

      setTimeout(() => {
        mensagem.textContent = '';
      }, 3000);
    } catch (erro) {
      console.error('Erro ao excluir frequência:', erro);
      mensagem.textContent = 'Erro ao excluir frequência.';
      mensagem.style.color = 'var(--accent-red)';
    }
  }

  function exportarCSV() {
    if (frequencias.length === 0) {
      alert('Não há dados para exportar.');
      return;
    }

    const cabecalho = ['ID', 'Aluno', 'Disciplina', 'Data da Aula', 'Presente'];
    const linhas = frequencias.map(f => [
      f.id,
      `"${f.aluno_nome}"`,
      `"${f.disciplina_nome}"`,
      `"${new Date(f.data_aula).toLocaleDateString('pt-BR')}"`,
      f.presente ? 'Sim' : 'Não'
    ]);

    const csv = [cabecalho.join(','), ...linhas.map(l => l.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'frequencia.csv';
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
  window.editarFrequencia = editarFrequencia;
  window.excluirFrequencia = excluirFrequencia;
})();
