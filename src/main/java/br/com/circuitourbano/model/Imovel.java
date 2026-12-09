package br.com.circuitourbano.model;

public record Imovel(int posicao, Casa casa, Integer dono, int nivel) {
    public int aluguel() {
        return casa.aluguelBase() * (nivel + 1);
    }

    public int valor() {
        return casa.preco() + nivel * casa.custoMelhoria();
    }

    public int revenda() {
        return valor() / 2;
    }
}
