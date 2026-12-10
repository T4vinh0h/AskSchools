(function () {
  let alunos = [];
  let disciplinas = [];

  async function carregarDados() {
    try {
      const [alunosRes, disciplinasRes] = await Promise.all([
        window.api.listarAlunos(),
        window.disciplinas.listar()
      ]);

      if (alunosRes.ok) alunos = alunosRes.dados;
      if (disciplinasRes.ok) disciplinas = disciplinasRes.dados;

      preencherSelectAluno();
    } catch (erro) {
      console.error('Erro ao carregar dados:', erro);
    }
  }

  function preencherSelectAluno() {
    const select = document.getElementById('selecionarAluno');
    if (!select) return;

    select.innerHTML = '<option value="">Selecione um aluno</option>';
    alunos.forEach(aluno => {
      const option = document.createElement('option');
      option.value = aluno.id;
      option.textContent = aluno.nome;
      select.appendChild(option);
    });
  }

  async function gerarBoletim() {
    const alunoId = document.getElementById('selecionarAluno').value;
    if (!alunoId) {
      alert('Selecione um aluno para gerar o boletim.');
      return;
    }

    const aluno = alunos.find(a => a.id == alunoId);
    if (!aluno) return;

    try {
      // Buscar notas do aluno
      const notasRes = await window.notas.listar({ aluno_id: alunoId });
      const notas = notasRes.ok ? notasRes.dados : [];

      // Buscar matrícula do aluno para obter o curso
      const matriculasRes = await window.matriculas.listar();
      const matricula = matriculasRes.ok ? matriculasRes.dados.find(m => m.aluno_id == alunoId) : null;

      // Buscar média geral
      const mediaRes = await window.notas.mediaAluno(alunoId);
      const mediaGeral = mediaRes ? mediaRes.media : 0;

      // Preencher dados do aluno
      document.getElementById('boletimNome').textContent = aluno.nome;
      document.getElementById('boletimEmail').textContent = aluno.email;
      document.getElementById('boletimCurso').textContent = matricula ? matricula.curso_nome : 'Não matriculado';
      document.getElementById('boletimMedia').textContent = mediaGeral ? mediaGeral.toFixed(1) : '-';

      // Agrupar notas por disciplina e bimestre
      const notasPorDisciplina = {};
      disciplinas.forEach(disciplina => {
        notasPorDisciplina[disciplina.id] = {
          nome: disciplina.nome,
          curso: disciplina.curso_nome,
          notas: { '1': null, '2': null, '3': null, '4': null }
        };
      });

      notas.forEach(nota => {
        if (notasPorDisciplina[nota.disciplina_id]) {
          notasPorDisciplina[nota.disciplina_id].notas[nota.bimestre] = nota.nota;
        }
      });

      // Renderizar tabela
      const tbody = document.getElementById('tabelaBoletim');
      const linhas = [];

      for (const disciplinaId in notasPorDisciplina) {
        const disciplina = notasPorDisciplina[disciplinaId];
        const notasBimestres = disciplina.notas;
        const notasValidas = Object.values(notasBimestres).filter(n => n !== null);
        const media = notasValidas.length > 0
          ? notasValidas.reduce((sum, n) => sum + n, 0) / notasValidas.length
          : 0;

        // Buscar frequência
        const freqRes = await window.frequencia.percentual({
          aluno_id: alunoId,
          disciplina_id: disciplinaId
        });
        const frequencia = freqRes || 0;

        // Determinar situação
        let situacao = 'Em andamento';
        let corSituacao = 'var(--text-secondary)';

        if (notasValidas.length === 4) {
          if (media >= 6 && frequencia >= 75) {
            situacao = 'Aprovado';
            corSituacao = 'var(--accent-green)';
          } else {
            situacao = 'Reprovado';
            corSituacao = 'var(--accent-red)';
          }
        }

        linhas.push(`
          <tr>
            <td>${disciplina.nome}</td>
            <td>${notasBimestres['1'] !== null ? notasBimestres['1'].toFixed(1) : '-'}</td>
            <td>${notasBimestres['2'] !== null ? notasBimestres['2'].toFixed(1) : '-'}</td>
            <td>${notasBimestres['3'] !== null ? notasBimestres['3'].toFixed(1) : '-'}</td>
            <td>${notasBimestres['4'] !== null ? notasBimestres['4'].toFixed(1) : '-'}</td>
            <td><strong>${media > 0 ? media.toFixed(1) : '-'}</strong></td>
            <td>${frequencia}%</td>
            <td style="color: ${corSituacao}; font-weight: 600;">${situacao}</td>
          </tr>
        `);
      }

      tbody.innerHTML = linhas.join('');
      document.getElementById('boletimContainer').style.display = 'block';
    } catch (erro) {
      console.error('Erro ao gerar boletim:', erro);
      alert('Erro ao gerar boletim.');
    }
  }

  function exportarCSV() {
    const container = document.getElementById('boletimContainer');
    if (container.style.display === 'none') {
      alert('Gere um boletim primeiro para exportar.');
      return;
    }

    const tbody = document.getElementById('tabelaBoletim');
    const linhas = Array.from(tbody.querySelectorAll('tr'));

    if (linhas.length === 0) {
      alert('Não há dados para exportar.');
      return;
    }

    const cabecalho = ['Disciplina', '1º Bim', '2º Bim', '3º Bim', '4º Bim', 'Média', 'Frequência', 'Situação'];
    const dados = linhas.map(tr => {
      const celulas = tr.querySelectorAll('td');
      return [
        `"${celulas[0].textContent}"`,
        celulas[1].textContent,
        celulas[2].textContent,
        celulas[3].textContent,
        celulas[4].textContent,
        celulas[5].textContent,
        celulas[6].textContent,
        `"${celulas[7].textContent}"`
      ];
    });

    const csv = [cabecalho.join(','), ...dados.map(l => l.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'boletim.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  // Event Listeners
  document.addEventListener('DOMContentLoaded', () => {
    carregarDados();

    const gerarBoletimBtn = document.getElementById('gerarBoletim');
    if (gerarBoletimBtn) {
      gerarBoletimBtn.addEventListener('click', gerarBoletim);
    }

    const recarregarBtn = document.getElementById('recarregar');
    if (recarregarBtn) {
      recarregarBtn.addEventListener('click', carregarDados);
    }

    const exportarCSVBtn = document.getElementById('exportarCSV');
    if (exportarCSVBtn) {
      exportarCSVBtn.addEventListener('click', exportarCSV);
    }

    const imprimirBoletimBtn = document.getElementById('imprimirBoletim');
    if (imprimirBoletimBtn) {
      imprimirBoletimBtn.addEventListener('click', () => {
        window.print();
      });
    }
  });
})();
