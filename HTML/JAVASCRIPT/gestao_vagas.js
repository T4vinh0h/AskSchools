document.getElementById('voltar').addEventListener('click', () => window.menu.voltar());
document.getElementById('recarregar').addEventListener('click', carregarDados);

let intervaloAtualizacao = null;
let cursosCarregados = false;

async function carregarDados() {
  try {
    const [ocupacaoPorCursoRes, cursosRes, matriculasRes] = await Promise.all([
      window.dashboard.ocupacaoPorCurso(),
      window.cursos.listar(),
      window.matriculas.listar()
    ]);

    const ocupacaoPorCurso = ocupacaoPorCursoRes.dados;
    const cursos = cursosRes.dados;
    const matriculas = matriculasRes.dados;

    let vagasOferecidas = 0;
    let vagasOcupadas = 0;
    let cursosLotados = 0;

    const tbody = document.getElementById('tabelaVagas');
    tbody.innerHTML = '';

    ocupacaoPorCurso.forEach(curso => {
      vagasOferecidas += curso.vagas_oferecidas;
      vagasOcupadas += curso.ocupadas;
      const disponiveis = curso.vagas_oferecidas - curso.ocupadas;
      const porcentagem = curso.vagas_oferecidas > 0 ? ((curso.ocupadas / curso.vagas_oferecidas) * 100).toFixed(1) : 0;

      let status = 'Disponível';
      let classeStatus = 'status-disponivel';
      if (porcentagem >= 100) {
        status = 'Curso lotado';
        classeStatus = 'status-lotado';
        cursosLotados++;
      } else if (porcentagem >= 80) {
        status = 'Últimas vagas';
        classeStatus = 'status-ultimas';
      }

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${curso.nome}</td>
        <td>${curso.vagas_oferecidas}</td>
        <td>${curso.ocupadas}</td>
        <td>${disponiveis}</td>
        <td>${porcentagem}%</td>
        <td><span class="status-badge ${classeStatus}">${status}</span></td>
        <td>
          <input type="number" class="input-vagas" data-curso-id="${curso.id}"
                 value="${curso.vagas_oferecidas}" min="0" max="200" style="width: 80px;">
          <button class="btn-salvar-vagas" data-curso-id="${curso.id}">Salvar</button>
        </td>
      `;
      tbody.appendChild(tr);
    });

    const vagasDisponiveis = vagasOferecidas - vagasOcupadas;

    document.getElementById('vagasOferecidas').textContent = vagasOferecidas;
    document.getElementById('vagasOcupadas').textContent = vagasOcupadas;
    document.getElementById('vagasDisponiveis').textContent = vagasDisponiveis;
    document.getElementById('cursosLotados').textContent = cursosLotados;

    const tbodyMov = document.getElementById('tabelaMovimentacao');
    tbodyMov.innerHTML = '';
    matriculas.slice(0, 10).forEach(m => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${m.aluno_nome}</td>
        <td>${m.curso_nome}</td>
        <td>
          <select class="select-alterar-curso" data-matricula-id="${m.id}">
            <option value="">Selecione...</option>
          </select>
        </td>
        <td>
          <button class="btn-alterar-curso" data-matricula-id="${m.id}">Alterar</button>
          <button class="btn-excluir-matricula excluir" data-matricula-id="${m.id}">Excluir</button>
        </td>
      `;
      tbodyMov.appendChild(tr);
    });

    document.querySelectorAll('.btn-salvar-vagas').forEach(btn => {
      btn.addEventListener('click', salvarVagas);
    });

    document.querySelectorAll('.btn-alterar-curso').forEach(btn => {
      btn.addEventListener('click', alterarCurso);
    });

    document.querySelectorAll('.btn-excluir-matricula').forEach(btn => {
      btn.addEventListener('click', excluirMatricula);
    });

    if (!cursosCarregados) {
      await preencherSelectCursos(cursos);
      cursosCarregados = true;
    }
    await carregarCursosDestaque();
    await carregarOcupacaoGlobal();
  } catch (erro) {
    console.error('Erro ao carregar dados:', erro);
  }
}

async function preencherSelectCursos(cursos) {
  document.querySelectorAll('.select-alterar-curso').forEach(select => {
    cursos.forEach(c => {
      const option = document.createElement('option');
      option.value = c.id;
      option.textContent = c.nome;
      select.appendChild(option);
    });
  });
}

async function salvarVagas(e) {
  const cursoId = e.target.dataset.cursoId;
  const input = document.querySelector(`.input-vagas[data-curso-id="${cursoId}"]`);
  const novasVagas = parseInt(input.value);
  alert(`Vagas do curso ${cursoId} ajustadas para ${novasVagas} (implementação no backend pendente)`);
}

async function alterarCurso(e) {
  const matriculaId = e.target.dataset.matriculaId;
  const select = document.querySelector(`.select-alterar-curso[data-matricula-id="${matriculaId}"]`);
  const novoCursoId = select.value;
  if (!novoCursoId) {
    alert('Selecione um curso para alterar.');
    return;
  }
  alert(`Matrícula ${matriculaId} alterada para o curso ${novoCursoId} (implementação no backend pendente)`);
}

async function excluirMatricula(e) {
  const matriculaId = e.target.dataset.matriculaId;
  if (!confirm('Deseja realmente excluir esta matrícula?')) return;
  try {
    await window.matriculas.excluir(matriculaId);
    alert('Matrícula excluída com sucesso!');
    carregarDados();
  } catch (erro) {
    alert('Erro ao excluir matrícula: ' + erro.erro);
  }
}

async function carregarCursosDestaque() {
  const matriculasPorCursoRes = await window.dashboard.matriculasPorCurso();
  const matriculasPorCurso = matriculasPorCursoRes.dados;
  const topCursos = matriculasPorCurso.slice(0, 3);
  const divDestaque = document.getElementById('cursosDestaque');
  divDestaque.innerHTML = topCursos.map(c => `
    <div class="curso-destaque">${c.nome} (${c.total_matriculas})</div>
  `).join('');
}

async function carregarOcupacaoGlobal() {
  const totaisRes = await window.dashboard.totais();
  const totais = totaisRes.dados;
  const ocupacao = totais.cursos > 0 ? ((totais.matriculas / (totais.cursos * 50)) * 100).toFixed(0) : 0;
  document.getElementById('ocupacaoBarra').style.width = `${ocupacao}%`;
  document.getElementById('ocupacaoTexto').textContent = `${ocupacao}% - ${totais.matriculas} matrículas`;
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
