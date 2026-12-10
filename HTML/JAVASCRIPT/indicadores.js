const recarregarBtn = document.getElementById('recarregar');
if (recarregarBtn) {
  recarregarBtn.addEventListener('click', () => carregarDados());
}

const aplicarFiltrosBtn = document.getElementById('aplicarFiltros');
const limparFiltrosBtn = document.getElementById('limparFiltros');
const filtroCurso = document.getElementById('filtroCurso');
const filtroStatus = document.getElementById('filtroStatus');
const filtroTurno = document.getElementById('filtroTurno');

if (aplicarFiltrosBtn) {
  aplicarFiltrosBtn.addEventListener('click', () => {
    const filtros = {
      curso_id: filtroCurso.value || null,
      status: filtroStatus.value || null,
      turno: filtroTurno.value || null
    };
    carregarDados(filtros);
  });
}

if (limparFiltrosBtn) {
  limparFiltrosBtn.addEventListener('click', () => {
    if (filtroCurso) filtroCurso.value = '';
    if (filtroStatus) filtroStatus.value = '';
    if (filtroTurno) filtroTurno.value = '';
    carregarDados();
  });
}

let intervaloAtualizacao = null;
let cacheTendencia = null;
let ultimaAtualizacaoTendencia = null;
let usarDadosSimulados = false;

// Mapa para gerenciar instâncias de Chart.js e evitar memory leaks
const sparklineCharts = new Map();

// Função para gerar dados de tendência simulados (fallback)
function gerarTendenciaSimulada(valorAtual) {
  const pontos = 7;
  const dados = [];
  const valorInicial = valorAtual * 0.85;

  for (let i = 0; i < pontos; i++) {
    // Progressão linear consistente do valor inicial até o valor atual
    const progresso = i / (pontos - 1);
    const valor = valorInicial + (valorAtual - valorInicial) * progresso;
    dados.push(parseFloat(valor.toFixed(1)));
  }

  const tendencia = dados[pontos - 1] - dados[0];
  return { dados, tendencia };
}

// Função para criar sparkline usando Chart.js
function criarSparkline(canvasId, dados, cor) {
  // Destruir chart anterior se existir
  if (sparklineCharts.has(canvasId)) {
    const chartAnterior = sparklineCharts.get(canvasId);
    chartAnterior.destroy();
    sparklineCharts.delete(canvasId);
  }

  const canvas = document.getElementById(canvasId);
  if (!canvas) return;

  const ctx = canvas.getContext('2d');

  const chart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: dados.map((_, i) => i),
      datasets: [{
        data: dados,
        borderColor: cor,
        borderWidth: 2,
        pointRadius: 0,
        pointHoverRadius: 3,
        fill: false,
        tension: 0.3
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          enabled: true,
          displayColors: false,
          callbacks: {
            label: (context) => context.parsed.y.toFixed(1) + '%'
          }
        }
      },
      scales: {
        x: { display: false },
        y: { display: false }
      },
      interaction: {
        intersect: false,
        mode: 'index'
      }
    }
  });

  sparklineCharts.set(canvasId, chart);
}

// Função para limpar todos os sparkline charts
function limparSparklineCharts() {
  sparklineCharts.forEach((chart) => chart.destroy());
  sparklineCharts.clear();
}

// Função para buscar dados de tendência do backend
async function buscarTendencia() {
  try {
    const res = await window.dashboard.tendenciaMatriculas({ dias: 7 });
    if (res.ok && res.dados && res.dados.length > 0) {
      cacheTendencia = res.dados;
      ultimaAtualizacaoTendencia = new Date();
      usarDadosSimulados = false;
      console.log('Tendência real carregada:', res.dados.length, 'cursos');
      return res.dados;
    }
    console.log('API de tendência retornou vazio, usando dados simulados');
    usarDadosSimulados = true;
    return [];
  } catch (erro) {
    console.error('Erro ao buscar tendência, usando dados simulados:', erro);
    usarDadosSimulados = true;
    return [];
  }
}

