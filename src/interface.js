import { Jogo } from './jogo.js';
import { Propriedade } from './tabuleiro.js';

const $ = id => document.getElementById(id);
const cores = ['#ff6679', '#f7e9ec', '#ff9daa', '#c8b2bf', '#ed7e90', '#d997a5'];
const categorias = {
  Terreno: '#60323c', Comércio: '#9d263e', Bairro: '#65324b', Empresa: '#4d363f',
  Evento: '#a91834', Imposto: '#773144', Prisão: '#7d1229', Início: '#b3112d'
};
const numero = new Intl.NumberFormat('pt-BR');
let jogo;

function elemento(tag, texto, classe) {
  const item = document.createElement(tag);
  if (texto !== undefined) item.textContent = texto;
  if (classe) item.className = classe;
  return item;
}

function peao(jogador) {
  const ficha = elemento('span', jogador.personagem, 'peao');
  ficha.style.setProperty('--peao', cores[jogo.jogadores.indexOf(jogador) % cores.length]);
  ficha.title = jogador.nome;
  return ficha;
}

function executar(acao) {
  $('erro').hidden = true;
  try {
    acao();
    renderizar();
  } catch (erro) {
    $('erro').textContent = erro.message;
    $('erro').hidden = false;
  }
}

function botao(texto, acao, { classe, desativado } = {}) {
  const controle = elemento('button', texto, classe);
  controle.type = 'button';
  controle.disabled = Boolean(desativado);
  controle.addEventListener('click', () => executar(acao));
  return controle;
}

function coordenadas(indice) {
  if (indice <= 5) return [6, 6 - indice];
  if (indice <= 10) return [11 - indice, 1];
  if (indice <= 15) return [1, indice - 9];
  return [indice - 14, 6];
}

function renderizarTabuleiro() {
  const centro = elemento('div', undefined, 'centro');
  centro.append(elemento('strong', 'Circuito Urbano'));
  centro.append(elemento('p', jogo.ultimoDado
    ? 'Dados: ' + jogo.ultimoDado.join(' + ') + ' = ' + jogo.ultimoDado.reduce((a, b) => a + b)
    : 'Turno ' + Math.min(jogo.turnos + 1, jogo.limite) + ' de ' + jogo.limite));
  $('tabuleiro').replaceChildren(centro);
  jogo.tabuleiro.forEach((casa, indice) => {
    const tile = elemento('article', undefined, casa === jogo.casaAtual ? 'casa atual' : 'casa');
    const [linha, coluna] = coordenadas(indice);
    tile.style.gridArea = linha + '/' + coluna;
    tile.style.setProperty('--cor', categorias[casa.tipo] ?? '#51474f');
    tile.append(elemento('small', indice + ' · ' + casa.tipo), elemento('strong', casa.nome));
    if (casa instanceof Propriedade) {
      tile.append(elemento('small', (casa.dono ? casa.dono.nome : 'À venda') + ' · ' + casa.preco));
      tile.append(elemento('small', 'Aluguel ' + casa.aluguel + (casa.nivel ? ' · N' + casa.nivel : '')));
    }
    const pecas = elemento('div', undefined, 'pecas');
    jogo.jogadores.filter(j => !j.falido && j.posicao === indice).forEach(j => pecas.append(peao(j)));
    tile.append(pecas);
    $('tabuleiro').append(tile);
  });
}

function renderizarJogadores() {
  $('jogadores').replaceChildren(elemento('h2', 'Jogadores'));
  for (const jogador of jogo.jogadores) {
    const linha = elemento('div', undefined, 'jogador');
    const detalhe = jogador.falido ? 'Falência' : numero.format(jogador.saldo) + ' créditos';
    linha.append(peao(jogador), elemento('b', jogador.nome), elemento('span', detalhe, 'saldo'));
    if (jogador.turnosPreso) linha.append(elemento('small', 'Preso'));
    $('jogadores').append(linha);
  }
}

function seletor(form, id, texto, valores) {
  const label = elemento('label', texto);
  label.htmlFor = id;
  const select = elemento('select');
  select.id = id;
  for (const [valor, titulo] of valores) {
    const opcao = elemento('option', titulo);
    opcao.value = valor;
    select.append(opcao);
  }
  form.append(label, select);
  return select;
}

function formularioProposta(painel) {
  const contrapartes = jogo.jogadores.filter(j => j !== jogo.atual && !j.falido);
  if (!contrapartes.length) return;
  const form = elemento('form');
  const jogador = seletor(form, 'outro', 'Negociar com',
    contrapartes.map(j => [jogo.jogadores.indexOf(j), j.nome]));
  const imovel = seletor(form, 'imovel', 'Propriedade', []);
  const label = elemento('label', 'Preço em créditos');
  label.htmlFor = 'preco';
  const preco = elemento('input');
  Object.assign(preco, { id: 'preco', type: 'number', required: true, min: 1, step: 1 });
  const enviar = elemento('button', 'Enviar proposta', 'secundario');
  function atualizarImoveis() {
    const outro = jogo.jogadores[Number(jogador.value)];
    const opcoes = jogo.propriedades.filter(casa => casa.dono === jogo.atual ||
      (!jogo.divida && casa.dono === outro));
    imovel.replaceChildren();
    for (const casa of opcoes) {
      const acao = casa.dono === jogo.atual ? 'Vender' : 'Comprar';
      const opcao = elemento('option', acao + ' ' + casa.nome);
      opcao.value = jogo.tabuleiro.indexOf(casa);
      imovel.append(opcao);
    }
    enviar.disabled = !opcoes.length;
    preco.disabled = !opcoes.length;
  }
  jogador.addEventListener('change', atualizarImoveis);
  atualizarImoveis();
  form.append(label, preco, enviar);
  form.addEventListener('submit', evento => {
    evento.preventDefault();
    executar(() => jogo.propor(Number(imovel.value), Number(jogador.value), preco.valueAsNumber));
  });
  painel.append(form);
}

