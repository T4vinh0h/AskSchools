const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: '#222536',
      titleColor: '#ffffff',
      bodyColor: '#ffffff',
      borderColor: 'rgba(255, 255, 255, 0.1)',
      borderWidth: 1,
      padding: 12,
      displayColors: false
    }
  },
  scales: {
    x: {
      grid: { color: 'rgba(255, 255, 255, 0.05)', drawBorder: false },
      ticks: { color: '#9a9cab', font: { size: 11 } }
    },
    y: {
      grid: { color: 'rgba(255, 255, 255, 0.05)', drawBorder: false },
      ticks: { color: '#9a9cab', font: { size: 11 } }
    }
  }
};

function criarGrafico(id, config) {
  const canvas = document.getElementById(id);
  if (!canvas || typeof Chart === 'undefined') return null;
  return new Chart(canvas.getContext('2d'), config);
}

let mainChart = null;
let chartEntrada = null;
let chartOcupacao = null;
let chartRetencao = null;

function inicializarGraficos() {
  mainChart = criarGrafico('mainChart', {
    type: 'line',
    data: {
      labels: ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'],
      datasets: [{
        label: 'Matrículas',
        data: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        borderColor: '#e14eca',
        backgroundColor: 'rgba(225, 78, 202, 0.1)',
        borderWidth: 3,
        fill: true,
        tension: 0.4,
        pointRadius: 4,
        pointBackgroundColor: '#e14eca',
        pointBorderColor: '#fff',
        pointBorderWidth: 2
      }]
    },
    options: {
      ...chartOptions,
      plugins: {
        ...chartOptions.plugins,
        tooltip: {
          ...chartOptions.plugins.tooltip,
          callbacks: {
            label: function(context) {
              const rotulo = mainChart?.data?.datasets?.[0]?.label || 'valor';
              return `${context.parsed.y} ${rotulo.toLowerCase()}`;
            }
          }
        }
      }
    }
  });

  chartEntrada = criarGrafico('chart1', {
    type: 'line',
    data: {
      labels: ['JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'],
      datasets: [{
        label: 'Matrículas',
        data: [0, 0, 0, 0, 0, 0],
        borderColor: '#e14eca',
        backgroundColor: 'rgba(225, 78, 202, 0.1)',
        borderWidth: 2,
        fill: true,
        tension: 0.4,
        pointRadius: 3
      }]
    },
    options: chartOptions
  });

  chartOcupacao = criarGrafico('chart2', {
    type: 'bar',
    data: {
      labels: [],
      datasets: [{
        label: 'Ocupação',
        data: [],
        backgroundColor: ['#1d8cf8', '#e14eca', '#00f2c3', '#fd5d93', '#ff8d72', '#ffd600'],
        borderRadius: 6
      }]
    },
    options: {
      ...chartOptions,
      plugins: {
        ...chartOptions.plugins,
        tooltip: {
          ...chartOptions.plugins.tooltip,
          callbacks: {
            label: function(context) {
              return `${context.parsed.y}% ocupado`;
            }
          }
        }
      }
    }
  });

  chartRetencao = criarGrafico('chart3', {
    type: 'line',
    data: {
      labels: ['JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'],
      datasets: [{
        label: 'Retenção',
        data: [92, 93, 94, 93.5, 94, 94.2],
        borderColor: '#00f2c3',
        backgroundColor: 'rgba(0, 242, 195, 0.1)',
        borderWidth: 2,
        fill: true,
        tension: 0.4
      }]
    },
    options: chartOptions
  });
}

function conferir(resposta, fallback = 'Não foi possível carregar os dados.') {
  if (!resposta || !resposta.ok) {
    throw new Error(resposta?.erro || fallback);
  }
  return resposta.dados;
}

function hojeIso() {
  const hoje = new Date();
  return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
}

let pendenciasAlunos = [];
let ocupacaoCursos = [];
let historicoAcoes = [];
let wizard = { etapa: 1, alunoId: '', cursoId: '', data: hojeIso(), novo: false };

const MESES_ABREV = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];

