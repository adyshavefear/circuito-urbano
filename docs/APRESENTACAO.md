# Circuito Urbano — apresentação e demonstração

## 1. Objetivo · 45 segundos

“Circuito Urbano é um jogo digital de administração de patrimônio. Duas ou mais pessoas compartilham um dispositivo e tomam decisões de compra, melhoria e negociação enquanto circulam por um tabuleiro de vinte casas. Cada pessoa inicia com mil créditos e a partida termina por solvência ou por limite de turnos.”

## 2. Implementação · 1 minuto

Abra `src/jogo.js` e mostre como `rolar` usa uma estratégia de dados, atualiza a posição e delega a chegada à casa. Em `src/tabuleiro.js`, identifique o contrato `executar` das cartas e a seleção no baralho. Volte a `ESTADOS` e compare as ações permitidas em **ações**, **dívida** e **proposta**.

“Essa organização nos permite simular turnos sem abrir o navegador. A interface usa as mesmas regras que os testes de domínio.”

## 3. Partida no navegador · 2 minutos

1. Execute `npm start` e abra <http://127.0.0.1:3000>.
2. Cadastre Lia e Ravi e escolha um limite de quatro turnos para a partida ao vivo.
3. Lance os dados. Mostre os dois valores, o movimento do peão e a ação exibida para a casa.
4. Se cair em imóvel livre, compre-o e, quando elegível, melhore-o. Se cair em casa especial, mostre seu efeito no histórico.
5. Conclua os turnos e mostre o ranking, o patrimônio e o motivo do encerramento.

## 4. Demonstração reproduzível · 2 minutos

Execute `npm run demo`. Os dados fixos garantem esta sequência:

| Turno | Acontecimento |
| --- | --- |
| 1 | Lia compra a Feira das Artes por 220 e investe 120 na melhoria. |
| 2 | Ravi paga 110 de aluguel. Lia recusa a oferta de 300 pelo imóvel. |
| 3 | Lia chega ao Jardim das Águas. |
| 4 | Ravi paga 120 de imposto. Lia aceita a nova oferta de 350. |
| 5 | Lia completa a volta e recebe 200. |
| 6 | Ravi cai na prisão. O limite de turnos encerra a partida. |

Lia vence com 1.320 créditos de patrimônio. Ravi termina com 760, sendo 420 em caixa e 340 no imóvel melhorado. Para mostrar a falência sem depender de sorteio, execute `node --test --test-name-pattern=falência`.

## 5. Encerramento · 30 segundos

Mostre `npm test` e cite o teste de negociação em dívida. Explique que ele verifica a dívida preservada após uma recusa e a quitação automática quando uma venda aceita libera saldo suficiente.