function mostrarResultado(painel) {
  const { motivo, ranking, vencedor } = jogo.resultado;
  painel.append(elemento('h2', vencedor.nome + ' venceu'), elemento('p', motivo + ' após ' + jogo.turnos + ' turno(s).'));
  const tabela = elemento('table', undefined, 'resultado');
  const cabecalho = tabela.createTHead().insertRow();
  for (const titulo of ['Jogador', 'Saldo', 'Imóveis', 'Patrimônio']) cabecalho.append(elemento('th', titulo));
  const corpo = tabela.createTBody();
  for (const { jogador, casas, patrimonio } of ranking) {
    const linha = corpo.insertRow();
    for (const valor of [jogador.nome + (jogador.falido ? ' (falência)' : ''), jogador.saldo, casas, patrimonio]) {
      linha.append(elemento('td', typeof valor === 'number' ? numero.format(valor) : valor));
    }
  }
  painel.append(tabela);
}

function renderizarAcoes() {
  const painel = $('acoes');
  painel.replaceChildren();
  if (jogo.resultado) {
    mostrarResultado(painel);
    return;
  }
  if (jogo.proposta) {
    const { outro, comprador, vendedor, casa, preco } = jogo.proposta;
    painel.append(elemento('h2', 'Decisão de ' + outro.nome),
      elemento('p', comprador.nome + ' compra ' + casa.nome + ' de ' + vendedor.nome + ' por ' + preco + ' créditos.'));
    const opcoes = elemento('div', undefined, 'grupo');
    opcoes.append(botao('Aceitar', () => jogo.responder(outro, true)),
      botao('Recusar', () => jogo.responder(outro, false), { classe: 'secundario' }));
    painel.append(opcoes);
    return;
  }
  painel.append(elemento('h2', 'Vez de ' + jogo.atual.nome), elemento('p', jogo.casaAtual.nome));
  if (jogo.permite('rolar')) {
    painel.append(botao(jogo.atual.turnosPreso ? 'Cumprir penalidade' : 'Lançar dois dados', () => jogo.rolar()));
    return;
  }
  if (jogo.divida) painel.append(elemento('p', jogo.divida.motivo + ' · Dívida de ' + jogo.divida.valor + ' créditos.'));
  const casa = jogo.casaAtual;
  if (jogo.permite('comprar') && casa instanceof Propriedade && !casa.dono) {
    painel.append(botao('Comprar por ' + casa.preco, () => jogo.comprar(), { desativado: jogo.atual.saldo < casa.preco }));
  }
  const proprias = jogo.propriedadesDe(jogo.atual);
  for (const propriedade of proprias) {
    const indice = jogo.tabuleiro.indexOf(propriedade);
    const grupo = elemento('div', undefined, 'grupo');
    painel.append(elemento('div', propriedade.nome), grupo);
    if (jogo.permite('melhorar') && propriedade.custoMelhoria && propriedade.nivel < 2) {
      grupo.append(botao('Melhorar por ' + propriedade.custoMelhoria, () => jogo.melhorar(indice), {
        classe: 'secundario', desativado: jogo.atual.saldo < propriedade.custoMelhoria
      }));
    }
    grupo.append(botao('Vender ao banco por ' + propriedade.revenda, () => jogo.vender(indice), { classe: 'secundario' }));
  }
  if (jogo.permite('propor')) formularioProposta(painel);
  const grupo = elemento('div', undefined, 'grupo');
  if (jogo.permite('encerrar')) grupo.append(botao('Encerrar turno', () => jogo.encerrar()));
  if (jogo.permite('declararFalencia')) {
    grupo.append(botao('Declarar falência', () => jogo.declararFalencia(), { classe: 'danger', desativado: proprias.length }));
  }
  painel.append(grupo);
}

function renderizar() {
  renderizarTabuleiro();
  renderizarJogadores();
  renderizarAcoes();
  $('historico').replaceChildren(...jogo.historico.slice(-12).reverse().map(msg => elemento('li', msg)));
  $('configuracao').hidden = true;
  $('partida').hidden = false;
  $('reiniciar').hidden = false;
}

$('inicio').addEventListener('submit', evento => {
  evento.preventDefault();
  executar(() => {
    const nomes = $('nomes').value.split('\n').map(nome => nome.trim()).filter(Boolean);
    jogo = new Jogo(nomes, { limite: $('limite').valueAsNumber });
  });
});

$('reiniciar').addEventListener('click', () => {
  if (!jogo.resultado && !window.confirm('Encerrar a partida atual e voltar à configuração?')) return;
  jogo = null;
  $('partida').hidden = true;
  $('configuracao').hidden = false;
  $('reiniciar').hidden = true;
  $('erro').hidden = true;
  $('nomes').focus();
});
