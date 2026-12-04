package br.com.circuitourbano.game;

import br.com.circuitourbano.model.Proposta;

interface Negociacao {
    void responder(int jogador, Proposta proposta, boolean aceitar);
}
