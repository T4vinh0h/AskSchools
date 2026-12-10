let cursosComTurmas = null;
let intervaloAtualizacao = null;

// Função para gerar iniciais do aluno (1ª letra nome + 1ª letra sobrenome)
function gerarIniciais(nome) {
  const partes = nome.trim().split(' ');
  if (partes.length === 0) return '??';
  const primeira = partes[0].charAt(0).toUpperCase();
  const ultima = partes.length > 1 ? partes[partes.length - 1].charAt(0).toUpperCase() : '';
  return primeira + ultima;
}

// Função para calcular dias restantes para formatura
function calcularDiasRestantes(dataInicio, dataFormatura) {
  const inicio = new Date(dataInicio);
  const formatura = new Date(dataFormatura);
  const hoje = new Date();

  const duracaoTotal = formatura - inicio;
  const tempoDecorrido = hoje - inicio;
  const diasRestantes = Math.max(0, Math.ceil((formatura - hoje) / (1000 * 60 * 60 * 24)));

  // Percentual do curso concluído
  const percentualConcluido = Math.min(100, Math.max(0, (tempoDecorrido / duracaoTotal) * 100));
  const percentualRestante = 100 - percentualConcluido;

  return {
    diasRestantes,
    percentualRestante,
    percentualConcluido
  };
}

// Função para formatar turno
function formatarTurno(turno) {
  const turnos = {
    'manha': 'Manhã',
    'tarde': 'Tarde',
    'noite': 'Noite'
  };
  return turnos[turno] || turno;
}

// Função para gerar identificador da turma
function gerarIdentificadorTurma(turno, periodo) {
  const turnoLetra = {
    'manha': 'A',
    'tarde': 'B',
    'noite': 'C'
  };
  const letra = turnoLetra[turno] || 'A';
  const periodoCurto = periodo.replace('/', '');
  return `Turma ${letra} (${periodoCurto})`;
}

// Função para gerar cor baseada na ocupação
function getOcupacaoClass(ocupacao) {
  if (ocupacao >= 100) return 'full';
  if (ocupacao >= 80) return 'warning';
  return 'good';
}

// Função para renderizar avatares
function renderizarAvatares(alunos, limite = 4) {
  if (!alunos || alunos.length === 0) {
    return '<div class="avatar">?</div>';
  }

  let html = '';
  const alunosVisiveis = alunos.slice(0, limite);

  alunosVisiveis.forEach(aluno => {
    const iniciais = gerarIniciais(aluno.nome);
    html += `<div class="avatar" title="${aluno.nome}">${iniciais}</div>`;
  });

  if (alunos.length > limite) {
    const restantes = alunos.length - limite;
    html += `<div class="avatar-badge">+${restantes}</div>`;
  }

  return html;
}

