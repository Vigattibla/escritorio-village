import { drawParapeito, drawSky, horaSP } from './clima'
import { BASE, BOOKS, BOSS_DESK, box, disc, frame, MAX_DESKS, MH, MW, OUT, PAPER, plant, SHADOW, T, tiles, upperWall, WAIN, WAIN_D, WAIN_HI, WALL, WALL_HI, wallFace, wood, type C2D } from './base'

/** A sala vira dados: piso por tile, divisórias e móveis. Salva em rooms/escritorio. */
const r = (c: C2D, col: string, x: number, y: number, w: number, h: number) => { c.fillStyle = col; c.fillRect(x, y, w, h) }
const blink = (t: number, ms: number, k = 0) => Math.floor(t / ms + k) % 2 === 0
// ---------------- pisos ----------------
export type Piso = 'madeira' | 'ceramica' | 'carpete' | 'carpete-vinho' | 'grama' | 'areia' | 'tijolo' | 'xadrez' | 'azulejo'
export const PISOS: Record<Piso, { nome: string; draw: (c: C2D, x: number, y: number) => void }> = {
  madeira: { nome: 'Madeira', draw: wood },
  ceramica: { nome: 'Cerâmica', draw: tiles },
  carpete: { nome: 'Carpete', draw: (c, x, y) => { r(c, '#9aa06a', x, y, T, T); for (const [a, b] of [[3, 3], [11, 7], [6, 12]]) r(c, '#a8ae79', x + a, y + b, 1, 1) } },
  'carpete-vinho': { nome: 'Carpete vinho', draw: (c, x, y) => { r(c, '#4a2332', x, y, T, T); r(c, '#633244', x + 3, y + 5, 1, 1); r(c, '#633244', x + 11, y + 12, 1, 1) } },
  grama: { nome: 'Grama', draw: (c, x, y) => { r(c, '#6fb35a', x, y, T, T); for (const [a, b] of [[2, 3], [9, 1], [13, 8], [5, 10], [10, 13]]) { r(c, '#5a9e48', x + a, y + b, 1, 2); r(c, '#86c76e', x + a + 1, y + b, 1, 1) } } },
  areia: { nome: 'Areia', draw: (c, x, y) => { r(c, '#ecd7a4', x, y, T, T); for (const [a, b] of [[3, 2], [12, 5], [7, 9], [1, 13], [14, 14]]) r(c, '#d8c088', x + a, y + b, 1, 1) } },
  tijolo: { nome: 'Tijolinho', draw: (c, x, y) => { r(c, '#d9a58c', x, y, T, T); for (let k = 0; k < 4; k++) { const o = k % 2 ? 4 : 0; for (let b = -1; b < 2; b++) r(c, k % 3 ? '#b5654a' : '#a85a40', x + o + b * 8 + 1, y + k * 4 + 1, 7, 3) } r(c, '#d9a58c', x - 1, y, 1, T) } },
  xadrez: { nome: 'Xadrez', draw: (c, x, y) => { r(c, '#efe6d6', x, y, T, T); r(c, '#3b302c', x, y, 8, 8); r(c, '#3b302c', x + 8, y + 8, 8, 8) } },
  azulejo: { nome: 'Azulejo de piscina', draw: (c, x, y) => { r(c, '#bfe3f2', x, y, T, T); r(c, '#9fd0e6', x, y, T, 1); r(c, '#9fd0e6', x, y, 1, T); r(c, '#9fd0e6', x + 8, y, 1, T); r(c, '#9fd0e6', x, y + 8, T, 1) } },
}

// ---------------- móveis ----------------
export type Tema = 'Escritório' | 'Resort' | 'Casa de Campo' | 'Natal' | 'Gamer' | 'Café' | 'Jardim' | 'Cozinha' | 'Banheiro' | 'Cassino' | 'Bingo' | 'Cemitério' | 'Andar'
export const TEMAS: Tema[] = ['Escritório', 'Resort', 'Casa de Campo', 'Natal', 'Gamer', 'Café', 'Jardim', 'Cozinha', 'Banheiro', 'Cassino', 'Bingo', 'Cemitério']
export type Kind = {
  nome: string; tema: Tema; w: number; h: number
  /** quantos tiles a arte sobe acima do pé */ up?: number
  /** chao = tapete (fica por baixo, dá pra pisar); parede = vai na parede do fundo */ camada?: 'chao' | 'parede'
  /** dá pra passar por cima (ex.: cadeira solta) */ passa?: boolean
  draw: (c: C2D, x: number, y: number, t: number) => void
}
export const isDesk = (k: string) => k === 'mesa' || k === 'mesa-chefe'

function rug(c: C2D, x: number, y: number, w: number, h: number, dk: string, base: string, line: string) {
  r(c, dk, x, y, w, h); r(c, base, x + 2, y + 2, w - 4, h - 4)
  r(c, line, x + 4, y + 4, w - 8, 1); r(c, line, x + 4, y + h - 5, w - 8, 1); r(c, line, x + 4, y + 4, 1, h - 8); r(c, line, x + w - 5, y + 4, 1, h - 8)
}

/** letras 3x5 do letreiro */
const GLIFO: Record<string, string[]> = {
  C: ['111', '100', '100', '100', '111'], A: ['010', '101', '111', '101', '101'], S: ['111', '100', '111', '001', '111'],
  I: ['111', '010', '010', '010', '111'], B: ['110', '101', '110', '101', '110'], G: ['111', '100', '101', '101', '111'], N: ['1001', '1101', '1011', '1001', '1001'], O: ['111', '101', '101', '101', '111'],
  R: ['110', '101', '110', '101', '101'], Q: ['111', '101', '101', '111', '001'], U: ['101', '101', '101', '101', '111'], V: ['101', '101', '101', '101', '010'],
  M: ['10001', '11011', '10101', '10001', '10001'], T: ['111', '010', '010', '010', '010'],
}
/** totem de tela: crash (linha subindo) ou minas (grade abrindo) */
function totem(c: C2D, x: number, y: number, t: number, modo: 'crash' | 'minas') {
  box(c, '#17171c', x + 3, y - 15, 10, 30); r(c, modo === 'crash' ? '#3fe08a' : '#FBC222', x + 3, y - 15, 10, 1)
  r(c, '#0d1b2a', x + 4, y - 12, 8, 10)
  if (modo === 'crash') {
    const p = (t % 2600) / 2600, n = Math.floor(p * 9), boom = p > 0.86
    for (let i = 0; i < Math.min(n, 8); i++) r(c, boom ? '#e05a47' : '#3fe08a', x + 4 + i, y - 3 - Math.round(i * i / 8), 1, 1)
  } else {
    const n = Math.floor(t / 400) % 10
    for (let k = 0; k < 9; k++) r(c, k < n ? (k === 7 ? '#e05a47' : '#FBC222') : '#3a4a5c', x + 4 + (k % 3) * 3, y - 11 + Math.floor(k / 3) * 3, 2, 2)
  }
  r(c, '#2d2d33', x + 4, y + 1, 8, 2); r(c, '#45454e', x + 5, y + 5, 6, 8); r(c, SHADOW, x + 3, y + 15, 10, 1)
}