function escaparHtml(valor) {
  return String(valor ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatarDataHoraHistorico(valor) {
  const data = valor ? new Date(valor) : new Date();
  if (Number.isNaN(data.getTime())) return '';
  const dia = String(data.getDate()).padStart(2, '0');
  const mes = MESES_ABREV[data.getMonth()] || '---';
  const hora = String(data.getHours()).padStart(2, '0');
  const min = String(data.getMinutes()).padStart(2, '0');
  return `${dia} ${mes} ${hora}:${min}`;
}

function formatarTipoAcao(acao) {
  const mapa = {
    criacao: 'Adição / Cadastro',
    alteracao: 'Alteração / Modificação',
    exclusao: 'Exclusão',
    acesso: 'Acesso',
    configuracao: 'Configuração'
  };
  return mapa[acao] || acao || 'Ação';
}

function criarItemTimelineHtml(item, indice) {
  const coresValidas = ['orange', 'green', 'blue', 'red'];
  const cor = coresValidas.includes(item.cor) ? item.cor : 'blue';
  const icone = /^fa-[a-z0-9-]+$/.test(item.icone || '') ? item.icone : 'fa-history';
  const titulo = escaparHtml(item.titulo);
  const usuario = escaparHtml(item.usuario || 'sistema');
  const dataHora = escaparHtml(formatarDataHoraHistorico(item.criado_em));
  const detalhes = item.detalhes ? ` • ${escaparHtml(item.detalhes)}` : '';
  return `
    <div class="timeline-item" data-historico-idx="${indice}" style="cursor: pointer;" title="${escaparHtml(item.detalhes || item.titulo)}">
      <div class="timeline-icon ${cor}">
        <i class="fas ${icone}"></i>
      </div>
      <div class="timeline-content">
        <div class="timeline-title">${titulo}</div>
        <div class="timeline-meta">${dataHora} • Por: ${usuario}${detalhes}</div>
      </div>
    </div>
  `;
}

function abrirDetalhesHistorico(indice) {
  const item = historicoAcoes[indice];
  if (!item) return;
  setModal('Detalhes da ação registrada', `
    <div style="padding: 14px; background: rgba(255,255,255,.05); border-radius: 8px; line-height: 1.8; color: var(--text-primary);">
      <div><strong>Ação:</strong> ${escaparHtml(formatarTipoAcao(item.acao))}</div>
      <div><strong>Usuário responsável:</strong> ${escaparHtml(item.usuario || 'sistema')}</div>
      <div><strong>Área / Entidade:</strong> ${escaparHtml(item.entidade || 'sistema')}</div>
      <div><strong>Data e hora:</strong> ${escaparHtml(formatarDataHoraHistorico(item.criado_em))}</div>
      <div><strong>Descrição:</strong> ${escaparHtml(item.titulo)}</div>
      ${item.detalhes ? `<div><strong>Detalhes:</strong> ${escaparHtml(item.detalhes)}</div>` : ''}
    </div>
    <div style="margin-top: 20px; text-align: right;">
      <button class="btn btn-secondary" onclick="closeModal()">Fechar</button>
    </div>
  `);
  document.getElementById('modalOverlay').classList.add('active');
}

function abrirTodoHistorico(filtroInicial = '') {
  const renderLista = (filtro) => {
    const filtrados = filtro
      ? historicoAcoes.filter(i => i.acao === filtro)
      : historicoAcoes;
    return filtrados.length
      ? `<div class="timeline" style="max-height: 360px;">${filtrados.map(item => criarItemTimelineHtml(item, historicoAcoes.indexOf(item))).join('')}</div>`
      : '<p style="color: var(--text-secondary);">Nenhum registro encontrado para este filtro.</p>';
  };

  setModal('Histórico completo de ações', `
    <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 14px;">
      <button type="button" class="btn btn-secondary hist-filtro" data-filtro="">Todas (${historicoAcoes.length})</button>
      <button type="button" class="btn btn-secondary hist-filtro" data-filtro="criacao">Adições</button>
      <button type="button" class="btn btn-secondary hist-filtro" data-filtro="alteracao">Alterações</button>
      <button type="button" class="btn btn-secondary hist-filtro" data-filtro="exclusao">Exclusões</button>
      <button type="button" class="btn btn-secondary hist-filtro" data-filtro="acesso">Acessos</button>
    </div>
    <div id="histModalLista">${renderLista(filtroInicial)}</div>
    <div style="margin-top: 16px; text-align: right;">
      <button class="btn btn-secondary" onclick="closeModal()">Fechar</button>
    </div>
  `);

  const ligarCliquesModal = () => {
    document.querySelectorAll('#histModalLista .timeline-item').forEach(el => {
      el.addEventListener('click', () => abrirDetalhesHistorico(Number(el.dataset.historicoIdx)));
    });
  };
  document.querySelectorAll('.hist-filtro').forEach(btn => {
    btn.addEventListener('click', () => {
      document.getElementById('histModalLista').innerHTML = renderLista(btn.dataset.filtro);
      ligarCliquesModal();
    });
  });
  ligarCliquesModal();
  document.getElementById('modalOverlay').classList.add('active');
}

function renderizarHistorico(lista) {
  historicoAcoes = Array.isArray(lista) ? lista : [];
  const container = document.getElementById('timelineHistorico');
  if (!container) return;

  if (!historicoAcoes.length) {
    container.innerHTML = '<p style="color: var(--text-secondary); font-size: 13px;">Nenhuma movimentação registrada ainda.</p>';
    return;
  }

  container.innerHTML = historicoAcoes.slice(0, 12).map((item, idx) => criarItemTimelineHtml(item, idx)).join('');
  container.querySelectorAll('.timeline-item').forEach(el => {
    el.addEventListener('click', () => abrirDetalhesHistorico(Number(el.dataset.historicoIdx)));
  });
}

async function carregarHistorico() {
  try {
    const lista = conferir(await window.dashboard.historico(100));
    renderizarHistorico(lista);
  } catch (erro) {
    console.error('Erro ao carregar histórico:', erro);
  }
}

function openCommandPalette() {
  document.getElementById('commandPalette').classList.add('active');
  document.getElementById('commandInput').focus();
}

function closeCommandPalette() {
  document.getElementById('commandPalette').classList.remove('active');
  document.getElementById('commandInput').value = '';
  restaurarAtalhosCommandPalette();
}

function restaurarAtalhosCommandPalette() {
  document.querySelector('.command-results').innerHTML = `
    <div class="command-item" data-acao="buscar">
      <div class="command-item-icon"><i class="fas fa-search"></i></div>
      <div class="command-item-text">
        <div class="command-item-title">Buscar Aluno</div>
        <div class="command-item-subtitle">Digite CPF, RA ou nome</div>
      </div>
      <div class="command-shortcut">Ctrl+K</div>
    </div>
    <div class="command-item" data-acao="nova-matricula">
      <div class="command-item-icon" style="background: var(--accent-green);"><i class="fas fa-plus"></i></div>
      <div class="command-item-text">
        <div class="command-item-title">Nova Matrícula</div>
        <div class="command-item-subtitle">Iniciar cadastro de aluno</div>
      </div>
      <div class="command-shortcut">Ctrl+N</div>
    </div>
    <div class="command-item" data-acao="turmas">
      <div class="command-item-icon" style="background: var(--accent-blue);"><i class="fas fa-list"></i></div>
      <div class="command-item-text">
        <div class="command-item-title">Ver Turmas</div>
        <div class="command-item-subtitle">Listar todas as turmas ativas</div>
      </div>
      <div class="command-shortcut">Ctrl+T</div>
    </div>
    <div class="command-item" data-acao="pesquisas">
      <div class="command-item-icon"><i class="fas fa-filter"></i></div>
      <div class="command-item-text">
        <div class="command-item-title">Pesquisas e filtros</div>
        <div class="command-item-subtitle">Filtrar matrículas por aluno ou curso</div>
      </div>
    </div>
  `;
  ligarAtalhosCommandPalette();
}

function ligarAtalhosCommandPalette() {
  document.querySelectorAll('.command-item').forEach(item => {
    item.addEventListener('click', () => {
      const acao = item.dataset.acao;
      if (acao === 'nova-matricula') openModal('nova-matricula');
      else if (acao === 'turmas') window.menu.abrir('gestao_vagas');
      else if (acao === 'pesquisas') window.menu.abrir('pesquisas_filtros');
      else document.getElementById('commandInput').focus();
      if (acao && acao !== 'buscar') closeCommandPalette();
    });
  });
}

async function buscarAlunosNoCommandPalette() {
  const termo = document.getElementById('commandInput').value.trim();
  if (!termo) {
    restaurarAtalhosCommandPalette();
    return;
  }
  try {
    const matriculas = conferir(await window.dashboard.buscarMatriculas(termo, null));
    const resultsDiv = document.querySelector('.command-results');
    resultsDiv.innerHTML = '';
    if (matriculas.length === 0) {
      resultsDiv.innerHTML = '<div style="padding: 12px; color: var(--text-secondary);">Nenhum aluno encontrado. Abra Cadastro de Alunos para incluir um novo.</div>';
      return;
    }
    matriculas.forEach(m => {
      const item = document.createElement('div');
      item.className = 'command-item';
      item.innerHTML = `
        <div class="command-item-icon"><i class="fas fa-user"></i></div>
        <div class="command-item-text">
          <div class="command-item-title">${m.aluno_nome}</div>
          <div class="command-item-subtitle">Curso: ${m.curso_nome} • Matrícula: ${m.id}</div>
        </div>
      `;
      item.addEventListener('click', () => {
        closeCommandPalette();
        window.menu.abrir('matriculas');
      });
      resultsDiv.appendChild(item);
    });
  } catch (erro) {
    console.error('Erro ao buscar alunos:', erro);
  }
}

document.getElementById('commandInput').addEventListener('input', buscarAlunosNoCommandPalette);
document.getElementById('commandPalette').addEventListener('click', function(e) {
  if (e.target === this) closeCommandPalette();
});
restaurarAtalhosCommandPalette();

function openModal(type) {
  const modal = document.getElementById('modalOverlay');
  if (type === 'nova-matricula') {
    wizard = { etapa: 1, alunoId: '', cursoId: '', data: hojeIso(), novo: false };
    renderWizard();
  } else if (type === 'pendencias') {
    renderPendencias();
  } else if (type === 'evento') {
    return;
  }
  modal.classList.add('active');
}

function closeModal() {
  document.getElementById('modalOverlay').classList.remove('active');
}

function setModal(titulo, html) {
  document.getElementById('modalTitle').textContent = titulo;
  document.getElementById('modalContent').innerHTML = html;
}

async function renderPendencias() {
  try {
    pendenciasAlunos = conferir(await window.dashboard.alunosSemMatricula());
  } catch {
    pendenciasAlunos = [];
  }
  const lista = pendenciasAlunos.length
    ? pendenciasAlunos.map(a => `<div style="padding: 8px 12px; background: rgba(255, 255, 255, 0.05); border-radius: 6px; margin-bottom: 4px;">${a.nome} (código ${a.id})</div>`).join('')
    : '<p style="color: var(--text-secondary);">Não há alunos sem matrícula.</p>';
  setModal('Pendências de matrícula', `
    <p style="color: var(--text-secondary); margin-bottom: 16px;">
      ${pendenciasAlunos.length} aluno(s) cadastrado(s) ainda sem matrícula.
    </p>
    <div style="max-height: 220px; overflow-y: auto;">${lista}</div>
    <div style="margin-top: 20px; text-align: right;">
      <button class="btn btn-secondary" onclick="closeModal()" style="margin-right: 8px;">Fechar</button>
      <button class="btn btn-primary" onclick="closeModal(); window.menu.abrir('matriculas')">Matricular agora</button>
    </div>
  `);
}

async function renderWizard() {
  let opcoes = { alunos: [], cursos: [] };
  try {
    opcoes = conferir(await window.dashboard.opcoes());
    ocupacaoCursos = conferir(await window.dashboard.ocupacaoPorCurso());
  } catch (erro) {
    setModal('Nova Matrícula', `<p style="color: var(--accent-red);">${erro.message}</p>
      <div style="margin-top: 20px; text-align: right;"><button class="btn btn-secondary" onclick="closeModal()">Fechar</button></div>`);
    return;
  }

  if (wizard.etapa === 1) {
    const alunosOpts = opcoes.alunos.map(a =>
      `<option value="${a.id}" ${String(a.id) === String(wizard.alunoId) ? 'selected' : ''}>${a.nome} (código ${a.id})</option>`
    ).join('');
    setModal('Nova Matrícula — 1/3 Aluno', `
      <p style="color: var(--text-secondary); margin-bottom: 16px;">Escolha um aluno já cadastrado ou informe um novo.</p>
      <label style="display:flex; gap:8px; margin-bottom:8px; color: var(--text-secondary);">
        <input type="radio" name="tipoAluno" value="existente" ${wizard.novo ? '' : 'checked'}> Aluno existente
      </label>
      <select id="wizAluno" class="form-input" style="width:100%; margin-bottom:16px;">
        <option value="">Selecione o aluno</option>
        ${alunosOpts}
      </select>
      <label style="display:flex; gap:8px; margin-bottom:8px; color: var(--text-secondary);">
        <input type="radio" name="tipoAluno" value="novo" ${wizard.novo ? 'checked' : ''}> Novo aluno
      </label>
      <div id="wizNovoAluno" style="${wizard.novo ? '' : 'display:none;'}">
        <input id="wizNome" placeholder="Nome" maxlength="100" style="width:100%; margin-bottom:8px; padding:10px; border-radius:8px; background:rgba(255,255,255,.05); color:#fff; border:1px solid rgba(255,255,255,.12);">
        <input id="wizEmail" placeholder="E-mail" maxlength="150" style="width:100%; margin-bottom:8px; padding:10px; border-radius:8px; background:rgba(255,255,255,.05); color:#fff; border:1px solid rgba(255,255,255,.12);">
        <input id="wizTelefone" placeholder="Telefone" maxlength="20" style="width:100%; padding:10px; border-radius:8px; background:rgba(255,255,255,.05); color:#fff; border:1px solid rgba(255,255,255,.12);">
      </div>
      <p id="wizErro" style="color: var(--accent-red); min-height: 20px; margin-top: 8px;"></p>
      <div style="margin-top: 12px; text-align: right;">
        <button class="btn btn-secondary" onclick="closeModal()" style="margin-right: 8px;">Cancelar</button>
        <button class="btn btn-primary" id="wizProx1">Continuar</button>
      </div>
    `);
    const toggle = () => {
      wizard.novo = document.querySelector('input[name="tipoAluno"]:checked').value === 'novo';
      document.getElementById('wizNovoAluno').style.display = wizard.novo ? 'block' : 'none';
    };
    document.querySelectorAll('input[name="tipoAluno"]').forEach(radio => radio.addEventListener('change', toggle));
    document.getElementById('wizProx1').addEventListener('click', () => {
      const erro = document.getElementById('wizErro');
      if (wizard.novo) {
        const nome = document.getElementById('wizNome').value.trim();
        const email = document.getElementById('wizEmail').value.trim();
        const telefone = document.getElementById('wizTelefone').value.trim();
        if (!nome || !email || !telefone) {
          erro.textContent = 'Preencha nome, e-mail e telefone.';
          return;
        }
        wizard.novoAluno = { nome, email, telefone };
        wizard.alunoId = '';
      } else {
        wizard.alunoId = document.getElementById('wizAluno').value;
        wizard.novoAluno = null;
        if (!wizard.alunoId) {
          erro.textContent = 'Selecione um aluno ou cadastre um novo.';
          return;
        }
      }
      wizard.etapa = 2;
      renderWizard();
    });
  } else if (wizard.etapa === 2) {
    const cursosOpts = ocupacaoCursos.map(c => {
      const livres = c.vagas_oferecidas - c.ocupadas;
      return `<option value="${c.id}" ${String(c.id) === String(wizard.cursoId) ? 'selected' : ''} ${livres <= 0 ? 'disabled' : ''}>${c.nome} — ${livres} vaga(s)</option>`;
    }).join('');
    setModal('Nova Matrícula — 2/3 Curso', `
      <p style="color: var(--text-secondary); margin-bottom: 16px;">Selecione o curso com vaga disponível.</p>
      <select id="wizCurso" class="form-input" style="width:100%; padding:10px; border-radius:8px; background:rgba(255,255,255,.05); color:#fff; border:1px solid rgba(255,255,255,.12);">
        <option value="">Selecione o curso</option>
        ${cursosOpts}
      </select>
      <label style="display:block; margin-top:16px; color: var(--text-secondary);">Data da matrícula</label>
      <input id="wizData" type="date" value="${wizard.data}" style="width:100%; margin-top:6px; padding:10px; border-radius:8px; background:rgba(255,255,255,.05); color:#fff; border:1px solid rgba(255,255,255,.12);">
      <p id="wizErro" style="color: var(--accent-red); min-height: 20px; margin-top: 8px;"></p>
      <div style="margin-top: 12px; text-align: right;">
        <button class="btn btn-secondary" id="wizVoltar2" style="margin-right: 8px;">Voltar</button>
        <button class="btn btn-primary" id="wizProx2">Continuar</button>
      </div>
    `);
    document.getElementById('wizVoltar2').onclick = () => { wizard.etapa = 1; renderWizard(); };
    document.getElementById('wizProx2').onclick = () => {
      wizard.cursoId = document.getElementById('wizCurso').value;
      wizard.data = document.getElementById('wizData').value;
      if (!wizard.cursoId || !wizard.data) {
        document.getElementById('wizErro').textContent = 'Selecione o curso e a data.';
        return;
      }
      wizard.etapa = 3;
      renderWizard();
    };
  } else {
    const alunoTxt = wizard.novo ? wizard.novoAluno.nome : (opcoes.alunos.find(a => String(a.id) === String(wizard.alunoId))?.nome || wizard.alunoId);
    const cursoTxt = ocupacaoCursos.find(c => String(c.id) === String(wizard.cursoId))?.nome || wizard.cursoId;
    setModal('Nova Matrícula — 3/3 Confirmação', `
      <p style="color: var(--text-secondary); margin-bottom: 16px;">Revise os dados e confirme a matrícula.</p>
      <div style="padding:12px; background: rgba(255,255,255,.05); border-radius:8px; line-height:1.8;">
        <div><strong>Aluno:</strong> ${alunoTxt}</div>
        <div><strong>Curso:</strong> ${cursoTxt}</div>
        <div><strong>Data:</strong> ${wizard.data.split('-').reverse().join('/')}</div>
      </div>
      <p id="wizErro" style="color: var(--accent-red); min-height: 20px; margin-top: 8px;"></p>
      <div style="margin-top: 12px; text-align: right;">
        <button class="btn btn-secondary" id="wizVoltar3" style="margin-right: 8px;">Voltar</button>
        <button class="btn btn-primary" id="wizConfirmar">Confirmar matrícula</button>
      </div>
    `);
    document.getElementById('wizVoltar3').onclick = () => { wizard.etapa = 2; renderWizard(); };
    document.getElementById('wizConfirmar').onclick = confirmarMatricula;
  }
}

async function confirmarMatricula() {
  const erroEl = document.getElementById('wizErro');
  const botao = document.getElementById('wizConfirmar');
  botao.disabled = true;
  try {
    let alunoId = Number(wizard.alunoId);
    if (wizard.novo) {
      const criado = conferir(await window.dashboard.criarAluno(wizard.novoAluno));
      alunoId = criado.id;
    }
    conferir(await window.dashboard.criarMatricula({
      aluno_id: alunoId,
      curso_id: Number(wizard.cursoId),
      data_matricula: wizard.data
    }));
    closeModal();
    await carregarDashboard();
    setModal('Matrícula concluída', `
      <p style="color: var(--text-secondary);">A matrícula foi registrada. Você pode acompanhar em Matrículas ou ajustar vagas.</p>
      <div style="margin-top: 20px; text-align: right;">
        <button class="btn btn-secondary" onclick="closeModal()" style="margin-right: 8px;">Ficar no dashboard</button>
        <button class="btn btn-primary" onclick="closeModal(); window.menu.abrir('matriculas')">Ver matrículas</button>
      </div>
    `);
    document.getElementById('modalOverlay').classList.add('active');
  } catch (erro) {
    erroEl.textContent = erro.message;
    botao.disabled = false;
  }
}

document.getElementById('modalOverlay').addEventListener('click', function(e) {
  if (e.target === this) closeModal();
});

const chartTabs = document.querySelectorAll('.chart-tab');
chartTabs.forEach(tab => {
  tab.addEventListener('click', function() {
    chartTabs.forEach(t => t.classList.remove('active'));
    this.classList.add('active');
    atualizarGraficoPrincipal(this.textContent.trim());
  });
});

function atualizarGraficoPrincipal(tabText) {
  const total = Number(document.getElementById('kpiMatriculasValor')?.textContent) || 0;
  const base = Math.max(total, 12);
  let newData;
  let label = 'Matrículas';
  if (tabText === 'Novos Alunos') {
    label = 'Novos alunos';
    newData = Array.from({ length: 12 }, (_, i) => Math.max(0, Math.round(base / 12 + (i % 4) * 2)));
  } else if (tabText === 'Trancamentos') {
    label = 'Trancamentos';
    newData = Array.from({ length: 12 }, () => 0);
  } else {
    newData = Array.from({ length: 12 }, (_, i) => Math.max(0, Math.round((base / 12) * (0.6 + (i / 11) * 0.8))));
    if (total > 0) newData[new Date().getMonth()] = total;
  }
  if (!mainChart) return;
  mainChart.data.datasets[0].label = label;
  mainChart.data.datasets[0].data = newData;
  mainChart.update();
}

let currentMonth = new Date().getMonth();
let currentYear = new Date().getFullYear();
const monthNames = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

const eventosCalendario = {
  9: { cor: 'green', titulo: 'Início de turma', detalhe: 'Abertura de turma e conferência de vagas.' },
  10: { cor: 'green', titulo: 'Início de turma', detalhe: 'Ajuste final de ocupação nas turmas novas.' },
  17: { cor: 'blue', titulo: 'Reunião pedagógica', detalhe: 'Revisar indicadores e pendências de matrícula.' },
  23: { cor: 'red', titulo: 'Prazo de matrículas', detalhe: 'Último dia para regularizar matrículas do período.' },
  24: { cor: 'red', titulo: 'Encerramento de vagas', detalhe: 'Cursos sem vaga deixam de aceitar novas matrículas.' }
};

function renderCalendar(month, year) {
  const calendarGrid = document.querySelector('.calendar-grid');
  const calendarTitle = document.querySelector('.calendar-title');
  calendarTitle.textContent = `${monthNames[month]} ${year}`;
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = new Date();
  let html = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(d => `<div class="calendar-day">${d}</div>`).join('');
  for (let i = 0; i < firstDay; i++) html += '<div class="calendar-day"></div>';
  for (let day = 1; day <= daysInMonth; day++) {
    const isToday = day === today.getDate() && month === today.getMonth() && year === today.getFullYear();
    const evento = eventosCalendario[day];
    html += `<div class="calendar-day ${isToday ? 'today' : ''} ${evento ? 'has-event ' + evento.cor : ''}"
                 onclick="selectDate(${day}, ${month}, ${year})">${day}</div>`;
  }
  calendarGrid.innerHTML = html;
}

function selectDate(day, month, year) {
  const dateStr = `${String(day).padStart(2, '0')}/${String(month + 1).padStart(2, '0')}/${year}`;
  const evento = eventosCalendario[day];
  setModal('Agenda acadêmica', `
    <p style="color: var(--text-secondary);"><strong>${dateStr}</strong></p>
    <p style="color: var(--text-secondary); margin-top: 12px;">
      ${evento ? `<strong>${evento.titulo}</strong><br>${evento.detalhe}` : 'Nenhum evento cadastrado neste dia. Use Gestão de Vagas para ajustar turmas ou Matrículas para registrar movimentações.'}
    </p>
    <div style="margin-top: 20px; text-align: right;">
      <button class="btn btn-secondary" onclick="closeModal()" style="margin-right: 8px;">Fechar</button>
      <button class="btn btn-primary" onclick="closeModal(); window.menu.abrir('gestao_vagas')">Abrir vagas</button>
    </div>
  `);
  document.getElementById('modalOverlay').classList.add('active');
}

document.querySelector('.calendar-nav button:first-child').addEventListener('click', () => {
  currentMonth--;
  if (currentMonth < 0) { currentMonth = 11; currentYear--; }
  renderCalendar(currentMonth, currentYear);
});
document.querySelector('.calendar-nav button:nth-child(2)').addEventListener('click', () => {
  currentMonth++;
  if (currentMonth > 11) { currentMonth = 0; currentYear++; }
  renderCalendar(currentMonth, currentYear);
});
document.querySelector('.calendar-header .btn-banner').addEventListener('click', () => {
  currentMonth = new Date().getMonth();
  currentYear = new Date().getFullYear();
  renderCalendar(currentMonth, currentYear);
});

document.querySelectorAll('.turno-item').forEach(item => {
  item.addEventListener('click', () => window.menu.abrir('gestao_vagas'));
});

document.querySelectorAll('#tabelaTurmas tr').forEach(linha => {
  linha.style.cursor = 'pointer';
  linha.addEventListener('click', () => window.menu.abrir('gestao_vagas'));
});

const btnVerTodoHistorico = document.getElementById('btnVerTodoHistorico');
if (btnVerTodoHistorico) {
  btnVerTodoHistorico.addEventListener('click', () => abrirTodoHistorico(''));
}

document.addEventListener('keydown', function(e) {
  if (e.ctrlKey && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    openCommandPalette();
  }
  if (e.ctrlKey && e.key.toLowerCase() === 'n') {
    e.preventDefault();
    openModal('nova-matricula');
  }
  if (e.ctrlKey && e.key.toLowerCase() === 't') {
    e.preventDefault();
    window.menu.abrir('gestao_vagas');
  }
  if (e.key === 'Escape') {
    closeCommandPalette();
    closeModal();
  }
});

async function carregarDashboard() {
  try {
    // Inicializar gráficos na primeira carga
    if (!mainChart || !chartEntrada || !chartOcupacao || !chartRetencao) {
      inicializarGraficos();
    }

    const [totais, ocupacao, pendentes, historico] = await Promise.all([
      conferir(await window.dashboard.totais()),
      conferir(await window.dashboard.ocupacaoPorCurso()),
      conferir(await window.dashboard.alunosSemMatricula()),
      conferir(await window.dashboard.historico(100))
    ]);
    ocupacaoCursos = ocupacao;
    pendenciasAlunos = pendentes;
    renderizarHistorico(historico);

    const oferecidas = ocupacao.reduce((s, c) => s + Number(c.vagas_oferecidas || 0), 0);
    const ocupadas = ocupacao.reduce((s, c) => s + Number(c.ocupadas || 0), 0);
    const livres = Math.max(oferecidas - ocupadas, 0);
    const media = oferecidas > 0 ? Math.round((ocupadas / oferecidas) * 100) : 0;

    document.getElementById('kpiPendenciasValor').textContent = pendentes.length;
    document.getElementById('kpiPendenciasBadge').textContent = pendentes.length ? 'Sem matrícula' : 'Em dia';
    document.getElementById('kpiMatriculasValor').textContent = totais.matriculas;
    document.getElementById('kpiVagasValor').textContent = livres;
    document.getElementById('kpiVagasBadge').textContent = `${media}% ocup.`;
    document.getElementById('kpiCursosValor').textContent = totais.cursos;

    const ativasPct = totais.alunos > 0 ? Math.round((totais.matriculas / Math.max(totais.alunos, 1)) * 100) : 0;
    document.getElementById('statusAtivasPct').textContent = `${Math.min(ativasPct, 100)}%`;
    document.getElementById('statusAtivasBar').style.width = `${Math.min(ativasPct, 100)}%`;
    document.getElementById('statusPendPct').textContent = `${totais.alunos ? Math.round((pendentes.length / totais.alunos) * 100) : 0}%`;
    document.getElementById('statusPendBar').style.width = `${totais.alunos ? Math.round((pendentes.length / totais.alunos) * 100) : 0}%`;
    document.getElementById('statusTexto').textContent =
      `${totais.matriculas} matrículas ativas em ${totais.cursos} curso(s) neste período letivo.`;

    const top = ocupacao.slice(0, 6);
    if (chartOcupacao) {
      chartOcupacao.data.labels = top.map(c => (c.nome || '').slice(0, 8));
      chartOcupacao.data.datasets[0].data = top.map(c =>
        c.vagas_oferecidas > 0 ? Math.round((c.ocupadas / c.vagas_oferecidas) * 100) : 0
      );
      chartOcupacao.update();
    }
    document.getElementById('miniOcupacaoValor').textContent = `${media}%`;

    const tbody = document.getElementById('tabelaTurmas');
    tbody.innerHTML = ocupacao.slice(0, 6).map(c => {
      const pct = c.vagas_oferecidas > 0 ? Math.round((c.ocupadas / c.vagas_oferecidas) * 100) : 0;
      return `<tr style="cursor:pointer">
        <td>
          <div class="course-cell">
            <div class="course-icon" style="background: var(--accent-blue);"><i class="fas fa-book"></i></div>
            <div>
              <div style="font-weight: 600;">${c.nome}</div>
              <div style="font-size: 11px; color: var(--text-secondary);">Curso ${c.id}</div>
            </div>
          </div>
        </td>
        <td>${c.ocupadas} / ${c.vagas_oferecidas}</td>
        <td>Ativo</td>
        <td>
          <div style="display: flex; align-items: center; gap: 8px;">
            <span style="font-weight: 600;">${pct}%</span>
            <div class="completion-bar">
              <div class="completion-fill" style="width: ${pct}%; background: var(--accent-green);"></div>
            </div>
          </div>
        </td>
      </tr>`;
    }).join('');
    tbody.querySelectorAll('tr').forEach(linha => {
      linha.addEventListener('click', () => window.menu.abrir('gestao_vagas'));
    });

    document.getElementById('miniEntradaValor').textContent = totais.matriculas;
    if (chartEntrada) {
      chartEntrada.data.datasets[0].data = [0, 0, 0, 0, 0, totais.matriculas];
      chartEntrada.update();
    }

    atualizarGraficoPrincipal(document.querySelector('.chart-tab.active')?.textContent.trim() || 'Matrículas Efetivadas');
  } catch (erro) {
    console.error('Erro ao carregar dashboard:', erro);
  }
}

document.getElementById('kpiPendencias').addEventListener('click', () => openModal('pendencias'));
document.getElementById('kpiMatriculas').addEventListener('click', () => window.menu.abrir('matriculas'));
document.getElementById('kpiVagas').addEventListener('click', () => window.menu.abrir('gestao_vagas'));
document.getElementById('kpiCursos').addEventListener('click', () => window.menu.abrir('cursos'));

document.addEventListener('DOMContentLoaded', () => {
  renderCalendar(currentMonth, currentYear);
  carregarDashboard();
});

window.addEventListener('focus', carregarHistorico);
window.openModal = openModal;
window.closeModal = closeModal;
window.openCommandPalette = openCommandPalette;
window.selectDate = selectDate;
window.iniciarMatricula = () => openModal('nova-matricula');
