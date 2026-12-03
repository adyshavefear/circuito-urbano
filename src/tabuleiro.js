export class Casa {
  constructor(nome, tipo) {
    this.nome = nome;
    this.tipo = tipo;
  }

  aoParar() {}
}

export class Propriedade extends Casa {
  constructor(nome, categoria, preco, aluguelBase, custoMelhoria = 0) {
    super(nome, categoria);
    this.preco = preco;
    this.aluguelBase = aluguelBase;
    this.custoMelhoria = custoMelhoria;
    this.dono = null;
    this.nivel = 0;
  }

  get aluguel() { return this.aluguelBase * (1 + this.nivel); }
  get valor() { return this.preco + this.nivel * this.custoMelhoria; }
  get revenda() { return Math.floor(this.valor / 2); }

  aoParar(jogo, jogador) {
    if (this.dono && this.dono !== jogador) {
      jogo.cobrar(jogador, this.aluguel, this.dono, 'Aluguel de ' + this.nome);
    }
  }
}

class Imposto extends Casa {
  aoParar(jogo, jogador) { jogo.cobrar(jogador, 120, null, 'Imposto municipal'); }
}

class Prisao extends Casa {
  aoParar(jogo, jogador) {
    jogador.turnosPreso = 1;
    jogo.registrar(jogador.nome + ' ficará sem jogar na próxima vez.');
  }
}

class Evento extends Casa {
  aoParar(jogo, jogador) { jogo.baralho.executar(jogo, jogador); }
}

// Command. Cada carta encapsula uma operação executada ao ser sorteada.
class Premio {
  executar(jogo, jogador) {
    jogador.saldo += 150;
    jogo.registrar(jogador.nome + ' recebeu 150 créditos de incentivo cultural.');
  }
}

class Multa {
  executar(jogo, jogador) { jogo.cobrar(jogador, 90, null, 'Reparo emergencial'); }
}

class PasseLivre {
  executar(jogo, jogador) {
    jogador.saldo += 40;
    jogo.registrar(jogador.nome + ' recebeu 40 créditos de reembolso de transporte.');
  }
}

export class Baralho {
  constructor(sortear = Math.random, cartas = [new Premio(), new Multa(), new PasseLivre()]) {
    this.sortear = sortear;
    this.cartas = cartas;
  }

  executar(jogo, jogador) {
    const indice = Math.floor(this.sortear() * this.cartas.length);
    this.cartas[indice].executar(jogo, jogador);
  }
}

export function criarTabuleiro() {
  return [
    new Casa('Marco Zero', 'Início'),
    new Propriedade('Lote da Aurora', 'Terreno', 180, 40, 100),
    new Propriedade('Feira das Artes', 'Comércio', 220, 55, 120),
    new Evento('Sorte ou Revés', 'Evento'),
    new Propriedade('Vila das Mangueiras', 'Bairro', 260, 65, 140),
    new Casa('Praça do Sol', 'Descanso'),
    new Propriedade('Rede Farol', 'Empresa', 310, 85),
    new Imposto('Tributo Municipal', 'Imposto'),
    new Propriedade('Lote Estação Norte', 'Terreno', 240, 60, 120),
    new Propriedade('Café da Ponte', 'Comércio', 280, 75, 140),
    new Prisao('Delegacia Central', 'Prisão'),
    new Propriedade('Jardim das Águas', 'Bairro', 330, 95, 160),
    new Evento('Sorte ou Revés', 'Evento'),
    new Propriedade('Ventus Energia', 'Empresa', 380, 110),
    new Propriedade('Mercado do Porto', 'Comércio', 340, 100, 170),
    new Casa('Parque das Dunas', 'Descanso'),
    new Propriedade('Lote do Mirante', 'Terreno', 300, 85, 150),
    new Imposto('Taxa de Infraestrutura', 'Imposto'),
    new Propriedade('Bairro Horizonte', 'Bairro', 420, 125, 200),
    new Propriedade('Atlântica Logística', 'Empresa', 450, 140)
  ];
}
