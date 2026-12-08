const recarregarBtn = document.getElementById('recarregar');
if (recarregarBtn) {
  recarregarBtn.addEventListener('click', carregarDados);
}

const limparFiltrosBtn = document.getElementById('limparFiltros');
if (limparFiltrosBtn) {
  limparFiltrosBtn.addEventListener('click', limparFiltros);
}

const buscaNomeInput = document.getElementById('buscaNome');
if (buscaNomeInput) {
  buscaNomeInput.addEventListener('input', buscarMatriculas);
}

const filtroCursoSelect = document.getElementById('filtroCurso');
if (filtroCursoSelect) {
  filtroCursoSelect.addEventListener('change', buscarMatriculas);
}

let intervaloAtualizacao = null;
let cursosCarregados = false;

async function carregarDados() {
  try {
    const [totaisRes, cursosRes] = await Promise.all([
      window.dashboard.totais(),
      window.dashboard.listarCursos()
    ]);

    if (!totaisRes.ok) throw new Error(totaisRes.erro);
    if (!cursosRes.ok) throw new Error(cursosRes.erro);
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
    divAlunosSem.innerHTML = '<p style="color: var(--text-secondary);">Todos os alunos estão matriculados.</p>';
  } else {
    divAlunosSem.innerHTML = alunosSemMatricula.map(a => `
      <div style="padding: 8px 12px; background: rgba(255, 255, 255, 0.05); border-radius: 6px; margin-bottom: 4px;">${a.nome} (ID: ${a.id}) - Pendente</div>
    `).join('');
  }

  const divCursosSem = document.getElementById('listaCursosSemAlunos');
  if (cursosSemAlunos.length === 0) {
    divCursosSem.innerHTML = '<p style="color: var(--text-secondary);">Todos os cursos têm alunos matriculados.</p>';
  } else {
    divCursosSem.innerHTML = cursosSemAlunos.map(c => `
      <div style="padding: 8px 12px; background: rgba(255, 255, 255, 0.05); border-radius: 6px; margin-bottom: 4px;">${c.nome} - 0 matrículas</div>
    `).join('');
  }

  const topCursos = matriculasPorCurso.slice(0, 3);
  const divDestaque = document.getElementById('cursosDestaque');
  divDestaque.innerHTML = topCursos.map(c => `
    <div style="padding: 12px; background: linear-gradient(135deg, var(--accent-orange-light) 0%, var(--accent-orange) 100%); border-radius: 8px; color: #ffffff; margin-bottom: 8px;">${c.curso_nome} (${c.total_matriculas})</div>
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
      tr.style.cursor = 'pointer';
      tr.title = 'Abrir cadastro de matrículas';
      tr.innerHTML = `
        <td>${m.aluno_id}</td>
        <td>${m.aluno_nome}</td>
        <td>${m.curso_nome}</td>
        <td>${m.data_formatada}</td>
      `;
      tr.addEventListener('click', () => window.menu.abrir('matriculas'));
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