export const KINDS: Record<string, Kind> = {
  // ---- Escritório (o que já existe hoje) ----
  'mesa': { nome: 'Mesa de trabalho', tema: 'Escritório', w: 2, h: 1, up: 2, draw: () => {} },
  'mesa-chefe': { nome: 'Mesa da chefia', tema: 'Escritório', w: 3, h: 1, up: 2, draw: () => {} },
  'planta': { nome: 'Planta', tema: 'Escritório', w: 1, h: 1, up: 1, draw: (c, x, y) => plant(c, x, y) },
  'mesa-reuniao': {
    nome: 'Mesa de reunião', tema: 'Escritório', w: 5, h: 4, draw: (c, x, y) => {
      const w = 5 * T, h = 4 * T
      box(c, '#c08b5c', x, y, w, h - 4); r(c, '#d6a273', x, y, w, 2)
      for (let k = 10; k < h - 6; k += 9) r(c, '#b47f52', x + 4, y + k, w - 8, 1)
      r(c, OUT, x - 1, y + h - 5, w + 2, 5); r(c, '#87583a', x, y + h - 5, w, 4)
      box(c, '#fbfbf8', x + 10, y + 12, 9, 11); r(c, '#c9b98a', x + 12, y + 15, 5, 1); r(c, '#c9b98a', x + 12, y + 18, 4, 1)
      box(c, '#c9ced8', x + 34, y + 20, 14, 9); r(c, '#9aa3b5', x + 35, y + 27, 12, 1)
      box(c, '#fbfbf8', x + 60, y + 14, 4, 4); r(c, '#6e4529', x + 61, y + 15, 2, 2)
      box(c, '#FBC222', x + 22, y + 38, 4, 4)
    },
  },
  'cadeira-reuniao': { nome: 'Cadeira solta', tema: 'Escritório', w: 1, h: 1, passa: true, draw: (c, x, y) => { box(c, '#4a4048', x + 4, y + 5, 8, 8); r(c, '#605560', x + 4, y + 5, 8, 2) } },
  'sofa': {
    nome: 'Sofá', tema: 'Escritório', w: 4, h: 1, draw: (c, x, y) => {
      const w = 4 * T
      box(c, '#b4513d', x, y, w, 15); r(c, '#c9604a', x + 3, y + 1, w - 6, 5)
      for (let k = 0; k < 3; k++) { r(c, '#e08a6e', x + 4 + k * 19, y + 7, 18, 6); r(c, '#ec9f84', x + 4 + k * 19, y + 7, 18, 1) }
      r(c, '#9c4433', x, y + 13, w, 2); box(c, '#FBC222', x + 6, y + 3, 6, 5); box(c, '#f1e6d2', x + w - 12, y + 3, 6, 5)
    },
  },
  'balcao': {
    nome: 'Balcão da copa', tema: 'Escritório', w: 3, h: 1, up: 1, draw: (c, x, y) => {
      const w = 3 * T
      box(c, '#a8774c', x, y + 3, w, 13)
      r(c, '#ece5d8', x - 1, y, w + 2, 5); r(c, OUT, x - 1, y - 1, w + 2, 1); r(c, '#d9cbb3', x - 1, y + 4, w + 2, 1)
      for (let k = 1; k < 3; k++) r(c, WAIN_D, x + k * T, y + 5, 1, 11)
      box(c, '#2d2d33', x + 4, y - 7, 8, 9); r(c, '#e05a47', x + 9, y - 5, 1, 1); r(c, '#555', x + 6, y - 1, 4, 2)
      box(c, '#fbfbf8', x + T + 3, y - 2, 3, 3); box(c, '#fbfbf8', x + T + 8, y - 2, 3, 3)
      box(c, '#f1e6d2', x + 2 * T + 2, y - 1, 11, 3); r(c, '#e0b04a', x + 2 * T + 3, y - 3, 3, 2); r(c, '#d9694a', x + 2 * T + 7, y - 3, 3, 2)
    },
  },
  'estante': {
    nome: 'Estante de livros', tema: 'Escritório', w: 3, h: 1, up: 2, draw: (c, x, y) => {
      const w = 3 * T, y0 = y - 13
      box(c, '#8a5a36', x, y0, w, 29); r(c, '#a8774c', x, y0, w, 2)
      for (let s = 0; s < 3; s++) {
        const sy = y0 + 3 + s * 8
        r(c, '#5e3f2a', x + 2, sy, w - 4, 6)
        let bx = x + 3
        for (let k = 0; bx < x + w - 5; k++) {
          const bw = 2 + ((k + s) % 3 === 0 ? 1 : 0), bh = 5 - ((k * 3 + s) % 2)
          if ((k + s * 2) % 7 === 5) { bx += 3; continue }
          r(c, BOOKS[(k * 3 + s * 2) % BOOKS.length], bx, sy + 6 - bh, bw, bh); bx += bw + 1
        }
      }
      box(c, '#c0643b', x + 5, y0 - 4, 4, 3); r(c, '#3f9a62', x + 4, y0 - 8, 6, 4)
      box(c, '#FBC222', x + w - 10, y0 - 5, 4, 4)
    },
  },
  'bebedouro': { nome: 'Bebedouro', tema: 'Escritório', w: 1, h: 1, up: 1, draw: (c, x, y) => { box(c, '#e6e8ee', x + 4, y - 4, 8, 19); r(c, '#c8ccd3', x + 4, y + 8, 8, 1); r(c, '#3a6fd8', x + 6, y + 1, 2, 2); r(c, '#e05a47', x + 9, y + 1, 1, 2); box(c, '#8ecbf5', x + 5, y - 13, 6, 8); r(c, '#bfe3f2', x + 6, y - 12, 2, 5) } },
  // só no corredor (tema fora de TEMAS: não aparece no editor da sala)
  'elevador': {
    nome: 'Elevador', tema: 'Andar', w: 2, h: 1, up: 2, draw: (c, x, y) => {
      box(c, '#8b929e', x + 1, y - 30, 30, 45); r(c, '#a3a9b4', x + 1, y - 30, 30, 2)
      box(c, '#2d2d33', x + 10, y - 27, 12, 5); r(c, '#FFC600', x + 15, y - 26, 2, 1); r(c, '#FFC600', x + 14, y - 25, 4, 1); r(c, '#FFC600', x + 13, y - 24, 6, 1)
      r(c, OUT, x + 4, y - 20, 24, 34)
      r(c, '#c8ccd3', x + 5, y - 19, 10, 33); r(c, '#c8ccd3', x + 17, y - 19, 10, 33)
      r(c, '#e6e8ee', x + 6, y - 18, 2, 31); r(c, '#e6e8ee', x + 18, y - 18, 2, 31)
      r(c, '#9aa1ad', x + 15, y - 19, 2, 33)
    },
  },
  'arquivo': { nome: 'Arquivo', tema: 'Escritório', w: 1, h: 1, up: 1, draw: (c, x, y) => { box(c, '#9aa1ad', x + 2, y - 6, 12, 21); for (let k = 0; k < 3; k++) { r(c, '#7d8490', x + 2, y - 6 + k * 7 + 6, 12, 1); r(c, OUT, x + 6, y - 3 + k * 7, 4, 1) } } },
  'impressora': { nome: 'Impressora', tema: 'Escritório', w: 1, h: 1, up: 1, draw: (c, x, y) => { box(c, '#8a5a36', x + 1, y + 3, 14, 12); box(c, '#e6e8ee', x + 2, y - 5, 12, 8); r(c, '#2d2d33', x + 4, y - 1, 8, 1); r(c, '#fbfbf8', x + 5, y - 8, 6, 3); r(c, '#3fa66b', x + 12, y - 4, 1, 1) } },
  'rack-servidor': { nome: 'Rack de servidor', tema: 'Escritório', w: 1, h: 1, up: 2, draw: (c, x, y, t) => {
    box(c, '#22252d', x + 1, y - 18, 14, 33); r(c, '#14161b', x + 3, y - 16, 10, 29)
    for (let k = 0; k < 6; k++) { r(c, '#3a3f4a', x + 3, y - 15 + k * 5, 10, 3); r(c, (k + Math.floor(t / 400)) % 3 ? '#3fe08a' : '#2a6b47', x + 11, y - 14 + k * 5, 1, 1) }
    if (blink(t, 900)) r(c, '#FFC600', x + 4, y - 14, 1, 1)
  } },
  'tapete-reuniao': { nome: 'Tapete grande', tema: 'Escritório', w: 8, h: 7, camada: 'chao', draw: (c, x, y) => { rug(c, x + 10, y - 2, 8 * T - 4, 7 * T - 8, '#7f8655', '#9aa06a', '#c9b98a') } },
  'tapete-chefe': { nome: 'Tapete vinho', tema: 'Escritório', w: 5, h: 4, camada: 'chao', draw: (c, x, y) => { rug(c, x + 6, y + 10, 4 * T + 4, 3 * T + 2, '#5a1f2c', '#7a2e3a', '#FBC222') } },
  'janela': {
    nome: 'Janela', tema: 'Escritório', w: 2, h: 1, camada: 'parede', draw: (c, x, _y, t) => {
      const x0 = x + 2, y0 = 6, w = 2 * T - 4, h = 17
      box(c, '#f7f1e6', x0, y0, w, h); drawSky(c, x0 + 2, y0 + 2, w - 4, h - 4, t, x)
      r(c, '#f7f1e6', x0 + w / 2 - 1, y0, 2, h); r(c, '#f7f1e6', x0, y0 + 8, w, 1)
      r(c, OUT, x0 - 2, y0 + h + 1, w + 4, 3); r(c, '#efe3cf', x0 - 1, y0 + h + 1, w + 2, 2); drawParapeito(c, x, y0 + h + 1, t)
    },
  },
  'quadro-branco': {
    nome: 'Quadro branco', tema: 'Escritório', w: 3, h: 1, camada: 'parede', draw: (c, x) => {
      const y0 = 7, w = 3 * T, h = 21
      box(c, '#c8ccd3', x, y0, w, h); r(c, '#fbfbf8', x + 1, y0 + 1, w - 2, h - 2)
      r(c, '#e05a47', x + 4, y0 + 4, 12, 1); r(c, '#5b6e8f', x + 20, y0 + 4, 10, 1); r(c, '#7a8b3a', x + 20, y0 + 7, 6, 1)
      box(c, '#FBC222', x + w - 13, y0 + 2, 5, 5); box(c, '#f59ab5', x + w - 7, y0 + 3, 4, 4)
      r(c, OUT, x + 4, y0 + h + 1, w - 8, 2); r(c, '#9aa1ad', x + 5, y0 + h + 1, w - 10, 1)
    },
  },
  // sala de vendas: os números de verdade são desenhados por cima no jogo (Game.tsx)
  'painel-quartos': { nome: 'Painel de quartos', tema: 'Escritório', w: 5, h: 1, up: 2, draw: (c, x, y) => {
    lousa(c, x, y, 5)
    for (let k = 0; k < 3; k++) { r(c, ['#2440FF', '#FF7A1A', '#2E9E6A'][k], x + 7, y - 19 + k * 7, 3, 3); r(c, '#c8ccd3', x + 12, y - 18 + k * 7, 14, 1); for (let j = 0; j < 5; j++) r(c, '#efe3cf', x + 31 + j * 9, y - 20 + k * 7, 7, 5) }
  } },
  'painel-placar': { nome: 'Painel do placar', tema: 'Escritório', w: 4, h: 1, up: 2, draw: (c, x, y) => {
    lousa(c, x, y, 4)
    for (let k = 0; k < 3; k++) { disc(c, x + 9, y - 16 + k * 7, 2, ['#E8B400', '#9AA3B5', '#C98A4B'][k]); r(c, '#c8ccd3', x + 14, y - 17 + k * 7, 22, 1); r(c, '#efe3cf', x + 44, y - 19 + k * 7, 12, 5) }
  } },
  'quadro-paisagem': { nome: 'Quadro paisagem', tema: 'Escritório', w: 2, h: 1, camada: 'parede', draw: (c, x) => { frame(c, x + 5, 9, 22, 13); r(c, '#f3c98b', x + 6, 10, 20, 6); disc(c, x + 20, 13, 2, '#fbe3a0'); r(c, '#8a9a5b', x + 6, 16, 20, 5); r(c, '#7a8b3a', x + 6, 18, 9, 3) } },
  'cartaz': { nome: 'Cartaz amarelo', tema: 'Escritório', w: 1, h: 1, camada: 'parede', draw: (c, x) => { frame(c, x + 3, 8, 11, 15); r(c, '#FBC222', x + 4, 9, 9, 13); disc(c, x + 8, 14, 2, '#fbfbf8'); r(c, '#3b302c', x + 5, 19, 7, 1) } },
  'foto-piscina': { nome: 'Foto da piscina', tema: 'Escritório', w: 2, h: 1, camada: 'parede', draw: (c, x) => { frame(c, x + 6, 10, 19, 12); r(c, '#7cc4d8', x + 7, 15, 17, 6); r(c, '#e3f4fb', x + 9, 17, 4, 1); r(c, '#8a9a5b', x + 7, 11, 17, 4) } },
  'relogio': { nome: 'Relógio', tema: 'Escritório', w: 1, h: 1, camada: 'parede', draw: (c, x) => relogio(c, x + 8, 13) },
  'calendario': { nome: 'Calendário', tema: 'Escritório', w: 1, h: 1, camada: 'parede', draw: (c, x) => { box(c, '#fbfbf8', x + 4, 10, 8, 10); r(c, '#d9694a', x + 4, 10, 8, 3); for (let k = 0; k < 6; k++) r(c, '#c9b98a', x + 5 + (k % 3) * 2, 14 + Math.floor(k / 3) * 3, 1, 1) } },
  'tv': { nome: 'TV de reunião', tema: 'Escritório', w: 2, h: 1, camada: 'parede', draw: (c, x) => { box(c, '#2b2a33', x + 1, 7, 30, 17); r(c, '#3a3944', x + 2, 8, 28, 15); for (const [k, h, col] of [[0, 5, '#7a8b3a'], [1, 9, '#e0b04a'], [2, 7, '#7a8b3a'], [3, 11, '#FBC222']] as const) r(c, col, x + 7 + k * 5, 21 - h, 3, h); r(c, OUT, x + 14, 25, 4, 2) } },
  'arte': { nome: 'Quadro colorido', tema: 'Escritório', w: 2, h: 1, camada: 'parede', draw: (c, x) => { frame(c, x + 5, 8, 18, 15); disc(c, x + 11, 14, 4, '#d9694a'); r(c, '#f4a259', x + 14, 15, 7, 6); r(c, '#5b6e8f', x + 7, 19, 6, 2) } },
  // ---- por tipo de setor (modelos de sala) ----
  'quadro-kanban': { nome: 'Quadro kanban', tema: 'Escritório', w: 3, h: 1, camada: 'parede', draw: (c, x) => {
    const w = 3 * T, y0 = 6
    box(c, '#26324F', x + 1, y0, w - 2, 20); r(c, '#f3efe6', x + 2, y0 + 1, w - 4, 18)
    for (let k = 0; k < 3; k++) {
      const cx = x + 3 + k * 15
      r(c, ['#e05a47', '#FBC222', '#2E9E6A'][k], cx, y0 + 2, 13, 2)
      if (k) r(c, '#d6d0c2', cx - 1, y0 + 2, 1, 16)
      for (let j = 0; j < [3, 2, 4][k]; j++) r(c, ['#fff2a8', '#ffd1dc', '#c9ecff', '#d7f5c8'][(j + k) % 4], cx + 1 + (j % 2) * 6, y0 + 6 + Math.floor(j / 2) * 6, 5, 4)
    }
    r(c, OUT, x + 4, y0 + 21, w - 8, 2)
  } },
  'painel-tela': { nome: 'Telão de atendimento', tema: 'Escritório', w: 3, h: 1, camada: 'parede', draw: (c, x, _y, t) => {
    const w = 3 * T
    box(c, '#1b1d24', x + 1, 6, w - 2, 19); r(c, '#0d1b2a', x + 3, 8, w - 6, 15)
    r(c, '#3fe08a', x + 5, 10, 9, 2); r(c, '#c8ccd3', x + 5, 14, 12, 1); r(c, '#c8ccd3', x + 5, 16, 9, 1)
    if (blink(t, 700)) r(c, '#e05a47', x + 5, 19, 2, 2)
    for (let k = 0; k < 6; k++) { const h = 3 + ((k * 5 + Math.floor(t / 1500)) % 8); r(c, k % 2 ? '#FBC222' : '#5b8cff', x + 21 + k * 4, 22 - h, 3, h) }
    r(c, OUT, x + 22, 25, 4, 2)
  } },
  'mural-ocupacao': { nome: 'Mural dos quartos', tema: 'Escritório', w: 2, h: 1, camada: 'parede', draw: (c, x) => {
    box(c, '#c8ccd3', x + 2, 7, 28, 18); r(c, '#fbfbf8', x + 3, 8, 26, 16)
    for (let k = 0; k < 15; k++) r(c, ['#2E9E6A', '#e05a47', '#FBC222', '#e05a47', '#2E9E6A', '#2E9E6A', '#c8ccd3'][(k * 5) % 7], x + 5 + (k % 5) * 5, 10 + Math.floor(k / 5) * 5, 4, 4)
  } },
  'planta-obra': { nome: 'Planta da obra', tema: 'Escritório', w: 2, h: 1, camada: 'parede', draw: (c, x) => {
    box(c, '#1f4e8c', x + 2, 7, 28, 18); r(c, '#2a62a8', x + 3, 8, 26, 16)
    const L = '#dbe9ff'
    r(c, L, x + 5, 10, 22, 1); r(c, L, x + 5, 21, 22, 1); r(c, L, x + 5, 10, 1, 12); r(c, L, x + 26, 10, 1, 12)
    r(c, L, x + 15, 10, 1, 6); r(c, L, x + 15, 19, 1, 3); r(c, L, x + 5, 16, 6, 1); r(c, L, x + 19, 15, 8, 1)
    r(c, '#e05a47', x + 3, 7, 2, 2); r(c, '#e05a47', x + 27, 7, 2, 2)
  } },
  'mesa-planta': { nome: 'Prancheta de projeto', tema: 'Escritório', w: 2, h: 1, up: 1, draw: (c, x, y) => {
    for (const lx of [x + 4, x + 26]) r(c, OUT, lx, y + 2, 2, 13)
    box(c, '#cfd6e0', x + 1, y - 6, 30, 9); r(c, '#2a62a8', x + 3, y - 5, 21, 7)
    r(c, '#dbe9ff', x + 5, y - 3, 12, 1); r(c, '#dbe9ff', x + 5, y - 1, 8, 1); r(c, '#dbe9ff', x + 18, y - 4, 1, 5)
    r(c, '#FBC222', x + 25, y - 3, 5, 1); r(c, SHADOW, x + 2, y + 15, 28, 1)
  } },
  'bancada-ferramentas': { nome: 'Bancada de ferramentas', tema: 'Escritório', w: 2, h: 1, up: 2, draw: (c, x, y) => {
    box(c, '#c9a46a', x + 1, y - 22, 30, 16)
    for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) r(c, '#a8844f', x + 4 + i * 4, y - 19 + j * 5, 1, 1)
    r(c, '#8b929e', x + 5, y - 19, 2, 10); r(c, '#8b929e', x + 4, y - 20, 4, 2)
    r(c, '#6b4a2e', x + 12, y - 17, 2, 9); r(c, '#45454e', x + 10, y - 19, 6, 3)
    r(c, '#c8ccd3', x + 19, y - 18, 8, 5); r(c, '#e05a47', x + 25, y - 19, 4, 3)
    box(c, '#8a5a36', x + 1, y - 5, 30, 5); r(c, '#a8774c', x + 1, y - 5, 30, 1)
    r(c, OUT, x + 3, y, 3, 14); r(c, OUT, x + 26, y, 3, 14)
    box(c, '#e05a47', x + 10, y + 6, 12, 7); r(c, '#b5452f', x + 14, y + 4, 4, 2)
    r(c, SHADOW, x + 2, y + 15, 28, 1)
  } },
  'carrinho-rouparia': { nome: 'Carrinho de rouparia', tema: 'Escritório', w: 1, h: 1, up: 1, draw: (c, x, y) => {
    box(c, '#9aa1ad', x + 1, y - 7, 14, 18)
    for (let k = 0; k < 3; k++) { r(c, ['#fbfbf8', '#bfe3f2', '#fbfbf8'][k], x + 2, y - 6 + k * 6, 12, 4); r(c, '#d6dbe3', x + 2, y - 3 + k * 6, 12, 1) }
    r(c, OUT, x + 2, y + 12, 3, 3); r(c, OUT, x + 11, y + 12, 3, 3)
  } },
  'cone-obra': { nome: 'Cone e capacete', tema: 'Escritório', w: 1, h: 1, draw: (c, x, y) => {
    r(c, OUT, x + 1, y + 12, 14, 3); r(c, '#F76B15', x + 2, y + 12, 12, 2)
    r(c, OUT, x + 5, y - 2, 6, 14); r(c, '#F76B15', x + 6, y - 1, 4, 13); r(c, '#fbfbf8', x + 6, y + 3, 4, 2); r(c, '#fbfbf8', x + 6, y + 8, 4, 2)
    box(c, '#FBC222', x + 9, y + 7, 6, 4); r(c, '#e0a810', x + 8, y + 10, 8, 1)
  } },
  // ---- cozinha (A&B) ----
  'fogao-industrial': { nome: 'Fogão industrial', tema: 'Escritório', w: 2, h: 1, up: 2, draw: (c, x, y, t) => {
    box(c, '#c9ced8', x + 1, y - 22, 30, 10); r(c, '#9aa1ad', x + 1, y - 13, 30, 1)
    box(c, '#b8bec9', x + 1, y - 6, 30, 21); r(c, '#2d2d33', x + 2, y - 6, 28, 4)
    for (const bx of [x + 5, x + 13, x + 21]) { r(c, '#45454e', bx, y - 5, 6, 2); if (blink(t, 220)) r(c, '#f39c35', bx + 2, y - 6, 2, 1) }
    box(c, '#8b929e', x + 4, y + 2, 24, 9); r(c, '#2d2d33', x + 7, y + 5, 18, 3); r(c, '#c8ccd3', x + 12, y + 1, 8, 1)
    box(c, '#45454e', x + 7, y - 11, 8, 5); r(c, '#6b6b70', x + 8, y - 10, 6, 1)
    for (let k = 0; k < 2; k++) { const p = ((t / 1300) + k / 2) % 1; r(c, `rgba(255,255,255,${0.8 - p * 0.8})`, x + 10 + Math.round(Math.sin(p * 6)), y - 13 - p * 8, 2, 1) }
    r(c, SHADOW, x + 2, y + 15, 28, 1)
  } },
  'bancada-inox': { nome: 'Bancada de inox', tema: 'Escritório', w: 2, h: 1, up: 1, draw: (c, x, y) => {
    box(c, '#d6dbe3', x + 1, y - 5, 30, 6); r(c, '#eef1f5', x + 2, y - 4, 28, 1)
    box(c, '#fbfbf8', x + 4, y - 9, 9, 4); r(c, '#3fa66b', x + 6, y - 8, 2, 2); r(c, '#e05a47', x + 9, y - 8, 2, 2)
    box(c, '#a8774c', x + 18, y - 8, 9, 3)
    r(c, '#9aa1ad', x + 1, y + 1, 30, 1); r(c, OUT, x + 3, y + 2, 2, 12); r(c, OUT, x + 27, y + 2, 2, 12)
    r(c, '#b8bec9', x + 5, y + 9, 22, 2); r(c, SHADOW, x + 2, y + 15, 28, 1)
  } },
  'lousa-cardapio': { nome: 'Lousa do cardápio', tema: 'Escritório', w: 2, h: 1, camada: 'parede', draw: (c, x) => {
    box(c, '#8a5a36', x + 3, 7, 26, 17); r(c, '#2b3a33', x + 5, 9, 22, 13)
    r(c, '#fbfbf8', x + 8, 11, 9, 1); r(c, '#d6dbe3', x + 8, 14, 13, 1); r(c, '#d6dbe3', x + 8, 17, 11, 1); r(c, '#FBC222', x + 22, 14, 2, 1); r(c, '#FBC222', x + 22, 17, 2, 1)
  } },

  // ---- Resort ----
  'guarda-sol': {
    nome: 'Guarda-sol', tema: 'Resort', w: 1, h: 1, up: 2, draw: (c, x, y) => {
      const cx = x + 8
      r(c, OUT, cx - 4, y + 11, 9, 4); r(c, '#9aa0a6', cx - 3, y + 12, 7, 2); r(c, OUT, cx - 1, y - 16, 2, 28)
      for (let k = 0; k < 8; k++) { const hw = 3 + k * 2; r(c, OUT, cx - hw - 1, y - 26 + k, 2 * hw + 2, 1) }
      for (let k = 0; k < 7; k++) { const hw = 3 + k * 2; for (let px = cx - hw; px < cx + hw; px++) r(c, Math.floor((px - cx + 40) / 4) % 2 ? '#e05a47' : '#fbfbf8', px, y - 25 + k, 1, 1) }
      r(c, OUT, cx - 17, y - 18, 34, 1)
    },
  },
  'espreguicadeira': { nome: 'Espreguiçadeira', tema: 'Resort', w: 2, h: 1, draw: (c, x, y) => { box(c, '#f7f1e6', x + 2, y + 5, 28, 6); for (let k = 0; k < 6; k++) r(c, k % 2 ? '#3a6fd8' : '#8ecbf5', x + 10 + k * 3, y + 6, 3, 4); box(c, '#f7f1e6', x + 2, y - 3, 8, 9); r(c, '#8ecbf5', x + 3, y - 2, 6, 6); r(c, OUT, x + 3, y + 12, 2, 3); r(c, OUT, x + 27, y + 12, 2, 3) } },
  'coqueiro': {
    nome: 'Coqueiro', tema: 'Resort', w: 1, h: 1, up: 2, draw: (c, x, y, t) => {
      for (let k = 0; k < 9; k++) { const dx = Math.round(Math.sin(k / 3) * 2); r(c, OUT, x + 5 + dx, y + 12 - k * 3, 5, 4); r(c, k % 2 ? '#a8774c' : '#8a5a36', x + 6 + dx, y + 13 - k * 3, 3, 2) }
      const sw = Math.round(Math.sin(t / 900)), cx = x + 9, cy = y - 15
      for (const [dx, dy, len] of [[-1, 0, 12], [1, 0, 12], [-1, 1, 9], [1, 1, 9], [0, -1, 5]] as const) for (let k = 0; k < len; k++) { const px = cx + dx * k + (dx ? 0 : sw), py = cy + dy * k + Math.floor(k * k / 18) + (dx ? sw * (k > 6 ? 1 : 0) : 0); r(c, OUT, px - 1, py - 1, 3, 3); r(c, k % 3 ? '#3f9a62' : '#2f7a4f', px, py, 2, 1) }
      disc(c, cx - 2, cy + 2, 2, '#6e4529'); disc(c, cx + 2, cy + 3, 2, '#5e3f2a')
    },
  },
  'piscininha': { nome: 'Piscininha', tema: 'Resort', w: 3, h: 2, draw: (c, x, y, t) => { box(c, '#fbfbf8', x + 1, y + 1, 3 * T - 2, 2 * T - 2); r(c, '#5fb9e0', x + 3, y + 3, 3 * T - 6, 2 * T - 6); for (let k = 0; k < 4; k++) r(c, '#9fd8f5', x + 4 + ((Math.floor(t / 90) + k * 11) % (3 * T - 12)), y + 6 + k * 6, 5, 1); r(c, '#c8ccd3', x + 3 * T - 8, y - 2, 2, 8); r(c, '#c8ccd3', x + 3 * T - 4, y - 2, 2, 8) } },
  'cooler': { nome: 'Caixa térmica', tema: 'Resort', w: 1, h: 1, draw: (c, x, y) => { box(c, '#3a6fd8', x + 2, y + 4, 12, 10); box(c, '#fbfbf8', x + 1, y + 1, 14, 4); r(c, OUT, x + 6, y - 1, 4, 2) } },

  // ---- Casa de Campo ----
  'fogao-lenha': {
    nome: 'Fogão a lenha', tema: 'Casa de Campo', w: 2, h: 1, up: 2, draw: (c, x, y, t) => {
      box(c, '#f1e6d2', x + 1, y - 6, 30, 21); r(c, '#2d2d33', x + 1, y - 6, 30, 4); r(c, '#45454e', x + 4, y - 5, 6, 1); r(c, '#45454e', x + 14, y - 5, 6, 1)
      box(c, '#3b302c', x + 4, y + 2, 11, 9); r(c, blink(t, 180) ? '#f39c35' : '#FBC222', x + 6, y + 6, 7, 4); r(c, '#e05a47', x + 8, y + 8, 3, 2)
      box(c, '#a8774c', x + 18, y + 2, 10, 9)
      r(c, OUT, x + 24, y - 24, 5, 18); r(c, '#45454e', x + 25, y - 24, 3, 18)
      for (let k = 0; k < 3; k++) { const p = ((t / 1500) + k / 3) % 1; r(c, `rgba(220,220,220,${0.8 - p * 0.8})`, x + 25 + Math.round(Math.sin(p * 6) * 2), y - 26 - p * 10, 2, 2) }
    },
  },
  'rede': {
    nome: 'Rede de descanso', tema: 'Casa de Campo', w: 3, h: 1, up: 1, draw: (c, x, y, t) => {
      r(c, OUT, x + 1, y - 10, 4, 25); r(c, '#8a5a36', x + 2, y - 9, 2, 23); r(c, OUT, x + 3 * T - 5, y - 10, 4, 25); r(c, '#8a5a36', x + 3 * T - 4, y - 9, 2, 23)
      const n = 3 * T - 12, sw = Math.sin(t / 700)
      for (let i = 0; i < n; i++) { const sag = Math.round(Math.sin(i / n * Math.PI) * (6 + sw)); r(c, OUT, x + 6 + i, y - 8 + sag, 1, 6); r(c, ['#e05a47', '#FBC222', '#3fa66b', '#3a6fd8'][Math.floor(i / 5) % 4], x + 6 + i, y - 7 + sag, 1, 4) }
    },
  },
  'banco-madeira': { nome: 'Banco de madeira', tema: 'Casa de Campo', w: 2, h: 1, draw: (c, x, y) => { box(c, '#8a5a36', x + 2, y - 4, 28, 4); box(c, '#a8774c', x + 2, y + 3, 28, 5); r(c, '#bd8c5f', x + 2, y + 3, 28, 1); r(c, OUT, x + 4, y + 9, 2, 6); r(c, OUT, x + 26, y + 9, 2, 6); r(c, OUT, x + 4, y, 2, 3); r(c, OUT, x + 26, y, 2, 3) } },
  'lampiao': { nome: 'Lampião', tema: 'Casa de Campo', w: 1, h: 1, up: 2, draw: (c, x, y, t) => { r(c, OUT, x + 7, y - 12, 2, 26); r(c, OUT, x + 4, y + 12, 8, 3); box(c, '#3b302c', x + 4, y - 21, 8, 10); r(c, blink(t, 260) ? '#FBC222' : '#ffd965', x + 5, y - 19, 6, 6); r(c, OUT, x + 6, y - 24, 4, 2) } },
  'cesto-lenha': { nome: 'Cesto de lenha', tema: 'Casa de Campo', w: 1, h: 1, draw: (c, x, y) => { for (const [a, b] of [[4, 2], [8, 1], [6, -1]]) { disc(c, x + a, y + b + 4, 2, OUT); disc(c, x + a, y + b + 4, 1, '#c49a6c') } box(c, '#c49a6c', x + 2, y + 6, 12, 8); for (let k = 0; k < 3; k++) r(c, '#a8774c', x + 2, y + 8 + k * 2, 12, 1) } },

  // ---- Natal ----
  'arvore-natal': {
    nome: 'Árvore de Natal', tema: 'Natal', w: 2, h: 1, up: 2, draw: (c, x, y, t) => {
      const cx = x + 16
      r(c, OUT, cx - 3, y + 6, 6, 8); r(c, '#6e4529', cx - 2, y + 6, 4, 7); box(c, '#e05a47', cx - 5, y + 11, 10, 4)
      for (const [ty0, a, b] of [[y - 28, 1, 7], [y - 19, 3, 10], [y - 9, 5, 13]] as const) for (let k = 0; k <= 10; k++) { const hw = Math.round(a + (b - a) * k / 10); r(c, OUT, cx - hw - 1, ty0 + k, 2 * hw + 2, 1); r(c, k > 8 ? '#2f7a4f' : '#3f9a62', cx - hw, ty0 + k, 2 * hw, 1) }
      ;[[cx - 3, y - 20], [cx + 4, y - 14], [cx - 6, y - 9], [cx + 2, y - 4], [cx - 9, y - 1], [cx + 8, y - 1], [cx, y - 23]].forEach(([a, b], k) => r(c, ['#FBC222', '#e05a47', '#5ff2ff', '#f9b3cc'][(Math.floor(t / 400) + k) % 4], a, b, 2, 2))
      r(c, '#FBC222', cx - 1, y - 33, 2, 6); r(c, '#FBC222', cx - 3, y - 31, 6, 2)
    },
  },
  'presentes': { nome: 'Presentes', tema: 'Natal', w: 1, h: 1, draw: (c, x, y) => { box(c, '#e05a47', x + 1, y + 5, 8, 9); r(c, '#FBC222', x + 4, y + 5, 2, 9); box(c, '#3fa66b', x + 9, y + 8, 6, 6); r(c, '#e05a47', x + 11, y + 8, 2, 6); box(c, '#3a6fd8', x + 4, y, 6, 5); r(c, '#fbfbf8', x + 6, y, 2, 5) } },
  'boneco-neve': { nome: 'Boneco de neve', tema: 'Natal', w: 1, h: 1, up: 1, draw: (c, x, y) => { disc(c, x + 8, y + 8, 7, OUT); disc(c, x + 8, y + 8, 6, '#fbfbf8'); disc(c, x + 8, y - 3, 5, OUT); disc(c, x + 8, y - 3, 4, '#fbfbf8'); r(c, '#e05a47', x + 3, y + 1, 10, 2); r(c, OUT, x + 6, y - 5, 1, 1); r(c, OUT, x + 9, y - 5, 1, 1); r(c, '#f39c35', x + 8, y - 3, 3, 1); r(c, OUT, x + 4, y - 9, 8, 2); r(c, OUT, x + 5, y - 14, 6, 5) } },
  'guirlanda': { nome: 'Guirlanda', tema: 'Natal', w: 1, h: 1, camada: 'parede', draw: (c, x) => { disc(c, x + 8, 15, 7, OUT); disc(c, x + 8, 15, 6, '#3f9a62'); disc(c, x + 8, 15, 3, OUT); disc(c, x + 8, 15, 2, PAPER); r(c, '#e05a47', x + 5, 20, 6, 3); r(c, '#e05a47', x + 3, 19, 3, 2); r(c, '#e05a47', x + 10, 19, 3, 2) } },

  // ---- Gamer ----
  'fliperama': { nome: 'Fliperama', tema: 'Gamer', w: 1, h: 1, up: 2, draw: (c, x, y, t) => { box(c, '#2d2d33', x + 2, y - 14, 12, 29); r(c, '#e8508a', x + 2, y - 14, 12, 3); r(c, ['#5ff2ff', '#FBC222', '#8e5bd6', '#3fa66b'][Math.floor(t / 300) % 4], x + 4, y - 9, 8, 7); r(c, '#fbfbf8', x + 5 + (Math.floor(t / 150) % 6), y - 6, 1, 1); r(c, '#45454e', x + 2, y, 12, 3); r(c, '#e05a47', x + 5, y - 1, 2, 2); r(c, '#3a6fd8', x + 9, y, 2, 1) } },
  'pufe': { nome: 'Pufe', tema: 'Gamer', w: 1, h: 1, draw: (c, x, y) => { disc(c, x + 8, y + 9, 7, OUT); disc(c, x + 8, y + 9, 6, '#8e5bd6'); disc(c, x + 6, y + 7, 2, '#a97be6') } },
  'neon': { nome: 'Letreiro neon', tema: 'Gamer', w: 2, h: 1, camada: 'parede', draw: (c, x, _y, t) => { box(c, '#17171c', x + 3, 8, 26, 14); const on = !(Math.floor(t / 120) % 23 === 0), col = on ? '#5ff2ff' : '#2a6a70'; for (const ox of [7, 18]) { r(c, col, ox + x, 11, 6, 1); r(c, col, ox + x, 11, 1, 8); r(c, col, ox + x, 18, 6, 1); r(c, col, ox + x + 5, 15, 1, 4); r(c, col, ox + x + 3, 15, 3, 1) } r(c, on ? '#e8508a' : '#5a2a3e', x + 3, 21, 26, 1) } },
  'tapete-gamer': { nome: 'Tapete gamer', tema: 'Gamer', w: 3, h: 2, camada: 'chao', draw: (c, x, y) => { rug(c, x + 2, y + 2, 3 * T - 4, 2 * T - 4, '#17171c', '#26262e', '#5ff2ff'); r(c, '#e8508a', x + 8, y + 8, 3 * T - 16, 1) } },

  // ---- Café ----
  'espresso': { nome: 'Máquina de espresso', tema: 'Café', w: 1, h: 1, up: 2, draw: (c, x, y, t) => { box(c, '#a8774c', x + 1, y + 2, 14, 13); r(c, '#ece5d8', x, y, 16, 3); box(c, '#c9ced8', x + 3, y - 10, 10, 10); r(c, '#2d2d33', x + 5, y - 3, 6, 2); box(c, '#fbfbf8', x + 6, y - 1, 3, 2); for (let k = 0; k < 3; k++) { const p = ((t / 1400) + k / 3) % 1; r(c, `rgba(255,255,255,${0.9 - p})`, x + 7 + Math.round(Math.sin(p * 7 + k)), y - 3 - p * 9, 1, 1) } } },
  'bistro': { nome: 'Mesinha bistrô', tema: 'Café', w: 2, h: 1, up: 1, draw: (c, x, y) => { box(c, '#3b302c', x + 1, y - 2, 6, 7); r(c, '#3b302c', x + 2, y + 5, 1, 9); r(c, '#3b302c', x + 5, y + 5, 1, 9); box(c, '#3b302c', x + 25, y - 2, 6, 7); r(c, '#3b302c', x + 26, y + 5, 1, 9); r(c, '#3b302c', x + 29, y + 5, 1, 9); r(c, OUT, x + 15, y + 5, 2, 9); r(c, OUT, x + 11, y + 13, 10, 2); disc(c, x + 16, y + 3, 7, OUT); disc(c, x + 16, y + 3, 6, '#fbfbf8'); box(c, '#fbfbf8', x + 13, y - 1, 3, 3); r(c, '#6e4529', x + 14, y - 1, 1, 1) } },
  'vitrine-doces': { nome: 'Vitrine de doces', tema: 'Café', w: 2, h: 1, up: 1, draw: (c, x, y) => { box(c, '#8a5a36', x + 1, y + 4, 30, 11); box(c, '#d8eef6', x + 1, y - 7, 30, 11); r(c, '#fbfbf8', x + 3, y - 6, 2, 9); disc(c, x + 10, y, 3, '#f9b3cc'); r(c, '#e05a47', x + 10, y - 4, 1, 1); r(c, '#6e4529', x + 16, y - 2, 6, 4); r(c, '#f1e6d2', x + 16, y - 3, 6, 1); disc(c, x + 26, y + 1, 2, '#FBC222') } },
  'menu-giz': { nome: 'Lousa de cardápio', tema: 'Café', w: 2, h: 1, camada: 'parede', draw: (c, x) => { box(c, '#8a5a36', x + 3, 7, 26, 17); r(c, '#2f3a33', x + 4, 8, 24, 15); for (let k = 0; k < 4; k++) { r(c, '#e9ebf0', x + 7, 11 + k * 3, 10 - (k % 2) * 3, 1); r(c, '#FBC222', x + 22, 11 + k * 3, 3, 1) } } },

  // ---- Jardim ----
  'canteiro': { nome: 'Canteiro de flores', tema: 'Jardim', w: 2, h: 1, up: 1, draw: (c, x, y, t) => { box(c, '#8a5a36', x + 1, y + 5, 30, 10); r(c, '#6e4529', x + 2, y + 6, 28, 3); for (let k = 0; k < 6; k++) { const fx = x + 4 + k * 5, sw = Math.round(Math.sin(t / 700 + k)); r(c, '#3f9a62', fx + 1, y - 1, 1, 7); r(c, ['#f28cb1', '#FBC222', '#fbfbf8', '#e05a47'][k % 4], fx + sw, y - 3, 3, 3); r(c, '#f39c35', fx + 1 + sw, y - 2, 1, 1) } } },
  'fonte': {
    nome: 'Fonte', tema: 'Jardim', w: 2, h: 2, up: 1, draw: (c, x, y, t) => {
      box(c, '#c8ccd3', x + 2, y + 4, 28, 26); r(c, '#7cc4d8', x + 4, y + 6, 24, 22)
      for (let k = 0; k < 3; k++) r(c, '#bfe8f5', x + 5 + ((Math.floor(t / 110) + k * 7) % 18), y + 10 + k * 6, 4, 1)
      box(c, '#b5bac2', x + 14, y - 6, 4, 18); box(c, '#c8ccd3', x + 10, y - 9, 12, 3)
      for (let k = 0; k < 4; k++) { const p = ((t / 900) + k / 4) % 1; r(c, '#9fd8f5', x + 10 + (k % 2) * 11, y - 8 + p * 14, 1, 2) }
    },
  },
  'banco-praca': { nome: 'Banco de praça', tema: 'Jardim', w: 2, h: 1, draw: (c, x, y) => { for (let k = 0; k < 2; k++) box(c, '#2f7a4f', x + 2, y - 5 + k * 3, 28, 2); box(c, '#3f9a62', x + 2, y + 4, 28, 4); r(c, OUT, x + 3, y - 5, 2, 20); r(c, OUT, x + 27, y - 5, 2, 20) } },
  'cerca-viva': { nome: 'Cerca viva', tema: 'Jardim', w: 1, h: 1, up: 1, draw: (c, x, y) => { box(c, '#2f7a4f', x, y - 6, 16, 21); for (const [a, b] of [[2, -4], [9, -2], [4, 3], [11, 6], [6, 10]]) r(c, '#3f9a62', x + a, y + b, 4, 3) } },

  // ---- Cozinha ----
  'geladeira': { nome: 'Geladeira', tema: 'Cozinha', w: 1, h: 1, up: 2, draw: (c, x, y) => { box(c, '#eef0f4', x + 1, y - 18, 14, 33); r(c, '#d3d7de', x + 1, y - 7, 14, 1); r(c, '#fbfbf8', x + 2, y - 17, 3, 9); r(c, '#9aa1ad', x + 11, y - 14, 1, 5); r(c, '#9aa1ad', x + 11, y - 4, 1, 7); box(c, '#FBC222', x + 4, y - 13, 3, 3); box(c, '#f59ab5', x + 6, y - 2, 3, 3); r(c, '#c8ccd3', x + 1, y + 13, 14, 2) } },
  'fogao': { nome: 'Fogão', tema: 'Cozinha', w: 1, h: 1, up: 1, draw: (c, x, y, t) => { box(c, '#e6e8ee', x + 1, y - 2, 14, 17); r(c, '#2d2d33', x + 1, y - 2, 14, 4); for (const a of [3, 9]) r(c, '#5a5a63', x + a, y - 1, 4, 2); box(c, '#3b3a44', x + 3, y + 5, 10, 6); r(c, '#59586a', x + 4, y + 6, 8, 1); box(c, '#9aa1ad', x + 3, y - 7, 7, 5); r(c, '#c8ccd3', x + 3, y - 7, 7, 1); for (let k = 0; k < 2; k++) { const p = ((t / 1300) + k / 2) % 1; r(c, `rgba(255,255,255,${0.8 - p * 0.8})`, x + 5 + k * 3 + Math.round(Math.sin(p * 6)), y - 9 - p * 8, 1, 2) } } },
  'pia-cozinha': { nome: 'Pia da cozinha', tema: 'Cozinha', w: 2, h: 1, up: 1, draw: (c, x, y) => { const w = 2 * T; box(c, '#8a5a36', x, y + 3, w, 12); r(c, '#a8774c', x + 15, y + 5, 1, 9); r(c, '#ece5d8', x - 1, y, w + 2, 4); r(c, OUT, x - 1, y - 1, w + 2, 1); box(c, '#b9bec7', x + 6, y, 14, 3); r(c, OUT, x + 12, y - 7, 2, 7); r(c, OUT, x + 12, y - 7, 6, 2); r(c, '#c8ccd3', x + 13, y - 6, 4, 1); box(c, '#fbfbf8', x + 23, y - 3, 4, 4); box(c, '#8ecbf5', x + 2, y - 3, 3, 4) } },
  'micro-ondas': { nome: 'Micro-ondas', tema: 'Cozinha', w: 1, h: 1, up: 1, draw: (c, x, y, t) => { box(c, '#a8774c', x + 1, y + 3, 14, 12); box(c, '#e6e8ee', x + 1, y - 6, 14, 9); r(c, '#2d2d33', x + 2, y - 5, 8, 7); r(c, blink(t, 700) ? '#3a3944' : '#4a4955', x + 3, y - 4, 6, 5); r(c, '#5fd28a', x + 11, y - 4, 2, 1); r(c, '#9aa1ad', x + 11, y - 1, 2, 2) } },
  'mesa-jantar': {
    nome: 'Mesa de refeição', tema: 'Cozinha', w: 4, h: 2, draw: (c, x, y) => {
      const w = 4 * T, h = 2 * T
      box(c, '#c99566', x + 2, y, w - 4, h - 6); r(c, '#d9a87a', x + 2, y, w - 4, 2)
      r(c, '#f1e6d2', x + 8, y + 4, w - 16, h - 16); r(c, '#e0d2b8', x + 8, y + 4, w - 16, 1)
      r(c, OUT, x + 1, y + h - 6, w - 2, 4); r(c, '#8a5a36', x + 2, y + h - 6, w - 4, 3)
      for (const a of [4, w - 6]) r(c, OUT, x + a, y + h - 2, 2, 2)
      for (const [a, b] of [[14, 8], [w - 22, 8]]) { disc(c, x + a, y + b, 4, OUT); disc(c, x + a, y + b, 3, '#fbfbf8'); r(c, '#e0b04a', x + a - 1, y + b - 1, 3, 2) }
      box(c, '#d9694a', x + w / 2 - 3, y + 6, 6, 5); r(c, '#3f9a62', x + w / 2 - 2, y + 3, 4, 3)
    },
  },
  // ---- Gamer (sala de jogos) ----
  'placa-arcade': { nome: 'Placa Arcade', tema: 'Gamer', w: 4, h: 1, camada: 'parede', draw: (c, x) => {
    box(c, '#242533', x + 2, 6, 58, 18); r(c, '#5ff2ff', x + 3, 7, 56, 1)
    c.save(); c.fillStyle = '#d3faff'; c.font = 'bold 9px monospace'; c.textAlign = 'center'; c.fillText('ARCADE', x + 31, 19); c.restore()
  } },
  'placa-mesas': { nome: 'Placa Sinuca e cartas', tema: 'Gamer', w: 5, h: 1, camada: 'parede', draw: (c, x) => {
    box(c, '#26382f', x + 2, 6, 74, 18); r(c, '#d6b775', x + 3, 7, 72, 1)
    c.save(); c.fillStyle = '#fff0cb'; c.font = 'bold 7px monospace'; c.textAlign = 'center'; c.fillText('SINUCA / CARTAS', x + 39, 18); c.restore()
  } },
  'mesa-social': { nome: 'Mesa de jogos de cartas', tema: 'Gamer', w: 4, h: 2, draw: (c, x, y) => {
    box(c, '#6e4529', x + 1, y + 1, 62, 25); r(c, '#275f54', x + 4, y + 4, 56, 18)
    r(c, '#3e8070', x + 4, y + 4, 56, 1); r(c, '#492f24', x + 2, y + 25, 60, 4)
    for (const a of [8, 52]) r(c, OUT, x + a, y + 29, 3, 3)
    for (const [a, b, color] of [[12, 9, '#d95059'], [22, 12, '#f0be53'], [34, 9, '#538fbd'], [44, 12, '#67ac7a']] as const) {
      box(c, '#fff5de', x + a, y + b, 6, 8); r(c, color, x + a + 1, y + b + 1, 4, 6)
    }
  } },
  'sinuca': {
    nome: 'Mesa de sinuca', tema: 'Gamer', w: 4, h: 2, draw: (c, x, y) => {
      const w = 4 * T, h = 2 * T
      box(c, '#6e4529', x + 1, y, w - 2, h - 5); r(c, '#2f8a55', x + 4, y + 3, w - 8, h - 12); r(c, '#38a065', x + 4, y + 3, w - 8, 1)
      for (const [a, b] of [[4, 3], [w / 2 - 1, 2], [w - 6, 3], [4, h - 10], [w / 2 - 1, h - 9], [w - 6, h - 10]]) r(c, OUT, x + a, y + b, 2, 2)
      r(c, '#5a3820', x + 1, y + h - 5, w - 2, 3); r(c, OUT, x + 4, y + h - 2, 3, 2); r(c, OUT, x + w - 7, y + h - 2, 3, 2)
      for (const [a, b, col] of [[18, 9, '#fbfbf8'], [36, 8, '#e05a47'], [39, 11, '#FBC222'], [42, 8, '#3a6fd8'], [39, 5, '#2d2d33']] as const) r(c, col, x + a, y + b, 2, 2)
      r(c, '#e9d7a8', x + 8, y + 15, 22, 1); r(c, '#6e4529', x + 6, y + 15, 3, 1)
    },
  },
  'pebolim': {
    nome: 'Pebolim', tema: 'Gamer', w: 3, h: 1, up: 1, draw: (c, x, y, t) => {
      const w = 3 * T
      box(c, '#3b5aa8', x + 3, y - 6, w - 6, 15); r(c, '#3fa66b', x + 5, y - 4, w - 10, 11); r(c, '#86c76e', x + w / 2, y - 4, 1, 11)
      for (let k = 0; k < 4; k++) { const rx = x + 9 + k * 9; r(c, '#c8ccd3', rx, y - 8, 1, 19); r(c, k % 2 ? '#e05a47' : '#FBC222', rx - 1, y - 2 + ((Math.floor(t / 400) + k) % 2), 3, 3) }
      r(c, '#fbfbf8', x + 22 + Math.round(Math.sin(t / 300) * 6), y + 1, 2, 2)
      r(c, OUT, x + 6, y + 9, 2, 6); r(c, OUT, x + w - 8, y + 9, 2, 6)
    },
  },
  'console': { nome: 'Rack do videogame', tema: 'Gamer', w: 2, h: 1, up: 1, draw: (c, x, y, t) => { box(c, '#2d2d33', x + 1, y + 3, 30, 12); r(c, '#45454e', x + 15, y + 5, 1, 9); box(c, '#17171c', x + 4, y - 2, 12, 5); r(c, blink(t, 900) ? '#5ff2ff' : '#2a6a70', x + 5, y, 2, 1); box(c, '#e6e8ee', x + 20, y - 1, 8, 4); r(c, '#9aa1ad', x + 21, y, 1, 1); r(c, '#e8508a', x + 26, y, 1, 1); r(c, '#45454e', x + 4, y + 7, 9, 5); r(c, '#45454e', x + 18, y + 7, 9, 5) } },
  'tv-grande': { nome: 'TV grande', tema: 'Gamer', w: 3, h: 1, camada: 'parede', draw: (c, x, _y, t) => { box(c, '#17171c', x + 1, 6, 46, 20); const f = Math.floor(t / 500) % 3; r(c, ['#3a6fd8', '#8e5bd6', '#2f8a55'][f], x + 2, 7, 44, 18); r(c, '#6fb35a', x + 2, 19, 44, 6); r(c, '#FBC222', x + 10 + f * 8, 14, 4, 5); r(c, '#e05a47', x + 30 - f * 5, 15, 4, 4); r(c, '#fbfbf8', x + 4, 9, 8, 1); r(c, OUT, x + 22, 27, 4, 2) } },
  // ---- Cassino (canto da sala de jogos) ----
  'caca-niquel': {
    nome: 'Caça-níquel', tema: 'Cassino', w: 1, h: 1, up: 2, draw: (c, x, y, t) => {
      box(c, '#b8202e', x + 2, y - 15, 11, 30); r(c, '#d63a48', x + 2, y - 15, 11, 1); r(c, '#FBC222', x + 2, y - 13, 11, 2)
      for (let k = 0; k < 3; k++) r(c, blink(t, 260, k) ? '#fff3c4' : '#a8741a', x + 3 + k * 4, y - 13, 1, 1)
      r(c, OUT, x + 3, y - 9, 9, 7); r(c, '#fbfbf8', x + 4, y - 8, 7, 5)
      const spin = t % 3600 < 1500, SYM = ['#e05a47', '#FBC222', '#3fa66b', '#8e5bd6']
      for (let k = 0; k < 3; k++) {
        const col = SYM[spin ? (Math.floor(t / 80) + k * 3) % 4 : (Math.floor(t / 3600) * (k === 1 ? 1 : 2)) % 4]
        r(c, col, x + 4 + k * 3, y - 7 + (spin ? Math.floor(t / 40) % 2 : 0), 1, 3)
      }
      r(c, '#8e1622', x + 3, y - 1, 9, 2); r(c, OUT, x + 6, y + 3, 3, 1); r(c, '#e0b04a', x + 4, y + 9, 7, 2)
      const pull = t % 3600 < 250 ? 3 : 0
      r(c, '#c8ccd3', x + 14, y - 10 + pull, 1, 7 - pull); disc(c, x + 14, y - 11 + pull, 1, '#e05a47')
      r(c, SHADOW, x + 2, y + 15, 11, 1)
    },
  },
  'mesa-roleta': {
    nome: 'Mesa de roleta', tema: 'Cassino', w: 4, h: 2, draw: (c, x, y, t) => {
      const w = 4 * T
      box(c, '#6e4529', x + 1, y, w - 2, 26); r(c, '#1f7a48', x + 3, y + 2, w - 6, 21); r(c, '#2b9358', x + 3, y + 2, w - 6, 1)
      const cx = x + 14, cy = y + 12, a0 = -t / 500
      disc(c, cx, cy, 10, OUT); disc(c, cx, cy, 9, '#8a5a36')
      for (let k = 0; k < 14; k++) {
        c.fillStyle = k === 0 ? '#2f8a55' : k % 2 ? '#c0283a' : '#1d1a24'
        c.beginPath(); c.moveTo(cx + 0.5, cy + 0.5); c.arc(cx + 0.5, cy + 0.5, 7.5, a0 + k * 0.449, a0 + (k + 1) * 0.449); c.closePath(); c.fill()
      }
      disc(c, cx, cy, 3, '#c99412'); r(c, '#ffe27a', cx, cy - 1, 1, 1)
      const ab = t / 260
      r(c, '#fbfbf8', Math.round(cx + Math.cos(ab) * 6), Math.round(cy + Math.sin(ab) * 6), 1, 1)
      r(c, '#e0b04a', x + 28, y + 4, 31, 17)
      for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) r(c, (i + j) % 2 ? '#c0283a' : '#1d1a24', x + 29 + i * 5, y + 5 + j * 5, 4, 4)
      for (const [a, b, col] of [[33, 7, '#3a6fd8'], [44, 12, '#FBC222'], [52, 17, '#e8508a']] as const) { disc(c, x + a, y + b, 1, OUT); r(c, col, x + a, y + b, 1, 1) }
      r(c, '#5a3820', x + 1, y + 23, w - 2, 3); r(c, OUT, x + 5, y + 27, 3, 4); r(c, OUT, x + w - 8, y + 27, 3, 4)
    },
  },
  'mesa-cartas': {
    nome: 'Mesa de blackjack', tema: 'Cassino', w: 3, h: 2, draw: (c, x, y, t) => {
      const w = 3 * T
      box(c, '#6e4529', x + 1, y + 1, w - 2, 24); r(c, '#1f7a48', x + 3, y + 3, w - 6, 19); r(c, '#2b9358', x + 3, y + 3, w - 6, 1)
      c.strokeStyle = '#e0b04a'; c.lineWidth = 1; c.beginPath(); c.arc(x + w / 2, y + 2, 17, Math.PI * 0.18, Math.PI * 0.82); c.stroke()
      box(c, '#3a2a1c', x + 5, y + 4, 6, 4)
      const n = 2 + Math.floor(t / 900) % 2
      for (let k = 0; k < n; k++) { box(c, '#fbfbf8', x + 17 + k * 5, y + 5, 4, 6); r(c, k % 2 ? '#1d1a24' : '#c0283a', x + 18 + k * 5, y + 7, 2, 2) }
      for (const [a, col] of [[10, '#e05a47'], [24, '#3a6fd8'], [37, '#FBC222']] as const) { box(c, col, x + a, y + 16, 3, 2); r(c, '#fbfbf8', x + a + 1, y + 16, 1, 1) }
      r(c, '#5a3820', x + 1, y + 22, w - 2, 3); r(c, OUT, x + 5, y + 26, 3, 4); r(c, OUT, x + w - 8, y + 26, 3, 4)
    },
  },
  'totem-crash': { nome: 'Totem do crash', tema: 'Cassino', w: 1, h: 1, up: 2, draw: (c, x, y, t) => totem(c, x, y, t, 'crash') },
  'totem-minas': { nome: 'Totem das minas', tema: 'Cassino', w: 1, h: 1, up: 2, draw: (c, x, y, t) => totem(c, x, y, t, 'minas') },
  'letreiro-cassino': {
    nome: 'Letreiro do cassino', tema: 'Cassino', w: 5, h: 1, camada: 'parede', draw: (c, x, _y, t) => {
      box(c, '#17171c', x + 4, 5, 72, 21)
      for (let i = 0; i < 17; i++) for (const yy of [6, 24]) r(c, blink(t, 300, i) ? '#FBC222' : '#6a4d12', x + 7 + i * 4, yy, 1, 1)
      const col = Math.floor(t / 140) % 29 !== 0 ? '#ff5fa2' : '#7a2a4c'
      let gx = x + 13
      for (const ch of 'CASSINO') { const g = GLIFO[ch]; g.forEach((row, j) => [...row].forEach((b, i) => { if (b === '1') r(c, col, gx + i * 2, 10 + j * 2, 2, 2) })); gx += g[0].length * 2 + 2 }
    },
  },
  'alvo-dardos': { nome: 'Alvo de dardos', tema: 'Gamer', w: 1, h: 1, camada: 'parede', draw: (c, x) => { disc(c, x + 8, 15, 7, OUT); disc(c, x + 8, 15, 6, '#2d2d33'); disc(c, x + 8, 15, 5, '#e05a47'); disc(c, x + 8, 15, 3, '#f1e6d2'); disc(c, x + 8, 15, 1, '#3fa66b'); r(c, '#FBC222', x + 10, 12, 3, 1); r(c, '#e8508a', x + 12, 11, 1, 1) } },
  'tapete-cassino': {
    nome: 'Tapete do cassino', tema: 'Cassino', w: 10, h: 7, camada: 'chao', draw: (c, x, y) => {
      rug(c, x + 2, y + 2, 10 * T - 4, 7 * T - 4, '#4a1622', '#7a1f30', '#FBC222')
      for (let j = 0; j < 6; j++) for (let i = 0; i < 9; i++) if ((i + j) % 2 === 0) { const a = x + 12 + i * 16, b = y + 12 + j * 16; r(c, '#8f2a3d', a, b - 1, 1, 3); r(c, '#8f2a3d', a - 1, b, 3, 1) }
    },
  },
  'caixa-fichas': {
    nome: 'Caixa de fichas', tema: 'Cassino', w: 3, h: 1, up: 1, draw: (c, x, y) => {
      const w = 3 * T
      box(c, '#3a3f4a', x + 2, y - 13, w - 4, 13); r(c, '#9fd8f5', x + 4, y - 11, w - 8, 9)
      for (let k = 0; k < 7; k++) r(c, '#c8ccd3', x + 7 + k * 6, y - 11, 1, 9)
      box(c, '#6e4529', x, y + 1, w, 14); r(c, '#e0b04a', x, y + 1, w, 2)
      for (const [a, col] of [[6, '#e05a47'], [12, '#3a6fd8'], [18, '#FBC222'], [34, '#3fa66b']] as const) for (let s = 0; s < 3; s++) { r(c, OUT, x + a - 1, y - 2 - s * 2, 5, 2); r(c, col, x + a, y - 2 - s * 2, 3, 1) }
    },
  },
  // ---- Bingo ----
  'letreiro-bingo': {
    nome: 'Letreiro do bingo', tema: 'Bingo', w: 4, h: 1, camada: 'parede', draw: (c, x, _y, t) => {
      box(c, '#2a0f3a', x + 4, 5, 56, 21)
      for (let i = 0; i < 13; i++) for (const yy of [6, 24]) r(c, blink(t, 260, i) ? '#ff8ad1' : '#5a2a52', x + 7 + i * 4, yy, 1, 1)
      let gx = x + 9
      ;[...'BINGO'].forEach((ch, k) => {
        const col = Math.floor(t / 400) % 5 === k ? '#fbfbf8' : ['#ff5fa2', '#FBC222', '#5ff2ff', '#7be07b', '#c79bff'][k]
        GLIFO[ch].forEach((row, j) => [...row].forEach((b, i) => { if (b === '1') r(c, col, gx + i * 2, 10 + j * 2, 2, 2) })); gx += GLIFO[ch][0].length * 2 + 2
      })
    },
  },
  'painel-bingo': {
    nome: 'Painel de números', tema: 'Bingo', w: 3, h: 1, camada: 'parede', draw: (c, x, _y, t) => {
      box(c, '#17171c', x + 3, 4, 42, 23)
      const fase = Math.floor(t / 700) % 40
      for (let j = 0; j < 5; j++) {
        r(c, ['#ff5fa2', '#FBC222', '#5ff2ff', '#7be07b', '#c79bff'][j], x + 5, 6 + j * 4, 2, 3)
        for (let i = 0; i < 15; i++) { const n = j * 15 + i; r(c, (n * 37) % 40 < fase ? '#ffe27a' : '#3a3540', x + 9 + i * 2 + Math.floor(i / 5), 7 + j * 4, 1, 2) }
      }
    },
  },
  'globo-bingo': {
    nome: 'Globo do bingo', tema: 'Bingo', w: 2, h: 1, up: 2, draw: (c, x, y, t) => {
      const cx = x + 16, cy = y - 11
      box(c, '#6e4529', x + 4, y + 2, 24, 12); r(c, '#e0b04a', x + 4, y + 2, 24, 2); r(c, SHADOW, x + 4, y + 15, 24, 1)
      r(c, '#c8ccd3', cx - 1, cy + 8, 2, 7)
      disc(c, cx, cy, 11, OUT); disc(c, cx, cy, 10, '#3a2a4a')
      const a0 = t / 300
      for (let k = 0; k < 12; k++) {
        const a = a0 * (k % 2 ? 1 : -1.3) + k * 0.52, rr = 3 + (k * 5) % 6
        r(c, ['#ff5fa2', '#FBC222', '#5ff2ff', '#7be07b', '#fbfbf8', '#c79bff'][k % 6], Math.round(cx + Math.cos(a) * rr), Math.round(cy + Math.sin(a) * rr * 0.8), 2, 2)
      }
      c.strokeStyle = '#e0b04a'; c.lineWidth = 1
      for (let k = 0; k < 4; k++) { const w = Math.abs(Math.cos(a0 / 2 + k * 0.8)) * 10; c.beginPath(); c.ellipse(cx + 0.5, cy + 0.5, Math.max(0.5, w), 10, 0, 0, Math.PI * 2); c.stroke() }
      r(c, '#c8ccd3', cx + 11, cy - 1, 4, 2); r(c, '#e05a47', cx + 14, cy - 2 + (Math.floor(t / 500) % 2) * 2, 2, 2)
      // bola que acabou de sair, na bandejinha
      disc(c, x + 26, y + 1, 2, OUT); r(c, ['#ff5fa2', '#FBC222', '#5ff2ff', '#7be07b', '#c79bff'][Math.floor(t / 3000) % 5], x + 25, y, 2, 2)
    },
  },
  'mesa-bingo': {
    nome: 'Mesa de bingo', tema: 'Bingo', w: 3, h: 1, draw: (c, x, y, t) => {
      const w = 3 * T
      box(c, '#f1e6d2', x + 1, y + 1, w - 2, 11); r(c, '#ff8ad1', x + 1, y + 1, w - 2, 1)
      for (let k = 0; k < 3; k++) {
        const a = x + 4 + k * 15
        box(c, '#fbfbf8', a, y + 3, 10, 7)
        for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) r(c, ((i + j * 4 + k * 5 + Math.floor(t / 2500)) % 7) < 2 ? '#e05a47' : '#c8c0d0', a + 1 + i * 2 + (i > 1 ? 1 : 0), y + 4 + j * 2, 1, 1)
      }
      r(c, '#c4b6a0', x + 1, y + 12, w - 2, 2); r(c, OUT, x + 4, y + 14, 2, 2); r(c, OUT, x + w - 6, y + 14, 2, 2)
    },
  },
  'palco-bingo': {
    nome: 'Palco do bingo', tema: 'Bingo', w: 6, h: 3, camada: 'chao', draw: (c, x, y, t) => {
      const w = 6 * T, h = 3 * T
      r(c, '#3a1630', x + 1, y + 1, w - 2, h - 2); r(c, '#7a2a5c', x + 3, y + 3, w - 6, h - 8); r(c, '#5a1f45', x + 3, y + h - 6, w - 6, 3)
      for (let i = 0; i < 23; i++) r(c, blink(t, 220, i) ? '#FBC222' : '#6a4d12', x + 4 + i * 4, y + h - 5, 1, 1)
    },
  },
  'tapete-bingo': {
    nome: 'Tapete do bingo', tema: 'Bingo', w: 12, h: 5, camada: 'chao', draw: (c, x, y) => {
      rug(c, x + 2, y + 2, 12 * T - 4, 5 * T - 4, '#3a1630', '#5c2350', '#ff8ad1')
      for (let j = 0; j < 4; j++) for (let i = 0; i < 11; i++) if ((i + j) % 2 === 0) disc(c, x + 12 + i * 16, y + 12 + j * 16, 1, '#7a3a6c')
    },
  },
  'banca-cartelas': {
    nome: 'Banca de cartelas', tema: 'Bingo', w: 2, h: 1, up: 1, draw: (c, x, y, t) => {
      box(c, '#6e4529', x + 1, y + 1, 30, 14); r(c, '#ff5fa2', x + 1, y + 1, 30, 2)
      box(c, '#2a0f3a', x + 3, y - 12, 26, 12); r(c, '#FBC222', x + 5, y - 10, 22, 1)
      for (let k = 0; k < 3; k++) { box(c, '#fbfbf8', x + 6 + k * 7, y - 8, 5, 6); r(c, '#e05a47', x + 7 + k * 7, y - 6 + (Math.floor(t / 600 + k) % 2), 1, 1) }
      r(c, SHADOW, x + 1, y + 15, 30, 1)
    },
  },
  'maquina-refri': {
    nome: 'Máquina de latinhas', tema: 'Cassino', w: 1, h: 1, up: 2, draw: (c, x, y, t) => {
      box(c, '#26324F', x + 1, y - 15, 14, 30); r(c, blink(t, 1200) ? '#5ff2ff' : '#3a8a96', x + 1, y - 15, 14, 2)
      r(c, '#bfe3f2', x + 3, y - 11, 8, 18)
      for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { const a = x + 3 + i * 3; r(c, ['#FBC222', '#3a6fd8', '#e05a47', '#3fa66b'][(i + j) % 4], a, y - 10 + j * 4, 2, 3); r(c, '#fbfbf8', a, y - 10 + j * 4, 1, 1) }
      r(c, '#45454e', x + 12, y - 10, 2, 9); for (let k = 0; k < 3; k++) r(c, '#FBC222', x + 12, y - 9 + k * 3, 2, 1)
      r(c, OUT, x + 3, y + 9, 9, 3); r(c, SHADOW, x + 1, y + 15, 14, 1)
    },
  },
  // ---- Cemitério (Arquivo Morto) ----
  'letreiro-arquivo': {
    nome: 'Portão do Arquivo Morto', tema: 'Cemitério', w: 5, h: 1, camada: 'parede', draw: (c, x, _y, t) => {
      // arco de ferro com o nome; a letra pisca fraquinha, como lâmpada velha
      box(c, '#1b1a22', x + 4, 5, 72, 21)
      for (let i = 0; i < 9; i++) r(c, '#3a3846', x + 6 + i * 8, 6, 2, 3)
      const luz = blink(t, 3100) || blink(t, 170, 0.3) ? '#cfe8d2' : '#7f9a86'
      let gx = x + 12
      for (const ch of 'ARQUIVO') { GLIFO[ch].forEach((row, j) => [...row].forEach((b, i) => { if (b === '1') r(c, luz, gx + i * 2, 10 + j * 2, 2, 2) })); gx += GLIFO[ch][0].length * 2 + 2 }
      gx = x + 30
      for (const ch of 'MORTO') { GLIFO[ch].forEach((row, j) => [...row].forEach((b, i) => { if (b === '1') r(c, '#9a7bd0', gx + i, 21 + j, 1, 1) })); gx += GLIFO[ch][0].length + 1 }
    },
  },
  'lapide': {
    nome: 'Lápide', tema: 'Cemitério', w: 1, h: 1, up: 1, draw: (c, x, y) => {
      // pedra de topo redondo com moldura do retrato; o rosto e o nome entram por cima (Game)
      r(c, SHADOW, x + 1, y + 13, 14, 2)
      r(c, '#4e7a3e', x + 1, y + 11, 14, 3)
      box(c, '#8c8f9c', x + 2, y - 8, 12, 20); r(c, '#8c8f9c', x + 4, y - 10, 8, 2); r(c, OUT, x + 4, y - 11, 8, 1); r(c, OUT, x + 3, y - 10, 1, 1); r(c, OUT, x + 12, y - 10, 1, 1)
      r(c, '#a7aab6', x + 3, y - 7, 1, 17); r(c, '#a7aab6', x + 5, y - 9, 6, 1)
      r(c, '#6c6f7c', x + 12, y - 7, 1, 18)
      r(c, '#5b5e6a', x + 4, y - 6, 8, 8); r(c, '#3a3c46', x + 5, y - 5, 6, 6)
      r(c, '#6c6f7c', x + 5, y + 4, 6, 1); r(c, '#6c6f7c', x + 5, y + 6, 6, 1); r(c, '#6c6f7c', x + 6, y + 8, 4, 1)
      r(c, '#5a9e48', x + 1, y + 10, 1, 2); r(c, '#86c76e', x + 14, y + 9, 1, 3)
    },
  },
  'arvore-seca': {
    nome: 'Árvore seca', tema: 'Cemitério', w: 2, h: 1, up: 3, draw: (c, x, y, t) => {
      const v = Math.round(Math.sin(t / 1300))
      r(c, SHADOW, x + 4, y + 13, 24, 2)
      box(c, '#4a3526', x + 13, y - 22, 6, 36); r(c, '#5e4430', x + 14, y - 20, 1, 32)
      for (const [a, b, w, h] of [[6, -26, 8, 2], [4, -32, 2, 7], [19, -30, 9, 2], [26, -38, 2, 9], [9, -40, 2, 14], [17, -44, 2, 15], [21, -22, 6, 2]] as const) r(c, '#4a3526', x + a + (b < -34 ? v : 0), y + b, w, h)
      // corvo no galho
      r(c, '#17171c', x + 22 + v, y - 34, 4, 3); r(c, '#17171c', x + 25 + v, y - 36, 2, 2); r(c, '#FBC222', x + 27 + v, y - 35, 1, 1)
    },
  },
  'livro-condolencias': {
    nome: 'Livro de condolências', tema: 'Cemitério', w: 1, h: 1, up: 1, draw: (c, x, y, t) => {
      r(c, SHADOW, x + 3, y + 13, 10, 2)
      box(c, '#5a3a24', x + 6, y - 2, 4, 15); box(c, '#6e4529', x + 2, y - 8, 12, 6)
      r(c, '#f1e6d2', x + 3, y - 10, 5, 4); r(c, '#fbfbf8', x + 8, y - 10, 5, 4); r(c, OUT, x + 8, y - 10, 1, 4)
      for (let k = 0; k < 2; k++) { r(c, '#b9ad96', x + 4, y - 9 + k * 2, 3, 1); r(c, '#b9ad96', x + 9, y - 9 + k * 2, 3, 1) }
      if (blink(t, 900)) r(c, '#26324F', x + 12, y - 12, 1, 3)
    },
  },
  'balcao-cartorio': {
    nome: 'Balcão do cartório', tema: 'Cemitério', w: 3, h: 1, up: 1, draw: (c, x, y, t) => {
      const w = 3 * T
      box(c, '#3d2b20', x + 1, y - 2, w - 2, 16); r(c, '#5e4430', x + 1, y - 2, w - 2, 3); r(c, SHADOW, x + 1, y + 14, w - 2, 1)
      r(c, '#2a1d16', x + 4, y + 4, w - 8, 1)
      // pilha de papel, carimbo que bate e a plaquinha
      r(c, '#f1e6d2', x + 5, y - 6, 9, 4); r(c, '#fbfbf8', x + 6, y - 8, 8, 2)
      const bate = Math.floor(t / 650) % 4 === 0
      r(c, '#6e4529', x + 21, y - (bate ? 7 : 11), 3, 4); r(c, '#b8432e', x + 19, y - (bate ? 4 : 8), 7, 2)
      if (bate) r(c, '#b8432e', x + 30, y - 6, 5, 2)
      box(c, '#26324F', x + 33, y - 9, 12, 6); r(c, '#cfe8d2', x + 35, y - 7, 8, 1)
    },
  },
  'cova-aberta': {
    nome: 'Cova', tema: 'Cemitério', w: 1, h: 1, camada: 'chao', draw: (c, x, y) => {
      r(c, '#4a3526', x + 2, y + 3, 12, 10); r(c, '#2a1d16', x + 3, y + 4, 10, 8); r(c, '#6e4c34', x + 2, y + 2, 12, 1)
    },
  },
  'caminho-pedra': {
    nome: 'Caminho de pedra', tema: 'Cemitério', w: 1, h: 1, camada: 'chao', passa: true, draw: (c, x, y) => {
      for (const [a, b, w, h] of [[2, 2, 5, 4], [9, 3, 5, 4], [4, 9, 6, 4], [11, 10, 3, 3]] as const) { r(c, '#8c8f9c', x + a, y + b, w, h); r(c, '#a7aab6', x + a, y + b, w, 1) }
    },
  },
  // ---- Banheiro ----
  'cabine': {
    nome: 'Cabine do banheiro', tema: 'Banheiro', w: 2, h: 2, up: 1, draw: (c, x, y) => {
      const w = 2 * T, top = y - 12
      box(c, '#7fa9c9', x + 1, top, w - 2, 2 * T + 9); r(c, '#95bcd8', x + 1, top, w - 2, 2)
      r(c, '#6b93b3', x + 1, top + 2, 1, 2 * T + 7); r(c, '#6b93b3', x + w - 2, top + 2, 1, 2 * T + 7)
      box(c, '#a9cbe2', x + 5, top + 6, w - 10, 2 * T - 2); r(c, '#c4dcec', x + 5, top + 6, w - 10, 1)
      r(c, OUT, x + w - 10, top + 20, 2, 3); r(c, '#5fd28a', x + w - 9, top + 9, 2, 2)
      r(c, SHADOW, x + 2, y + 2 * T - 2, w - 4, 2)
    },
  },
  'pia-banheiro': { nome: 'Pia com espelho', tema: 'Banheiro', w: 2, h: 1, up: 2, draw: (c, x, y) => { const w = 2 * T; box(c, '#d8eef6', x + 6, y - 24, w - 12, 15); r(c, '#fbfbf8', x + 8, y - 22, 3, 6); r(c, '#bfe3f2', x + 7, y - 14, w - 14, 4); box(c, '#fbfbf8', x + 3, y - 3, w - 6, 8); r(c, '#c8ccd3', x + 9, y - 1, w - 18, 3); r(c, OUT, x + 15, y - 7, 2, 4); r(c, '#9aa1ad', x + 15, y - 7, 3, 1); r(c, '#e6e8ee', x + 12, y + 5, 8, 10); r(c, OUT, x + 11, y + 14, 10, 1); box(c, '#f59ab5', x + w - 8, y - 6, 3, 3) } },
  'lixeira': { nome: 'Lixeira', tema: 'Banheiro', w: 1, h: 1, draw: (c, x, y) => { box(c, '#9aa1ad', x + 4, y + 4, 8, 10); r(c, '#b9bec7', x + 3, y + 3, 10, 2); r(c, '#7d8490', x + 6, y + 6, 1, 7); r(c, '#7d8490', x + 9, y + 6, 1, 7) } },
  'toalheiro': { nome: 'Toalheiro', tema: 'Banheiro', w: 1, h: 1, camada: 'parede', draw: (c, x) => { r(c, OUT, x + 2, 12, 12, 2); box(c, '#fbfbf8', x + 4, 14, 8, 11); r(c, '#8ecbf5', x + 4, 22, 8, 2) } },
}

