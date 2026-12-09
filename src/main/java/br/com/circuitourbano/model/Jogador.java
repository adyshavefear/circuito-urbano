package br.com.circuitourbano.model;

public record Jogador(int id, String nome, String personagem, int saldo,
                      int posicao, boolean preso, boolean falido) {}
