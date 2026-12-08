const recarregarBtn = document.getElementById('recarregar');
if (recarregarBtn) {
  recarregarBtn.addEventListener('click', carregarDados);
}

let intervaloAtualizacao = null;

function conferir(resposta, fallback = 'Não foi possível concluir a operação.') {
  if (!resposta || !resposta.ok) {
    throw new Error(resposta?.erro || fallback);
  }
  return resposta.dados;
}

async function carregarDados() {
  try {
    const [ocupacaoPorCursoRes, matriculasRes] = await Promise.all([
      window.dashboard.ocupacaoPorCurso(),
      window.dashboard.buscarMatriculas('', null)
    ]);

    const ocupacaoPorCurso = conferir(ocupacaoPorCursoRes);
    const matriculas = conferir(matriculasRes);
    const cursos = ocupacaoPorCurso.map(curso => ({ id: curso.id, nome: curso.nome }));

    let vagasOferecidas = 0;
    let vagasOcupadas = 0;
    let cursosLotados = 0;

    const tbody = document.getElementById('tabelaVagas');
    tbody.innerHTML = '';

    ocupacaoPorCurso.forEach(curso => {
      vagasOferecidas += Number(curso.vagas_oferecidas) || 0;
      vagasOcupadas += Number(curso.ocupadas) || 0;
      const disponiveis = curso.vagas_oferecidas - curso.ocupadas;
      const porcentagem = curso.vagas_oferecidas > 0 ? ((curso.ocupadas / curso.vagas_oferecidas) * 100).toFixed(1) : 0;

      let status = 'Disponível';
      let statusColor = 'var(--accent-green)';
      if (porcentagem >= 100) {
        status = 'Curso lotado';
        statusColor = 'var(--accent-red)';
        cursosLotados++;
      } else if (porcentagem >= 80) {
        status = 'Últimas vagas';
        statusColor = 'var(--accent-orange)';
      }

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${curso.nome}</td>
        <td>${curso.vagas_oferecidas}</td>
        <td>${curso.ocupadas}</td>
        <td>${disponiveis}</td>
        <td>${porcentagem}%</td>
        <td><span style="color: ${statusColor}; font-weight: 600;">${status}</span></td>
        <td>
          <input type="number" class="input-vagas" data-curso-id="${curso.id}"
                 value="${curso.vagas_oferecidas}" min="0" max="200" style="width: 80px; padding: 6px; border-radius: 6px; border: 1px solid var(--border-subtle); background: rgba(255, 255, 255, 0.05); color: var(--text-primary);">
          <button class="btn-salvar-vagas btn btn-secondary" data-curso-id="${curso.id}" style="padding: 6px 12px; font-size: 12px;">Salvar</button>
        </td>
      `;
      tbody.appendChild(tr);
    });

    document.getElementById('vagasOferecidas').textContent = vagasOferecidas;
    document.getElementById('vagasOcupadas').textContent = vagasOcupadas;
    document.getElementById('vagasDisponiveis').textContent = vagasOferecidas - vagasOcupadas;
    document.getElementById('cursosLotados').textContent = cursosLotados;

    const tbodyMov = document.getElementById('tabelaMovimentacao');
    tbodyMov.innerHTML = '';
    matriculas.slice(0, 10).forEach(m => {
      const opcoes = cursos.map(c =>
        `<option value="${c.id}" ${Number(c.id) === Number(m.curso_id) ? 'selected' : ''}>${c.nome}</option>`
      ).join('');
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${m.aluno_nome}</td>
        <td>${m.curso_nome}</td>
        <td>
          <select class="select-alterar-curso" data-matricula-id="${m.id}" style="padding: 6px; border-radius: 6px; border: 1px solid var(--border-subtle); background: rgba(255, 255, 255, 0.05); color: var(--text-primary);">
            ${opcoes}
          </select>
        </td>
        <td>
          <button class="btn-alterar-curso btn btn-secondary" data-matricula-id="${m.id}" style="padding: 6px 12px; font-size: 12px; margin-right: 4px;">Alterar</button>
          <button class="btn-excluir-matricula btn btn-danger" data-matricula-id="${m.id}" style="padding: 6px 12px; font-size: 12px;">Excluir</button>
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

    await carregarCursosDestaque();
    await carregarOcupacaoGlobal(vagasOferecidas, vagasOcupadas);
  } catch (erro) {
    console.error('Erro ao carregar dados:', erro);
  }
}

async function salvarVagas(e) {
  const cursoId = Number(e.target.dataset.cursoId);
  const input = document.querySelector(`.input-vagas[data-curso-id="${cursoId}"]`);
  const novasVagas = parseInt(input.value, 10);

  if (isNaN(novasVagas) || novasVagas < 0 || novasVagas > 200) {
    alert('Número de vagas deve ser entre 0 e 200.');
    return;
  }

  try {
    conferir(await window.dashboard.atualizarVagas(cursoId, novasVagas));
    alert(`Vagas ajustadas para ${novasVagas}.`);
    await carregarDados();
  } catch (erro) {
    alert('Erro ao ajustar vagas: ' + erro.message);
  }
}

async function alterarCurso(e) {
  const matriculaId = Number(e.target.dataset.matriculaId);
  const select = document.querySelector(`.select-alterar-curso[data-matricula-id="${matriculaId}"]`);
  const novoCursoId = Number(select.value);
  if (!novoCursoId) {
    alert('Selecione um curso para alterar.');
    return;
  }
  try {
    conferir(await window.dashboard.alterarCursoMatricula(matriculaId, novoCursoId));
    alert('Curso da matrícula atualizado.');
    await carregarDados();
  } catch (erro) {
    alert('Erro ao alterar curso: ' + erro.message);
  }
}

async function excluirMatricula(e) {
  const matriculaId = Number(e.target.dataset.matriculaId);
  try {
    const resultado = conferir(await window.dashboard.excluirMatricula(matriculaId));
    if (resultado.cancelado) return;
    await carregarDados();
  } catch (erro) {
    alert('Erro ao excluir matrícula: ' + erro.message);
  }
}

async function carregarCursosDestaque() {
  const matriculasPorCurso = conferir(await window.dashboard.matriculasPorCurso());
  const topCursos = matriculasPorCurso.slice(0, 3);
  const divDestaque = document.getElementById('cursosDestaque');
  divDestaque.innerHTML = topCursos.map(c => `
    <div style="padding: 12px; background: linear-gradient(135deg, var(--accent-orange-light) 0%, var(--accent-orange) 100%); border-radius: 8px; color: #ffffff; margin-bottom: 8px;">${c.curso_nome} (${c.total_matriculas})</div>
  `).join('') || '<p style="color: var(--text-secondary);">Nenhum curso cadastrado.</p>';
}

async function carregarOcupacaoGlobal(oferecidas, ocupadas) {
  const ocupacao = oferecidas > 0 ? ((ocupadas / oferecidas) * 100).toFixed(0) : 0;
  document.getElementById('ocupacaoBarra').style.width = `${ocupacao}%`;
  document.getElementById('ocupacaoTexto').textContent = `${ocupacao}% - ${ocupadas} matrículas`;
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