// ---------------- sala ----------------
export type Obj = { id: number; k: string; x: number; y: number; d?: number }
export type Sala = { piso: Piso[][]; div: boolean[][]; objs: Obj[] }
export type Desk = { tx: number; ty: number; w: number; seat: { x: number; y: number } }
/** nome de quem senta na mesa d (null = vaga) */
export type NameOf = (d: number) => string | null

export const at = <V,>(g: V[][], x: number, y: number, v: V) => g.map((row, j) => j === y ? row.map((c, i) => i === x ? v : c) : row)
export const kd = (o: Obj) => KINDS[o.k]

/** posição de fábrica: 3 fileiras de 4 no meio + gerente na lateral esquerda (de lado pra porta, não de frente) */
export function defaultDesk(i: number): Desk {
  if (i === BOSS_DESK) return { tx: 2, ty: 9, w: 3, seat: { x: 2 * T + 24, y: 9 * T + 8 } }
  const tx = 7 + (i % 4) * 4, ty = 4 + Math.floor(i / 4) * 4
  return { tx, ty, w: 2, seat: { x: tx * T + 16, y: ty * T + 8 } }
}
/** sala de vendas: baia grande, 2 bancadas corridas de 6 lugares encostadas na direita; o painel de quartos fica na esquerda */
export const BAIA_X = 9, PAINEL = { x: 2, y: 5 }, PLACAR = { x: 2, y: 13 }
/** lousa em pé (w tiles): pés, moldura azul, faixa de título e face branca de (x+4, y-22) a (x+16w-4, y+3) */
function lousa(c: CanvasRenderingContext2D, x: number, y: number, w: number) {
  const W = w * T
  for (const lx of [x + 9, x + W - 12]) { r(c, OUT, lx, y - 1, 3, 15); r(c, OUT, lx - 4, y + 13, 11, 2) }
  box(c, '#26324F', x + 2, y - 30, W - 4, 35); r(c, '#fbfbf8', x + 4, y - 22, W - 8, 25)
  r(c, '#FFC600', x + 5, y - 28, 14, 3)
}
export function baiaDesk(i: number, x0 = BAIA_X): Desk {
  if (i === BOSS_DESK) return defaultDesk(i)
  const tx = x0 + (i % 6) * 2, ty = 5 + Math.floor(i / 6) * 5
  return { tx, ty, w: 2, seat: { x: tx * T + 16, y: ty * T + 8 } }
}
/** vizinhos colados na mesma bancada (mesma linha, encostados): vira uma peça só */
export function deskSides(objs: Obj[], o: Obj) {
  const w = kd(o).w, same = (x: number) => objs.some(d => d.k === 'mesa' && d.y === o.y && d.x === x)
  return o.k === 'mesa' ? { l: same(o.x - w), r: same(o.x + w) } : { l: false, r: false }
}
export const deskFrom = (o: Obj): Desk => { const w = kd(o).w; return { tx: o.x, ty: o.y, w, seat: { x: o.x * T + (w * T) / 2, y: o.y * T + 8 } } }