async function carregarDados(filtros = {}) {
  try {
    // Limpar charts anteriores
    limparSparklineCharts();

    // Buscar tendência em paralelo (atualiza a cada 5 minutos)
    if (!cacheTendencia || !ultimaAtualizacaoTendencia || (new Date() - ultimaAtualizacaoTendencia) > 300000) {
      buscarTendencia();
    }

    const [totaisRes, matriculasPorCursoRes, alunosSemMatriculaRes, cursosSemAlunosRes, ocupacaoRes, cursosRes] = await Promise.all([
      window.dashboard.totais(),
      window.dashboard.matriculasPorCurso(filtros),
      window.dashboard.alunosSemMatricula(),
      window.dashboard.cursosSemAlunos(),
      window.dashboard.ocupacaoPorCurso(),
      window.api.listarCursos()
    ]);

    // Preencher select de cursos se ainda não foi preenchido
    if (filtroCurso && filtroCurso.options.length <= 1 && cursosRes.ok) {
      cursosRes.dados.forEach(curso => {
        const option = document.createElement('option');
        option.value = curso.id;
        option.textContent = curso.nome;
        filtroCurso.appendChild(option);
      });
    }

    const totais = totaisRes.dados;
    const matriculasPorCurso = matriculasPorCursoRes.dados;
    const alunosSemMatricula = alunosSemMatriculaRes.dados;
    const cursosSemAlunos = cursosSemAlunosRes.dados;
    const ocupacaoPorCurso = ocupacaoRes.dados || [];

    document.getElementById('totalAlunos').textContent = totais.alunos;
    document.getElementById('totalCursos').textContent = totais.cursos;
    document.getElementById('totalMatriculas').textContent = totais.matriculas;

    const tbody = document.getElementById('tabelaMatriculasPorCurso');
    tbody.innerHTML = '';
    matriculasPorCurso.forEach((curso, index) => {
      const participacao = totais.matriculas > 0 ? ((curso.total_matriculas / totais.matriculas) * 100).toFixed(1) : 0;
      const canvasId = `sparkline-curso-${curso.id}`;

      // Buscar dados de tendência real para este curso, ou usar simulados
      let dadosTendencia = [];
      let corTendencia = 'var(--text-secondary)';

      if (usarDadosSimulados || !cacheTendencia || cacheTendencia.length === 0) {
        // Usar dados simulados baseados na porcentagem
        const tendencia = gerarTendenciaSimulada(parseFloat(participacao));
        dadosTendencia = tendencia.dados;
        corTendencia = tendencia.tendencia > 0 ? 'var(--accent-green)' : (tendencia.tendencia < 0 ? 'var(--accent-red)' : 'var(--text-secondary)');
      } else {
        // Usar dados reais - converter totais para porcentagens para consistência visual
        const tendenciaCurso = cacheTendencia.find(t => t.curso_id === curso.id);
        if (tendenciaCurso && tendenciaCurso.dados && tendenciaCurso.dados.length > 1) {
          // Converter totais históricos para porcentagens baseadas no total atual
          dadosTendencia = tendenciaCurso.dados.map(d => {
            // Estimar porcentagem histórica assumindo total de matrículas relativamente estável
            return (d.total / (totais.matriculas || 1)) * 100;
          });
          // Adicionar a porcentagem atual como último ponto
          dadosTendencia.push(parseFloat(participacao));

          const tendenciaGeral = dadosTendencia[dadosTendencia.length - 1] - dadosTendencia[0];
          corTendencia = tendenciaGeral > 0 ? 'var(--accent-green)' : (tendenciaGeral < 0 ? 'var(--accent-red)' : 'var(--text-secondary)');
        } else {
          // Fallback para simulados se não tiver dados reais para este curso
          const tendencia = gerarTendenciaSimulada(parseFloat(participacao));
          dadosTendencia = tendencia.dados;
          corTendencia = tendencia.tendencia > 0 ? 'var(--accent-green)' : (tendencia.tendencia < 0 ? 'var(--accent-red)' : 'var(--text-secondary)');
        }
      }

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${curso.curso_nome}</td>
        <td>${curso.total_matriculas}</td>
        <td>
          <div style="display: flex; align-items: center; gap: 8px;">
            <span>${participacao}%</span>
            <div style="width: 60px; height: 20px;">
              <canvas id="${canvasId}"></canvas>
            </div>
          </div>
        </td>
      `;
      tbody.appendChild(tr);

      // Criar o chart após adicionar ao DOM
      setTimeout(() => {
        criarSparkline(canvasId, dadosTendencia, corTendencia);
      }, 0);
    });

    const divAlunosSem = document.getElementById('listaAlunosSemMatricula');
    if (alunosSemMatricula.length === 0) {
      divAlunosSem.innerHTML = '<p style="color: var(--text-secondary);">Todos os alunos estão matriculados.</p>';
    } else {
      divAlunosSem.innerHTML = alunosSemMatricula.map(a => `
        <div class="item-acao" data-destino="alunos" style="padding: 8px 12px; background: rgba(255, 255, 255, 0.05); border-radius: 6px; margin-bottom: 4px; cursor: pointer;">${a.nome} (ID: ${a.id})</div>
      `).join('');
    }

    const divCursosSem = document.getElementById('listaCursosSemAlunos');
    if (cursosSemAlunos.length === 0) {
      divCursosSem.innerHTML = '<p style="color: var(--text-secondary);">Todos os cursos têm alunos matriculados.</p>';
    } else {
      divCursosSem.innerHTML = cursosSemAlunos.map(c => `
        <div class="item-acao" data-destino="cursos" style="padding: 8px 12px; background: rgba(255, 255, 255, 0.05); border-radius: 6px; margin-bottom: 4px; cursor: pointer;">${c.nome}</div>
      `).join('');
    }

    document.querySelectorAll('.item-acao').forEach(item => {
      item.addEventListener('click', () => window.menu.abrir(item.dataset.destino));
    });

    const topCursos = matriculasPorCurso.slice(0, 3);
    const divDestaque = document.getElementById('cursosDestaque');
    divDestaque.innerHTML = topCursos.map(c => `
      <div style="padding: 12px; background: linear-gradient(135deg, var(--accent-orange-light) 0%, var(--accent-orange) 100%); border-radius: 8px; color: #ffffff; margin-bottom: 8px;">${c.curso_nome} (${c.total_matriculas})</div>
    `).join('');

    const totalVagas = ocupacaoPorCurso.reduce((soma, c) => soma + (Number(c.vagas_oferecidas) || 0), 0);
    const totalOcupadas = ocupacaoPorCurso.reduce((soma, c) => soma + (Number(c.ocupadas) || 0), 0);
    const ocupacao = totalVagas > 0
      ? Math.min(Math.round((totalOcupadas / totalVagas) * 100), 100)
      : (totais.cursos > 0 ? ((totais.matriculas / (totais.cursos * 50)) * 100).toFixed(0) : 0);
    document.getElementById('ocupacaoBarra').style.width = `${ocupacao}%`;
    document.getElementById('ocupacaoTexto').textContent = `${ocupacao}% - ${totais.matriculas} matrículas`;

  } catch (erro) {
    console.error('Erro ao carregar dados:', erro);
  }
}

function iniciarAtualizacaoAutomatica() {
  carregarDados();
  intervaloAtualizacao = setInterval(carregarDados, 30000);
}

function pararAtualizacaoAutomatica() {
  if (intervaloAtualizacao) {
    clearInterval(intervaloAtualizacao);
    intervaloAtualizacao = null;
  }
  limparSparklineCharts();
}

iniciarAtualizacaoAutomatica();

window.addEventListener('beforeunload', pararAtualizacaoAutomatica);
