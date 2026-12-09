package br.com.circuitourbano.pattern;

@FunctionalInterface
public interface ObservadorPartida {
    void aoRegistrar(String mensagem);
}
