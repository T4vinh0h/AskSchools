const recarregarBtn = document.getElementById('recarregar');
if (recarregarBtn) {
  recarregarBtn.addEventListener('click', carregarDados);
}

const imprimirRelatorioBtn = document.getElementById('imprimirRelatorio');
if (imprimirRelatorioBtn) {
  imprimirRelatorioBtn.addEventListener('click', () => imprimirListaMatriculas(matriculasAtuais));
}

const limparFiltrosBtn = document.getElementById('limparFiltros');
if (limparFiltrosBtn) {
  limparFiltrosBtn.addEventListener('click', limparFiltros);
}

let debounceTimer;
const buscaGlobal = document.getElementById('buscaGlobal');
if (buscaGlobal) {
  buscaGlobal.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(buscarMatriculas, 300);
  });
}

['filtroCurso', 'filtroStatus', 'filtroTurno', 'filtroModalidade', 'filtroPeriodo'].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('change', buscarMatriculas);
});

document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && ['k', 'f'].includes(e.key.toLowerCase())) {
    e.preventDefault();
    if (buscaGlobal) buscaGlobal.focus();
  }
});

document.querySelectorAll('.card-clicavel').forEach(card => {
  card.addEventListener('click', () => {
    const filtro = card.dataset.filtro;
    const valor = card.dataset.valor;

    if (filtro === 'status' && valor) {
      document.getElementById('filtroStatus').value = valor;
      buscarMatriculas();
    } else if (filtro === 'vagas') {
      window.menu.abrir('gestao_vagas');
    } else if (filtro === 'novas') {
      document.getElementById('filtroStatus').value = '';
      buscarMatriculas();
    }
  });
});

let intervaloAtualizacao = null;
let cursosCarregados = false;
let matriculasAtuais = [];

function conferir(resposta, fallback = 'Não foi possível carregar os dados.') {
  if (!resposta || !resposta.ok) {
    throw new Error(resposta?.erro || fallback);
  }
  return resposta.dados;
}

function carregarEstadoSalvo() {
  try {
    const estadoSalvo = localStorage.getItem('pesquisaFiltrosEstado');
    if (!estadoSalvo) return;
    const estado = JSON.parse(estadoSalvo);
    if (estado.busca && buscaGlobal) buscaGlobal.value = estado.busca;
    if (estado.curso) document.getElementById('filtroCurso').value = estado.curso;
    if (estado.status) document.getElementById('filtroStatus').value = estado.status;
    if (estado.turno) document.getElementById('filtroTurno').value = estado.turno;
    if (estado.modalidade) document.getElementById('filtroModalidade').value = estado.modalidade;
    if (estado.periodo) document.getElementById('filtroPeriodo').value = estado.periodo;
  } catch {
    localStorage.removeItem('pesquisaFiltrosEstado');
  }
}

function salvarEstado() {
  const estado = {
    busca: buscaGlobal ? buscaGlobal.value : '',
    curso: document.getElementById('filtroCurso').value,
    status: document.getElementById('filtroStatus').value,
    turno: document.getElementById('filtroTurno').value,
    modalidade: document.getElementById('filtroModalidade').value,
    periodo: document.getElementById('filtroPeriodo').value
  };
  localStorage.setItem('pesquisaFiltrosEstado', JSON.stringify(estado));
}

async function carregarDados() {
  try {
    const [totaisAvancadosRes, cursosRes] = await Promise.all([
      window.dashboard.totaisAvancados(),
      window.dashboard.listarCursos()
    ]);

    const totaisAvancados = conferir(totaisAvancadosRes);
    const cursos = conferir(cursosRes);

    document.getElementById('matriculasAtivas').textContent = totaisAvancados.matriculas_ativas;
    document.getElementById('vagasDisponiveis').textContent = totaisAvancados.vagas_disponiveis;
    document.getElementById('pendencias').textContent = totaisAvancados.pendencias;
    document.getElementById('novasMatriculas').textContent = totaisAvancados.novas_matriculas;

    if (!cursosCarregados) {
      const selectCurso = document.getElementById('filtroCurso');
      const valorSalvo = selectCurso.value;
      cursos.forEach(c => {
        const option = document.createElement('option');
        option.value = c.id;
        option.textContent = c.nome;
        selectCurso.appendChild(option);
      });
      if (valorSalvo) selectCurso.value = valorSalvo;
      cursosCarregados = true;
    }

    await carregarListas();
    await buscarMatriculas();
  } catch (erro) {
    console.error('Erro ao carregar dados:', erro);
  }
}

