package br.com.circuitourbano.game;

import java.util.Set;

public enum EstadoTurno {
    AGUARDANDO_DADOS(Acao.ROLAR),
    ACOES(Acao.COMPRAR, Acao.MELHORAR, Acao.VENDER, Acao.PROPOR, Acao.ENCERRAR),
    DIVIDA(Acao.VENDER, Acao.PROPOR, Acao.FALIR) {
        @Override
        EstadoTurno aposQuitacao() {
            return ACOES;
        }
    },
    PROPOSTA(Acao.RESPONDER) {
        @Override
        EstadoTurno aposResposta(boolean possuiDivida) {
            return possuiDivida ? DIVIDA : ACOES;
        }
    },
    FIM;

    private final Set<Acao> acoes;

    EstadoTurno(Acao... acoes) {
        this.acoes = Set.of(acoes);
    }

    public boolean permite(Acao acao) {
        return acoes.contains(acao);
    }

    EstadoTurno aposResposta(boolean possuiDivida) {
        throw new IllegalStateException("Nenhuma proposta está em andamento.");
    }

    EstadoTurno aposQuitacao() {
        throw new IllegalStateException("Nenhuma dívida está em andamento.");
    }

    void validar(Acao acao) {
        if (!permite(acao)) {
            throw new IllegalStateException("Ação indisponível na fase " + this + ".");
        }
    }
}
