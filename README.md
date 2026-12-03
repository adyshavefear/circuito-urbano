# Circuito Urbano

Jogo de tabuleiro digital para dois ou mais participantes no mesmo dispositivo. O tabuleiro, os imóveis, as cartas e as regras econômicas têm nomes e valores próprios.

## Jogar pelo navegador

[Abrir Circuito Urbano](https://adyshavefear.github.io/circuito-urbano/)

## Como executar

Requisitos: Node.js 20 ou superior, npm e navegador moderno. O projeto usa somente recursos nativos do navegador e do Node.js.

```bash
npm start
```

Abra <http://127.0.0.1:3000>. Informe um nome por linha, escolha o limite da partida e clique em **Iniciar partida**. A ordem é a mesma do cadastro e os peões recebem os identificadores P1, P2 e assim por diante.

## Regras da partida

| Tema | Regra |
| --- | --- |
| Saldo e movimento | Cada pessoa começa no Marco Zero com 1.000 créditos. Dois dados de seis faces são somados a cada jogada. Passar pelo Marco Zero ou cair nele após completar a volta rende 200 créditos. |
| Propriedades | Ao cair em um imóvel livre, o jogador pode comprá-lo pelo preço indicado. O aluguel é obrigatório quando o proprietário é outro jogador. |
| Melhorias | Durante a fase de ações, é possível melhorar um imóvel próprio elegível até o nível 2. Cada nível acrescenta uma vez o aluguel base. Empresas não aceitam melhorias. |
| Casas especiais | Sorte ou Revés sorteia uma carta com reposição. Impostos custam 120 créditos. Prisão faz perder a vez seguinte. Descanso não altera o saldo. |
| Negociação | Após a jogada, a pessoa da vez pode oferecer a compra ou venda de um imóvel por um preço inteiro. A contraparte precisa aceitar. O comprador paga em dinheiro e as melhorias acompanham o imóvel. |
| Dívida | A partida pausa a progressão do turno quando faltar saldo para pagar uma cobrança. O devedor pode negociar a venda de imóveis próprios ou vendê-los ao banco por metade da soma do preço de aquisição e dos custos das melhorias, arredondada para baixo. A quitação é automática assim que o saldo chega ao valor devido. |
| Falência | Se a dívida continuar e não houver imóveis para vender ou negociar, o jogador pode declarar falência. O dinheiro restante é entregue ao credor e o jogador sai da rotação. |
| Vitória | Vence o último solvente ou, ao atingir o limite de turnos, o solvente com maior patrimônio. Patrimônio é saldo mais preço de aquisição e custo das melhorias dos imóveis. Em empate, vence quem tem mais dinheiro e, persistindo o empate, quem veio antes na ordem inicial. |

Cada vez concluída conta como um turno, incluindo vez perdida por prisão ou falência. O limite padrão é 40 turnos. O histórico na tela exibe os 12 eventos mais recentes.

## Testes e demonstração

```bash
npm test
npm run demo
```

Os testes cobrem cadastro, sorteio de cartas, movimento, volta, compra, melhoria, aluguel, imposto, descanso, prisão, negociação, quitação, falência e encerramento. A demonstração reproduz uma partida de seis turnos com dados predefinidos e mostra o resultado no terminal.

- [Padrões GoF e decisões de projeto](docs/PADROES.md)
- [Roteiro de apresentação e demonstração](docs/APRESENTACAO.md)

