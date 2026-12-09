package br.com.circuitourbano.pattern;

import br.com.circuitourbano.model.Lancamento;

@FunctionalInterface
public interface EstrategiaDados {
    Lancamento lancar();
}