// Função para renderizar cursos com turmas
function renderizarCursos(cursos) {
  const container = document.getElementById('cursos-container');

  if (!cursos || cursos.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <i class="fas fa-book"></i>
        <p>Nenhum curso cadastrado.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = cursos.map(curso => {
    const turmas = curso.turmas || [];

    // Agrupar matrículas por turno e período para criar turmas virtuais
    const turmasAgrupadas = {};
    turmas.forEach(matricula => {
      const chave = `${matricula.turno}_${matricula.periodo_letivo}`;
      if (!turmasAgrupadas[chave]) {
        turmasAgrupadas[chave] = {
          turno: matricula.turno,
          periodo: matricula.periodo_letivo,
          alunos: [],
          data_inicio: curso.data_inicio,
          data_formatura: curso.data_formatura,
          vagas: curso.vagas
        };
      }
      turmasAgrupadas[chave].alunos.push(matricula);
    });

    const turmasArray = Object.values(turmasAgrupadas);

    const turmasHtml = turmasArray.map(turma => {
      const { diasRestantes, percentualRestante } = calcularDiasRestantes(
        turma.data_inicio,
        turma.data_formatura
      );

      const ocupacao = Math.round((turma.alunos.length / turma.vagas) * 100);
      const ocupacaoClass = getOcupacaoClass(ocupacao);

      return `
        <div class="turma-row" onclick="abrirModalDetalhes(${curso.id}, '${turma.turno}', '${turma.periodo}')">
          <div class="turma-info">
            <div class="turma-curso-name">${curso.nome}</div>
            <div class="turma-identifier">${gerarIdentificadorTurma(turma.turno, turma.periodo)}</div>
          </div>
          <div class="turma-details">
            <div class="turma-detail-item">
              <i class="fas fa-clock"></i>
              ${formatarTurno(turma.turno)}
            </div>
            <div class="turma-detail-item">
              <i class="fas fa-hourglass-half"></i>
              ${curso.carga_horaria}h
            </div>
          </div>
          <div class="turma-avatars">
            ${renderizarAvatares(turma.alunos)}
          </div>
          <div class="turma-progress">
            <div class="progress-bar-container">
              <div class="progress-bar" style="width: ${percentualRestante}%"></div>
            </div>
            <div class="progress-days">${diasRestantes}d</div>
          </div>
          <div class="turma-ocupacao ${ocupacaoClass}">${ocupacao}%</div>
        </div>
      `;
    }).join('');

    return `
      <div class="curso-item" data-curso-id="${curso.id}">
        <div class="curso-header" onclick="toggleCurso(${curso.id})">
          <span class="curso-name">${curso.nome}</span>
          <i class="fas fa-chevron-down curso-arrow"></i>
        </div>
        <div class="turmas-container">
          ${turmasHtml || '<div style="padding: 16px; color: var(--text-secondary); font-size: 13px;">Nenhuma turma ativa</div>'}
        </div>
      </div>
    `;
  }).join('');
}

// Função para expandir/recolher curso
function toggleCurso(cursoId) {
  const cursoItem = document.querySelector(`.curso-item[data-curso-id="${cursoId}"]`);
  if (cursoItem) {
    cursoItem.classList.toggle('expanded');
  }
}

// Função para abrir modal de detalhes
async function abrirModalDetalhes(cursoId, turno, periodo) {
  const modal = document.getElementById('modal-turma');
  const modalTitle = document.getElementById('modal-turma-title');
  const modalContent = document.getElementById('modal-turma-content');

  modal.classList.add('active');
  modalTitle.textContent = 'Detalhes da Turma';
  modalContent.innerHTML = '<div class="empty-state"><div class="skeleton skeleton-text"></div><p>Carregando...</p></div>';

  try {
    const res = await window.dashboard.detalhesTurma({ cursoId, turno, periodo });

    if (res.ok && res.dados) {
      const { curso, turma, alunos } = res.dados;
      const { diasRestantes, percentualConcluido } = calcularDiasRestantes(
        curso.data_inicio,
        curso.data_formatura
      );

      const ocupacao = Math.round((alunos.length / curso.vagas) * 100);

      modalContent.innerHTML = `
        <div class="modal-section">
          <div class="modal-section-title">Informações da Turma</div>
          <div class="modal-indicators">
            <div class="indicator-item">
              <div class="indicator-label">Curso</div>
              <div class="indicator-value">${curso.nome}</div>
            </div>
            <div class="indicator-item">
              <div class="indicator-label">Identificador</div>
              <div class="indicator-value">${gerarIdentificadorTurma(turma.turno, turma.periodo)}</div>
            </div>
            <div class="indicator-item">
              <div class="indicator-label">Turno</div>
              <div class="indicator-value">${formatarTurno(turma.turno)}</div>
            </div>
            <div class="indicator-item">
              <div class="indicator-label">Carga Horária</div>
              <div class="indicator-value">${curso.carga_horaria}h</div>
            </div>
            <div class="indicator-item">
              <div class="indicator-label">Dias Restantes</div>
              <div class="indicator-value">${diasRestantes}</div>
            </div>
            <div class="indicator-item">
              <div class="indicator-label">Progresso</div>
              <div class="indicator-value">${percentualConcluido.toFixed(1)}%</div>
            </div>
            <div class="indicator-item">
              <div class="indicator-label">Matriculados</div>
              <div class="indicator-value">${alunos.length}</div>
            </div>
            <div class="indicator-item">
              <div class="indicator-label">Ocupação</div>
              <div class="indicator-value ${getOcupacaoClass(ocupacao)}">${ocupacao}%</div>
            </div>
          </div>
        </div>

        <div class="modal-section">
          <div class="modal-section-title">Alunos Matriculados (${alunos.length})</div>
          <div class="alunos-list">
            ${alunos.map(aluno => `
              <div class="aluno-item">
                <div class="aluno-avatar">${gerarIniciais(aluno.nome)}</div>
                <div class="aluno-info">
                  <div class="aluno-name">${aluno.nome}</div>
                  <div class="aluno-email">${aluno.email}</div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    } else {
      modalContent.innerHTML = `
        <div class="empty-state">
          <i class="fas fa-exclamation-triangle"></i>
          <p>Erro ao carregar detalhes: ${res.erro || 'Erro desconhecido'}</p>
        </div>
      `;
    }
  } catch (erro) {
    console.error('Erro ao carregar detalhes:', erro);
    modalContent.innerHTML = `
      <div class="empty-state">
        <i class="fas fa-exclamation-triangle"></i>
        <p>Erro ao carregar detalhes.</p>
      </div>
    `;
  }
}

// Função para fechar modal
function fecharModal() {
  const modal = document.getElementById('modal-turma');
  modal.classList.remove('active');
}

// Fechar modal ao clicar fora
document.getElementById('modal-turma').addEventListener('click', (e) => {
  if (e.target.id === 'modal-turma') {
    fecharModal();
  }
});

// Função para carregar dados
async function carregarDados() {
  try {
    const res = await window.dashboard.listarCursosComTurmas();

    if (res.ok && res.dados) {
      cursosComTurmas = res.dados;
      renderizarCursos(cursosComTurmas);
    } else {
      document.getElementById('cursos-container').innerHTML = `
        <div class="empty-state">
          <i class="fas fa-exclamation-triangle"></i>
          <p>Erro ao carregar cursos: ${res.erro || 'Erro desconhecido'}</p>
        </div>
      `;
    }
  } catch (erro) {
    console.error('Erro ao carregar dados:', erro);
    document.getElementById('cursos-container').innerHTML = `
      <div class="empty-state">
        <i class="fas fa-exclamation-triangle"></i>
        <p>Erro ao carregar dados.</p>
      </div>
    `;
  }
}

// Função para iniciar atualização automática
function iniciarAtualizacaoAutomatica() {
  carregarDados();
  intervaloAtualizacao = setInterval(carregarDados, 60000); // Atualiza a cada minuto
}

// Função para parar atualização automática
function pararAtualizacaoAutomatica() {
  if (intervaloAtualizacao) {
    clearInterval(intervaloAtualizacao);
    intervaloAtualizacao = null;
  }
}

// Event listeners
document.getElementById('recarregar').addEventListener('click', carregarDados);

// Inicialização
iniciarAtualizacaoAutomatica();

// Limpeza ao sair
window.addEventListener('beforeunload', pararAtualizacaoAutomatica);
