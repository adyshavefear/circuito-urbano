package br.com.circuitourbano.game;

import br.com.circuitourbano.model.Casa;
import br.com.circuitourbano.model.Divida;
import br.com.circuitourbano.model.Imovel;
import br.com.circuitourbano.model.Jogador;
import br.com.circuitourbano.model.Lancamento;
import br.com.circuitourbano.model.Proposta;
import br.com.circuitourbano.model.Resultado;
import br.com.circuitourbano.model.Tabuleiro;
import br.com.circuitourbano.model.TipoCasa;
import br.com.circuitourbano.pattern.EstrategiaDados;
import br.com.circuitourbano.pattern.ObservadorPartida;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.function.Supplier;

public final class Partida {
    private static final int SALDO_INICIAL = 1000;
    private static final int BONUS_VOLTA = 200;

    private final List<Participante> participantes = new ArrayList<>();
    private final List<Casa> tabuleiro = Tabuleiro.casas();
    private final Map<Integer, Imovel> imoveis = new LinkedHashMap<>();
    private final List<String> historico = new ArrayList<>();
    private final List<ObservadorPartida> observadores = new ArrayList<>();
    private final Negociacao negociacao = new NegociacaoProtegida(this::aplicarResposta);
    private final EstrategiaDados dados;
    private final Supplier<Carta> cartas;
    private final int limite;

    private EstadoTurno estado = EstadoTurno.AGUARDANDO_DADOS;
    private Proposta proposta;
    private Divida divida;
    private Resultado resultado;
    private boolean notificando;
    private int vez;
    private int turnos;

    Partida(List<String> nomes, int limite, EstrategiaDados dados, Supplier<Carta> cartas) {
        this.limite = limite;
        this.dados = dados;
        this.cartas = cartas;
        for (int i = 0; i < nomes.size(); i++) {
            participantes.add(new Participante(i + 1, nomes.get(i)));
        }
        for (int i = 0; i < tabuleiro.size(); i++) {
            var casa = tabuleiro.get(i);
            if (casa.propriedade()) {
                imoveis.put(i, new Imovel(i, casa, null, 0));
            }
        }
        registrar("Ordem da partida: " + String.join(", ", nomes));
    }

    public EstadoTurno estado() { return estado; }
    public Jogador jogadorAtual() { return atual().consultar(); }
    public List<Jogador> jogadores() { return participantes.stream().map(Participante::consultar).toList(); }
    public List<Casa> tabuleiro() { return tabuleiro; }
    public List<Imovel> imoveis() { return List.copyOf(imoveis.values()); }
    public List<String> historico() { return List.copyOf(historico); }
    public Optional<Divida> divida() { return Optional.ofNullable(divida); }
    public Optional<Proposta> proposta() { return Optional.ofNullable(proposta); }
    public Optional<Resultado> resultado() { return Optional.ofNullable(resultado); }
    public int turnos() { return turnos; }

    public void observar(ObservadorPartida observador) {
        observadores.add(Objects.requireNonNull(observador));
    }

    public boolean removerObservador(ObservadorPartida observador) {
        return observadores.remove(observador);
    }

    public Optional<Lancamento> rolar() {
        validar(Acao.ROLAR);
        Participante jogador = atual();
        if (jogador.preso) {
            jogador.preso = false;
            registrar(jogador.nome + " cumpriu a penalidade e perdeu a vez.");
            avancar();
            return Optional.empty();
        }
        Lancamento lancamento = Objects.requireNonNull(dados.lancar());
        int destino = jogador.posicao + lancamento.total();
        int novaPosicao = destino % tabuleiro.size();
        Casa casa = tabuleiro.get(novaPosicao);
        ComandoCarta comando = casa.tipo() == TipoCasa.EVENTO ? Objects.requireNonNull(cartas.get())::executar : null;
        if (destino >= tabuleiro.size()) {
            jogador.saldo += BONUS_VOLTA;
            registrar(jogador.nome + " completou uma volta e recebeu " + BONUS_VOLTA + ".");
        }
        jogador.posicao = novaPosicao;
        estado = EstadoTurno.ACOES;
        registrar(jogador.nome + " chegou a " + casa.nome() + ".");
        switch (casa.tipo()) {
            case TERRENO, BAIRRO, COMERCIO, EMPRESA -> cobrarAluguel(jogador, imovel(novaPosicao));
            case IMPOSTO -> cobrar(120, null, casa.nome());
            case PRISAO -> {
                jogador.preso = true;
                registrar(jogador.nome + " ficará sem jogar na próxima vez.");
            }
            case EVENTO -> comando.executar(this);
            case INICIO, DESCANSO -> { }
        }
        return Optional.of(lancamento);
    }