type Add = (k: string, x: number, y: number, d?: number) => void
/** jeitos prontos de montar a sala, inspirados em salas de verdade; cada um tem as 12 mesas + a da chefia */
export const MODELOS: Record<string, { nome: string; desc: string; piso: Piso; monta: (add: Add, baia: boolean) => void }> = {
  padrao: { nome: 'Escritório clássico', desc: '3 fileiras de mesas, chefia de lado', piso: 'madeira', monta: (add, baia) => {
    for (let i = 0; i < MAX_DESKS; i++) { const d = baia ? baiaDesk(i) : defaultDesk(i); add('mesa', d.tx, d.ty, i) }
    if (baia) { add('painel-quartos', PAINEL.x, PAINEL.y); add('painel-placar', PLACAR.x, PLACAR.y) }
    for (const [x, y] of [[1, 2], [22, 2], [1, 14], [22, 14]]) add('planta', x, y)
    add('estante', 2, 2); add('arquivo', 19, 2); add('impressora', 20, 2); add('bebedouro', 21, 2)
    for (const x of [5, 17]) add('janela', x, 0)
    add('quadro-branco', 9, 0); add('relogio', 13, 0); add('calendario', 14, 0)
  } },
  central: { nome: 'Central de atendimento', desc: '2 bancadas corridas de frente pro telão, mural dos quartos', piso: 'carpete', monta: add => {
    for (let i = 0; i < MAX_DESKS; i++) { const d = baiaDesk(i); add('mesa', d.tx, d.ty, i) }
    add('estante', 2, 2); add('arquivo', 21, 2); add('bebedouro', 22, 2)
    for (const [x, y] of [[1, 14], [22, 14]]) add('planta', x, y)
    add('janela', 5, 0); add('painel-tela', 9, 0); add('mural-ocupacao', 13, 0); add('relogio', 16, 0); add('janela', 18, 0)
  } },
  ilhas: { nome: 'Estúdio criativo', desc: 'ilhas de 4, parede de kanban e mesa de reunião', piso: 'madeira', monta: add => {
    for (let i = 0; i < MAX_DESKS; i++) add('mesa', 6 + Math.floor((i % 6) / 2) * 6 + (i % 2) * 2, 4 + Math.floor(i / 6) * 4, i)
    add('mesa-reuniao', 15, 10); add('sofa', 6, 13)
    add('estante', 2, 2); add('bebedouro', 22, 2)
    for (const [x, y] of [[1, 14], [22, 14], [11, 10]]) add('planta', x, y)
    add('quadro-kanban', 6, 0); add('quadro-kanban', 10, 0); add('quadro-branco', 14, 0); add('arte', 18, 0); add('relogio', 21, 0)
  } },
  obra: { nome: 'Escritório de obra', desc: 'pranchetas de projeto, plantas na parede, mesas à direita', piso: 'ceramica', monta: add => {
    for (let i = 0; i < MAX_DESKS; i++) add('mesa', 11 + (i % 4) * 3, 4 + Math.floor(i / 4) * 4, i)
    add('mesa-planta', 2, 5); add('mesa-planta', 5, 5); add('cone-obra', 7, 13); add('cone-obra', 8, 13)
    add('estante', 2, 2); add('arquivo', 5, 2); add('arquivo', 6, 2); add('bebedouro', 22, 2)
    add('planta-obra', 9, 0); add('quadro-kanban', 12, 0); add('planta-obra', 16, 0); add('relogio', 19, 0); add('calendario', 20, 0)
  } },
  oficina: { nome: 'Oficina', desc: 'bancadas de ferramentas no fundo, ordens de serviço no kanban', piso: 'ceramica', monta: add => {
    for (let i = 0; i < MAX_DESKS; i++) add('mesa', 9 + (i % 6) * 2, 6 + Math.floor(i / 6) * 5, i)
    for (const x of [14, 16, 18]) add('bancada-ferramentas', x, 2)
    add('arquivo', 2, 2); add('arquivo', 3, 2); add('bebedouro', 22, 2); add('cone-obra', 21, 14)
    add('planta', 1, 14)
    add('quadro-kanban', 6, 0); add('mural-ocupacao', 10, 0); add('relogio', 12, 0); add('calendario', 20, 0)
  } },
  rouparia: { nome: 'Rouparia', desc: 'mesas no meio, estoque de enxoval e carrinhos', piso: 'ceramica', monta: add => {
    for (let i = 0; i < MAX_DESKS; i++) { const d = defaultDesk(i); add('mesa', d.tx, d.ty, i) }
    add('estante', 15, 2); add('estante', 18, 2); add('bebedouro', 22, 2)
    for (const [x, y] of [[2, 13], [3, 13], [21, 13], [22, 13]]) add('carrinho-rouparia', x, y)
    add('planta', 1, 2)
    add('janela', 3, 0); add('mural-ocupacao', 7, 0); add('quadro-kanban', 10, 0); add('relogio', 13, 0)
  } },
  cozinha: { nome: 'Cozinha e copa', desc: 'fogões e bancadas no fundo, mesas da equipe no salão, lousa do cardápio', piso: 'ceramica', monta: add => {
    for (let i = 0; i < MAX_DESKS; i++) add('mesa', 9 + (i % 6) * 2, 7 + Math.floor(i / 6) * 4, i)
    add('fogao-industrial', 9, 2); add('fogao-industrial', 11, 2); add('bancada-inox', 13, 2); add('bancada-inox', 15, 2)
    add('geladeira', 18, 2); add('geladeira', 19, 2); add('espresso', 22, 2)
    add('estante', 2, 2); add('planta', 1, 14); add('planta', 22, 14)
    add('lousa-cardapio', 5, 0); add('janela', 9, 0); add('janela', 13, 0); add('relogio', 17, 0); add('calendario', 18, 0)
  } },
  reuniao: { nome: 'Sala de pessoas', desc: 'mesas em L, mesa de reunião pra entrevista e cantinho de conversa', piso: 'carpete', monta: add => {
    for (let i = 0; i < MAX_DESKS; i++) add('mesa', 7 + (i % 4) * 3, 4 + Math.floor(i / 4) * 3, i)
    add('mesa-reuniao', 16, 11); add('sofa', 7, 13)
    add('estante', 2, 2); add('arquivo', 20, 2); add('arquivo', 21, 2); add('bebedouro', 22, 2)
    for (const [x, y] of [[1, 14], [22, 14], [12, 13]]) add('planta', x, y)
    add('janela', 5, 0); add('quadro-branco', 9, 0); add('calendario', 13, 0); add('arte', 15, 0); add('janela', 18, 0)
  } },
  recepcao: { nome: 'Recepção de hotel', desc: 'balcão corrido de frente pro lobby, sofás de espera e quadros do resort', piso: 'madeira', monta: add => {
    for (let i = 0; i < MAX_DESKS; i++) add('mesa', 9 + (i % 6) * 2, 3 + Math.floor(i / 6) * 3, i)
    add('sofa', 8, 12); add('sofa', 15, 12); add('bistro', 12, 13)
    add('estante', 2, 2); add('arquivo', 21, 2); add('espresso', 22, 2)
    for (const [x, y] of [[1, 14], [22, 14], [20, 12]]) add('planta', x, y)
    add('janela', 4, 0); add('quadro-paisagem', 9, 0); add('relogio', 12, 0); add('foto-piscina', 14, 0); add('janela', 18, 0)
  } },
  recreacao: { nome: 'Sala da recreação', desc: 'bancadas no fundo, roda de pufes pra ensaiar e estantes de material', piso: 'carpete', monta: add => {
    for (let i = 0; i < MAX_DESKS; i++) add('mesa', 10 + (i % 6) * 2, 4 + Math.floor(i / 6) * 3, i)
    for (const [x, y] of [[8, 11], [10, 11], [7, 12], [11, 12], [8, 13], [10, 13]]) add('pufe', x, y)
    add('estante', 2, 2); add('estante', 5, 2); add('cooler', 22, 2)
    for (const [x, y] of [[1, 14], [22, 14], [15, 13]]) add('planta', x, y)
    add('quadro-kanban', 9, 0); add('cartaz', 13, 0); add('arte', 15, 0); add('relogio', 18, 0); add('janela', 20, 0)
  } },
  ti: { nome: 'Sala de TI', desc: 'bancada de monitores, racks no fundo e telão de monitoramento', piso: 'carpete', monta: add => {
    for (let i = 0; i < MAX_DESKS; i++) add('mesa', 8 + (i % 6) * 2, 5 + Math.floor(i / 6) * 4, i)
    for (const x of [17, 18, 19, 20]) add('rack-servidor', x, 12)
    add('estante', 2, 2); add('impressora', 21, 2); add('bebedouro', 22, 2)
    for (const [x, y] of [[1, 14], [22, 14]]) add('planta', x, y)
    add('janela', 5, 0); add('painel-tela', 9, 0); add('quadro-kanban', 13, 0); add('relogio', 17, 0); add('janela', 19, 0)
  } },
  financeiro: { nome: 'Sala do financeiro', desc: 'mesas em duplas, parede de arquivos e calendário de vencimentos', piso: 'carpete', monta: add => {
    for (let i = 0; i < MAX_DESKS; i++) add('mesa', 7 + (i % 4) * 2 + (i % 4 > 1 ? 3 : 0), 4 + Math.floor(i / 4) * 3, i)
    for (const x of [19, 20, 21, 22]) add('arquivo', x, 2)
    add('estante', 2, 2); add('impressora', 18, 12); add('bebedouro', 22, 12)
    for (const [x, y] of [[1, 14], [22, 14], [12, 13]]) add('planta', x, y)
    add('janela', 5, 0); add('quadro-branco', 9, 0); add('calendario', 13, 0); add('relogio', 14, 0); add('janela', 16, 0)
  } },
  cassino: { nome: 'Cassino', desc: 'tapete vinho, roleta e blackjack no meio, fileira de caça-níqueis e caixa de fichas', piso: 'carpete', monta: add => {
    add('tapete-cassino', 8, 4); add('mesa-roleta', 9, 5); add('mesa-cartas', 14, 5); add('totem-crash', 10, 9); add('totem-minas', 15, 9)
    for (const x of [7, 8, 9, 15, 16, 17]) add('caca-niquel', x, 2)
    add('caixa-fichas', 20, 5); add('caca-niquel', 21, 9); add('caca-niquel', 22, 9)
    add('letreiro-cassino', 10, 0); add('janela', 4, 0); add('relogio', 16, 0); add('janela', 19, 0)
    for (const [x, y] of [[1, 14], [22, 14], [22, 2]]) add('planta', x, y)
  } },
  aberto: { nome: 'Open office', desc: '2 bancadas compridas no centro e um cantinho de sofá', piso: 'madeira', monta: add => {
    for (let i = 0; i < MAX_DESKS; i++) add('mesa', 6 + (i % 6) * 2, 5 + Math.floor(i / 6) * 5, i)
    add('sofa', 19, 13); add('estante', 2, 2); add('impressora', 20, 2)
    for (const [x, y] of [[1, 14], [22, 2], [18, 13]]) add('planta', x, y)
    add('janela', 5, 0); add('janela', 8, 0); add('quadro-branco', 11, 0); add('tv', 15, 0); add('janela', 18, 0)
  } },
}
/** modelo que cada tipo de setor ganha de fábrica */
export const MODELO_DO_TIPO: Record<string, string> = {
  marketing: 'ilhas', eventos: 'ilhas', recreacao: 'recreacao', comercial: 'central', reservas: 'central', recepcao: 'recepcao',
  obras: 'obra', manutencao: 'oficina', governanca: 'rouparia', financeiro: 'financeiro', ti: 'ti', ab: 'cozinha', rh: 'reuniao', cassino: 'cassino',
}
export const modeloDe = (tipo?: string | null) => (tipo && MODELO_DO_TIPO[tipo]) || 'padrao'

