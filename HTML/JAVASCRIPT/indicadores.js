const recarregarBtn = document.getElementById('recarregar');
if (recarregarBtn) {
  recarregarBtn.addEventListener('click', carregarDados);
}

let intervaloAtualizacao = null;
let cacheTendencia = null;
let ultimaAtualizacaoTendencia = null;
let usarDadosSimulados = false;

// Função para gerar dados de tendência simulados (fallback)
function gerarTendenciaSimulada(valorAtual) {
  const pontos = 7;
  const dados = [];
  let valor = valorAtual * 0.8;

  for (let i = 0; i < pontos; i++) {
    const variacao = 1 + (Math.random() * 0.2 - 0.1);
    valor = valor * variacao;
    if (i === pontos - 1) {
      valor = valorAtual;
    }
    dados.push(Math.round(valor));
  }

  const tendencia = dados[pontos - 1] - dados[0];
  return { dados, tendencia };
}

// Função para criar sparkline SVG
function criarSparkline(dados, cor) {
  const width = 60;
  const height = 20;
  const padding = 2;

  const min = Math.min(...dados);
  const max = Math.max(...dados);
  const range = max - min || 1;

  const pontos = dados.map((valor, index) => {
    const x = padding + (index / (dados.length - 1)) * (width - padding * 2);
    const y = height - padding - ((valor - min) / range) * (height - padding * 2);
    return `${x},${y}`;
  }).join(' ');

  return `
    <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" style="overflow: visible;">
      <polyline
        points="${pontos}"
        fill="none"
        stroke="${cor}"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  `;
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

async function carregarDados() {
  try {
    // Buscar tendência em paralelo (atualiza a cada 5 minutos)
    if (!cacheTendencia || !ultimaAtualizacaoTendencia || (new Date() - ultimaAtualizacaoTendencia) > 300000) {
      buscarTendencia();
    }

    const [totaisRes, matriculasPorCursoRes, alunosSemMatriculaRes, cursosSemAlunosRes, ocupacaoRes] = await Promise.all([
      window.dashboard.totais(),
      window.dashboard.matriculasPorCurso(),
      window.dashboard.alunosSemMatricula(),
      window.dashboard.cursosSemAlunos(),
      window.dashboard.ocupacaoPorCurso()
    ]);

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
    matriculasPorCurso.forEach(curso => {
      const participacao = totais.matriculas > 0 ? ((curso.total_matriculas / totais.matriculas) * 100).toFixed(1) : 0;

      // Buscar dados de tendência real para este curso, ou usar simulados
      let sparkline = '';
      if (usarDadosSimulados || !cacheTendencia || cacheTendencia.length === 0) {
        // Usar dados simulados baseados na porcentagem
        const tendencia = gerarTendenciaSimulada(parseFloat(participacao));
        const corTendencia = tendencia.tendencia > 0 ? 'var(--accent-green)' : (tendencia.tendencia < 0 ? 'var(--accent-red)' : 'var(--text-secondary)');
        sparkline = criarSparkline(tendencia.dados, corTendencia);
      } else {
        // Usar dados reais - converter totais para porcentagens para consistência visual
        const tendenciaCurso = cacheTendencia.find(t => t.curso_id === curso.id);
        if (tendenciaCurso && tendenciaCurso.dados && tendenciaCurso.dados.length > 1) {
          // Converter totais históricos para porcentagens baseadas no total atual
          const dadosTendencia = tendenciaCurso.dados.map(d => {
            // Estimar porcentagem histórica assumindo total de matrículas relativamente estável
            return (d.total / (totais.matriculas || 1)) * 100;
          });
          // Adicionar a porcentagem atual como último ponto
          dadosTendencia.push(parseFloat(participacao));
          
          const tendenciaGeral = dadosTendencia[dadosTendencia.length - 1] - dadosTendencia[0];
          const corTendencia = tendenciaGeral > 0 ? 'var(--accent-green)' : (tendenciaGeral < 0 ? 'var(--accent-red)' : 'var(--text-secondary)');
          sparkline = criarSparkline(dadosTendencia, corTendencia);
        } else {
          // Fallback para simulados se não tiver dados reais para este curso
          const tendencia = gerarTendenciaSimulada(parseFloat(participacao));
          const corTendencia = tendencia.tendencia > 0 ? 'var(--accent-green)' : (tendencia.tendencia < 0 ? 'var(--accent-red)' : 'var(--text-secondary)');
          sparkline = criarSparkline(tendencia.dados, corTendencia);
        }
      }

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${curso.curso_nome}</td>
        <td>${curso.total_matriculas}</td>
        <td>
          <div style="display: flex; align-items: center; gap: 8px;">
            <span>${participacao}%</span>
            ${sparkline}
          </div>
        </td>
      `;
      tbody.appendChild(tr);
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
}

iniciarAtualizacaoAutomatica();

window.addEventListener('beforeunload', pararAtualizacaoAutomatica);