    public void comprar() {
        validar(Acao.COMPRAR);
        var jogador = atual();
        var imovel = imovel(jogador.posicao);
        exigir(imovel.dono() == null, "O imóvel já tem dono.");
        exigir(jogador.saldo >= imovel.casa().preco(), "Saldo insuficiente.");
        jogador.saldo -= imovel.casa().preco();
        atualizarImovel(imovel, jogador.id, 0);
        registrar(jogador.nome + " comprou " + imovel.casa().nome() + ".");
    }

    public void melhorar(int posicao) {
        validar(Acao.MELHORAR);
        var imovel = imovelDoTurno(posicao);
        int custo = imovel.casa().custoMelhoria();
        exigir(custo > 0 && imovel.nivel() < 2, "O imóvel não aceita outra melhoria.");
        exigir(atual().saldo >= custo, "Saldo insuficiente.");
        atual().saldo -= custo;
        atualizarImovel(imovel, atual().id, imovel.nivel() + 1);
        registrar(atual().nome + " melhorou " + imovel.casa().nome() + ".");
    }

    public void venderAoBanco(int posicao) {
        validar(Acao.VENDER);
        var imovel = imovelDoTurno(posicao);
        atual().saldo += imovel.revenda();
        atualizarImovel(imovel, null, 0);
        registrar(atual().nome + " vendeu " + imovel.casa().nome() + " ao banco.");
        tentarQuitar();
    }

    public void propor(int contraparte, int posicao, int preco) {
        validar(Acao.PROPOR);
        var titular = atual();
        var outro = participante(contraparte);
        var imovel = imovel(posicao);
        exigir(outro != titular && !outro.falido, "Escolha outro jogador solvente.");
        exigir(preco > 0, "O preço precisa ser positivo.");
        boolean venda = Objects.equals(imovel.dono(), titular.id);
        exigir(venda || Objects.equals(imovel.dono(), outro.id), "Escolha um imóvel dos participantes.");
        exigir(divida == null || venda, "Durante uma dívida, negocie a venda de um imóvel seu.");
        var comprador = venda ? outro : titular;
        exigir(comprador.saldo >= preco, "O comprador não tem saldo.");
        proposta = new Proposta(outro.id, imovel.dono(), comprador.id, posicao, preco);
        estado = EstadoTurno.PROPOSTA;
        registrar(titular.nome + " propôs uma negociação por " + preco + ".");
    }

    public void responder(int jogador, boolean aceitar) {
        validar(Acao.RESPONDER);
        negociacao.responder(jogador, proposta, aceitar);
    }

    private void aplicarResposta(int jogador, Proposta oferta, boolean aceitar) {
        if (aceitar) {
            var vendedor = participante(oferta.vendedor());
            var comprador = participante(oferta.comprador());
            var imovel = imovel(oferta.posicao());
            exigir(Objects.equals(imovel.dono(), vendedor.id) && !comprador.falido &&
                    !vendedor.falido && comprador.saldo >= oferta.preco(), "As condições da proposta mudaram.");
            comprador.saldo -= oferta.preco();
            vendedor.saldo += oferta.preco();
            atualizarImovel(imovel, comprador.id, imovel.nivel());
        }
        proposta = null;
        estado = estado.aposResposta(divida != null);
        registrar(participante(jogador).nome + (aceitar ? " aceitou a proposta." : " recusou a proposta."));
        tentarQuitar();
    }

    public void declararFalencia() {
        validar(Acao.FALIR);
        var devedor = atual();
        exigir(imoveisDo(devedor.id).isEmpty(), "Venda ou negocie os imóveis antes da falência.");
        if (divida.credor() != null) {
            participante(divida.credor()).saldo += devedor.saldo;
        }
        devedor.saldo = 0;
        devedor.falido = true;
        divida = null;
        registrar(devedor.nome + " declarou falência.");
        avancar();
    }

    public void encerrarTurno() {
        validar(Acao.ENCERRAR);
        avancar();
    }

    void cobrar(int valor, Integer credor, String motivo) {
        divida = new Divida(atual().id, credor, valor, motivo);
        estado = EstadoTurno.DIVIDA;
        registrar(atual().nome + " deve " + valor + ". " + motivo + ".");
        tentarQuitar();
    }

