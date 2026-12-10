(function () {
  function escaparCSV(valor) {
    if (valor === null || valor === undefined) return '';
    const str = String(valor);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function gerarCSV(dados, colunas) {
    const cabecalho = colunas.map(c => escaparCSV(c.label || c)).join(',');
    const linhas = dados.map(linha => {
      return colunas.map(col => {
        const valor = typeof col === 'string' ? linha[col] : linha[col.key];
        return escaparCSV(valor);
      }).join(',');
    });
    return [cabecalho, ...linhas].join('\n');
  }

  function baixarCSV(conteudo, nomeArquivo) {
    const blob = new Blob(['\ufeff' + conteudo], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', nomeArquivo);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  function exportarAlunos(alunos) {
    const colunas = [
      { key: 'id', label: 'Código' },
      { key: 'nome', label: 'Nome' },
      { key: 'email', label: 'E-mail' },
      { key: 'telefone', label: 'Telefone' },
      { key: 'cpf', label: 'CPF' },
      { key: 'data_cadastro', label: 'Data de Cadastro' }
    ];
    const csv = gerarCSV(alunos, colunas);
    const dataHoje = new Date().toISOString().split('T')[0];
    baixarCSV(csv, `alunos_${dataHoje}.csv`);
  }

  function exportarCursos(cursos) {
    const colunas = [
      { key: 'id', label: 'Código' },
      { key: 'nome', label: 'Nome' },
      { key: 'carga_horaria', label: 'Carga Horária' },
      { key: 'vagas', label: 'Vagas' },
      { key: 'data_inicio', label: 'Data Início' },
      { key: 'data_formatura', label: 'Data Formatura' }
    ];
    const csv = gerarCSV(cursos, colunas);
    const dataHoje = new Date().toISOString().split('T')[0];
    baixarCSV(csv, `cursos_${dataHoje}.csv`);
  }

  function exportarMatriculas(matriculas) {
    const colunas = [
      { key: 'id', label: 'Código' },
      { key: 'aluno_nome', label: 'Aluno' },
      { key: 'curso_nome', label: 'Curso' },
      { key: 'data_matricula', label: 'Data Matrícula' },
      { key: 'status', label: 'Status' },
      { key: 'turno', label: 'Turno' },
      { key: 'modalidade', label: 'Modalidade' },
      { key: 'periodo_letivo', label: 'Período Letivo' }
    ];
    const csv = gerarCSV(matriculas, colunas);
    const dataHoje = new Date().toISOString().split('T')[0];
    baixarCSV(csv, `matriculas_${dataHoje}.csv`);
  }

  function exportarTabela(tableElement, nomeArquivo) {
    const linhas = Array.from(tableElement.querySelectorAll('tr'));
    const dados = linhas.map(linha => {
      return Array.from(linha.querySelectorAll('td, th')).map(cel => cel.textContent.trim());
    });
    const csv = dados.map(linha => linha.map(escaparCSV).join(',')).join('\n');
    const dataHoje = new Date().toISOString().split('T')[0];
    baixarCSV(csv, `${nomeArquivo}_${dataHoje}.csv`);
  }

  window.exportador = {
    exportarAlunos,
    exportarCursos,
    exportarMatriculas,
    exportarTabela
  };
})();
