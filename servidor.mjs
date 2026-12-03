import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const arquivos = new Map([
  ['/', ['index.html', 'text/html']],
  ['/assets/cidade.webp', ['assets/cidade.webp', 'image/webp']],
  ['/style.css', ['style.css', 'text/css']],
  ['/src/interface.js', ['src/interface.js', 'text/javascript']],
  ['/src/jogo.js', ['src/jogo.js', 'text/javascript']],
  ['/src/tabuleiro.js', ['src/tabuleiro.js', 'text/javascript']]
]);
const porta = Number(process.env.PORT ?? 3000);
createServer(async (requisicao, resposta) => {
  const recurso = arquivos.get(requisicao.url.split('?')[0]);
  if (!recurso) {
    resposta.writeHead(404).end();
    return;
  }
  try {
    const [arquivo, mime] = recurso;
    const conteudo = await readFile(new URL(arquivo, import.meta.url));
    resposta.writeHead(200, { 'Content-Type': mime.startsWith('text/') ? mime + '; charset=utf-8' : mime }).end(conteudo);
  } catch {
    resposta.writeHead(500).end('Erro ao ler o recurso.');
  }
}).listen(porta, '127.0.0.1', () => console.log('Circuito Urbano em http://127.0.0.1:' + porta));
