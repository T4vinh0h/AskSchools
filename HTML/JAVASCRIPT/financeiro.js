(function () {
  let mensalidades = [];
  let matriculas = [];
  let editando = false;

  async function carregarDados() {
    const caption = document.getElementById('resumo');
    if (caption) {
      caption.innerHTML = '<div class="skeleton skeleton-text"></div>Carregando registros...';
    }

    try {
      const [mensalidadesRes, matriculasRes, resumoRes, inadimplenciaRes] = await Promise.all([
        window.mensalidades.listar(),
        window.matriculas.listar(),
        window.mensalidades.resumo(),
        window.mensalidades.inadimplencia()
      ]);

      if (mensalidadesRes.ok) mensalidades = mensalidadesRes.dados;
      if (matriculasRes.ok) matriculas = matriculasRes.dados;

      preencherSelectMatriculas();
      renderizarTabela();
      atualizarResumo(resumoRes, inadimplenciaRes);
      if (caption) {
        caption.textContent = `${mensalidades.length} registro(s) encontrado(s)`;
      }
    } catch (erro) {
      console.error('Erro ao carregar dados:', erro);
      if (caption) {
        caption.textContent = 'Erro ao carregar dados.';
      }
    }
  }

  function preencherSelectMatriculas() {
    const select = document.getElementById('matricula');
    if (!select) return;

    select.innerHTML = '<option value="">Selecione uma matrícula</option>';
    matriculas.forEach(m => {
      const option = document.createElement('option');
      option.value = m.id;
      option.textContent = `${m.aluno_nome} - ${m.curso_nome}`;
      select.appendChild(option);
    });
  }

  function atualizarResumo(resumoRes, inadimplenciaRes) {
    if (resumoRes && resumoRes.ok) {
      const resumo = resumoRes.dados;
      const pago = resumo.find(r => r.status === 'pago');
      const pendente = resumo.find(r => r.status === 'pendente');
      const atrasado = resumo.find(r => r.status === 'atrasado');

      document.getElementById('totalRecebido').textContent =
        pago ? `R$ ${parseFloat(pago.valor_total).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : 'R$ 0,00';

      document.getElementById('totalPendente').textContent =
        pendente ? `R$ ${parseFloat(pendente.valor_total).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : 'R$ 0,00';

      document.getElementById('totalInadimplente').textContent =
        atrasado ? `R$ ${parseFloat(atrasado.valor_total).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : 'R$ 0,00';
    }

    if (inadimplenciaRes && inadimplenciaRes.ok) {
      const inadimplencia = inadimplenciaRes.dados;
      const totalInadimplente = inadimplencia.length;
      if (totalInadimplente > 0) {
        document.getElementById('totalInadimplente').textContent = `${totalInadimplente} mensalidades`;
      }
    }
  }

  function getStatusBadge(status) {
    const badges = {
      pendente: '<span style="background: var(--accent-yellow); color: #000; padding: 4px 8px; border-radius: 4px; font-size: 11px; font-weight: 600;">Pendente</span>',
      pago: '<span style="background: var(--accent-green); color: #000; padding: 4px 8px; border-radius: 4px; font-size: 11px; font-weight: 600;">Pago</span>',
      atrasado: '<span style="background: var(--accent-red); color: #fff; padding: 4px 8px; border-radius: 4px; font-size: 11px; font-weight: 600;">Atrasado</span>',
      cancelado: '<span style="background: var(--text-muted); color: #fff; padding: 4px 8px; border-radius: 4px; font-size: 11px; font-weight: 600;">Cancelado</span>'
    };
    return badges[status] || status;
  }

  function renderizarTabela() {
    const tbody = document.getElementById('lista');
    if (!tbody) return;

    if (mensalidades.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="8" style="text-align: center; padding: 40px; color: var(--text-secondary);">
            Nenhuma mensalidade encontrada.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = mensalidades.map(m => `
      <tr>
        <td>${m.id}</td>
        <td>${m.aluno_nome}</td>
        <td>${m.curso_nome}</td>
        <td>${m.mes_referencia}</td>
        <td>R$ ${parseFloat(m.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</td>
        <td>${new Date(m.data_vencimento).toLocaleDateString('pt-BR')}</td>
        <td>${getStatusBadge(m.status)}</td>
        <td>
          ${m.status !== 'pago' && m.status !== 'cancelado' ? `
            <button class="btn btn-secondary" style="padding: 4px 8px; font-size: 12px; background: var(--accent-green);" onclick="registrarPagamento(${m.id})" data-tooltip="Registrar pagamento">
              <i class="fas fa-check"></i>
            </button>
          ` : ''}
          <button class="btn btn-secondary" style="padding: 4px 8px; font-size: 12px;" onclick="editarMensalidade(${m.id})" data-tooltip="Editar mensalidade">
            <i class="fas fa-edit"></i>
          </button>
          <button class="btn btn-secondary" style="padding: 4px 8px; font-size: 12px; background: var(--accent-red);" onclick="excluirMensalidade(${m.id})" data-tooltip="Excluir mensalidade">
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
    document.getElementById('tituloFormulario').textContent = 'Nova Mensalidade';
    document.getElementById('salvar').textContent = 'Cadastrar';
    document.getElementById('cancelar').hidden = true;
    editando = false;
  }

  function editarMensalidade(id) {
    const mensalidade = mensalidades.find(m => m.id === id);
    if (!mensalidade) return;

    const form = document.getElementById('formulario');
    document.getElementById('tituloFormulario').textContent = 'Editar Mensalidade';
    document.getElementById('matricula').value = mensalidade.matricula_id;
    document.getElementById('mes_referencia').value = mensalidade.mes_referencia;
    document.getElementById('valor').value = mensalidade.valor;
    document.getElementById('data_vencimento').value = mensalidade.data_vencimento;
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
    const matricula_id = form.matricula_id.value;
    const mes_referencia = form.mes_referencia.value;
    const valor = parseFloat(form.valor.value);
    const data_vencimento = form.data_vencimento.value;

    const dados = {
      matricula_id: parseInt(matricula_id),
      mes_referencia,
      valor,
      data_vencimento
    };

    const mensagem = document.getElementById('mensagem');

    try {
      if (id) {
        await window.mensalidades.atualizar({ id: parseInt(id), status: 'pendente' });
        mensagem.textContent = 'Mensalidade atualizada com sucesso!';
        mensagem.style.color = 'var(--accent-green)';
      } else {
        await window.mensalidades.criar(dados);
        mensagem.textContent = 'Mensalidade cadastrada com sucesso!';
        mensagem.style.color = 'var(--accent-green)';
      }

      limparFormulario();
      delete form.dataset.id;
      carregarDados();

      setTimeout(() => {
        mensagem.textContent = '';
      }, 3000);
    } catch (erro) {
      console.error('Erro ao salvar mensalidade:', erro);
      mensagem.textContent = 'Erro ao salvar mensalidade.';
      mensagem.style.color = 'var(--accent-red)';
    }
  }

  async function excluirMensalidade(id) {
    if (!confirm('Tem certeza que deseja excluir esta mensalidade?')) return;

    const mensagem = document.getElementById('mensagem');

    try {
      await window.mensalidades.excluir(id);
      mensagem.textContent = 'Mensalidade excluída com sucesso!';
      mensagem.style.color = 'var(--accent-green)';
      carregarDados();

      setTimeout(() => {
        mensagem.textContent = '';
      }, 3000);
    } catch (erro) {
      console.error('Erro ao excluir mensalidade:', erro);
      mensagem.textContent = 'Erro ao excluir mensalidade.';
      mensagem.style.color = 'var(--accent-red)';
    }
  }

  function registrarPagamento(id) {
    const mensalidade = mensalidades.find(m => m.id === id);
    if (!mensalidade) return;

    const modal = document.getElementById('modalPagamento');
    const form = document.getElementById('formPagamento');

    document.getElementById('pagamentoId').value = id;
    document.getElementById('pagamentoData').value = new Date().toISOString().split('T')[0];
    document.getElementById('pagamentoMetodo').value = 'pix';

    modal.classList.add('active');
  }

  function fecharModalPagamento() {
    const modal = document.getElementById('modalPagamento');
    modal.classList.remove('active');
  }

  async function confirmarPagamento(e) {
    e.preventDefault();

    const id = document.getElementById('pagamentoId').value;
    const data_pagamento = document.getElementById('pagamentoData').value;
    const metodo_pagamento = document.getElementById('pagamentoMetodo').value;

    try {
      await window.mensalidades.atualizar({
        id,
        status: 'pago',
        data_pagamento,
        metodo_pagamento
      });

      fecharModalPagamento();
      carregarDados();
    } catch (erro) {
      console.error('Erro ao registrar pagamento:', erro);
      alert('Erro ao registrar pagamento.');
    }
  }

  function exportarCSV() {
    if (mensalidades.length === 0) {
      alert('Não há dados para exportar.');
      return;
    }

    const cabecalho = ['ID', 'Aluno', 'Curso', 'Mês', 'Valor', 'Vencimento', 'Status'];
    const linhas = mensalidades.map(m => [
      m.id,
      `"${m.aluno_nome}"`,
      `"${m.curso_nome}"`,
      `"${m.mes_referencia}"`,
      m.valor,
      `"${new Date(m.data_vencimento).toLocaleDateString('pt-BR')}"`,
      `"${m.status}"`
    ]);

    const csv = [cabecalho.join(','), ...linhas.map(l => l.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'mensalidades.csv';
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

    const formPagamento = document.getElementById('formPagamento');
    if (formPagamento) {
      formPagamento.addEventListener('submit', confirmarPagamento);
    }
  });

  // Expor funções globalmente
  window.editarMensalidade = editarMensalidade;
  window.excluirMensalidade = excluirMensalidade;
  window.registrarPagamento = registrarPagamento;
  window.fecharModalPagamento = fecharModalPagamento;
})();
