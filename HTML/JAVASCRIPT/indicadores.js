document.getElementById('voltar').addEventListener('click', () => window.menu.voltar());
document.getElementById('recarregar').addEventListener('click', carregarDados);

let intervaloAtualizacao = null;

async function carregarDados() {
  try {
    const [totaisRes, matriculasPorCursoRes, alunosSemMatriculaRes, cursosSemAlunosRes] = await Promise.all([
      window.dashboard.totais(),
      window.dashboard.matriculasPorCurso(),
      window.dashboard.alunosSemMatricula(),
      window.dashboard.cursosSemAlunos()
    ]);

    const totais = totaisRes.dados;
    const matriculasPorCurso = matriculasPorCursoRes.dados;
    const alunosSemMatricula = alunosSemMatriculaRes.dados;
    const cursosSemAlunos = cursosSemAlunosRes.dados;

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
      divAlunosSem.innerHTML = '<p class="texto-vazio">Todos os alunos estão matriculados.</p>';
    } else {
      divAlunosSem.innerHTML = alunosSemMatricula.map(a => `
        <div class="item-lista">${a.nome} (ID: ${a.id})</div>
      `).join('');
    }

    const divCursosSem = document.getElementById('listaCursosSemAlunos');
    if (cursosSemAlunos.length === 0) {
      divCursosSem.innerHTML = '<p class="texto-vazio">Todos os cursos têm alunos matriculados.</p>';
    } else {
      divCursosSem.innerHTML = cursosSemAlunos.map(c => `
        <div class="item-lista">${c.nome}</div>
      `).join('');
    }

    const topCursos = matriculasPorCurso.slice(0, 3);
    const divDestaque = document.getElementById('cursosDestaque');
    divDestaque.innerHTML = topCursos.map(c => `
      <div class="curso-destaque">${c.curso_nome} (${c.total_matriculas})</div>
    `).join('');

    const ocupacao = totais.cursos > 0 ? ((totais.matriculas / (totais.cursos * 50)) * 100).toFixed(0) : 0;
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
