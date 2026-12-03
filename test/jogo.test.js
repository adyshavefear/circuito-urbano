import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Jogo } from '../src/jogo.js';
import { Baralho } from '../src/tabuleiro.js';

function partida(sequencia, opcoes = {}) {
  const dados = sequencia[Symbol.iterator]();
  return new Jogo(['Lia', 'Ravi'], { dados: () => dados.next().value, ...opcoes });
}

test('exige dois jogadores com nomes distintos e inicia na ordem do cadastro', () => {
  assert.throws(() => new Jogo(['Lia']), /dois/);
  assert.throws(() => new Jogo([' Lia', 'lia ']), /diferentes/);
  const jogo = partida([]);
  assert.deepEqual(jogo.jogadores.map(j => [j.personagem, j.posicao, j.saldo]),
    [['P1', 0, 1000], ['P2', 0, 1000]]);
  assert.equal(jogo.atual.nome, 'Lia');
});

test('soma os dois dados e concede um único bônus ao pousar no início', () => {
  const jogo = partida([[6, 6]]);
  jogo.atual.posicao = 8;
  jogo.rolar();
  assert.equal(jogo.atual.posicao, 0);
  assert.equal(jogo.atual.saldo, 1200);
  assert.throws(() => jogo.rolar(), /indisponível/);
});

test('concede bônus também ao passar pelo início', () => {
  const jogo = partida([[2, 2]]);
  jogo.atual.posicao = 18;
  jogo.rolar();
  assert.equal(jogo.atual.posicao, 2);
  assert.equal(jogo.atual.saldo, 1200);
});

test('compra, melhora e cobra o aluguel atualizado do visitante', () => {
  const jogo = partida([[1, 1], [1, 1]]);
  const [lia, ravi] = jogo.jogadores;
  jogo.rolar();
  jogo.comprar();
  jogo.melhorar(2);
  assert.equal(lia.saldo, 660);
  assert.equal(jogo.casaAtual.aluguel, 110);
  jogo.encerrar();
  jogo.rolar();
  assert.equal(ravi.saldo, 890);
  assert.equal(lia.saldo, 770);
  assert.throws(() => jogo.comprar(), /disponível/);
});

test('recusa compra e melhoria sem recursos', () => {
  const jogo = partida([[1, 1]]);
  jogo.rolar();
  jogo.atual.saldo = 219;
  assert.throws(() => jogo.comprar(), /Saldo insuficiente/);
  jogo.atual.saldo = 220;
  jogo.comprar();
  assert.throws(() => jogo.melhorar(2), /Saldo insuficiente/);
  assert.equal(jogo.casaAtual.nivel, 0);
});

test('evento usa a carta sorteada, imposto cobra e descanso preserva o saldo', () => {
  const jogo = partida([[1, 2], [2, 5], [1, 1]], { baralho: new Baralho(() => 0) });
  jogo.rolar();
  assert.equal(jogo.atual.saldo, 1150);
  jogo.encerrar();
  jogo.rolar();
  assert.equal(jogo.atual.saldo, 880);
  jogo.encerrar();
  jogo.rolar();
  assert.equal(jogo.casaAtual.tipo, 'Descanso');
  assert.equal(jogo.atual.saldo, 1150);
});

test('prisão pula a vez seguinte e libera o jogador depois', () => {
  const jogo = partida([[5, 5], [1, 1], [1, 1], [1, 1]]);
  jogo.rolar();
  assert.equal(jogo.atual.turnosPreso, 1);
  jogo.encerrar();
  jogo.rolar();
  jogo.encerrar();
  jogo.rolar();
  assert.equal(jogo.jogadores[0].posicao, 10);
  assert.equal(jogo.jogadores[0].turnosPreso, 0);
  assert.equal(jogo.atual.nome, 'Ravi');
  jogo.rolar();
  jogo.encerrar();
  jogo.rolar();
  assert.equal(jogo.jogadores[0].posicao, 12);
});

test('valida contraparte, propriedade, preço, saldo e consentimento', () => {
  const jogo = partida([[1, 1]]);
  const [lia, ravi] = jogo.jogadores;
  jogo.rolar();
  jogo.comprar();
  assert.throws(() => jogo.propor(4, 1, 200), /propriedade/);
  assert.throws(() => jogo.propor(2, 0, 200), /outro jogador/);
  assert.throws(() => jogo.propor(2, 1, 0), /positivo/);
  assert.throws(() => jogo.propor(2, 1, 1001), /saldo/);
  jogo.propor(2, 1, 250);
  assert.throws(() => jogo.responder(lia, true), /contraparte/);
  jogo.responder(ravi, false);
  assert.equal(jogo.casaAtual.dono, lia);
  assert.equal(ravi.saldo, 1000);
  jogo.propor(2, 1, 250);
  jogo.responder(ravi, true);
  assert.equal(jogo.casaAtual.dono, ravi);
  assert.equal(ravi.saldo, 750);
  assert.equal(lia.saldo, 1030);
});

test('venda ao banco quita imposto em aberto e devolve o imóvel ao mercado', () => {
  const jogo = partida([[1, 1], [2, 3], [2, 3]]);
  jogo.rolar();
  jogo.comprar();
  jogo.atual.saldo = 20;
  jogo.encerrar();
  jogo.rolar();
  jogo.encerrar();
  jogo.rolar();
  assert.equal(jogo.divida.valor, 120);
  assert.throws(() => jogo.declararFalencia(), /Venda ou negocie/);
  assert.throws(() => jogo.encerrar(), /indisponível/);
  jogo.vender(2);
  assert.equal(jogo.divida, null);
  assert.equal(jogo.atual.saldo, 10);
  assert.equal(jogo.tabuleiro[2].dono, null);
});

test('negociação em dívida preserva a obrigação até a venda ser aceita', () => {
  const jogo = partida([[1, 1], [2, 3], [2, 3]]);
  jogo.rolar();
  jogo.comprar();
  jogo.atual.saldo = 5;
  jogo.encerrar();
  jogo.rolar();
  jogo.encerrar();
  jogo.rolar();
  const [, ravi] = jogo.jogadores;
  jogo.propor(2, 1, 150);
  jogo.responder(ravi, false);
  assert.equal(jogo.fase, 'divida');
  jogo.propor(2, 1, 150);
  jogo.responder(ravi, true);
  assert.equal(jogo.divida, null);
  assert.equal(jogo.jogadores[0].saldo, 35);
  assert.equal(jogo.tabuleiro[2].dono, ravi);
});

test('falência por aluguel transfere o saldo restante e encerra com um solvente', () => {
  const jogo = partida([[1, 1], [1, 1]]);
  const [lia, ravi] = jogo.jogadores;
  jogo.rolar();
  jogo.comprar();
  jogo.encerrar();
  ravi.saldo = 5;
  jogo.rolar();
  jogo.declararFalencia();
  assert.equal(ravi.falido, true);
  assert.equal(ravi.saldo, 0);
  assert.equal(lia.saldo, 785);
  assert.equal(jogo.resultado.vencedor, lia);
});

test('limite de turnos encerra e ordena pelo patrimônio', () => {
  const jogo = partida([[1, 1], [2, 5]], { limite: 2 });
  jogo.rolar();
  jogo.comprar();
  jogo.encerrar();
  jogo.rolar();
  jogo.encerrar();
  assert.equal(jogo.resultado.motivo, 'Limite de turnos');
  assert.equal(jogo.resultado.ranking[0].patrimonio, 1000);
  assert.equal(jogo.resultado.vencedor.nome, 'Lia');
  assert.throws(() => jogo.rolar(), /indisponível/);
});