/** sala de fábrica: vendas fica sempre com a baia (o painel de quartos mostra os números); os outros pelo modelo */
export function original(baia = false, modelo = 'padrao'): Sala {
  const m = baia ? MODELOS.padrao : MODELOS[modelo] ?? MODELOS.padrao
  const piso = Array.from({ length: MH }, () => Array.from({ length: MW }, () => m.piso))
  const div = Array.from({ length: MH }, () => Array<boolean>(MW).fill(false))
  let id = 1
  const objs: Obj[] = []
  const add: Add = (k, x, y, d) => objs.push(d === undefined ? { id: id++, k, x, y } : { id: id++, k, x, y, d })
  add('tapete-chefe', 1, 7)
  add('mesa-chefe', 2, 9, BOSS_DESK)
  m.monta(add, baia)
  return { piso, div, objs }
}

/** baia salva no lugar antigo (começando em x 6): bancadas vão pra direita e o painel entra no lugar (uma vez só) */
function baiaNova(s: Sala): Sala {
  const ms = s.objs.filter(o => o.k === 'mesa')
  const antiga = ms.length === MAX_DESKS && ms.every(o => { const d = baiaDesk(o.d!, 6); return o.x === d.tx && o.y === d.ty })
  if (!antiga) return s
  const objs = s.objs.map(o => o.k === 'mesa' ? { ...o, x: o.x + BAIA_X - 6 } : o)
  const livre = (at: { x: number; y: number }, w: number) => !objs.some(o => { const b = bbox(o), p = { x: at.x * T, y: (at.y - 2) * T, w: w * T, h: 3 * T }; return !kd(o).camada && !kd(o).passa && b.x < p.x + p.w && p.x < b.x + b.w && b.y < p.y + p.h && p.y < b.y + b.h })
  for (const [k, at, w] of [['painel-quartos', PAINEL, 5], ['painel-placar', PLACAR, 4]] as const)
    if (livre(at, w)) objs.push({ id: Math.max(0, ...objs.map(o => o.id)) + 1, k, x: at.x, y: at.y })
  const out = { ...s, objs }
  return reach(out, () => null) ? s : out
}