async function carregarListas() {
  const [alunosSemMatriculaRes, cursosSemAlunosRes, matriculasPorCursoRes, ocupacaoRes] = await Promise.all([
    window.dashboard.alunosSemMatricula(),
    window.dashboard.cursosSemAlunos(),
    window.dashboard.matriculasPorCurso(),
    window.dashboard.ocupacaoPorCurso()
  ]);

  const alunosSemMatricula = conferir(alunosSemMatriculaRes);
  const cursosSemAlunos = conferir(cursosSemAlunosRes);
  const matriculasPorCurso = conferir(matriculasPorCursoRes);
  const ocupacaoPorCurso = conferir(ocupacaoRes);

  const divAlunosSem = document.getElementById('listaAlunosSemMatricula');
  if (alunosSemMatricula.length === 0) {
    divAlunosSem.innerHTML = '<p style="color: var(--text-secondary);">Todos os alunos estão matriculados.</p>';
  } else {
    divAlunosSem.innerHTML = alunosSemMatricula.map(a => `
      <div class="item-acao" data-destino="alunos" style="padding: 8px 12px; background: rgba(255, 255, 255, 0.05); border-radius: 6px; margin-bottom: 4px; cursor: pointer;">${a.nome} (ID: ${a.id}) - Pendente</div>
    `).join('');
  }

  const divCursosSem = document.getElementById('listaCursosSemAlunos');
  if (cursosSemAlunos.length === 0) {
    divCursosSem.innerHTML = '<p style="color: var(--text-secondary);">Todos os cursos têm alunos matriculados.</p>';
  } else {
    divCursosSem.innerHTML = cursosSemAlunos.map(c => `
      <div class="item-acao" data-destino="cursos" style="padding: 8px 12px; background: rgba(255, 255, 255, 0.05); border-radius: 6px; margin-bottom: 4px; cursor: pointer;">${c.nome} - 0 matrículas</div>
    `).join('');
  }

  document.querySelectorAll('.item-acao').forEach(item => {
    item.addEventListener('click', () => window.menu.abrir(item.dataset.destino));
  });

  const topCursos = matriculasPorCurso.slice(0, 3);
  const divDestaque = document.getElementById('cursosDestaque');
  divDestaque.innerHTML = topCursos.map(c => `
    <div style="padding: 12px; background: linear-gradient(135deg, var(--accent-orange-light) 0%, var(--accent-orange) 100%); border-radius: 8px; color: #ffffff; margin-bottom: 8px;">${c.curso_nome} (${c.total_matriculas})</div>
  `).join('') || '<p style="color: var(--text-secondary);">Nenhum curso cadastrado.</p>';

  const totalVagas = ocupacaoPorCurso.reduce((soma, c) => soma + (Number(c.vagas_oferecidas) || 0), 0);
  const totalOcupadas = ocupacaoPorCurso.reduce((soma, c) => soma + (Number(c.ocupadas) || 0), 0);
  const ocupacao = totalVagas > 0 ? Math.min(Math.round((totalOcupadas / totalVagas) * 100), 100) : 0;
  document.getElementById('ocupacaoBarra').style.width = `${ocupacao}%`;
  document.getElementById('ocupacaoTexto').textContent = `${ocupacao}% - ${totalOcupadas} matrículas`;
}

