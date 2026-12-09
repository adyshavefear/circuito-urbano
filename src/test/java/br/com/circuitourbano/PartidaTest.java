package br.com.circuitourbano;

import br.com.circuitourbano.game.Acao;
import br.com.circuitourbano.game.Carta;
import br.com.circuitourbano.game.EstadoTurno;
import br.com.circuitourbano.game.Partida;
import br.com.circuitourbano.game.PartidaBuilder;
import br.com.circuitourbano.model.Imovel;
import br.com.circuitourbano.model.Lancamento;
import br.com.circuitourbano.model.Resultado;
import br.com.circuitourbano.pattern.ObservadorPartida;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Arrays;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class PartidaTest {
    @Test
    void builderValidaJogadoresELimite() {
        assertThrows(IllegalArgumentException.class, () -> new PartidaBuilder().jogador("Lia").construir());
        assertThrows(IllegalArgumentException.class, () -> base().jogador(" lia ").construir());
        assertThrows(IllegalArgumentException.class, () -> base().limite(0).construir());
        var jogo = base().construir();
        assertEquals(20, jogo.tabuleiro().size());
        assertEquals(1000, jogo.jogadorAtual().saldo());
        assertEquals("P2", jogo.jogadores().get(1).personagem());
        assertEquals(0, jogo.jogadorAtual().posicao());
        assertThrows(UnsupportedOperationException.class, () -> jogo.jogadores().clear());
    }

    @Test
    void strategyMoveComDadosFixosEPagaBonusQuandoPousaNoInicio() {
        var jogo = roteiro(dados(4, 4), dados(2, 3), dados(6, 6));
        jogarEEncerrar(jogo);
        jogarEEncerrar(jogo);
        assertEquals(dados(6, 6), jogo.rolar().orElseThrow());
        assertEquals(0, jogo.jogadorAtual().posicao());
        assertEquals(1200, jogo.jogadorAtual().saldo());
    }

    @Test
    void compraMelhoriaEAluguelAtualizado() {
        var jogo = roteiro(dados(1, 1), dados(1, 1));
        jogo.rolar();
        jogo.comprar();
        jogo.melhorar(2);
        assertEquals(660, jogo.jogadorAtual().saldo());
        jogo.encerrarTurno();
        jogo.rolar();
        assertEquals(110, imovel(jogo, 2).aluguel());
        assertEquals(890, jogo.jogadorAtual().saldo());
        assertEquals(770, jogo.jogadores().getFirst().saldo());
        assertThrows(IllegalStateException.class, jogo::comprar);
    }

    @Test
    void commandExecutaPremioEMulta() {
        var cartas = new ArrayDeque<>(Arrays.asList(Carta.INCENTIVO_CULTURAL, Carta.REPARO_EMERGENCIAL));
        var jogo = base().dados(() -> dados(1, 2)).cartas(cartas::remove).construir();
        jogo.rolar();
        assertEquals(1150, jogo.jogadorAtual().saldo());
        jogo.encerrarTurno();
        jogo.rolar();
        assertEquals(910, jogo.jogadorAtual().saldo());
    }

    @Test
    void prisaoPulaTurnoSemConsumirLancamento() {
        var jogo = roteiro(dados(5, 5), dados(2, 3), dados(1, 1));
        jogarEEncerrar(jogo);
        jogarEEncerrar(jogo);
        assertTrue(jogo.rolar().isEmpty());
        assertEquals("Ravi", jogo.jogadorAtual().nome());
        assertEquals(dados(1, 1), jogo.rolar().orElseThrow());
    }

    @Test
    void proxyBloqueiaRespostaDeQuemProposERecusaPreservaSaldos() {
        var jogo = roteiro(dados(1, 1));
        jogo.rolar();
        jogo.comprar();
        assertThrows(IllegalStateException.class, () -> jogo.propor(2, 2, 1001));
        jogo.propor(2, 2, 245);
        assertThrows(IllegalArgumentException.class, () -> jogo.responder(1, true));
        assertEquals(EstadoTurno.PROPOSTA, jogo.estado());
        jogo.responder(2, false);
        assertEquals(1, imovel(jogo, 2).dono());
        assertEquals(1000, jogo.jogadores().get(1).saldo());
        jogo.propor(2, 2, 250);
        jogo.responder(2, true);
        assertEquals(2, imovel(jogo, 2).dono());
        assertEquals(1030, jogo.jogadorAtual().saldo());
        assertEquals(750, jogo.jogadores().get(1).saldo());
    }

    @Test
    void stateBloqueiaAcaoForaDaFase() {
        var jogo = roteiro(dados(1, 1));
        assertFalse(jogo.estado().permite(Acao.COMPRAR));
        assertThrows(IllegalStateException.class, jogo::comprar);
        jogo.rolar();
        assertThrows(IllegalStateException.class, jogo::rolar);
        jogo.comprar();
        jogo.propor(2, 2, 240);
        assertThrows(IllegalStateException.class, jogo::encerrarTurno);
    }

    @Test
    void vendeAoBancoParaQuitarDivida() {
        var jogo = partidaComDivida();
        assertThrows(IllegalStateException.class, jogo::declararFalencia);
        assertThrows(IllegalStateException.class, jogo::encerrarTurno);
        jogo.venderAoBanco(2);
        assertEquals(110, jogo.jogadorAtual().saldo());
        assertTrue(jogo.divida().isEmpty());
        assertEquals(EstadoTurno.ACOES, jogo.estado());
        assertNull(imovel(jogo, 2).dono());
    }

    @Test
    void negociaImovelParaQuitarDivida() {
        var jogo = partidaComDivida();
        jogo.propor(2, 2, 165);
        jogo.responder(2, false);
        assertEquals(EstadoTurno.DIVIDA, jogo.estado());
        jogo.propor(2, 2, 160);
        jogo.responder(2, true);
        assertEquals(40, jogo.jogadorAtual().saldo());
        assertEquals(2, imovel(jogo, 2).dono());
        assertEquals(2, imovel(jogo, 2).nivel());
    }

    @Test
    void encerraPorFalenciaQuandoRestaUmSolvente() {
        var fila = new ArrayDeque<Lancamento>();
        var jogo = base().limite(200).dados(fila::remove).construir();
        while (jogo.estado() != EstadoTurno.DIVIDA && jogo.turnos() < 200) {
            var jogador = jogo.jogadorAtual();
            if (!jogador.preso()) {
                fila.add(jogador.id() == 2 ? dados(2, 3)
                    : jogador.posicao() == 0 ? dados(2, 5) : dados(5, 5));
            }
            if (jogo.rolar().isPresent() && jogo.estado() == EstadoTurno.ACOES) {
                jogo.encerrarTurno();
            }
        }
        assertEquals(EstadoTurno.DIVIDA, jogo.estado());
        jogo.declararFalencia();
        var resultado = jogo.resultado().orElseThrow();
        assertEquals(Resultado.Motivo.ULTIMO_SOLVENTE, resultado.motivo());
        assertEquals("Ravi", resultado.vencedor().nome());
        assertTrue(jogo.jogadores().getFirst().falido());
    }

    @Test
    void limiteEncerraComRankingPorPatrimonio() {
        var jogo = base().limite(2).dados(new ArrayDeque<>(Arrays.asList(dados(1, 1), dados(2, 5)))::remove).construir();
        jogo.rolar();
        jogo.comprar();
        jogo.encerrarTurno();
        jogarEEncerrar(jogo);
        var resultado = jogo.resultado().orElseThrow();
        assertEquals(Resultado.Motivo.LIMITE_DE_TURNOS, resultado.motivo());
        assertEquals("Lia", resultado.vencedor().nome());
        assertEquals(1000, resultado.ranking().getFirst().patrimonio());
        assertThrows(IllegalStateException.class, jogo::rolar);
    }

    @Test
    void observerNotificaAssinantesSemInterromperJogo() {
        var jogo = roteiro(dados(1, 1));
        var eventos = new ArrayList<String>();
        ObservadorPartida coletor = eventos::add;
        jogo.observar(mensagem -> { throw new IllegalStateException("Falha no assinante."); });
        jogo.observar(coletor);
        jogo.rolar();
        assertTrue(eventos.getFirst().contains("Feira das Artes"));
        assertTrue(jogo.removerObservador(coletor));
        jogo.comprar();
        assertEquals(1, eventos.size());
        assertTrue(jogo.historico().getLast().contains("comprou"));
    }

    private static Partida partidaComDivida() {
        var valores = new ArrayDeque<>(Arrays.asList(
            dados(1, 1), dados(2, 3), dados(3, 3), dados(1, 1),
            dados(2, 2), dados(1, 2), dados(1, 1), dados(1, 2)));
        var jogo = base().dados(valores::remove).cartas(() -> Carta.REEMBOLSO_TRANSPORTE).construir();
        jogo.rolar();
        jogo.comprar();
        jogo.melhorar(2);
        jogo.melhorar(2);
        jogo.encerrarTurno();
        jogarEEncerrar(jogo);
        jogo.rolar();
        jogo.comprar();
        jogo.encerrarTurno();
        jogarEEncerrar(jogo);
        jogarEEncerrar(jogo);
        jogarEEncerrar(jogo);
        jogo.rolar();
        jogo.comprar();
        jogo.encerrarTurno();
        assertTrue(jogo.rolar().isEmpty());
        jogo.rolar();
        assertEquals(120, jogo.divida().orElseThrow().valor());
        return jogo;
    }

    private static PartidaBuilder base() {
        return new PartidaBuilder().jogador("Lia").jogador("Ravi");
    }

    private static Partida roteiro(Lancamento... valores) {
        var fila = new ArrayDeque<>(Arrays.asList(valores));
        return base().dados(fila::remove).construir();
    }

    private static Imovel imovel(Partida jogo, int posicao) {
        return jogo.imoveis().stream().filter(item -> item.posicao() == posicao).findFirst().orElseThrow();
    }

    private static void jogarEEncerrar(Partida jogo) {
        jogo.rolar();
        jogo.encerrarTurno();
    }

    private static Lancamento dados(int primeiro, int segundo) {
        return new Lancamento(primeiro, segundo);
    }
}