/** tamanho antigo da sala (30×20): layout salvo nele é reescalado pro atual */
const OLD_W = 30, OLD_H = 20
const RING: [number, number][] = []
for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) RING.push([dx, dy])
RING.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]))

/** reescala uma sala W×H pro tamanho atual: cada móvel vai pro ponto proporcional ou o mais perto livre */
function fitSala(s: Sala, W: number, H: number): Sala {
  const pick = (v: number, n: number, on: number) => Math.round((v * (on - 1)) / (n - 1))
  const piso = Array.from({ length: MH }, (_, y) => Array.from({ length: MW }, (_, x) => s.piso[pick(y, MH, H)][pick(x, MW, W)]))
  const div = Array.from({ length: MH }, (_, y) => Array.from({ length: MW }, (_, x) => s.div[pick(y, MH, H)][pick(x, MW, W)]))
  const out: Sala = { piso, div, objs: [] }
  const scale = (v: number, lo: number, span: number, old: number) => lo + (old > 0 ? Math.round(((v - lo) * Math.max(0, span)) / old) : 0)
  const rank = (o: Obj) => (o.k === 'mesa-chefe' ? 0 : isDesk(o.k) ? 1 : kd(o).camada ? 3 : 2)
  for (const o of [...s.objs].sort((a, b) => rank(a) - rank(b))) {
    const k = kd(o), wall = k.camada === 'parede'
    const x0 = scale(o.x, 1, MW - 2 - k.w, W - 2 - k.w), y0 = wall ? 0 : scale(o.y, 2, MH - 3 - k.h, H - 3 - k.h)
    for (const [dx, dy] of RING) {
      const c = { ...o, x: x0 + dx, y: wall ? 0 : y0 + dy }
      if (!check(out, c, () => null)) { out.objs.push(c); break }
    }
  }
  return out
}

