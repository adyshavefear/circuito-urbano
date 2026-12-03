# Padrões de projeto em Circuito Urbano

## Decisões de arquitetura

O navegador renderiza o estado da partida e chama as ações de `Jogo`. A lógica do jogo fica em módulos independentes do DOM, o que permite testar as regras e demonstrar partidas pelo terminal. O servidor Node.js entrega os arquivos estáticos. O estado da partida fica na memória do navegador.

| Padrão GoF | Participantes no código | Problema resolvido |
| --- | --- | --- |
| Strategy | `Jogo.rolar`, `dadosAleatorios` e a função injetada em `dados`, em `src/jogo.js` | O jogo usa o mesmo fluxo de movimentação tanto com sorteio real quanto com sequências controladas. A função é a estratégia de lançamento dos dois dados. É possível trocar a origem dos dados mantendo o contrato de duas faces inteiras entre 1 e 6. |
| Command | `Baralho`, `Premio`, `Multa` e `PasseLivre`, em `src/tabuleiro.js` | Cada carta encapsula seu efeito em `executar(jogo, jogador)`. O baralho só seleciona a carta e invoca esse contrato. Uma carta nova pode transferir créditos ou acionar outra regra sem alterar o algoritmo de sorteio. |
| State, adaptação por tabela | `Jogo`, `ESTADOS`, `permite` e `exigirAcao`, em `src/jogo.js` | Cada fase tem sua política de ações. A mesma operação pode ser permitida na fase de ações e bloqueada durante uma dívida ou proposta. A interface usa a mesma política que as validações do domínio. Os estados são representados por entradas declarativas porque o comportamento que varia entre eles é a autorização das ações. |

O polimorfismo de `Casa.aoParar` distribui as regras de chegada. `Jogo.rolar` identifica a casa de destino e a chama de forma uniforme. A classe `Imposto` dispara a cobrança, `Evento` aciona o baralho e `Propriedade` cobra aluguel quando há outro proprietário.

## Fluxo de turno

- **Rolar:** lança os dados, paga o bônus de volta e executa o efeito da casa. Quem estiver preso perde a vez.
- **Ações:** permite concluir o turno, comprar o imóvel atual, administrar imóveis próprios e negociar.
- **Dívida:** bloqueia a conclusão do turno enquanto houver cobrança em aberto. Permite vender imóveis próprios ou declarar falência quando os imóveis se esgotarem.
- **Proposta:** aguarda a resposta da contraparte. A aceitação revalida as condições antes de alterar os dois saldos e o proprietário. Uma recusa preserva o estado econômico.
- **Fim:** bloqueia novas operações de turno e mantém o ranking disponível.

## Exemplo de extensão

Para adicionar uma carta, crie uma classe com `executar(jogo, jogador)` e inclua uma instância na coleção entregue ao `Baralho`. Em um teste, injete um sorteio que selecione essa carta e verifique seus efeitos sobre o jogador e o histórico. O movimento e as regras de turno continuam usando o mesmo fluxo.
