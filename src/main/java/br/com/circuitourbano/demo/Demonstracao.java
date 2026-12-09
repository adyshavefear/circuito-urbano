package br.com.circuitourbano.demo;

import br.com.circuitourbano.game.PartidaBuilder;
import br.com.circuitourbano.model.Lancamento;

public final class Demonstracao {
    private Demonstracao() {}

    public static void main(String[] args) {
        var partida = new PartidaBuilder()
            .jogador("Lia")
            .jogador("Ravi")
            .limite(2)
            .dados(() -> new Lancamento(1, 1))
            .construir();

        partida.observar(System.out::println);

        partida.rolar();
        partida.comprar();
        partida.melhorar(2);
        partida.encerrarTurno();

        partida.rolar();
        partida.encerrarTurno();

        var resultado = partida.resultado().orElseThrow();
        System.out.println("Resultado: " + resultado.motivo());
        for (var posicao : resultado.ranking()) {
            System.out.printf("%s: %d créditos de patrimônio%n",
                posicao.jogador().nome(), posicao.patrimonio());
        }
    }
}