    void creditarCarta(int valor, String motivo) {
        atual().saldo += valor;
        registrar(atual().nome + " recebeu " + valor + ". " + motivo + ".");
    }

    private void cobrarAluguel(Participante jogador, Imovel imovel) {
        if (imovel.dono() != null && imovel.dono() != jogador.id) {
            cobrar(imovel.aluguel(), imovel.dono(), "Aluguel de " + imovel.casa().nome());
        }
    }

    private void tentarQuitar() {
        if (divida == null || atual().saldo < divida.valor()) {
            return;
        }
        atual().saldo -= divida.valor();
        if (divida.credor() != null) {
            participante(divida.credor()).saldo += divida.valor();
        }
        int valor = divida.valor();
        divida = null;
        estado = estado.aposQuitacao();
        registrar(atual().nome + " quitou " + valor + ".");
    }

    private void avancar() {
        turnos++;
        long solventes = participantes.stream().filter(jogador -> !jogador.falido).count();
        if (solventes == 1 || turnos >= limite) {
            finalizar(solventes == 1 ? Resultado.Motivo.ULTIMO_SOLVENTE : Resultado.Motivo.LIMITE_DE_TURNOS);
            return;
        }
        do {
            vez = (vez + 1) % participantes.size();
        } while (atual().falido);
        estado = EstadoTurno.AGUARDANDO_DADOS;
    }

    private void finalizar(Resultado.Motivo motivo) {
        var ordem = Comparator.comparing((Resultado.Posicao linha) -> linha.jogador().falido())
            .thenComparing(Comparator.comparingLong(Resultado.Posicao::patrimonio).reversed())
            .thenComparing(Comparator.comparingInt((Resultado.Posicao linha) -> linha.jogador().saldo()).reversed())
            .thenComparingInt(linha -> linha.jogador().id());
        var ranking = participantes.stream().map(jogador -> {
            var propriedades = imoveisDo(jogador.id);
            long patrimonio = jogador.saldo + propriedades.stream().mapToLong(Imovel::valor).sum();
            return new Resultado.Posicao(jogador.consultar(), propriedades.size(), patrimonio);
        }).sorted(ordem).toList();
        resultado = new Resultado(motivo, ranking);
        estado = EstadoTurno.FIM;
        registrar(resultado.vencedor().nome() + " venceu.");
    }

    private Imovel imovel(int posicao) {
        Imovel imovel = imoveis.get(posicao);
        if (imovel == null) {
            throw new IllegalArgumentException("A posição não corresponde a um imóvel.");
        }
        return imovel;
    }

    private Imovel imovelDoTurno(int posicao) {
        var imovel = imovel(posicao);
        exigir(Objects.equals(imovel.dono(), atual().id), "Escolha um imóvel seu.");
        return imovel;
    }

    private List<Imovel> imoveisDo(int id) {
        return imoveis.values().stream().filter(imovel -> Objects.equals(imovel.dono(), id)).toList();
    }

    private void atualizarImovel(Imovel imovel, Integer dono, int nivel) {
        imoveis.put(imovel.posicao(), new Imovel(imovel.posicao(), imovel.casa(), dono, nivel));
    }

    private Participante atual() {
        return participantes.get(vez);
    }

    private Participante participante(int id) {
        if (id < 1 || id > participantes.size()) {
            throw new IllegalArgumentException("Jogador inexistente.");
        }
        return participantes.get(id - 1);
    }

    private void validar(Acao acao) {
        if (notificando) {
            throw new IllegalStateException("O observador não pode executar ações da partida.");
        }
        estado.validar(acao);
    }

    private static void exigir(boolean condicao, String mensagem) {
        if (!condicao) {
            throw new IllegalStateException(mensagem);
        }
    }

    private void registrar(String mensagem) {
        historico.add(mensagem);
        notificando = true;
        try {
            for (ObservadorPartida observador : List.copyOf(observadores)) {
                try {
                    observador.aoRegistrar(mensagem);
                } catch (RuntimeException ignorada) {
                    // A falha de um assinante não interrompe nem desfaz o turno.
                }
            }
        } finally {
            notificando = false;
        }
    }

    private static final class Participante {
        private final int id;
        private final String nome;
        private int saldo = SALDO_INICIAL;
        private int posicao;
        private boolean preso;
        private boolean falido;

        private Participante(int id, String nome) {
            this.id = id;
            this.nome = nome;
        }

        private Jogador consultar() {
            return new Jogador(id, nome, "P" + id, saldo, posicao, preso, falido);
        }
    }
}
