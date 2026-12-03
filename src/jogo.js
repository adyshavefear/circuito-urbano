import { Baralho, Propriedade, criarTabuleiro } from './tabuleiro.js';

const PRIMEIRO_SALDO = 1000;
const BONUS_VOLTA = 200;

function exigir(condicao, mensagem) {
  if (!condicao) throw new Error(mensagem);
}

class Jogador {
  constructor(nome, indice) {
    this.nome = nome;
    this.personagem = 'P' + (indice + 1);
    this.saldo = PRIMEIRO_SALDO;
    this.posicao = 0;
    this.turnosPreso = 0;
    this.falido = false;
  }
}

// State. Cada estado define as operações permitidas durante o turno.
const ESTADOS = Object.freeze({
  rolar: Object.freeze(['rolar']),
  acoes: Object.freeze(['comprar', 'melhorar', 'vender', 'propor', 'encerrar']),
  divida: Object.freeze(['vender', 'propor', 'declararFalencia']),
  proposta: Object.freeze(['responder']),
  fim: Object.freeze([])
});

function dadosAleatorios() {
  return Array.from({ length: 2 }, () => 1 + Math.floor(Math.random() * 6));
}

export class Jogo {
  constructor(nomes, { limite = 40, dados = dadosAleatorios, baralho = new Baralho() } = {}) {
    const lista = nomes.map(nome => nome.trim());
    exigir(lista.length >= 2 && lista.every(Boolean), 'Informe pelo menos dois nomes.');
    exigir(new Set(lista.map(nome => nome.toLocaleLowerCase('pt-BR'))).size === lista.length,
      'Use nomes diferentes para os participantes.');
    exigir(Number.isSafeInteger(limite) && limite > 0, 'Informe um limite inteiro positivo.');
    this.jogadores = lista.map((nome, indice) => new Jogador(nome, indice));
    this.tabuleiro = criarTabuleiro();
    this.propriedades = this.tabuleiro.filter(casa => casa instanceof Propriedade);
    this.limite = limite;
    this.dados = dados;
    this.baralho = baralho;
    this.indiceAtual = 0;
    this.turnos = 0;
    this.fase = 'rolar';
    this.divida = null;
    this.proposta = null;
    this.ultimoDado = null;
    this.historico = [];
    this.resultado = null;
    this.registrar('Ordem da partida: ' + lista.join(' → ') + '.');
  }

  get atual() { return this.jogadores[this.indiceAtual]; }
  get casaAtual() { return this.tabuleiro[this.atual.posicao]; }

  permite(acao) { return ESTADOS[this.fase].includes(acao); }

  exigirAcao(acao) {
    exigir(this.permite(acao), 'Ação indisponível nesta fase do turno.');
  }

  registrar(mensagem) { this.historico.push(mensagem); }

  rolar() {
    this.exigirAcao('rolar');
    if (this.atual.turnosPreso > 0) {
      this.atual.turnosPreso--;
      this.ultimoDado = null;
      this.registrar(this.atual.nome + ' cumpriu a penalidade e perdeu a vez.');
      this.avancarTurno();
      return;
    }

    const faces = this.dados();
    exigir(Array.isArray(faces) && faces.length === 2 &&
      faces.every(face => Number.isInteger(face) && face >= 1 && face <= 6), 'Dados inválidos.');
    const destino = this.atual.posicao + faces[0] + faces[1];
    const voltas = Math.floor(destino / this.tabuleiro.length);
    this.ultimoDado = [...faces];
    this.atual.posicao = destino % this.tabuleiro.length;
    if (voltas) {
      const premio = voltaBonus(voltas);
      this.atual.saldo += premio;
      this.registrar(this.atual.nome + ' completou a volta e recebeu ' + premio + ' créditos.');
    }
    this.registrar(this.atual.nome + ' tirou ' + faces.join(' e ') + ' e chegou a ' + this.casaAtual.nome + '.');
    this.fase = 'acoes';
    this.casaAtual.aoParar(this, this.atual);
  }

  comprar() {
    this.exigirAcao('comprar');
    const casa = this.casaAtual;
    exigir(casa instanceof Propriedade && !casa.dono, 'A casa atual não está disponível para compra.');
    exigir(this.atual.saldo >= casa.preco, 'Saldo insuficiente para a compra.');
    this.atual.saldo -= casa.preco;
    casa.dono = this.atual;
    this.registrar(this.atual.nome + ' comprou ' + casa.nome + ' por ' + casa.preco + ' créditos.');
  }

  propriedadesDe(jogador) {
    return this.propriedades.filter(casa => casa.dono === jogador);
  }

  propriedadeDoTurno(indice) {
    const casa = this.tabuleiro[indice];
    exigir(casa instanceof Propriedade && casa.dono === this.atual, 'Escolha uma propriedade sua.');
    return casa;
  }

  melhorar(indice) {
    this.exigirAcao('melhorar');
    const casa = this.propriedadeDoTurno(indice);
    exigir(casa.custoMelhoria && casa.nivel < 2, 'Esta propriedade não aceita outra melhoria.');
    exigir(this.atual.saldo >= casa.custoMelhoria, 'Saldo insuficiente para a melhoria.');
    this.atual.saldo -= casa.custoMelhoria;
    casa.nivel++;
    this.registrar(this.atual.nome + ' melhorou ' + casa.nome + ' para o nível ' + casa.nivel + '.');
  }

