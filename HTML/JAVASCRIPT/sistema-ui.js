(function () {
  const CHAVE_CONFIG = 'askschools.configuracoes';
  const CHAVE_TEMA = 'askschools.tema';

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

  function lerTema() {
    return localStorage.getItem(CHAVE_TEMA) || 'dark';
  }

  function salvarTema(tema) {
    localStorage.setItem(CHAVE_TEMA, tema);
    aplicarTema(tema);
  }

  function alternarTema() {
    const temaAtual = lerTema();
    const novoTema = temaAtual === 'dark' ? 'light' : 'dark';
    salvarTema(novoTema);
  }

  function aplicarTema(tema) {
    if (tema === 'light') {
      document.body.classList.add('light-mode');
    } else {
      document.body.classList.remove('light-mode');
    }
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
      body.light-mode .sistema-overlay { background: rgba(0,0,0,.4); }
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
        padding: 10px 12px; border-radius: 8px; border: 1px solid var(--border-subtle, rgba(255,255,255,.12));
        background: var(--bg-overlay-light, rgba(255,255,255,.05)); color: inherit;
      }
      .sistema-acoes { display: flex; justify-content: flex-end; gap: 8px; margin-top: 20px; }
      .kpi-card { cursor: pointer; }
      .btn { padding: 10px 20px; border-radius: 8px; font-size: 14px; font-weight: 600; cursor: pointer; border: none; }
      .btn-secondary { background: var(--bg-overlay-medium, rgba(255,255,255,.1)); color: var(--text-primary, #fff); border: 1px solid var(--border-subtle, rgba(255,255,255,.12)); }
      .btn-primary { background: linear-gradient(135deg, #ff6b35, #fb6340); color: var(--text-white, #fff); }
      .sidebar-toggle {
        background: none; border: none; color: var(--text-secondary, #9a9cab);
        font-size: 18px; cursor: pointer; padding: 6px 10px; border-radius: 8px;
        margin-left: auto; transition: background .2s ease, color .2s ease;
      }
      .sidebar-toggle:hover { background: var(--bg-overlay-light, rgba(255,255,255,.08)); color: var(--text-primary, #fff); }
      .sidebar-toggle:last-child { margin-left: 8px; }
      .sidebar-abrir {
        display: none; position: fixed; top: 12px; left: 12px; z-index: 2500;
        width: 40px; height: 40px; align-items: center; justify-content: center;
        background: var(--bg-card, #222536); color: var(--text-primary, #fff);
        border: 1px solid var(--border-subtle, rgba(255,255,255,.08));
        border-radius: 10px; font-size: 16px; cursor: pointer;
        box-shadow: var(--shadow-card, 0 4px 15px rgba(0,0,0,.3));
      }
      body.sidebar-oculta .sidebar { display: none !important; }
      body.sidebar-oculta .sidebar-abrir { display: flex; }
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
    // Atalho para alternar tema: Ctrl+Shift+T
    if (evento.ctrlKey && evento.shiftKey && evento.key === 'T') {
      evento.preventDefault();
      alternarTema();
    }
  });

  const CHAVE_SIDEBAR = 'askschools.sidebar';

  function sidebarOculta() {
    return localStorage.getItem(CHAVE_SIDEBAR) === 'oculta';
  }

  function aplicarEstadoSidebar() {
    document.body.classList.toggle('sidebar-oculta', sidebarOculta());
  }

  function alternarSidebar() {
    const oculta = !sidebarOculta();
    localStorage.setItem(CHAVE_SIDEBAR, oculta ? 'oculta' : 'aberta');
    aplicarEstadoSidebar();
  }

  function garantirControleSidebar() {
    garantirEstilos();
    aplicarEstadoSidebar();
    aplicarTema(lerTema());

    const sidebar = document.querySelector('.sidebar');
    if (!sidebar) return;

    const abrir = document.createElement('button');
    abrir.type = 'button';
    abrir.className = 'sidebar-abrir';
    abrir.title = 'Mostrar menu';
    abrir.innerHTML = '<i class="fas fa-bars"></i>';
    abrir.addEventListener('click', alternarSidebar);
    document.body.appendChild(abrir);

    const cabecalho = sidebar.querySelector('.sidebar-header');
    if (cabecalho) {
      // Botão de fechar sidebar
      const fechar = document.createElement('button');
      fechar.type = 'button';
      fechar.className = 'sidebar-toggle';
      fechar.title = 'Esconder menu';
      fechar.innerHTML = '<i class="fas fa-angles-left"></i>';
      fechar.addEventListener('click', alternarSidebar);
      cabecalho.appendChild(fechar);

      // Botão de toggle de tema
      const temaToggle = document.createElement('button');
      temaToggle.type = 'button';
      temaToggle.className = 'sidebar-toggle';
      temaToggle.title = 'Alternar tema (Ctrl+Shift+T)';
      temaToggle.innerHTML = `<i class="fas ${lerTema() === 'dark' ? 'fa-moon' : 'fa-sun'}"></i>`;
      temaToggle.addEventListener('click', () => {
        alternarTema();
        const icon = temaToggle.querySelector('i');
        icon.className = lerTema() === 'dark' ? 'fas fa-moon' : 'fas fa-sun';
      });
      cabecalho.appendChild(temaToggle);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    garantirControleSidebar();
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

  window.sistema = { abrirConfiguracoes, abrirBilling, fechar, lerConfig, alternarTema, lerTema };
})();
