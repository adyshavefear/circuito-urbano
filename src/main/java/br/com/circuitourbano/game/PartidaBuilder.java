package br.com.circuitourbano.game;

import br.com.circuitourbano.pattern.DadosAleatorios;
import br.com.circuitourbano.pattern.EstrategiaDados;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.concurrent.ThreadLocalRandom;
import java.util.function.Supplier;

public final class PartidaBuilder {
    private final List<String> nomes = new ArrayList<>();
    private int limite = 40;
    private EstrategiaDados dados = new DadosAleatorios();
    private Supplier<Carta> cartas = () -> {
        Carta[] opcoes = Carta.values();
        return opcoes[ThreadLocalRandom.current().nextInt(opcoes.length)];
    };

    public PartidaBuilder jogador(String nome) {
        nomes.add(Objects.requireNonNull(nome).strip());
        return this;
    }

    public PartidaBuilder limite(int limite) {
        this.limite = limite;
        return this;
    }

    public PartidaBuilder dados(EstrategiaDados dados) {
        this.dados = Objects.requireNonNull(dados);
        return this;
    }

    public PartidaBuilder cartas(Supplier<Carta> cartas) {
        this.cartas = Objects.requireNonNull(cartas);
        return this;
    }

    public Partida construir() {
        if (nomes.size() < 2 || nomes.stream().anyMatch(String::isBlank)) {
            throw new IllegalArgumentException("Informe pelo menos dois nomes válidos.");
        }
        var unicos = new HashSet<String>();
        for (String nome : nomes) {
            if (!unicos.add(nome.toLowerCase(Locale.ROOT))) {
                throw new IllegalArgumentException("Use nomes distintos.");
            }
        }
        if (limite < 1) {
            throw new IllegalArgumentException("O limite deve ser positivo.");
        }
        return new Partida(List.copyOf(nomes), limite, dados, cartas);
    }
}
