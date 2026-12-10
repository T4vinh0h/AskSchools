(function () {
  let dataAtual = new Date();
  let eventos = [];
  let cursos = [];

  const DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const MESES = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];
  const CORES_TIPO = {
    prova: 'var(--accent-red)',
    feriado: 'var(--accent-blue)',
    inicio_periodo: 'var(--accent-green)',
    fim_periodo: 'var(--accent-orange)',
    prazo_matricula: 'var(--accent-yellow)',
    trancamento: 'var(--accent-pink)',
    outro: 'var(--text-secondary)'
  };
  const NOMES_TIPO = {
    prova: 'Prova',
    feriado: 'Feriado',
    inicio_periodo: 'Início de Período',
    fim_periodo: 'Fim de Período',
    prazo_matricula: 'Prazo de Matrícula',
    trancamento: 'Trancamento',
    outro: 'Outro'
  };

  async function carregarDados() {
    try {
      const ano = dataAtual.getFullYear();
      const mes = dataAtual.getMonth() + 1;

      const [eventosRes, cursosRes] = await Promise.all([
        window.calendario.porMes({ ano, mes }),
        window.api.listarCursos()
      ]);

      if (eventosRes.ok) eventos = eventosRes.dados;
      if (cursosRes.ok) cursos = cursosRes.dados;

      renderizarCalendario();
      renderizarEventos();
    } catch (erro) {
      console.error('Erro ao carregar calendário:', erro);
    }
  }

  function renderizarCalendario() {
    const titulo = document.getElementById('calTitulo');
    const grid = document.getElementById('calGrid');
    if (!titulo || !grid) return;

    const ano = dataAtual.getFullYear();
    const mes = dataAtual.getMonth();

    titulo.textContent = `${MESES[mes]} ${ano}`;

    // Limpar dias (manter cabeçalho)
    const diasExistentes = grid.querySelectorAll('.calendar-day:not(:first-child)');
    // Remove apenas os dias numéricos (mantém cabeçalho)
    for (let i = grid.children.length - 1; i >= 7; i--) {
      grid.removeChild(grid.children[i]);
    }

    // Primeiro dia do mês
    const primeiroDia = new Date(ano, mes, 1);
    const ultimoDia = new Date(ano, mes + 1, 0);
    const diaSemanaInicio = primeiroDia.getDay();
    const totalDias = ultimoDia.getDate();

    // Dias do mês anterior
    const mesAnterior = new Date(ano, mes - 1, 0);
    const diasMesAnterior = mesAnterior.getDate();

    for (let i = diaSemanaInicio - 1; i >= 0; i--) {
      const dia = diasMesAnterior - i;
      const div = document.createElement('div');
      div.className = 'calendar-day';
      div.style.color = 'var(--text-muted)';
      div.textContent = dia;
      grid.appendChild(div);
    }

    // Dias do mês atual
    const hoje = new Date();
    for (let dia = 1; dia <= totalDias; dia++) {
      const div = document.createElement('div');
      div.className = 'calendar-day';
      div.textContent = dia;

      const dataDia = new Date(ano, mes, dia);
      const dataStr = dataDia.toISOString().split('T')[0];

      // Marcar hoje
      if (hoje.getFullYear() === ano && hoje.getMonth() === mes && hoje.getDate() === dia) {
        div.classList.add('today');
      }

      // Verificar se tem evento neste dia
      const temEvento = eventos.some(evento => {
        const dataEvento = new Date(evento.data_inicio).toISOString().split('T')[0];
        return dataEvento === dataStr;
      });

      if (temEvento) {
        div.classList.add('has-event');
        // Cor baseada no tipo do primeiro evento do dia
        const eventoDia = eventos.find(evento => {
          const dataEvento = new Date(evento.data_inicio).toISOString().split('T')[0];
          return dataEvento === dataStr;
        });
        const corClasse = getClasseCor(eventoDia.tipo);
        div.classList.add(corClasse);
        div.style.cursor = 'pointer';
        div.addEventListener('click', () => mostrarEventosDoDia(dataDia));
      }

      grid.appendChild(div);
    }

    // Dias do próximo mês
    const diasRestantes = 42 - (diaSemanaInicio + totalDias);
    for (let dia = 1; dia <= diasRestantes; dia++) {
      const div = document.createElement('div');
      div.className = 'calendar-day';
      div.style.color = 'var(--text-muted)';
      div.textContent = dia;
      grid.appendChild(div);
    }
  }

  function getClasseCor(tipo) {
    const mapa = {
      prova: 'red',
      feriado: 'blue',
      inicio_periodo: 'green',
      fim_periodo: 'blue',
      prazo_matricula: 'red',
      trancamento: 'blue',
      outro: 'green'
    };
    return mapa[tipo] || 'green';
  }

  function renderizarEventos() {
    const container = document.getElementById('calEventos');
    if (!container) return;

    if (eventos.length === 0) {
      container.innerHTML = '<p style="color: var(--text-secondary); font-size: 12px;">Nenhum evento neste mês.</p>';
      return;
    }

    container.innerHTML = eventos.slice(0, 10).map(evento => {
      const cor = CORES_TIPO[evento.tipo] || 'var(--text-secondary)';
      const data = new Date(evento.data_inicio).toLocaleDateString('pt-BR');
      return `
        <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 6px; padding: 4px; border-radius: 4px; background: rgba(255,255,255,0.03); cursor: pointer;" onclick="editarEvento(${evento.id})">
          <div style="width: 8px; height: 8px; background: ${cor}; border-radius: 50%; flex-shrink: 0;"></div>
          <div style="flex: 1; min-width: 0;">
            <div style="font-size: 11px; font-weight: 600; color: var(--text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${evento.titulo}</div>
            <div style="font-size: 10px; color: var(--text-secondary);">${data} • ${NOMES_TIPO[evento.tipo] || evento.tipo}</div>
          </div>
        </div>
      `;
    }).join('');
  }

  function mostrarEventosDoDia(data) {
    const dataStr = data.toISOString().split('T')[0];
    const eventosDoDia = eventos.filter(evento => {
      const dataEvento = new Date(evento.data_inicio).toISOString().split('T')[0];
      return dataEvento === dataStr;
    });

    if (eventosDoDia.length === 0) {
      abrirModalEvento(dataStr);
      return;
    }

    // Se tem evento, abrir modal para editar o primeiro
    editarEvento(eventosDoDia[0].id);
  }

  function navegarMes(direcao) {
    dataAtual.setMonth(dataAtual.getMonth() + direcao);
    carregarDados();
  }

  function irParaHoje() {
    dataAtual = new Date();
    carregarDados();
  }

  function abrirModalEvento(dataStr = null, evento = null) {
    const modal = document.getElementById('modalEvento');
    const title = document.getElementById('modalEventoTitle');
    const form = document.getElementById('formEvento');

    if (!modal) return;

    if (evento) {
      title.textContent = 'Editar Evento';
      document.getElementById('eventoId').value = evento.id;
      document.getElementById('eventoTitulo').value = evento.titulo;
      document.getElementById('eventoDescricao').value = evento.descricao || '';
      document.getElementById('eventoDataInicio').value = evento.data_inicio.split('T')[0];
      document.getElementById('eventoDataFim').value = evento.data_fim ? evento.data_fim.split('T')[0] : '';
      document.getElementById('eventoTipo').value = evento.tipo;
    } else {
      title.textContent = 'Novo Evento';
      form.reset();
      document.getElementById('eventoId').value = '';
      if (dataStr) {
        document.getElementById('eventoDataInicio').value = dataStr;
      }
    }

    modal.classList.add('active');
  }

  function fecharModalEvento() {
    const modal = document.getElementById('modalEvento');
    if (modal) modal.classList.remove('active');
  }

  async function salvarEvento(e) {
    e.preventDefault();

    const id = document.getElementById('eventoId').value;
    const titulo = document.getElementById('eventoTitulo').value;
    const descricao = document.getElementById('eventoDescricao').value;
    const data_inicio = document.getElementById('eventoDataInicio').value;
    const data_fim = document.getElementById('eventoDataFim').value || null;
    const tipo = document.getElementById('eventoTipo').value;

    const dados = {
      titulo,
      descricao,
      data_inicio: data_inicio + ' 08:00:00',
      data_fim: data_fim ? data_fim + ' 18:00:00' : null,
      tipo,
      curso_id: null
    };

    try {
      if (id) {
        await window.calendario.atualizar({ id, ...dados });
      } else {
        await window.calendario.criar(dados);
      }

      fecharModalEvento();
      carregarDados();
    } catch (erro) {
      console.error('Erro ao salvar evento:', erro);
      alert('Erro ao salvar evento.');
    }
  }

  async function editarEvento(id) {
    const evento = eventos.find(e => e.id === id);
    if (evento) {
      abrirModalEvento(null, evento);
    }
  }

  async function excluirEvento(id) {
    if (!confirm('Tem certeza que deseja excluir este evento?')) return;

    try {
      await window.calendario.excluir(id);
      carregarDados();
    } catch (erro) {
      console.error('Erro ao excluir evento:', erro);
      alert('Erro ao excluir evento.');
    }
  }

  // Event Listeners
  document.addEventListener('DOMContentLoaded', () => {
    carregarDados();

    const calPrev = document.getElementById('calPrev');
    const calNext = document.getElementById('calNext');
    const calHoje = document.getElementById('calHoje');
    const formEvento = document.getElementById('formEvento');

    if (calPrev) calPrev.addEventListener('click', () => navegarMes(-1));
    if (calNext) calNext.addEventListener('click', () => navegarMes(1));
    if (calHoje) calHoje.addEventListener('click', irParaHoje);
    if (formEvento) formEvento.addEventListener('submit', salvarEvento);

    // Botão para novo evento (duplo clique no calendário)
    const calGrid = document.getElementById('calGrid');
    if (calGrid) {
      calGrid.addEventListener('dblclick', () => abrirModalEvento());
    }
  });

  // Expor funções globalmente
  window.editarEvento = editarEvento;
  window.excluirEvento = excluirEvento;
  window.fecharModalEvento = fecharModalEvento;
})();
