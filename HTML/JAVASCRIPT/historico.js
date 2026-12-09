const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const MAX_REGISTROS_LOCAIS = 500;
let caminhoArquivo = path.join(__dirname, '../../Data/historico_acoes.json');
let caminhoFallback = null;

function diretorioGravavel(dir) {
  try {
    fs.mkdirSync(dir, { recursive: true });
    fs.accessSync(dir, fs.constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

function configurar(dirProjetoData, dirUserData = null) {
  if (dirProjetoData && diretorioGravavel(dirProjetoData)) {
    caminhoArquivo = path.join(dirProjetoData, 'historico_acoes.json');
    caminhoFallback = dirUserData ? path.join(dirUserData, 'historico_acoes.json') : null;
  } else if (dirUserData && diretorioGravavel(dirUserData)) {
    caminhoArquivo = path.join(dirUserData, 'historico_acoes.json');
    caminhoFallback = null;
  }
}

function lerArquivo(arquivo) {
  if (!arquivo) return [];
  try {
    if (!fs.existsSync(arquivo)) return [];
    const conteudo = fs.readFileSync(arquivo, 'utf8');
    const dados = JSON.parse(conteudo);
    return Array.isArray(dados) ? dados : [];
  } catch {
    return [];
  }
}

function lerLocal() {
  const principais = lerArquivo(caminhoArquivo);
  const secundarios = caminhoFallback ? lerArquivo(caminhoFallback) : [];
  if (!secundarios.length) return principais;
  return mesclarRegistros(principais, secundarios);
}

function salvarLocal(lista) {
  const destino = caminhoArquivo || caminhoFallback;
  if (!destino) return;
  try {
    fs.mkdirSync(path.dirname(destino), { recursive: true });
    fs.writeFileSync(destino, JSON.stringify(lista.slice(0, MAX_REGISTROS_LOCAIS), null, 2), 'utf8');
  } catch (erro) {
    console.error('Falha ao gravar histórico local:', erro.message);
  }
}

function chaveDedup(item) {
  if (item.uid) return `uid:${item.uid}`;
  const minuto = String(item.criado_em || '').slice(0, 16);
  return `${item.usuario}|${item.acao}|${item.entidade}|${item.entidade_id || ''}|${item.titulo}|${minuto}`;
}

function mesclarRegistros(primarios, secundarios) {
  const mapa = new Map();
  for (const item of [...primarios, ...secundarios]) {
    if (!item || !item.titulo) continue;
    const chave = chaveDedup(item);
    if (!mapa.has(chave)) {
      mapa.set(chave, item);
    }
  }
  return Array.from(mapa.values()).sort((a, b) => {
    const ta = new Date(a.criado_em || 0).getTime() || 0;
    const tb = new Date(b.criado_em || 0).getTime() || 0;
    return tb - ta;
  });
}

async function sincronizarPendentes(db, locais) {
  if (!db?.historico?.registrar) return false;
  const pendentes = locais.filter(item => !item.sincronizado);
  if (!pendentes.length) return false;

  let alterou = false;
  for (const item of pendentes.slice().reverse()) {
    try {
      const res = await db.historico.registrar({
        uid: item.uid,
        usuario: item.usuario,
        acao: item.acao,
        entidade: item.entidade,
        entidadeId: item.entidade_id,
        titulo: item.titulo,
        detalhes: item.detalhes,
        cor: item.cor,
        icone: item.icone,
        criadoEm: item.criado_em
      });
      if (res) {
        item.sincronizado = true;
        alterou = true;
      } else {
        break;
      }
    } catch {
      break;
    }
  }
  if (alterou) {
    salvarLocal(locais);
  }
  return alterou;
}

async function registrar(db, registro) {
  const item = {
    id: Date.now(),
    uid: randomUUID(),
    usuario: String(registro?.usuario || 'sistema').trim() || 'sistema',
    acao: String(registro?.acao || 'acao').trim() || 'acao',
    entidade: String(registro?.entidade || 'sistema').trim() || 'sistema',
    entidade_id: Number.isInteger(Number(registro?.entidadeId)) && Number(registro?.entidadeId) > 0
      ? Number(registro.entidadeId)
      : null,
    titulo: String(registro?.titulo || '').trim(),
    detalhes: String(registro?.detalhes || '').trim(),
    cor: String(registro?.cor || 'blue').trim() || 'blue',
    icone: String(registro?.icone || 'fa-history').trim() || 'fa-history',
    criado_em: new Date().toISOString(),
    sincronizado: false
  };

  if (!item.titulo) return null;

  const atuais = lerLocal();
  atuais.unshift(item);
  salvarLocal(atuais);

  if (db?.historico?.registrar) {
    try {
      const res = await db.historico.registrar({
        uid: item.uid,
        usuario: item.usuario,
        acao: item.acao,
        entidade: item.entidade,
        entidadeId: item.entidade_id,
        titulo: item.titulo,
        detalhes: item.detalhes,
        cor: item.cor,
        icone: item.icone,
        criadoEm: item.criado_em
      });
      if (res) {
        item.sincronizado = true;
        salvarLocal(atuais);
      }
    } catch {
      // Permanece salvo em Data/historico_acoes.json e será sincronizado assim que o MySQL estiver disponível.
    }
  }

  return item;
}

async function listar(db, limite = 50) {
  const lim = Math.min(Math.max(parseInt(limite, 10) || 50, 1), 200);
  const locais = lerLocal();

  if (db?.historico?.listar) {
    try {
      await sincronizarPendentes(db, locais);
      const doBanco = await db.historico.listar(lim);
      if (Array.isArray(doBanco)) {
        const mesclados = mesclarRegistros(doBanco, locais);
        return mesclados.slice(0, lim);
      }
    } catch {
      // Usa o arquivo Data/historico_acoes.json se a tabela/permissão ainda não existir no MySQL.
    }
  }

  return locais.slice(0, lim);
}

module.exports = {
  configurar,
  registrar,
  listar
};
