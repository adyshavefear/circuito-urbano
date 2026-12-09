# Circuito Urbano em Java

Motor do jogo de tabuleiro em Java 21. Abra o `pom.xml` da raiz no IntelliJ IDEA
como projeto Maven e selecione um JDK 21.

## Testes

```bash
mvn clean test
```

## Demonstração no terminal

```bash
mvn package
java -cp target/classes br.com.circuitourbano.demo.Demonstracao
```

A demonstração roda dois turnos com dados fixos para exibir compra, melhoria,
aluguel e ranking final. A integração com uma interface gráfica fica para uma
etapa posterior.

## Estrutura

- `src/main/java/br/com/circuitourbano/model` contém os modelos do domínio.
- `src/main/java/br/com/circuitourbano/game` contém a partida, as fases e as regras.
- `src/main/java/br/com/circuitourbano/pattern` contém os contratos de dados e observação.
- `src/test/java` contém os testes JUnit 5.

`PartidaBuilder` é o ponto de entrada para criar uma partida. As ações identificam
jogadores pelo ID exibido em `jogadores()` e imóveis pela posição no tabuleiro,
começando em zero.
