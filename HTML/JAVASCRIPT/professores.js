(function () {
  let professores = [];
  let editando = false;

  async function carregarDados() {
    const caption = document.getElementById('resumo');
    if (caption) {
      caption.innerHTML = '<div class="skeleton skeleton-text"></div>Carregando registros...';
    }

    try {
      const res = await window.professores.listar();
      if (res.ok) {
        professores = res.dados;
        renderizarTabela();
        if (caption) {
          caption.textContent = `${professores.length} registro(s) encontrado(s)`;
        }
      }
    } catch (erro) {
      console.error('Erro ao carregar professores:', erro);
      if (caption) {
        caption.textContent = 'Erro ao carregar dados.';
      }
    }
  }

  function renderizarTabela() {
    const tbody = document.getElementById('lista');
    if (!tbody) return;

    if (professores.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" style="text-align: center; padding: 40px; color: var(--text-secondary);">
            Nenhum professor cadastrado.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = professores.map(prof => `
      <tr>
        <td>${prof.id}</td>
        <td><strong>${prof.nome}</strong></td>
        <td>${prof.email}</td>
        <td>${prof.telefone || '-'}</td>
        <td>${prof.especialidade || '-'}</td>
        <td>
          <button class="btn btn-secondary" style="padding: 4px 8px; font-size: 12px;" onclick="verDisciplinas(${prof.id})" data-tooltip="Ver disciplinas">
            <i class="fas fa-book"></i>
          </button>
          <button class="btn btn-secondary" style="padding: 4px 8px; font-size: 12px;" onclick="editarProfessor(${prof.id})" data-tooltip="Editar professor">
            <i class="fas fa-edit"></i>
          </button>
          <button class="btn btn-secondary" style="padding: 4px 8px; font-size: 12px; background: var(--accent-red);" onclick="excluirProfessor(${prof.id})" data-tooltip="Excluir professor">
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
    document.getElementById('tituloFormulario').textContent = 'Novo Professor';
    document.getElementById('salvar').textContent = 'Cadastrar';
    document.getElementById('cancelar').hidden = true;
    editando = false;
  }

  function editarProfessor(id) {
    const professor = professores.find(p => p.id === id);
    if (!professor) return;

    const form = document.getElementById('formulario');
    document.getElementById('tituloFormulario').textContent = 'Editar Professor';
    document.getElementById('nome').value = professor.nome;
    document.getElementById('email').value = professor.email;
    document.getElementById('telefone').value = professor.telefone || '';
    document.getElementById('cpf').value = professor.cpf || '';
    document.getElementById('especialidade').value = professor.especialidade || '';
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
    const nome = form.nome.value;
    const email = form.email.value;
    const telefone = form.telefone.value;
    const cpf = form.cpf.value;
    const especialidade = form.especialidade.value;

    const dados = { nome, email, telefone, cpf, especialidade };
    const mensagem = document.getElementById('mensagem');

    try {
      if (id) {
        await window.professores.atualizar({ id: parseInt(id), ...dados });
        mensagem.textContent = 'Professor atualizado com sucesso!';
        mensagem.style.color = 'var(--accent-green)';
      } else {
        await window.professores.criar(dados);
        mensagem.textContent = 'Professor cadastrado com sucesso!';
        mensagem.style.color = 'var(--accent-green)';
      }

      limparFormulario();
      delete form.dataset.id;
      carregarDados();

      setTimeout(() => {
        mensagem.textContent = '';
      }, 3000);
    } catch (erro) {
      console.error('Erro ao salvar professor:', erro);
      mensagem.textContent = 'Erro ao salvar professor. Verifique se o e-mail já está cadastrado.';
      mensagem.style.color = 'var(--accent-red)';
    }
  }

  async function excluirProfessor(id) {
    if (!confirm('Tem certeza que deseja excluir este professor?')) return;

    const mensagem = document.getElementById('mensagem');

    try {
      await window.professores.excluir(id);
      mensagem.textContent = 'Professor excluído com sucesso!';
      mensagem.style.color = 'var(--accent-green)';
      carregarDados();

      setTimeout(() => {
        mensagem.textContent = '';
      }, 3000);
    } catch (erro) {
      console.error('Erro ao excluir professor:', erro);
      mensagem.textContent = 'Erro ao excluir professor.';
      mensagem.style.color = 'var(--accent-red)';
    }
  }

  async function verDisciplinas(professorId) {
    const professor = professores.find(p => p.id === professorId);
    if (!professor) return;

    const modal = document.getElementById('modalDisciplinas');
    const title = document.getElementById('modalDisciplinasTitle');
    const container = document.getElementById('listaDisciplinasProfessor');

    title.textContent = `Disciplinas - ${professor.nome}`;
    container.innerHTML = '<div class="skeleton skeleton-text"></div>Carregando...';
    modal.classList.add('active');

    try {
      const res = await window.professores.disciplinasDoProfessor(professorId);
      if (res.ok && res.dados.length > 0) {
        container.innerHTML = res.dados.map(d => `
          <div style="padding: 12px; background: rgba(255,255,255,0.03); border-radius: 8px; margin-bottom: 8px;">
            <div style="font-weight: 600; color: var(--text-primary);">${d.nome}</div>
            <div style="font-size: 12px; color: var(--text-secondary); margin-top: 4px;">
              ${d.curso_nome} • ${d.carga_horaria}h • ${d.periodo_letivo}
            </div>
          </div>
        `).join('');
      } else {
        container.innerHTML = '<p style="color: var(--text-secondary);">Nenhuma disciplina vinculada.</p>';
      }
    } catch (erro) {
      console.error('Erro ao carregar disciplinas:', erro);
      container.innerHTML = '<p style="color: var(--accent-red);">Erro ao carregar disciplinas.</p>';
    }
  }

  function fecharModalDisciplinas() {
    const modal = document.getElementById('modalDisciplinas');
    modal.classList.remove('active');
  }

  function exportarCSV() {
    if (professores.length === 0) {
      alert('Não há dados para exportar.');
      return;
    }

    const cabecalho = ['ID', 'Nome', 'E-mail', 'Telefone', 'Especialidade'];
    const linhas = professores.map(p => [
      p.id,
      `"${p.nome}"`,
      `"${p.email}"`,
      `"${p.telefone || ''}"`,
      `"${p.especialidade || ''}"`
    ]);

    const csv = [cabecalho.join(','), ...linhas.map(l => l.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'professores.csv';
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
  window.editarProfessor = editarProfessor;
  window.excluirProfessor = excluirProfessor;
  window.verDisciplinas = verDisciplinas;
  window.fecharModalDisciplinas = fecharModalDisciplinas;
})();