async function buscarMatriculas() {
  try {
    const params = {
      busca: buscaGlobal ? buscaGlobal.value.trim() : '',
      cursoId: document.getElementById('filtroCurso').value || null,
      status: document.getElementById('filtroStatus').value || null,
      turno: document.getElementById('filtroTurno').value || null,
      modalidade: document.getElementById('filtroModalidade').value || null,
      periodoLetivo: document.getElementById('filtroPeriodo').value || null
    };

    salvarEstado();

    const matriculas = conferir(await window.dashboard.buscarMatriculas(params));
    matriculasAtuais = matriculas;

    const tbody = document.getElementById('tabelaMatriculas');
    tbody.innerHTML = '';
    matriculas.forEach(m => {
      const tr = document.createElement('tr');
      const status = m.status || 'ativa';
      const turno = m.turno || 'manha';
      const modalidade = m.modalidade || 'presencial';

      tr.innerHTML = `
        <td>
          <span class="ra-codigo">${m.id}</span>
          <button type="button" class="btn-copiar" data-ra="${m.id}" title="Copiar RA"><i class="fas fa-copy"></i></button>
        </td>
        <td>
          <div class="aluno-nome">${m.aluno_nome}</div>
          <div class="aluno-contato">${m.aluno_email || m.aluno_telefone || ''}</div>
        </td>
        <td>
          <div class="curso-nome">${m.curso_nome}</div>
          <div class="turma-info">${formatarTurno(turno)} • ${formatarModalidade(modalidade)}</div>
        </td>
        <td><span class="status-badge status-${status}">${formatarStatus(status)}</span></td>
        <td>${m.data_formatada}</td>
        <td>
          <div class="acoes-tabela">
            <button type="button" class="btn-acao" data-acao="detalhes" data-id="${m.id}" title="Ver detalhes"><i class="fas fa-eye"></i></button>
            <button type="button" class="btn-acao" data-acao="editar" data-id="${m.id}" title="Editar"><i class="fas fa-pen"></i></button>
            <button type="button" class="btn-acao" data-acao="comprovante" data-id="${m.id}" title="Gerar comprovante"><i class="fas fa-file-alt"></i></button>
            <button type="button" class="btn-acao" data-acao="gerenciar" data-id="${m.id}" title="Gerenciar vaga/matrícula"><i class="fas fa-exchange-alt"></i></button>
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    });

    tbody.querySelectorAll('.btn-copiar').forEach(btn => {
      btn.addEventListener('click', () => copiarRA(btn.dataset.ra, btn));
    });

    tbody.querySelectorAll('.btn-acao').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.id);
        const acao = btn.dataset.acao;
        if (acao === 'detalhes') verDetalhes(id);
        else if (acao === 'editar') editarMatricula(id);
        else if (acao === 'comprovante') gerarComprovante(id);
        else if (acao === 'gerenciar') trancarMatricula(id);
      });
    });

    document.getElementById('resultadoCount').textContent = `${matriculas.length} registros encontrados`;
  } catch (erro) {
    console.error('Erro ao buscar matrículas:', erro);
  }
}

function limparFiltros() {
  if (buscaGlobal) buscaGlobal.value = '';
  document.getElementById('filtroCurso').value = '';
  document.getElementById('filtroStatus').value = '';
  document.getElementById('filtroTurno').value = '';
  document.getElementById('filtroModalidade').value = '';
  document.getElementById('filtroPeriodo').value = '';
  localStorage.removeItem('pesquisaFiltrosEstado');
  buscarMatriculas();
}

function formatarStatus(status) {
  const statusMap = {
    ativa: 'Ativa',
    trancada: 'Trancada',
    concluida: 'Concluída',
    cancelada: 'Cancelada',
    pendente: 'Pendente'
  };
  return statusMap[status] || status;
}

function formatarTurno(turno) {
  const turnoMap = {
    manha: 'Manhã',
    tarde: 'Tarde',
    noite: 'Noite'
  };
  return turnoMap[turno] || turno;
}

function formatarModalidade(modalidade) {
  const modalidadeMap = {
    presencial: 'Presencial',
    ead: 'EAD'
  };
  return modalidadeMap[modalidade] || modalidade;
}

function copiarRA(ra, botao) {
  navigator.clipboard.writeText(String(ra)).then(() => {
    if (botao) {
      const anterior = botao.innerHTML;
      botao.innerHTML = '<i class="fas fa-check"></i>';
      setTimeout(() => { botao.innerHTML = anterior; }, 1200);
    }
  }).catch(() => {});
}

function verDetalhes(id) {
  const m = matriculasAtuais.find(item => Number(item.id) === Number(id));
  if (!m) return;
  const info = [
    `Matrícula (RA): #${m.id}`,
    `Aluno: ${m.aluno_nome}`,
    m.aluno_email ? `E-mail: ${m.aluno_email}` : '',
    m.aluno_telefone ? `Telefone: ${m.aluno_telefone}` : '',
    m.aluno_cpf ? `CPF: ${m.aluno_cpf}` : '',
    `Curso: ${m.curso_nome}`,
    `Turno: ${formatarTurno(m.turno || 'manha')}`,
    `Modalidade: ${formatarModalidade(m.modalidade || 'presencial')}`,
    `Período: ${m.periodo_letivo || '2026/1'}`,
    `Status: ${formatarStatus(m.status || 'ativa')}`,
    `Data: ${m.data_formatada}`
  ].filter(Boolean).join('\n');
  alert(info);
}

function editarMatricula() {
  window.menu.abrir('matriculas');
}

function imprimirListaMatriculas(lista, referenciaCustom = null) {
  if (!window.relatorio?.imprimir) {
    window.print();
    return;
  }
  const filtrosAtivos = [];
  if (buscaGlobal?.value.trim()) filtrosAtivos.push(`Busca: ${buscaGlobal.value.trim()}`);
  const cursoSel = document.getElementById('filtroCurso');
  if (cursoSel?.value) filtrosAtivos.push(cursoSel.options[cursoSel.selectedIndex]?.text || 'Curso');
  const statusSel = document.getElementById('filtroStatus');
  if (statusSel?.value) filtrosAtivos.push(`Status: ${formatarStatus(statusSel.value)}`);
  const turnoSel = document.getElementById('filtroTurno');
  if (turnoSel?.value) filtrosAtivos.push(`Turno: ${formatarTurno(turnoSel.value)}`);
  const modSel = document.getElementById('filtroModalidade');
  if (modSel?.value) filtrosAtivos.push(`Modalidade: ${formatarModalidade(modSel.value)}`);
  const perSel = document.getElementById('filtroPeriodo');
  if (perSel?.value) filtrosAtivos.push(`Período: ${perSel.value}`);

  window.relatorio.imprimir({
    titulo: 'RELATÓRIO DE MATRÍCULAS',
    subtitulo: 'Relação de alunos matriculados no sistema',
    referencia: referenciaCustom || (filtrosAtivos.length ? filtrosAtivos.join(' • ') : 'Todos os registros'),
    colunas: [
      { rotulo: 'CÓDIGO', chave: 'id' },
      { rotulo: 'RA', chave: 'aluno_id' },
      { rotulo: 'NOME DO ALUNO', chave: 'aluno_nome' },
      { rotulo: 'E-MAIL', chave: 'aluno_email' },
      { rotulo: 'TELEFONE', chave: 'aluno_telefone' },
      { rotulo: 'CURSO', chave: 'curso_nome' },
      { rotulo: 'DATA DA MATRÍCULA', chave: 'data_formatada' }
    ],
    linhas: lista,
    rodapeEsquerda: 'Sistema de Matrículas • Relatório de alunos'
  });
}

function gerarComprovante(id) {
  const m = matriculasAtuais.find(item => Number(item.id) === Number(id));
  if (m) {
    imprimirListaMatriculas([m], `Matrícula #${m.id}`);
    return;
  }
  imprimirListaMatriculas(matriculasAtuais);
}

function trancarMatricula() {
  window.menu.abrir('gestao_vagas');
}

function iniciarAtualizacaoAutomatica() {
  carregarEstadoSalvo();
  carregarDados();
  intervaloAtualizacao = setInterval(carregarDados, 30000);
}

function pararAtualizacaoAutomatica() {
  if (intervaloAtualizacao) {
    clearInterval(intervaloAtualizacao);
    intervaloAtualizacao = null;
  }
}

iniciarAtualizacaoAutomatica();

window.addEventListener('beforeunload', pararAtualizacaoAutomatica);
