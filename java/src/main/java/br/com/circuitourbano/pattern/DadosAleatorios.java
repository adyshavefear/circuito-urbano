package br.com.circuitourbano.pattern;

import br.com.circuitourbano.model.Lancamento;
import java.util.concurrent.ThreadLocalRandom;

public final class DadosAleatorios implements EstrategiaDados {
    @Override
    public Lancamento lancar() {
        var random = ThreadLocalRandom.current();
        return new Lancamento(random.nextInt(1, 7), random.nextInt(1, 7));
    }
}
