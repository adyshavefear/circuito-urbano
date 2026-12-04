package br.com.circuitourbano.model;

import java.util.List;

public record Resultado(Motivo motivo, List<Posicao> ranking) {
    public Resultado {
        ranking = List.copyOf(ranking);
    }

    public Jogador vencedor() {
        return ranking.getFirst().jogador();
    }

    public enum Motivo { ULTIMO_SOLVENTE, LIMITE_DE_TURNOS }

    public record Posicao(Jogador jogador, int imoveis, long patrimonio) {}
}
