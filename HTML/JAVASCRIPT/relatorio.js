(function () {
  function escaparHtml(valor) {
    return String(valor ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatarCelula(valor) {
    const texto = String(valor ?? '').trim();
    return texto ? escaparHtml(texto) : '—';
  }

  function garantirEstilos() {
    if (document.getElementById('relatorio-print-css')) return;
    const estilo = document.createElement('style');
    estilo.id = 'relatorio-print-css';
    estilo.textContent = `
      #areaRelatorio {
        display: none;
      }

      @media print {
        @page {
          size: landscape;
          margin: 12mm;
        }

        html,
        body {
          background: #ffffff !important;
          color: #1e293b !important;
          display: block !important;
          padding: 0 !important;
          margin: 0 !important;
          width: 100% !important;
          min-height: auto !important;
          overflow: visible !important;
          font-family: 'Inter', 'Segoe UI', Arial, sans-serif !important;
        }

        body > *:not(#areaRelatorio) {
          display: none !important;
        }

        #areaRelatorio {
          display: block !important;
          width: 100% !important;
          background: #ffffff !important;
          color: #1e293b !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }

        #areaRelatorio * {
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
          box-sizing: border-box !important;
        }

        .rel-titulo {
          font-size: 24px !important;
          font-weight: 800 !important;
          color: #1e293b !important;
          letter-spacing: -0.01em !important;
          text-transform: uppercase !important;
          text-align: left !important;
          margin: 0 0 4px 0 !important;
        }

        .rel-subtitulo {
          font-size: 13px !important;
          color: #64748b !important;
          text-align: left !important;
          margin: 0 0 20px 0 !important;
        }

        .rel-resumo {
          width: 60% !important;
          min-width: 440px !important;
          margin: 0 auto 22px auto !important;
          border-collapse: collapse !important;
          background: #ffffff !important;
        }

        .rel-resumo th {
          background: #f1f5f9 !important;
          color: #64748b !important;
          font-size: 10px !important;
          font-weight: 700 !important;
          text-transform: uppercase !important;
          letter-spacing: 0.05em !important;
          padding: 7px 12px !important;
          border: 1px solid #cbd5e1 !important;
          text-align: left !important;
        }

        .rel-resumo td {
          background: #ffffff !important;
          color: #1e293b !important;
          font-size: 14px !important;
          font-weight: 700 !important;
          padding: 9px 12px !important;
          border: 1px solid #cbd5e1 !important;
          text-align: left !important;
        }

        .rel-tabela {
          width: 100% !important;
          border-collapse: collapse !important;
          border: 1px solid #cbd5e1 !important;
          background: #ffffff !important;
        }

        .rel-tabela thead {
          display: table-header-group !important;
        }

        .rel-tabela th {
          background: #22293e !important;
          color: #ffffff !important;
          font-size: 11px !important;
          font-weight: 700 !important;
          text-transform: uppercase !important;
          letter-spacing: 0.04em !important;
          padding: 10px 12px !important;
          border: 1px solid #22293e !important;
          text-align: left !important;
        }

        .rel-tabela tr {
          page-break-inside: avoid !important;
          break-inside: avoid !important;
        }

        .rel-tabela td {
          background: #ffffff !important;
          color: #334155 !important;
          font-size: 12px !important;
          padding: 9px 12px !important;
          border-bottom: 1px solid #e2e8f0 !important;
          border-right: 1px solid #f1f5f9 !important;
          text-align: left !important;
        }

        .rel-tabela tbody tr:last-child td {
          border-bottom: 1px solid #cbd5e1 !important;
        }

        .rel-observacao {
          margin-top: 14px !important;
          font-size: 11px !important;
          font-style: italic !important;
          color: #64748b !important;
        }

        .rel-rodape {
          margin-top: 22px !important;
          padding-top: 8px !important;
          border-top: 1px solid #cbd5e1 !important;
          display: flex !important;
          justify-content: space-between !important;
          font-size: 11px !important;
          color: #64748b !important;
        }
      }
    `;
    document.head.appendChild(estilo);
  }

  function garantirContainer() {
    let container = document.getElementById('areaRelatorio');
    if (container) return container;
    container = document.createElement('section');
    container.id = 'areaRelatorio';
    container.setAttribute('aria-hidden', 'true');
    document.body.appendChild(container);
    return container;
  }

  function imprimir({
    titulo = 'RELATÓRIO DO SISTEMA',
    subtitulo = 'Relação de registros cadastrados no sistema',
    referencia = 'Todos os registros',
    colunas = [],
    linhas = [],
    observacao = 'Observação: "—" indica informação não disponível no registro.',
    rodapeEsquerda = 'AskSchools • Relatório gerado pelo sistema'
  }) {
    garantirEstilos();
    const container = garantirContainer();
    const dataEmissao = new Date().toLocaleDateString('pt-BR');

    const cabecalhoHtml = colunas
      .map(col => `<th>${escaparHtml(col.rotulo)}</th>`)
      .join('');

    const corpoHtml = linhas.length
      ? linhas.map(item => `
          <tr>
            ${colunas.map(col => `<td>${formatarCelula(item[col.chave])}</td>`).join('')}
          </tr>
        `).join('')
      : `<tr><td colspan="${Math.max(colunas.length, 1)}" style="text-align:center;">Nenhum registro encontrado.</td></tr>`;

    container.innerHTML = `
      <h1 class="rel-titulo">${escaparHtml(titulo)}</h1>
      <p class="rel-subtitulo">${escaparHtml(subtitulo)}</p>

      <table class="rel-resumo">
        <thead>
          <tr>
            <th>TOTAL DE REGISTROS</th>
            <th>PERÍODO / REFERÊNCIA</th>
            <th>EMISSÃO</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>${linhas.length}</td>
            <td>${escaparHtml(referencia)}</td>
            <td>${escaparHtml(dataEmissao)}</td>
          </tr>
        </tbody>
      </table>

      <table class="rel-tabela">
        <thead>
          <tr>${cabecalhoHtml}</tr>
        </thead>
        <tbody>
          ${corpoHtml}
        </tbody>
      </table>

      ${observacao ? `<p class="rel-observacao">${escaparHtml(observacao)}</p>` : ''}

      <div class="rel-rodape">
        <span>${escaparHtml(rodapeEsquerda)}</span>
        <span>Página 1</span>
      </div>
    `;

    window.print();
  }

  window.relatorio = { imprimir };
})();
