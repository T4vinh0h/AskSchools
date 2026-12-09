(function () {
  const CHAVE_CONFIG = 'askschools.configuracoes';

  const configPadrao = {
    nomeInstituicao: 'AskSchools',
    emailSecretaria: 'secretaria@askschools.local',
    periodoLetivo: String(new Date().getFullYear())
  };

  function lerConfig() {
    try {
      return { ...configPadrao, ...JSON.parse(localStorage.getItem(CHAVE_CONFIG) || '{}') };
    } catch {
      return { ...configPadrao };
    }
  }

  function salvarConfig(dados) {
    localStorage.setItem(CHAVE_CONFIG, JSON.stringify(dados));
  }

  function garantirEstilos() {
    if (document.getElementById('sistema-ui-css')) return;
    const estilo = document.createElement('style');
    estilo.id = 'sistema-ui-css';
    estilo.textContent = `
      .sistema-overlay {
        position: fixed; inset: 0; background: rgba(0,0,0,.7);
        display: none; align-items: center; justify-content: center; z-index: 3000;
      }
      .sistema-overlay.ativo { display: flex; }
      .sistema-modal {
        background: var(--bg-card, #222536); color: var(--text-primary, #fff);
        width: min(520px, calc(100vw - 32px)); border-radius: 14px; padding: 24px;
        border: 1px solid var(--border-subtle, rgba(255,255,255,.08));
      }
      .sistema-modal h3 { margin: 0 0 8px; font-size: 20px; }
      .sistema-modal p, .sistema-modal label { color: var(--text-secondary, #9a9cab); }
      .sistema-modal .campo { display: flex; flex-direction: column; gap: 6px; margin: 12px 0; }
      .sistema-modal input {
        padding: 10px 12px; border-radius: 8px; border: 1px solid rgba(255,255,255,.12);
        background: rgba(255,255,255,.05); color: inherit;
      }
      .sistema-acoes { display: flex; justify-content: flex-end; gap: 8px; margin-top: 20px; }
      .kpi-card { cursor: pointer; }
      .btn { padding: 10px 20px; border-radius: 8px; font-size: 14px; font-weight: 600; cursor: pointer; border: none; }
      .btn-secondary { background: rgba(255,255,255,.1); color: #fff; border: 1px solid rgba(255,255,255,.12); }
      .btn-primary { background: linear-gradient(135deg, #ff6b35, #fb6340); color: #fff; }
    `;
    document.head.appendChild(estilo);
  }

  function garantirModal() {
    garantirEstilos();
    let overlay = document.getElementById('sistemaOverlay');
    if (overlay) return overlay;
    overlay = document.createElement('div');
    overlay.id = 'sistemaOverlay';
    overlay.className = 'sistema-overlay';
    overlay.innerHTML = `
      <div class="sistema-modal" role="dialog" aria-modal="true">
        <h3 id="sistemaTitulo"></h3>
        <div id="sistemaConteudo"></div>
        <div class="sistema-acoes" id="sistemaAcoes"></div>
      </div>
    `;
    overlay.addEventListener('click', evento => {
      if (evento.target === overlay) fechar();
    });
    document.body.appendChild(overlay);
    return overlay;
  }

  function fechar() {
    const overlay = document.getElementById('sistemaOverlay');
    if (overlay) overlay.classList.remove('ativo');
  }

  function abrir(titulo, conteudoHtml, acoesHtml) {
    const overlay = garantirModal();
    document.getElementById('sistemaTitulo').textContent = titulo;
    document.getElementById('sistemaConteudo').innerHTML = conteudoHtml;
    document.getElementById('sistemaAcoes').innerHTML = acoesHtml;
    overlay.classList.add('ativo');
  }

  function botao(texto, classe, id) {
    return `<button type="button" class="btn ${classe}" id="${id}">${texto}</button>`;
  }

  function abrirConfiguracoes() {
    const cfg = lerConfig();
    abrir(
      'Configurações da instituição',
      `
        <p>Defina os dados usados na secretaria e nos relatórios desta estação.</p>
        <div class="campo">
          <label for="cfgNome">Nome da instituição</label>
          <input id="cfgNome" maxlength="120" value="${cfg.nomeInstituicao}">
        </div>
        <div class="campo">
          <label for="cfgEmail">E-mail da secretaria</label>
          <input id="cfgEmail" type="email" maxlength="150" value="${cfg.emailSecretaria}">
        </div>
        <div class="campo">
          <label for="cfgPeriodo">Período letivo</label>
          <input id="cfgPeriodo" maxlength="20" value="${cfg.periodoLetivo}">
        </div>
      `,
      botao('Cancelar', 'btn-secondary', 'cfgCancelar') + botao('Salvar', 'btn-primary', 'cfgSalvar')
    );
    document.getElementById('cfgCancelar').onclick = fechar;
    document.getElementById('cfgSalvar').onclick = () => {
      const nomeInstituicao = document.getElementById('cfgNome').value.trim() || configPadrao.nomeInstituicao;
      const emailSecretaria = document.getElementById('cfgEmail').value.trim() || configPadrao.emailSecretaria;
      const periodoLetivo = document.getElementById('cfgPeriodo').value.trim() || configPadrao.periodoLetivo;
      salvarConfig({ nomeInstituicao, emailSecretaria, periodoLetivo });
      if (window.dashboard?.registrarAcao) {
        window.dashboard.registrarAcao({
          acao: 'configuracao',
          entidade: 'configuracoes',
          titulo: 'Configurações da instituição alteradas',
          detalhes: `${nomeInstituicao} • Período: ${periodoLetivo}`,
          cor: 'blue',
          icone: 'fa-cog'
        }).catch(() => {});
      }
      fechar();
    };
  }

  function abrirBilling() {
    const cfg = lerConfig();
    abrir(
      'Plano institucional',
      `
        <p><strong>${cfg.nomeInstituicao}</strong> usa o AskSchools em modo acadêmico interno, sem cobrança recorrente.</p>
        <p style="margin-top:12px;">Período letivo: ${cfg.periodoLetivo}<br>Contato: ${cfg.emailSecretaria}</p>
        <p style="margin-top:12px;">Use o comprovante para registrar o uso do sistema na secretaria ou vá aos indicadores para acompanhar a ocupação.</p>
      `,
      botao('Fechar', 'btn-secondary', 'billFechar') +
      botao('Indicadores', 'btn-secondary', 'billIndicadores') +
      botao('Gerar comprovante', 'btn-primary', 'billImprimir')
    );
    document.getElementById('billFechar').onclick = fechar;
    document.getElementById('billIndicadores').onclick = () => {
      fechar();
      window.menu.abrir('indicadores');
    };
    document.getElementById('billImprimir').onclick = () => {
      fechar();
      if (window.relatorio?.imprimir) {
        window.relatorio.imprimir({
          titulo: 'COMPROVANTE INSTITUCIONAL',
          subtitulo: 'Registro de uso acadêmico interno do sistema',
          referencia: cfg.periodoLetivo,
          colunas: [
            { rotulo: 'INSTITUIÇÃO', chave: 'instituicao' },
            { rotulo: 'E-MAIL DA SECRETARIA', chave: 'email' },
            { rotulo: 'PERÍODO LETIVO', chave: 'periodo' },
            { rotulo: 'MODALIDADE', chave: 'modalidade' }
          ],
          linhas: [{
            instituicao: cfg.nomeInstituicao,
            email: cfg.emailSecretaria,
            periodo: cfg.periodoLetivo,
            modalidade: 'Uso acadêmico interno'
          }],
          observacao: 'Comprovante emitido pelo painel institucional do sistema.',
          rodapeEsquerda: `${cfg.nomeInstituicao} • Comprovante institucional`
        });
        return;
      }
      window.print();
    };
  }

  document.addEventListener('click', evento => {
    const link = evento.target.closest('a[href="#"]');
    if (link) evento.preventDefault();
  });

  document.addEventListener('keydown', evento => {
    if (evento.key === 'Escape') fechar();
  });

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.sidebar-nav-item').forEach(item => {
      const texto = (item.textContent || '').trim();
      if (texto === 'Configurações') {
        item.addEventListener('click', evento => {
          evento.preventDefault();
          abrirConfiguracoes();
        });
      }
      if (texto === 'Billing') {
        item.addEventListener('click', evento => {
          evento.preventDefault();
          abrirBilling();
        });
      }
    });
  });

  window.sistema = { abrirConfiguracoes, abrirBilling, fechar, lerConfig };
})();
