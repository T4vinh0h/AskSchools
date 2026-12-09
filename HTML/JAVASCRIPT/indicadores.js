const recarregarBtn = document.getElementById('recarregar');
if (recarregarBtn) {
  recarregarBtn.addEventListener('click', carregarDados);
}

let intervaloAtualizacao = null;

async function carregarDados() {
  try {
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
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${curso.curso_nome}</td>
        <td>${curso.total_matriculas}</td>
        <td>${participacao}%</td>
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
