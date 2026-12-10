(function () {
  console.log('grade-horaria.js carregado');

  let aulas = [];
  let professores = [];
  let disciplinas = [];
  let editando = false;

  async function carregarDados() {
    console.log('Iniciando carregamento de dados...');
    const caption = document.getElementById('resumo');
    if (caption) {
      caption.innerHTML = '<div class="skeleton skeleton-text"></div>Carregando registros...';
    }

    try {
      console.log('Verificando APIs...');
      console.log('window.aulas:', typeof window.aulas);
      console.log('window.professores:', typeof window.professores);
      console.log('window.disciplinas:', typeof window.disciplinas);

      // Verificar se as APIs estão disponíveis
      if (!window.aulas || !window.professores || !window.disciplinas) {
        console.error('APIs não disponíveis');
        if (caption) {
          caption.textContent = 'Erro: APIs não disponíveis.';
        }
        return;
      }

      console.log('Carregando dados do backend...');
      const [aulasRes, professoresRes, disciplinasRes] = await Promise.all([
        window.aulas.listar(),
        window.professores.listar(),
        window.disciplinas.listar()
      ]);

      console.log('Respostas:', { aulasRes, professoresRes, disciplinasRes });

      if (aulasRes && aulasRes.ok) aulas = aulasRes.dados || [];
      if (professoresRes && professoresRes.ok) professores = professoresRes.dados || [];
      if (disciplinasRes && disciplinasRes.ok) disciplinas = disciplinasRes.dados || [];

      console.log('Dados carregados:', { aulas, professores, disciplinas });

      preencherSelects();
      renderizarTabela();
      if (caption) {
        caption.textContent = `${aulas.length} registro(s) encontrado(s)`;
      }
    } catch (erro) {
      console.error('Erro ao carregar dados:', erro);
      if (caption) {
        caption.textContent = 'Erro ao carregar dados: ' + erro.message;
      }
    }
  }

  function preencherSelects() {
    const disciplinaSelect = document.getElementById('disciplina');
    const professorSelect = document.getElementById('professor');

    if (disciplinaSelect) {
      disciplinaSelect.innerHTML = '<option value="">Selecione uma disciplina</option>';
      disciplinas.forEach(disc => {
        const option = document.createElement('option');
        option.value = disc.id;
        option.textContent = `${disc.nome} (${disc.curso_nome})`;
        disciplinaSelect.appendChild(option);
      });
    }

    if (professorSelect) {
      professorSelect.innerHTML = '<option value="">Selecione um professor</option>';
      professores.forEach(prof => {
        const option = document.createElement('option');
        option.value = prof.id;
        option.textContent = prof.nome;
        professorSelect.appendChild(option);
      });
    }
  }

  function renderizarTabela() {
    const tbody = document.getElementById('lista');
    if (!tbody) return;

    if (aulas.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="8" style="text-align: center; padding: 40px; color: var(--text-secondary);">
            Nenhuma aula agendada.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = aulas.map(aula => `
      <tr>
        <td>${aula.id}</td>
        <td>${new Date(aula.data_aula).toLocaleDateString('pt-BR')}</td>
        <td>${aula.horario_inicio.substring(0, 5)} - ${aula.horario_fim.substring(0, 5)}</td>
        <td>${aula.disciplina_nome}</td>
        <td>${aula.professor_nome}</td>
        <td>${aula.turma_identificador}</td>
        <td>${aula.sala || '-'}</td>
        <td>
          <button class="btn btn-secondary" style="padding: 4px 8px; font-size: 12px;" onclick="editarAula(${aula.id})" data-tooltip="Editar aula">
            <i class="fas fa-edit"></i>
          </button>
          <button class="btn btn-secondary" style="padding: 4px 8px; font-size: 12px; background: var(--accent-red);" onclick="excluirAula(${aula.id})" data-tooltip="Excluir aula">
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
    document.getElementById('tituloFormulario').textContent = 'Nova Aula';
    document.getElementById('salvar').textContent = 'Cadastrar';
    document.getElementById('cancelar').hidden = true;
    editando = false;
  }

  function editarAula(id) {
    const aula = aulas.find(a => a.id === id);
    if (!aula) return;

    const form = document.getElementById('formulario');
    document.getElementById('tituloFormulario').textContent = 'Editar Aula';
    document.getElementById('disciplina').value = aula.disciplina_id;
    document.getElementById('professor').value = aula.professor_id;
    document.getElementById('turma').value = aula.turma_identificador;
    document.getElementById('data_aula').value = aula.data_aula;
    document.getElementById('horario_inicio').value = aula.horario_inicio.substring(0, 5);
    document.getElementById('horario_fim').value = aula.horario_fim.substring(0, 5);
    document.getElementById('sala').value = aula.sala || '';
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
    const disciplina_id = form.disciplina_id.value;
    const professor_id = form.professor_id.value;
    const turma_identificador = form.turma_identificador.value;
    const data_aula = form.data_aula.value;
    const horario_inicio = form.horario_inicio.value;
    const horario_fim = form.horario_fim.value;
    const sala = form.sala.value;

    const dados = {
      disciplina_id: parseInt(disciplina_id),
      professor_id: parseInt(professor_id),
      turma_identificador,
      data_aula,
      horario_inicio,
      horario_fim,
      sala
    };

    const mensagem = document.getElementById('mensagem');

    try {
      if (id) {
        await window.aulas.atualizar({ id: parseInt(id), ...dados });
        mensagem.textContent = 'Aula atualizada com sucesso!';
        mensagem.style.color = 'var(--accent-green)';
      } else {
        await window.aulas.criar(dados);
        mensagem.textContent = 'Aula cadastrada com sucesso!';
        mensagem.style.color = 'var(--accent-green)';
      }

      limparFormulario();
      delete form.dataset.id;
      carregarDados();

      setTimeout(() => {
        mensagem.textContent = '';
      }, 3000);
    } catch (erro) {
      console.error('Erro ao salvar aula:', erro);
      mensagem.textContent = 'Erro ao salvar aula.';
      mensagem.style.color = 'var(--accent-red)';
    }
  }

  async function excluirAula(id) {
    if (!confirm('Tem certeza que deseja excluir esta aula?')) return;

    const mensagem = document.getElementById('mensagem');

    try {
      await window.aulas.excluir(id);
      mensagem.textContent = 'Aula excluída com sucesso!';
      mensagem.style.color = 'var(--accent-green)';
      carregarDados();

      setTimeout(() => {
        mensagem.textContent = '';
      }, 3000);
    } catch (erro) {
      console.error('Erro ao excluir aula:', erro);
      mensagem.textContent = 'Erro ao excluir aula.';
      mensagem.style.color = 'var(--accent-red)';
    }
  }

  function exportarCSV() {
    if (aulas.length === 0) {
      alert('Não há dados para exportar.');
      return;
    }

    const cabecalho = ['ID', 'Data', 'Horário', 'Disciplina', 'Professor', 'Turma', 'Sala'];
    const linhas = aulas.map(a => [
      a.id,
      `"${new Date(a.data_aula).toLocaleDateString('pt-BR')}"`,
      `"${a.horario_inicio.substring(0, 5)} - ${a.horario_fim.substring(0, 5)}"`,
      `"${a.disciplina_nome}"`,
      `"${a.professor_nome}"`,
      `"${a.turma_identificador}"`,
      `"${a.sala || ''}"`
    ]);

    const csv = [cabecalho.join(','), ...linhas.map(l => l.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'aulas.csv';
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
  window.editarAula = editarAula;
  window.excluirAula = excluirAula;
})();
