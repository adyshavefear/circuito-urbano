package br.com.circuitourbano.model;

import java.util.List;

public final class Tabuleiro {
    private static final List<Casa> CASAS = List.of(
        especial("Marco Zero", TipoCasa.INICIO),
        new Casa("Lote da Aurora", TipoCasa.TERRENO, 180, 40, 100),
        new Casa("Feira das Artes", TipoCasa.COMERCIO, 220, 55, 120),
        especial("Sorte ou Revés", TipoCasa.EVENTO),
        new Casa("Vila das Mangueiras", TipoCasa.BAIRRO, 260, 65, 140),
        especial("Praça do Sol", TipoCasa.DESCANSO),
        new Casa("Rede Farol", TipoCasa.EMPRESA, 310, 85, 0),
        especial("Tributo Municipal", TipoCasa.IMPOSTO),
        new Casa("Lote Estação Norte", TipoCasa.TERRENO, 240, 60, 120),
        new Casa("Café da Ponte", TipoCasa.COMERCIO, 280, 75, 140),
        especial("Delegacia Central", TipoCasa.PRISAO),
        new Casa("Jardim das Águas", TipoCasa.BAIRRO, 330, 95, 160),
        especial("Sorte ou Revés", TipoCasa.EVENTO),
        new Casa("Ventus Energia", TipoCasa.EMPRESA, 380, 110, 0),
        new Casa("Mercado do Porto", TipoCasa.COMERCIO, 340, 100, 170),
        especial("Parque das Dunas", TipoCasa.DESCANSO),
        new Casa("Lote do Mirante", TipoCasa.TERRENO, 300, 85, 150),
        especial("Taxa de Infraestrutura", TipoCasa.IMPOSTO),
        new Casa("Bairro Horizonte", TipoCasa.BAIRRO, 420, 125, 200),
        new Casa("Atlântica Logística", TipoCasa.EMPRESA, 450, 140, 0)
    );

    private Tabuleiro() {}

    public static List<Casa> casas() {
        return CASAS;
    }

    private static Casa especial(String nome, TipoCasa tipo) {
        return new Casa(nome, tipo, 0, 0, 0);
    }
}
