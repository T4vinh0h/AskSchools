document.getElementById('voltar').addEventListener('click', () => window.menu.voltar());
document.getElementById('recarregar').addEventListener('click', carregarDados);
document.getElementById('limparFiltros').addEventListener('click', limparFiltros);
document.getElementById('buscaNome').addEventListener('input', buscarMatriculas);
document.getElementById('filtroCurso').addEventListener('change', buscarMatriculas);

let intervaloAtualizacao = null;
let cursosCarregados = false;

async function carregarDados() {
  try {
    const [totaisRes, cursosRes] = await Promise.all([
      window.dashboard.totais(),
      window.cursos.listar()
    ]);

    const totais = totaisRes.dados;
    const cursos = cursosRes.dados;

    document.getElementById('totalAlunos').textContent = totais.alunos;
    document.getElementById('totalCursos').textContent = totais.cursos;
    document.getElementById('totalMatriculas').textContent = totais.matriculas;

    if (!cursosCarregados) {
      const selectCurso = document.getElementById('filtroCurso');
      cursos.forEach(c => {
        const option = document.createElement('option');
        option.value = c.id;
        option.textContent = c.nome;
        selectCurso.appendChild(option);
      });
      cursosCarregados = true;
    }

    await carregarListas();
    await buscarMatriculas();
  } catch (erro) {
    console.error('Erro ao carregar dados:', erro);
  }
}

async function carregarListas() {
  const [alunosSemMatriculaRes, cursosSemAlunosRes, matriculasPorCursoRes] = await Promise.all([
    window.dashboard.alunosSemMatricula(),
    window.dashboard.cursosSemAlunos(),
    window.dashboard.matriculasPorCurso()
  ]);

  const alunosSemMatricula = alunosSemMatriculaRes.dados;
  const cursosSemAlunos = cursosSemAlunosRes.dados;
  const matriculasPorCurso = matriculasPorCursoRes.dados;

  const divAlunosSem = document.getElementById('listaAlunosSemMatricula');
  if (alunosSemMatricula.length === 0) {
    divAlunosSem.innerHTML = '<p class="texto-vazio">Todos os alunos estão matriculados.</p>';
  } else {
    divAlunosSem.innerHTML = alunosSemMatricula.map(a => `
      <div class="item-lista">${a.nome} (ID: ${a.id}) - Pendente</div>
    `).join('');
  }

  const divCursosSem = document.getElementById('listaCursosSemAlunos');
  if (cursosSemAlunos.length === 0) {
    divCursosSem.innerHTML = '<p class="texto-vazio">Todos os cursos têm alunos matriculados.</p>';
  } else {
    divCursosSem.innerHTML = cursosSemAlunos.map(c => `
      <div class="item-lista">${c.nome} - 0 matrículas</div>
    `).join('');
  }

  const topCursos = matriculasPorCurso.slice(0, 3);
  const divDestaque = document.getElementById('cursosDestaque');
  divDestaque.innerHTML = topCursos.map(c => `
    <div class="curso-destaque">${c.curso_nome} (${c.total_matriculas})</div>
  `).join('');

  const totaisRes = await window.dashboard.totais();
  const totais = totaisRes.dados;
  const ocupacao = totais.cursos > 0 ? ((totais.matriculas / (totais.cursos * 50)) * 100).toFixed(0) : 0;
  document.getElementById('ocupacaoBarra').style.width = `${ocupacao}%`;
  document.getElementById('ocupacaoTexto').textContent = `${ocupacao}% - ${totais.matriculas} matrículas`;
}

async function buscarMatriculas() {
  try {
    const nome = document.getElementById('buscaNome').value.trim();
    const cursoId = document.getElementById('filtroCurso').value || null;

    const matriculasRes = await window.dashboard.buscarMatriculas(nome, cursoId);
    const matriculas = matriculasRes.dados;

    const tbody = document.getElementById('tabelaMatriculas');
    tbody.innerHTML = '';
    matriculas.forEach(m => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${m.aluno_id}</td>
        <td>${m.aluno_nome}</td>
        <td>${m.curso_nome}</td>
        <td>${m.data_formatada}</td>
      `;
      tbody.appendChild(tr);
    });

    document.getElementById('resultadoCount').textContent = `${matriculas.length} registros encontrados`;
  } catch (erro) {
    console.error('Erro ao buscar matrículas:', erro);
  }
}

function limparFiltros() {
  document.getElementById('buscaNome').value = '';
  document.getElementById('filtroCurso').value = '';
  buscarMatriculas();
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