/** valida o JSON salvo; qualquer coisa estranha volta pro original */
export function parseSala(data: unknown, baia = false, modelo = 'padrao'): Sala {
  try {
    const s = data as Sala
    const old = Array.isArray(s?.piso) && s.piso.length === OLD_H && Array.isArray(s.piso[0]) && s.piso[0].length === OLD_W
    const W = old ? OLD_W : MW, H = old ? OLD_H : MH
    const grid = (g: unknown, f: (v: unknown) => boolean) => Array.isArray(g) && g.length === H && g.every(r => Array.isArray(r) && r.length === W && r.every(f))
    if (!s || !grid(s.piso, v => typeof v === 'string' && v in PISOS) || !grid(s.div, v => typeof v === 'boolean') || !Array.isArray(s.objs)) return original(baia, modelo)
    const ids = new Set<number>(), ds = new Set<number>(), objs: Obj[] = []
    for (const o of s.objs) {
      const k = o && KINDS[o.k]
      if (!k || !Number.isInteger(o.id) || ids.has(o.id) || !Number.isInteger(o.x) || !Number.isInteger(o.y)) continue
      if (o.x < 0 || o.y < 0 || o.x + k.w > W || o.y + k.h > H) continue
      let d: number | undefined
      if (isDesk(o.k)) {
        d = o.k === 'mesa-chefe' ? BOSS_DESK : o.d
        if (d === undefined || !Number.isInteger(d) || ds.has(d) || (o.k === 'mesa' && (d < 0 || d >= MAX_DESKS))) continue
        ds.add(d)
      }
      ids.add(o.id)
      objs.push(d === undefined ? { id: o.id, k: o.k, x: o.x, y: o.y } : { id: o.id, k: o.k, x: o.x, y: o.y, d })
    }
    const out = { piso: s.piso.map(r => [...r]), div: s.div.map(r => [...r]), objs }
    return arrumaParede(old ? fitSala(out, W, H) : baia ? baiaNova(out) : out)
  } catch { return original(baia, modelo) }
}

