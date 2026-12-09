package br.com.circuitourbano.game;

public enum Carta {
    INCENTIVO_CULTURAL(partida -> partida.creditarCarta(150, "Incentivo cultural")),
    REPARO_EMERGENCIAL(partida -> partida.cobrar(90, null, "Reparo emergencial")),
    REEMBOLSO_TRANSPORTE(partida -> partida.creditarCarta(40, "Reembolso de transporte"));

    private final ComandoCarta comando;

    Carta(ComandoCarta comando) {
        this.comando = comando;
    }

    void executar(Partida partida) {
        comando.executar(partida);
    }
}