  vender(indice) {
    this.exigirAcao('vender');
    const casa = this.propriedadeDoTurno(indice);
    const valor = casa.revenda;
    casa.dono = null;
    casa.nivel = 0;
    this.atual.saldo += valor;
    this.registrar(this.atual.nome + ' vendeu ' + casa.nome + ' ao banco por ' + valor + ' créditos.');
    this.tentarQuitar();
  }

  propor(indiceCasa, indiceOutro, preco) {
    this.exigirAcao('propor');
    const outro = this.jogadores[indiceOutro];
    const casa = this.tabuleiro[indiceCasa];
    exigir(outro && outro !== this.atual && !outro.falido, 'Escolha outro jogador solvente.');
    exigir(casa instanceof Propriedade && (casa.dono === this.atual || casa.dono === outro),
      'Escolha uma propriedade de um dos participantes.');
    const vendedor = casa.dono;
    const comprador = vendedor === this.atual ? outro : this.atual;
    exigir(!this.divida || vendedor === this.atual, 'Durante uma dívida, negocie a venda de um imóvel seu.');
    exigir(Number.isSafeInteger(preco) && preco > 0, 'Informe um preço inteiro positivo.');
    exigir(comprador.saldo >= preco, 'O comprador não tem saldo para a proposta.');
    this.proposta = { casa, vendedor, comprador, outro, preco, faseAnterior: this.fase };
    this.fase = 'proposta';
    this.registrar(this.atual.nome + ' propôs a transferência de ' + casa.nome + ' por ' + preco + ' créditos.');
  }

  responder(jogador, aceitar) {
    this.exigirAcao('responder');
    const { casa, vendedor, comprador, outro, preco, faseAnterior } = this.proposta;
    exigir(jogador === outro && typeof aceitar === 'boolean', 'Somente a contraparte pode responder.');
    if (aceitar) {
      exigir(casa.dono === vendedor && !comprador.falido && !vendedor.falido &&
        comprador.saldo >= preco, 'As condições da proposta mudaram.');
      comprador.saldo -= preco;
      vendedor.saldo += preco;
      casa.dono = comprador;
    }
    this.registrar(outro.nome + (aceitar ? ' aceitou a proposta.' : ' recusou a proposta.'));
    this.proposta = null;
    this.fase = faseAnterior;
    this.tentarQuitar();
  }

  cobrar(devedor, valor, credor, motivo) {
    this.divida = { devedor, valor, credor, motivo };
    this.fase = 'divida';
    this.registrar(devedor.nome + ' deve ' + valor + ' créditos. ' + motivo + '.');
    this.tentarQuitar();
  }

  tentarQuitar() {
    if (!this.divida || this.divida.devedor.saldo < this.divida.valor) return;
    const { devedor, valor, credor } = this.divida;
    devedor.saldo -= valor;
    if (credor) credor.saldo += valor;
    this.divida = null;
    this.fase = 'acoes';
    this.registrar(devedor.nome + ' quitou ' + valor + ' créditos.');
  }

  declararFalencia() {
    this.exigirAcao('declararFalencia');
    exigir(this.propriedadesDe(this.atual).length === 0,
      'Venda ou negocie seus imóveis antes de declarar falência.');
    const { devedor, credor } = this.divida;
    if (credor) credor.saldo += devedor.saldo;
    devedor.saldo = 0;
    devedor.falido = true;
    this.divida = null;
    this.registrar(devedor.nome + ' declarou falência.');
    this.avancarTurno();
  }

  encerrar() {
    this.exigirAcao('encerrar');
    this.avancarTurno();
  }

  avancarTurno() {
    this.turnos++;
    const ativos = this.jogadores.filter(jogador => !jogador.falido);
    if (ativos.length === 1 || this.turnos >= this.limite) {
      this.finalizar(ativos.length === 1 ? 'Último jogador solvente' : 'Limite de turnos');
      return;
    }
    do {
      this.indiceAtual = (this.indiceAtual + 1) % this.jogadores.length;
    } while (this.atual.falido);
    this.ultimoDado = null;
    this.fase = 'rolar';
  }

  finalizar(motivo) {
    const ranking = this.jogadores.map(jogador => {
      const casas = this.propriedadesDe(jogador);
      const patrimonio = casas.reduce((total, casa) => total + casa.valor, jogador.saldo);
      return { jogador, casas: casas.length, patrimonio };
    }).sort((a, b) => Number(a.jogador.falido) - Number(b.jogador.falido) ||
      b.patrimonio - a.patrimonio || b.jogador.saldo - a.jogador.saldo);
    this.resultado = { motivo, ranking, vencedor: ranking[0].jogador };
    this.fase = 'fim';
    this.registrar(ranking[0].jogador.nome + ' venceu. ' + motivo + '.');
  }
}

function voltaBonus(voltas) {
  return voltas * BONUS_VOLTA;
}