/** tamanho da sala em tiles (o da planta; cômodos podem ser maiores ou menores que a sala do setor) */
/** cômodo salvo (sala de jogos arrumada): só vale com o mesmo tamanho do original */
export function parseComodo(data: unknown, base: Sala): Sala {
  try {
    const s = data as Sala, { w: W, h: H } = dimOf(base)
    const grid = (g: unknown, f: (v: unknown) => boolean) => Array.isArray(g) && g.length === H && g.every(r => Array.isArray(r) && r.length === W && r.every(f))
    if (!s || !grid(s.piso, v => typeof v === 'string' && v in PISOS) || !grid(s.div, v => typeof v === 'boolean') || !Array.isArray(s.objs)) return base
    const ids = new Set<number>(), objs: Obj[] = []
    for (const o of s.objs) {
      const k = o && KINDS[o.k]
      if (!k || !Number.isInteger(o.id) || ids.has(o.id) || !Number.isInteger(o.x) || !Number.isInteger(o.y) || o.x < 0 || o.y < 0 || o.x + k.w > W || o.y + k.h > H) continue
      ids.add(o.id); objs.push(o.d === undefined ? { id: o.id, k: o.k, x: o.x, y: o.y } : { id: o.id, k: o.k, x: o.x, y: o.y, d: o.d })
    }
    return { piso: s.piso, div: s.div, objs }
  } catch { return base }
}
export const dimOf = (s: Sala) => ({ w: s.piso[0]?.length ?? MW, h: s.piso.length || MH })

/** tiles com móvel que bloqueia (tapete, parede e cadeira solta não contam) */
export function solidGrid(s: Sala, skip?: number) {
  const { w, h } = dimOf(s), g = Array.from({ length: h }, () => Array<boolean>(w).fill(false))
  for (const o of s.objs) {
    const k = kd(o)
    if (o.id === skip || k.camada || k.passa) continue
    for (let j = 0; j < k.h; j++) for (let i = 0; i < k.w; i++) if (g[o.y + j]) g[o.y + j][o.x + i] = true
  }
  return g
}

/** quanto a arte do móvel sobe acima do próprio tile (px, medido no desenho) */
const ALTURA: Record<string, number> = {
  planta: 10, balcao: 8, estante: 21, bebedouro: 14, arquivo: 7, impressora: 8, 'painel-quartos': 31, 'painel-placar': 31,
  'guarda-sol': 26, coqueiro: 20, 'fogao-lenha': 24, lampiao: 24, 'arvore-natal': 31, 'boneco-neve': 14, fliperama: 15,
  espresso: 11, 'vitrine-doces': 8, geladeira: 19, fogao: 8, 'pia-cozinha': 7, 'micro-ondas': 7, pebolim: 8, 'caca-niquel': 16,
  'totem-crash': 16, 'totem-minas': 16, 'caixa-fichas': 14, 'globo-bingo': 22, 'banca-cartelas': 12, 'maquina-refri': 16, cabine: 13, 'pia-banheiro': 25, rede: 10, fonte: 10, 'cerca-viva': 7,
  'mesa-planta': 7, 'bancada-ferramentas': 23, lapide: 11, 'arvore-seca': 44, 'livro-condolencias': 12, 'balcao-cartorio': 11, 'carrinho-rouparia': 8,
}
/** decoração de parede desce até y 26: móvel cuja arte passa disso fica na frente dela */
const tapa = (o: Obj, w: Obj) => !kd(o).camada && o.y * T - (ALTURA[o.k] ?? 0) < 26 && o.x < w.x + kd(w).w && w.x < o.x + kd(o).w

/** decoração de parede atrás de móvel alto ou em cima de outra vai pro lugar livre mais perto (se tiver) */
export function arrumaParede(s: Sala): Sala {
  const objs = [...s.objs], out = { ...s, objs }
  for (const w of objs.filter(o => kd(o).camada === 'parede')) {
    const i = objs.indexOf(w)
    if (!check(out, w, () => null)) continue
    for (let d = 1; d < dimOf(s).w; d++) {
      const c = [w.x - d, w.x + d].map(x => ({ ...w, x })).find(c => !check(out, c, () => null))
      if (c) { objs[i] = c; break }
    }
    // sem lugar na parede: o móvel alto da frente desce um tile (se couber e todo mundo ainda chegar na mesa)
    const cur = objs[i]
    if (check(out, cur, () => null)) for (const p of objs.filter(p => tapa(p, cur))) {
      const j = objs.indexOf(p), c = { ...p, y: p.y + 1 }
      objs[j] = c
      if (check(out, c, () => null) || reach(out, () => null)) objs[j] = p
    }
  }
  return out
}

const deskName = (o: Obj, nameOf: NameOf) => o.d === undefined ? null : nameOf(o.d)

/** motivo de não poder ficar ali, ou null */
export function check(s: Sala, o: Obj, nameOf: NameOf): string | null {
  const k = kd(o), { w: SW, h: SH } = dimOf(s)
  if (k.camada === 'parede') {
    if (o.x < 1 || o.x + k.w > SW - 1) return 'Fora da parede'
    for (const p of s.objs) if (p.id !== o.id && kd(p).camada === 'parede' && o.x < p.x + kd(p).w && p.x < o.x + k.w) return 'Já tem coisa nesse pedaço da parede'
    if (s.objs.some(p => p.id !== o.id && tapa(p, o))) return 'Tem móvel alto na frente desse pedaço da parede'
    return null
  }
  if (o.x < 1 || o.y < 2 || o.x + k.w > SW - 1 || o.y + k.h > SH - 1) return 'Fora da sala'
  if (k.camada === 'chao') return null
  if (s.objs.some(p => p.id !== o.id && kd(p).camada === 'parede' && tapa(o, p))) return 'Ia tapar a decoração da parede'
  const solid = solidGrid(s, o.id)
  for (let j = 0; j < k.h; j++) for (let i = 0; i < k.w; i++) {
    if (s.div[o.y + j][o.x + i]) return 'Em cima da parede'
    if (!k.passa && solid[o.y + j][o.x + i]) return 'Em cima de outro móvel'
  }
  if (isDesk(o.k)) for (let i = 0; i < k.w; i++) if (o.y - 1 < 2 || solid[o.y - 1][o.x + i] || s.div[o.y - 1][o.x + i]) return 'A cadeira precisa de espaço atrás da mesa'
  if (!k.passa) for (const d of s.objs) if (d.id !== o.id && isDesk(d.k)) for (let i = 0; i < kd(d).w; i++) {
    const tx = d.x + i, ty = d.y - 1
    if (tx >= o.x && tx < o.x + k.w && ty >= o.y && ty < o.y + k.h) { const n = deskName(d, nameOf); return `Ficou em cima da cadeira ${n ? 'de ' + n : 'de outra mesa'}` }
  }
  return null
}

/** todo mundo continua chegando na própria mesa? */
export function reach(s: Sala, nameOf: NameOf): string | null {
  const solid = solidGrid(s), { w: SW, h: SH } = dimOf(s)
  const ok = (x: number, y: number) => x >= 1 && y >= 2 && x < SW - 1 && y < SH - 1 && !solid[y][x] && !s.div[y][x]
  const desks = s.objs.filter(o => isDesk(o.k))
  if (!desks.length) return null
  const seen = new Set<number>(), q: [number, number][] = [[desks[0].x, desks[0].y - 1]]
  seen.add(q[0][1] * SW + q[0][0])
  while (q.length) {
    const [x, y] = q.shift()!
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy
      if (!ok(nx, ny) || seen.has(ny * SW + nx)) continue
      seen.add(ny * SW + nx); q.push([nx, ny])
    }
  }
  const lost = desks.find(d => !seen.has((d.y - 1) * SW + d.x))
  if (!lost) return null
  const n = deskName(lost, nameOf)
  return `Assim ${n ? 'a mesa de ' + n : 'uma mesa'} fica sem caminho`
}

/** piso, paredes e divisórias */
export function renderStatic(piso: Piso[][], div: boolean[][]) {
  const MW = piso[0].length, MH = piso.length
  const cv = document.createElement('canvas'); cv.width = MW * T; cv.height = MH * T
  const c = cv.getContext('2d')!
  for (let ty = 2; ty < MH - 1; ty++) for (let tx = 1; tx < MW - 1; tx++) PISOS[piso[ty][tx]].draw(c, tx * T, ty * T)
  for (let tx = 1; tx < MW - 1; tx++) { upperWall(c, tx * T, 0); wallFace(c, tx * T, T) }
  for (let ty = 0; ty < MH; ty++) { r(c, WALL, 0, ty * T, T, T); r(c, WALL_HI, T - 2, ty * T, 2, T); r(c, WALL, (MW - 1) * T, ty * T, T, T); r(c, WALL_HI, (MW - 1) * T, ty * T, 2, T) }
  for (let tx = 1; tx < MW - 1; tx++) { r(c, WALL, tx * T, (MH - 1) * T, T, T); r(c, WALL_HI, tx * T, (MH - 1) * T, T, 2) }
  r(c, SHADOW, T, 2 * T, (MW - 2) * T, 3); r(c, SHADOW, T, 2 * T, 3, (MH - 3) * T)
  const wl = (x: number, y: number) => x <= 0 || x >= MW - 1 || (div[y]?.[x] ?? false)
  for (let ty = 2; ty < MH - 1; ty++) for (let tx = 1; tx < MW - 1; tx++) {
    if (!div[ty][tx]) continue
    const x = tx * T, y = ty * T
    if (wl(tx - 1, ty) || wl(tx + 1, ty)) {
      r(c, WALL, x, y, T, 3); r(c, WALL_HI, x, y + 3, T, 1); r(c, PAPER, x, y + 4, T, 5)
      r(c, WAIN, x, y + 9, T, 5); r(c, WAIN_HI, x, y + 9, T, 1); r(c, BASE, x, y + 14, T, 2)
      if (!div[ty + 1]?.[tx]) r(c, SHADOW, x, y + T, T, 3)
    } else {
      r(c, OUT, x + 5, y, 6, T); r(c, '#6e5446', x + 6, y, 4, T); r(c, '#8a6c5a', x + 6, y, 1, T)
      if (!div[ty - 1]?.[tx]) r(c, '#9c7d69', x + 6, y, 4, 2)
      r(c, 'rgba(70,40,20,.16)', x + 11, y, 3, T)
    }
  }
  return cv
}

/** fundo do jogo: estático + luz das janelas + tapetes + sombras */
export function renderRoom(s: Sala, grid = false, light = true) {
  const cv = renderStatic(s.piso, s.div), c = cv.getContext('2d')!, { w: MW, h: MH } = dimOf(s)
  if (light) for (const o of s.objs) if (o.k === 'janela') { c.fillStyle = 'rgba(255,248,225,.22)'; for (let k = 0; k < 22; k++) c.fillRect(o.x * T + 3 + Math.floor(k / 2), 2 * T + k, 26, 1) }
  for (const o of s.objs) if (kd(o).camada === 'chao') kd(o).draw(c, o.x * T, o.y * T, 0)
  if (grid) { c.globalAlpha = 0.1; for (let x = 1; x < MW; x++) r(c, '#000', x * T, 2 * T, 0.5, (MH - 3) * T); for (let y = 2; y < MH; y++) r(c, '#000', T, y * T, (MW - 2) * T, 0.5); c.globalAlpha = 1 }
  for (const o of s.objs) { const k = kd(o); if (k.camada || k.passa) continue; const m = sombraDe(o.k); if (m) r(c, SHADOW, o.x * T + m.x, o.y * T + m.y, m.w, 3) }
  return cv
}

/** sombra encostada no desenho do móvel (não no pé do tile): mede a arte uma vez e guarda */
const SOMBRAS = new Map<string, { x: number; y: number; w: number } | null>()
function sombraDe(kind: string) {
  if (SOMBRAS.has(kind)) return SOMBRAS.get(kind)!
  const k = KINDS[kind], up = k.up ?? 0, W = (k.w + 2) * T, H = (k.h + up + 2) * T, ox = T, oy = (up + 1) * T
  let m: { x: number; y: number; w: number } | null = { x: 1, y: k.h * T, w: k.w * T - 2 }
  try {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H
    const c = cv.getContext('2d', { willReadFrequently: true })!
    k.draw(c, ox, oy, 0)
    const px = c.getImageData(0, 0, W, H).data, a = (x: number, y: number) => px[(y * W + x) * 4 + 3] > 200
    let y1 = -1
    for (let y = H - 1; y >= 0 && y1 < 0; y--) for (let x = 0; x < W; x++) if (a(x, y)) { y1 = y; break }
    if (y1 < 0) m = null
    else {
      // largura da base: o que tem nas últimas linhas do desenho (pés contam)
      let x0 = W, x1 = -1
      for (let y = Math.max(0, y1 - 3); y <= y1; y++) for (let x = 0; x < W; x++) if (a(x, y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x) }
      m = { x: x0 - ox + 1, y: y1 + 1 - oy, w: Math.max(2, x1 - x0 - 1) }
    }
  } catch { /* sem canvas: fica no pé do tile */ }
  SOMBRAS.set(kind, m)
  return m
}

/** móvel comum (mesa de trabalho quem desenha é o jogo, com cadeira e gente) */
export function drawFurniture(c: C2D, o: Obj, t: number) {
  const k = kd(o)
  if (k.camada !== 'parede') return k.draw(c, o.x * T, o.y * T, t)
  // parede desenha em y fixo da sala: sala de baixo do andar (o.y deslocado) precisa descer junto
  c.save(); c.translate(0, o.y * T); k.draw(c, o.x * T, 0, t); c.restore()
}

export function bbox(o: Obj) {
  const k = kd(o)
  if (k.camada === 'parede') return { x: o.x * T, y: 0, w: k.w * T, h: 2 * T }
  return { x: o.x * T, y: (o.y - (k.up ?? 0)) * T, w: k.w * T, h: (k.h + (k.up ?? 0)) * T }
}

export function hitTest(s: Sala, mx: number, my: number): Obj | null {
  const inside = (o: Obj) => { const b = bbox(o); return mx >= b.x && mx < b.x + b.w && my >= b.y && my < b.y + b.h }
  const rest = s.objs.filter(o => !kd(o).camada).sort((a, b) => (b.y + kd(b).h) - (a.y + kd(a).h))
  // pé do móvel tem prioridade sobre a arte que sobe
  const foot = rest.find(o => { const k = kd(o); return mx >= o.x * T && mx < (o.x + k.w) * T && my >= o.y * T && my < (o.y + k.h) * T })
  return foot ?? rest.find(inside) ?? s.objs.find(o => kd(o).camada === 'parede' && inside(o)) ?? s.objs.find(o => kd(o).camada === 'chao' && inside(o)) ?? null
}

/** Relógio de parede com a hora de Brasília: ponteiro de hora, de minuto e o dos segundos (vermelho) */
function relogio(c: C2D, cx: number, cy: number) {
  disc(c, cx, cy, 6, OUT); disc(c, cx, cy, 5, '#fbfbf8')
  for (const [dx, dy] of [[0, -4], [4, 0], [0, 4], [-4, 0]]) r(c, '#b8bccb', cx + dx, cy + dy, 1, 1)
  const h = horaSP().h, seg = new Date().getSeconds()
  const mao = (ang: number, len: number, cor: string) => {
    for (let k = 1; k <= len; k++) r(c, cor, cx + Math.round(Math.sin(ang) * k), cy - Math.round(Math.cos(ang) * k), 1, 1)
  }
  mao(((h % 12) / 12) * Math.PI * 2, 2, OUT)
  mao(((h % 1)) * Math.PI * 2, 4, OUT)
  mao((seg / 60) * Math.PI * 2, 4, '#e05a47')
  r(c, OUT, cx, cy, 1, 1)
}
