// ===== CÓDIGO DA AULA 4 - INÍCIO =====
function conferir(resposta) {
  if (!resposta.ok) {
    throw new Error(resposta.erro);
  }
  return resposta.dados;
}

function iniciarCadastro({ api, tituloNovo, nomeRegistro, camposTabela, carregarOpcoes }) {
  const formulario = document.getElementById('formulario');
  const campos = [...formulario.querySelectorAll('[name]')];
  const titulo = document.getElementById('tituloFormulario');
  const lista = document.getElementById('lista');
  const resumo = document.getElementById('resumo');
  const mensagem = document.getElementById('mensagem');
  const salvar = document.getElementById('salvar');
  const cancelar = document.getElementById('cancelar');

  let idEdicao = null;
  let ocupado = false;

  function avisar(texto, erro = false) {
    if (mensagem) {
      mensagem.textContent = texto;
      mensagem.className = erro ? 'message error' : 'message success';
    }
  }

  function bloquearControles(bloqueados) {
    for (const controle of document.querySelectorAll('button, input, select, textarea')) {
      controle.disabled = bloqueados;
    }
  }

  async function executar(tarefa) {
    if (ocupado) {
      return;
    }
    ocupado = true;
    bloquearControles(true);
    try {
      await tarefa();
    } catch (erro) {
      avisar(erro.message || 'Não foi possível concluir a operação.', true);
    } finally {
      ocupado = false;
      bloquearControles(false);
    }
  }

  function limparFormulario() {
    idEdicao = null;
    formulario.reset();
    titulo.textContent = tituloNovo;
    salvar.textContent = 'Cadastrar';
    if (cancelar) cancelar.hidden = true;
  }

  // ===== CÓDIGO DA AULA 5 - INÍCIO =====
  // ===== CÓDIGO DA AULA 6 - INÍCIO =====
  function editar(registro) {
    if (ocupado) {
      return;
    }
    idEdicao = registro.id;
    for (const campo of campos) {
      campo.value = registro[campo.name] ?? '';
    }
    titulo.textContent = `Editar ${nomeRegistro.toLowerCase()} ${registro.id}`;
    salvar.textContent = 'Salvar alterações';
    if (cancelar) cancelar.hidden = false;
    avisar('Edite os campos e salve as alterações.');
    campos[0].focus();
  }

  function excluir(registro) {
    executar(async () => {
      const resultado = conferir(await api.excluir(registro.id));
      if (resultado.cancelado) {
        return;
      }
      if (idEdicao === registro.id) {
        limparFormulario();
      }
      await atualizarAposGravacao('Exclusão concluída.');
    });
  }

  function criarBotao(texto, classe, acao, id) {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.textContent = texto;
    botao.className = classe === 'secundario' ? 'btn btn-secondary' : 'btn btn-danger';
    botao.style.marginRight = '8px';
    botao.style.fontSize = '12px';
    botao.style.padding = '6px 12px';
    botao.setAttribute('aria-label', `${texto} ${nomeRegistro.toLowerCase()} ${id}`);
    botao.addEventListener('click', acao);
    return botao;
  }
  // ===== CÓDIGO DA AULA 6 - FIM =====

  async function carregarLista() {
    const registros = conferir(await api.listar());
    lista.replaceChildren();
    if (resumo) {
      resumo.textContent =
        registros.length
        ? `Total de registros: ${registros.length}`
        : 'Nenhum registro cadastrado.';
    }
    for (const registro of registros) {
      const linha = document.createElement('tr');
      for (const campo of camposTabela) {
        const celula = document.createElement('td');
        celula.textContent = registro[campo] ?? '';
        linha.appendChild(celula);
      }
      // ===== CÓDIGO DA AULA 6 - INÍCIO =====
      const acoes = document.createElement('td');
      if (api.atualizar) {
        acoes.appendChild(criarBotao('Editar', 'secundario', () => editar(registro), registro.id));
      }
      if (api.excluir) {
        acoes.appendChild(criarBotao('Excluir', 'excluir', () => excluir(registro), registro.id));
      }
      linha.appendChild(acoes);
      // ===== CÓDIGO DA AULA 6 - FIM =====
      lista.appendChild(linha);
    }
  }

  async function atualizarAposGravacao(texto) {
    try {
      await carregarLista();
      avisar(texto);
    } catch (erro) {
      avisar(`${texto} Use "Atualizar lista" para consultar os dados. ${erro.message}`, true);
    }
  }

  async function carregarCadastro() {
    if (carregarOpcoes) {
      await carregarOpcoes();
    }
    await carregarLista();
  }

  formulario.addEventListener('submit', evento => {
    evento.preventDefault();
    if (ocupado) {
      return;
    }
    const dados = Object.fromEntries(new FormData(formulario));
    executar(async () => {
      // ===== CÓDIGO DA AULA 6 - INÍCIO =====
      if (idEdicao === null) {
        conferir(await api.criar(dados));
      } else if (api.atualizar) {
        conferir(await api.atualizar({ ...dados, id: idEdicao }));
      } else {
        throw new Error('Edição não disponível para este cadastro.');
      }
      // ===== CÓDIGO DA AULA 6 - FIM =====
      limparFormulario();
      await atualizarAposGravacao('Registro salvo.');
    });
  });

  const recarregarBtn = document.getElementById('recarregar');
  if (recarregarBtn) {
    recarregarBtn.addEventListener('click', () => {
      executar(async () => {
        await carregarCadastro();
        avisar('Lista atualizada.');
      });
    });
  }

  // ===== CÓDIGO DO BOTÃO GERAR RELATÓRIO =====
  const imprimirRelatorio = document.getElementById('imprimirRelatorio');
  if (imprimirRelatorio) {
    imprimirRelatorio.addEventListener('click', () => {
      executar(async () => {
        await carregarLista();
        const dataRelatorio = document.getElementById('dataRelatorio');
        if (dataRelatorio) {
          dataRelatorio.textContent = `Emitido em: ${new Date().toLocaleString('pt-BR')}`;
        }
        window.print();
      });
    });
  }
  // ===== FIM DO CÓDIGO DO BOTÃO GERAR RELATÓRIO =====

  // ===== CÓDIGO DA AULA 6 - INÍCIO =====
  if (cancelar) {
    cancelar.addEventListener('click', () => {
      limparFormulario();
      avisar('Edição cancelada.');
    });
  }
  // ===== CÓDIGO DA AULA 6 - FIM =====

  const voltarMenuBtn = document.getElementById('voltarMenu');
  if (voltarMenuBtn) {
    voltarMenuBtn.addEventListener('click', () => window.menu.inicio());
  }

  const sairBtn = document.getElementById('sair');
  if (sairBtn) {
    sairBtn.addEventListener('click', () => window.auth.sair());
  }

  executar(async () => {
    try {
      await carregarCadastro();
    } catch (erro) {
      if (resumo) {
        resumo.textContent = 'Não foi possível carregar a lista.';
      }
      throw erro;
    }
  });
  // ===== CÓDIGO DA AULA 5 - FIM =====
}
// ===== CÓDIGO DA AULA 4 - FIM =====
