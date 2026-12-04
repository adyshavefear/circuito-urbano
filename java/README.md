# Circuito Urbano em Java

Motor Java 21, organizado como projeto Maven. A entrada do domínio é `PartidaBuilder`.
O projeto pode ser importado pelo `pom.xml` no IntelliJ IDEA.

```bash
cd java
mvn clean test
```

Os modelos de consulta ficam em `src/main/java/br/com/circuitourbano/model`.
A partida e suas regras ficam em `game`. As interfaces de lançamento e observação
ficam em `pattern`. Os testes JUnit ficam em `src/test/java`.

A versão Java fornece o motor e sua API para uma interface futura. As ações
identificam participantes pelo ID exibido em `jogadores()`, e as propriedades
pela posição no tabuleiro, começando em zero.
