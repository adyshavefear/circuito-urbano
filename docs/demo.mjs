import { Jogo } from '../src/jogo.js';

const lancamentos = [[1, 1], [1, 1], [4, 5], [2, 3], [4, 5], [1, 2]][Symbol.iterator]();
const jogo = new Jogo(['Lia', 'Ravi'], { limite: 6, dados: () => lancamentos.next().value });

jogo.rolar();
jogo.comprar();
jogo.melhorar(2);
jogo.encerrar();

jogo.rolar();
jogo.propor(2, 0, 300);
jogo.responder(jogo.jogadores[0], false);
jogo.encerrar();

jogo.rolar();
jogo.encerrar();

jogo.rolar();
jogo.propor(2, 0, 350);
jogo.responder(jogo.jogadores[0], true);
jogo.encerrar();

jogo.rolar();
jogo.encerrar();

jogo.rolar();
jogo.encerrar();

for (const evento of jogo.historico) console.log(evento);
console.table(jogo.resultado.ranking.map(({ jogador, casas, patrimonio }) => ({
  jogador: jogador.nome, saldo: jogador.saldo, imóveis: casas, patrimônio: patrimonio
})));
