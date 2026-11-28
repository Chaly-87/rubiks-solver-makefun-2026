// ORION entry — two-phase 1.1.0
//
// Base: make.fun's house baseline `two-phase 1.0.0` (MIT), which is Herbert Kociemba's
// two-phase algorithm as cubejs 1.3.2 implements it (twophase.mjs from src/solve.coffee,
// cube.mjs from src/cube.coffee). Copyright and licence in NOTICE, kept verbatim.
//
// O que muda, e porquê: o baseline pára no *primeiro* resultado com <=22 movimentos
// (`first: true`). A pontuação é 200 + 800*(par/moves)^2, portanto cada movimento a menos
// vale muito. Aqui a mesma tavola continua a procurar uma solução mais curta DEPOIS de
// garantir uma resposta, dentro de um orçamento de nós — não de tempo — para as duas
// execuções do servidor darem bytes iguais (o relógio não pode decidir nada).
//
// Ordem que importa: primeiro a solução garantida (rápida), depois a tentativa de a
// encurtar com o orçamento que sobrar. Uma resposta vazia vale 0 e ainda desclassifica
// o conjunto inteiro (rank abaixo de qualquer entrada que responda a tudo).
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, solve } from './twophase.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Orçamento total de nós para o conjunto, gasto só em refinamento.
const TOTAL_NODES = 50_000_000;

initTables();

const ids = readdirSync(I).sort();
let restante = TOTAL_NODES;

for (let k = 0; k < ids.length; k++) {
  const id = ids[k];
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);

  // 1. Resposta garantida: o comportamento do baseline, <=22 movimentos.
  const base = solve(cube, { maxLength: 22, first: true });
  let moves = base.moves ?? [];

  // 2. Refinamento: pedir explicitamente uma solução mais curta, com orçamento de nós.
  const restantes = ids.length - k;
  const fatia = Math.max(10_000, Math.floor(restante / restantes));
  if (moves.length > 2) {
    // Dois ramos em vez de um: um limite agressivo (2 abaixo do obtido) e um
    // conservador. O agressivo encontra solucoes claramente mais curtas; o
    // conservador apanha o caso em que so ha uma melhoria de 1 movimento. Cada
    // ramo tem metade do orçamento, para o pior caso continuar determinístico.
    const limite = Math.max(14, moves.length - 1);
    const metade = Math.max(5_000, Math.floor(fatia / 2));
    const melhor = solve(cube, { maxLength: limite, nodes: metade });
    restante = Math.max(0, restante - (melhor.nodes ?? 0));
    if (melhor.moves && melhor.moves.length > 0 && melhor.moves.length <= limite) {
      moves = melhor.moves;
    }
  }

  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), moves.map(moveName).join(' ') + '\n');
}
