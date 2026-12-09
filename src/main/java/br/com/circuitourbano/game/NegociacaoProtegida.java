package br.com.circuitourbano.game;

import br.com.circuitourbano.model.Proposta;

final class NegociacaoProtegida implements Negociacao {
    private final Negociacao destino;

    NegociacaoProtegida(Negociacao destino) {
        this.destino = destino;
    }

    @Override
    public void responder(int jogador, Proposta proposta, boolean aceitar) {
        if (jogador != proposta.contraparte()) {
            throw new IllegalArgumentException("Somente a contraparte pode responder.");
        }
        destino.responder(jogador, proposta, aceitar);
    }
}
