package br.com.circuitourbano.model;

public record Lancamento(int primeiro, int segundo) {
    public Lancamento {
        if (primeiro < 1 || primeiro > 6 || segundo < 1 || segundo > 6) {
            throw new IllegalArgumentException("Cada dado deve ter uma face entre 1 e 6.");
        }
    }

    public int total() {
        return primeiro + segundo;
    }
}
