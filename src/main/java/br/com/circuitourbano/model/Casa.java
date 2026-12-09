package br.com.circuitourbano.model;

public record Casa(String nome, TipoCasa tipo, int preco, int aluguelBase, int custoMelhoria) {
    public boolean propriedade() {
        return switch (tipo) {
            case TERRENO, BAIRRO, COMERCIO, EMPRESA -> true;
            default -> false;
        };
    }
}
