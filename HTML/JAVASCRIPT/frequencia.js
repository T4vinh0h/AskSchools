(function () {
  let frequencias = [];
  let disciplinas = [];
  let alunos = [];

  async function carregarDados() {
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
    } catch (erro) {
      console.error('Erro ao carregar dados:', erro);
    }
  }

  function preencherSelects() {
    const filtroAluno = document.getElementById('filtroAluno');
    const filtroDisciplina = document.getElementById('filtroDisciplina');
    const frequenciaAluno = document.getElementById('frequenciaAluno');
    const frequenciaDisciplina = document.getElementById('frequenciaDisciplina');

    // Preencher alunos
    if (filtroAluno) {
      filtroAluno.innerHTML = '<option value="">Todos os alunos</option>';
      alunos.forEach(aluno => {
        const option = document.createElement('option');
        option.value = aluno.id;
        option.textContent = aluno.nome;
        filtroAluno.appendChild(option);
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
    if (frequenciaAluno) {
      frequenciaAluno.innerHTML = '<option value="">Selecione um aluno</option>';
      alunos.forEach(aluno => {
        const option = document.createElement('option');
        option.value = aluno.id;
        option.textContent = aluno.nome;
        frequenciaAluno.appendChild(option);
      });
    }

    // Preencher disciplinas no modal
    if (frequenciaDisciplina) {
      frequenciaDisciplina.innerHTML = '<option value="">Selecione uma disciplina</option>';
      disciplinas.forEach(disciplina => {
        const option = document.createElement('option');
        option.value = disciplina.id;
        option.textContent = disciplina.nome;
        frequenciaDisciplina.appendChild(option);
      });
    }
  }

  function renderizarTabela(filtros = {}) {
    const tbody = document.getElementById('tabelaFrequencia');
    if (!tbody) return;

    let frequenciasFiltradas = [...frequencias];

    if (filtros.aluno_id) {
      frequenciasFiltradas = frequenciasFiltradas.filter(f => f.aluno_id == filtros.aluno_id);
    }
    if (filtros.disciplina_id) {
      frequenciasFiltradas = frequenciasFiltradas.filter(f => f.disciplina_id == filtros.disciplina_id);
    }
    if (filtros.data_inicio) {
      frequenciasFiltradas = frequenciasFiltradas.filter(f => f.data_aula >= filtros.data_inicio);
    }
    if (filtros.data_fim) {
      frequenciasFiltradas = frequenciasFiltradas.filter(f => f.data_aula <= filtros.data_fim);
    }

    if (frequenciasFiltradas.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="5" style="text-align: center; padding: 40px; color: var(--text-secondary);">
            Nenhum registro de frequência encontrado.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = frequenciasFiltradas.map(freq => `
      <tr>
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

  function abrirModalFrequencia(frequencia = null) {
    const modal = document.getElementById('modalFrequencia');
    const title = document.getElementById('modalFrequenciaTitle');
    const form = document.getElementById('formFrequencia');

    if (frequencia) {
      title.textContent = 'Editar Frequência';
      document.getElementById('frequenciaId').value = frequencia.id;
      document.getElementById('frequenciaAluno').value = frequencia.aluno_id;
      document.getElementById('frequenciaDisciplina').value = frequencia.disciplina_id;
      document.getElementById('frequenciaData').value = frequencia.data_aula;
      document.getElementById('frequenciaPresente').value = frequencia.presente.toString();
    } else {
      title.textContent = 'Nova Frequência';
      form.reset();
      document.getElementById('frequenciaId').value = '';
      // Data padrão: hoje
      document.getElementById('frequenciaData').value = new Date().toISOString().split('T')[0];
    }

    modal.classList.add('active');
  }

  function fecharModalFrequencia() {
    const modal = document.getElementById('modalFrequencia');
    modal.classList.remove('active');
  }

  async function salvarFrequencia(e) {
    e.preventDefault();

    const id = document.getElementById('frequenciaId').value;
    const aluno_id = document.getElementById('frequenciaAluno').value;
    const disciplina_id = document.getElementById('frequenciaDisciplina').value;
    const data_aula = document.getElementById('frequenciaData').value;
    const presente = document.getElementById('frequenciaPresente').value === 'true';

    const dados = {
      aluno_id,
      disciplina_id,
      data_aula,
      presente
    };

    try {
      if (id) {
        await window.frequencia.atualizar({ id, ...dados });
      } else {
        await window.frequencia.criar(dados);
      }

      fecharModalFrequencia();
      carregarDados();
    } catch (erro) {
      console.error('Erro ao salvar frequência:', erro);
      alert('Erro ao salvar frequência. Verifique se já existe um registro para este aluno/disciplina/data.');
    }
  }

  function editarFrequencia(id) {
    const frequencia = frequencias.find(f => f.id === id);
    if (frequencia) {
      abrirModalFrequencia(frequencia);
    }
  }

  async function excluirFrequencia(id) {
    if (!confirm('Tem certeza que deseja excluir este registro de frequência?')) return;

    try {
      await window.frequencia.excluir(id);
      carregarDados();
    } catch (erro) {
      console.error('Erro ao excluir frequência:', erro);
      alert('Erro ao excluir frequência.');
    }
  }

  // Event Listeners
  document.addEventListener('DOMContentLoaded', () => {
    carregarDados();

    const novaFrequenciaBtn = document.getElementById('novaFrequencia');
    if (novaFrequenciaBtn) {
      novaFrequenciaBtn.addEventListener('click', () => abrirModalFrequencia());
    }

    const recarregarBtn = document.getElementById('recarregar');
    if (recarregarBtn) {
      recarregarBtn.addEventListener('click', carregarDados);
    }

    const aplicarFiltrosBtn = document.getElementById('aplicarFiltros');
    if (aplicarFiltrosBtn) {
      aplicarFiltrosBtn.addEventListener('click', () => {
        const filtros = {
          aluno_id: document.getElementById('filtroAluno').value,
          disciplina_id: document.getElementById('filtroDisciplina').value,
          data_inicio: document.getElementById('filtroDataInicio').value,
          data_fim: document.getElementById('filtroDataFim').value
        };
        renderizarTabela(filtros);
      });
    }

    const limparFiltrosBtn = document.getElementById('limparFiltros');
    if (limparFiltrosBtn) {
      limparFiltrosBtn.addEventListener('click', () => {
        document.getElementById('filtroAluno').value = '';
        document.getElementById('filtroDisciplina').value = '';
        document.getElementById('filtroDataInicio').value = '';
        document.getElementById('filtroDataFim').value = '';
        renderizarTabela();
      });
    }

    const formFrequencia = document.getElementById('formFrequencia');
    if (formFrequencia) {
      formFrequencia.addEventListener('submit', salvarFrequencia);
    }
  });

  // Expor funções globalmente
  window.editarFrequencia = editarFrequencia;
  window.excluirFrequencia = excluirFrequencia;
  window.fecharModalFrequencia = fecharModalFrequencia;
})();
