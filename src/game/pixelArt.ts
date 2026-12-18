import { CandidateId, OfficeId } from './types';

type Palette = Record<string, string>;

const spriteCache = new Map<string, HTMLCanvasElement>();

function renderMatrix(key: string, rows: string[], palette: Palette): HTMLCanvasElement {
  const cached = spriteCache.get(key);
  if (cached) return cached;

  const h = rows.length;
  const w = rows[0].length;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const col = palette[ch];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  spriteCache.set(key, c);
  return c;
}

function getCandidatePalette(id: CandidateId): Palette {
  if (id === 'sari') {
    return {
      H: '#1e1b18', // dark hair
      G: '#fbbf24', // gold hairpin / accent
      S: '#f1c27d', // skin
      D: '#d99b52', // skin shade
      E: '#111827', // eyes
      T: '#0d9488', // teal kebaya
      K: '#0f766e', // kebaya shade
      A: '#f59e0b', // gold selendang sash
      W: '#ffffff', // white
      P: '#1e293b', // dark batik skirt/pants
      B: '#451a03', // shoes
      M: '#e11d48', // megaphone red
    };
  }
  if (id === 'raka') {
    return {
      H: '#18181b', // hair
      G: '#f97316', // orange headband
      S: '#eab676', // skin
      D: '#c68642', // skin shade
      E: '#111827', // eyes
      T: '#2563eb', // field jacket blue
      K: '#1d4ed8', // jacket shade
      A: '#f97316', // orange collar/sash
      W: '#f8fafc', // inner tee
      P: '#334155', // cargo pants
      B: '#0f172a', // sneakers
      M: '#fbbf24', // megaphone gold
    };
  }
  // Budi: Classic Peci & Batik / Rolled White Shirt
  return {
    H: '#111827', // black peci / hair
    G: '#ef4444', // red-white pin / band
    S: '#f1c27d', // skin
    D: '#c68642', // skin shade
    E: '#0f172a', // eyes
    T: '#f8fafc', // crisp white shirt
    K: '#cbd5e1', // shirt shade
    A: '#dc2626', // red-white sash
    W: '#ffffff', // white
    P: '#1e293b', // dark trousers
    B: '#451a03', // shoes
    M: '#ef4444', // megaphone
  };
}

// 16x22 Candidate Frames
const CAND_IDLE_0 = [
  '....HHHHHHHH....',
  '...HHHHHHHHHH...',
  '...HHGGGGGGHH...',
  '...SSSSSSSSSS...',
  '...SSESSSESSS...',
  '...SSSSSSSSSS...',
  '....SSDDDDSS....',
  '...AAATTTTAAA...',
  '..TTTTWTTWTTTT..',
  '..TTAAWTTWAATT..',
  '..SS.TTTTTT.SS..',
  '.....TTTTTT.....',
  '....KKKKKKKK....',
  '....PPPPPPPP....',
  '....PPPPPPPP....',
  '....PPP..PPP....',
  '....PPP..PPP....',
  '....PPP..PPP....',
  '....PPP..PPP....',
  '....BBB..BBB....',
  '...BBBB..BBBB...',
  '................',
];

const CAND_IDLE_1 = [
  '................',
  '....HHHHHHHH....',
  '...HHHHHHHHHH...',
  '...HHGGGGGGHH...',
  '...SSSSSSSSSS...',
  '...SSESSSESSS...',
  '...SSSSSSSSSS...',
  '....SSDDDDSS....',
  '..AAAATTTTAAAA..',
  '..TTTTWTTWTTTT..',
  '..SSATWTTWASSS..',
  '.....TTTTTT.....',
  '....KKKKKKKK....',
  '....PPPPPPPP....',
  '....PPPPPPPP....',
  '....PPP..PPP....',
  '....PPP..PPP....',
  '....PPP..PPP....',
  '....PPP..PPP....',
  '....BBB..BBB....',
  '...BBBB..BBBB...',
  '................',
];

const CAND_RUN_FRAMES: string[][] = [
  // Frame 0: stride wide
  [
    '....HHHHHHHH....',
    '...HHHHHHHHHH...',
    '...HHGGGGGGHH...',
    '...SSSSSSSSSS...',
    '...SSESSSESSS...',
    '...SSSSSSSSSS...',
    '.AA.SSDDDDSS....',
    'AAAATTTTTTAA....',
    '...TTTWTTWTTTSS.',
    '..SSTTWTTWTT....',
    '.....TTTTTT.....',
    '....KKKKKKKK....',
    '....PPPPPPPP....',
    '...PPPP..PPPP...',
    '..PPPP....PPPP..',
    '..PPP......PPP..',
    '.BBB........BBB.',
    'BBBB........BBBB',
    '................',
    '................',
    '................',
    '................',
  ],
  // Frame 1: passing
  [
    '................',
    '....HHHHHHHH....',
    '...HHHHHHHHHH...',
    '...HHGGGGGGHH...',
    '...SSSSSSSSSS...',
    '...SSESSSESSS...',
    '...SSSSSSSSSS...',
    '..AA.SDDDDS.....',
    '.AAAATTTTTT.....',
    '...TTTTWTTWTTS..',
    '...SSTTWTTWT....',
    '.....TTTTTT.....',
    '....KKKKKKKK....',
    '....PPPPPPPP....',
    '....PPPPPPPP....',
    '.....PPP.PPP....',
    '.....PPP..PPP...',
    '.....BBB..BBBB..',
    '....BBBB........',
    '................',
    '................',
    '................',
  ],
  // Frame 2: contact mid
  [
    '....HHHHHHHH....',
    '...HHHHHHHHHH...',
    '...HHGGGGGGHH...',
    '...SSSSSSSSSS...',
    '...SSESSSESSS...',
    '...SSSSSSSSSS...',
    '...SSDDDDSS.....',
    '..AAATTTTTTAA...',
    '.AATTTTTWTTWT...',
    '...SSTTTWTTWSS..',
    '.....TTTTTT.....',
    '....KKKKKKKK....',
    '....PPPPPPPP....',
    '....PPPPPPPP....',
    '....PPP..PPP....',
    '...PPP...PPP....',
    '...BBB...BBBB...',
    '..BBBB..........',
    '................',
    '................',
    '................',
    '................',
  ],
  // Frame 3: opposite stride wide
  [
    '....HHHHHHHH....',
    '...HHHHHHHHHH...',
    '...HHGGGGGGHH...',
    '...SSSSSSSSSS...',
    '...SSESSSESSS...',
    '...SSSSSSSSSS...',
    '.AA.SSDDDDSS....',
    'AAAATTTTTTAA....',
    '..SSTTWTTWTTT...',
    '....TTWTTWTTSS..',
    '.....TTTTTT.....',
    '....KKKKKKKK....',
    '....PPPPPPPP....',
    '...PPPP..PPPP...',
    '..PPPP....PPPP..',
    '..PPP......PPP..',
    '.BBB........BBB.',
    'BBBB........BBBB',
    '................',
    '................',
    '................',
    '................',
  ],
  // Frame 4: high step
  [
    '................',
    '....HHHHHHHH....',
    '...HHHHHHHHHH...',
    '...HHGGGGGGHH...',
    '...SSSSSSSSSS...',
    '...SSESSSESSS...',
    '...SSSSSSSSSS...',
    '..AA.SDDDDS.....',
    '.AAAATTTTTT.....',
    '....TTTWTTWTT...',
    '....SSTWTTWTTSS.',
    '.....TTTTTT.....',
    '....KKKKKKKK....',
    '....PPPPPPPP....',
    '....PPPPPPPP....',
    '....PPP..PPP....',
    '...PPP...BBB....',
    '...BBB..BBBB....',
    '..BBBB..........',
    '................',
    '................',
    '................',
  ],
  // Frame 5: push off
  [
    '....HHHHHHHH....',
    '...HHHHHHHHHH...',
    '...HHGGGGGGHH...',
    '...SSSSSSSSSS...',
    '...SSESSSESSS...',
    '...SSSSSSSSSS...',
    '...SSDDDDSS.....',
    '..AAATTTTTTAA...',
    '..TTTTTWTTWTSS..',
    '..SSTTTWTTWT....',
    '.....TTTTTT.....',
    '....KKKKKKKK....',
    '....PPPPPPPP....',
    '....PPPP.PPPP...',
    '....PPP...PPPP..',
    '....BBB....PPP..',
    '...BBBB....BBBB.',
    '................',
    '................',
    '................',
    '................',
    '................',
  ],
];

const CAND_JUMP = [
  '....HHHHHHHH....',
  '...HHHHHHHHHH...',
  '...HHGGGGGGHH...',
  '...SSSSSSSSSS...',
  '...SSESSSESSS...',
  '...SSSSSSSSSS...',
  '.SS.SSDDDDSS.SS.',
  '.SSAAATTTTAAASS.',
  '...TTTTWTTWTT...',
  '...TTTTWTTWTT...',
  '....KKKKKKKK....',
  '....PPPPPPPP....',
  '...PPPP..PPPP...',
  '...PPP....PPP...',
  '...BBB....BBB...',
  '..BBBB....BBBB..',
  '................',
  '................',
  '................',
  '................',
  '................',
  '................',
];

const CAND_ORASI = [
  '....HHHHHHHH....',
  '...HHHHHHHHHH...',
  '...HHGGGGGGHH...',
  '...SSSSSSSSSS...',
  '...SSESSSESSS...',
  '...SSSSSSWWSS...',
  '....SSDDDDSS....',
  '..AAATTTTTTAAAA.',
  '..TTTTWTTWTTMM..',
  '..TTTTWTTWTTMMMM',
  '..SS.TTTTTT.MMMM',
  '.....TTTTTT.MM..',
  '....KKKKKKKK....',
  '....PPPPPPPP....',
  '....PPPPPPPP....',
  '....PPP..PPP....',
  '....PPP..PPP....',
  '....PPP..PPP....',
  '....BBB..BBB....',
  '...BBBB..BBBB...',
  '................',
  '................',
];

export function getCandidateSprite(
  id: CandidateId,
  pose: 'idle_0' | 'idle_1' | 'jump' | 'orasi' | `run_${number}`
): HTMLCanvasElement {
  const palette = getCandidatePalette(id);
  let matrix = CAND_IDLE_0;
  if (pose === 'idle_1') matrix = CAND_IDLE_1;
  else if (pose === 'jump') matrix = CAND_JUMP;
  else if (pose === 'orasi') matrix = CAND_ORASI;
  else if (pose.startsWith('run_')) {
    const idx = parseInt(pose.split('_')[1], 10) % CAND_RUN_FRAMES.length;
    matrix = CAND_RUN_FRAMES[idx];
  }
  return renderMatrix(`cand_${id}_${pose}`, matrix, palette);
}

// 12x18 Voter Sprites
const VOTER_WALK_0 = [
  '....HHHH....',
  '...HHHHHH...',
  '...SSSSSS...',
  '...SESESS...',
  '...SSSSSS...',
  '..TTTTTTTT..',
  '..TTTTTTTT..',
  '..SS.TT.SS..',
  '....TTTT....',
  '...PPPPPP...',
  '...PP..PP...',
  '...PP..PP...',
  '...PP..PP...',
  '...BB..BB...',
  '..BBB..BBB..',
  '............',
];

const VOTER_WALK_1 = [
  '............',
  '....HHHH....',
  '...HHHHHH...',
  '...SSSSSS...',
  '...SESESS...',
  '...SSSSSS...',
  '..TTTTTTTT..',
  '..TTTTTTTT..',
  '..SS.TT.SS..',
  '....TTTT....',
  '...PPPPPP...',
  '..PPP..PPP..',
  '..BB....BB..',
  '.BBB....BBB.',
  '............',
  '............',
];

const VOTER_CHEER_0 = [
  '..RR........',
  '..WW..HHHH..',
  '..BB.HHHHHH.',
  '..BB.SSSSSS.',
  '..SS.SESESS.',
  '..SS.SSSSSS.',
  '...TTTTTTTT.',
  '...TTTTTTTT.',
  '....TTTTTTSS',
  '....PPPPPP..',
  '....PP..PP..',
  '....PP..PP..',
  '....BB..BB..',
  '...BBB..BBB.',
  '............',
  '............',
];

const VOTER_CHEER_1 = [
  '....RR......',
  '....WW......',
  '....BBHHHH..',
  '....BBHHHHHH',
  '...SS.SSSSSS',
  '...SS.SESESS',
  '....TTSSSSSS',
  '....TTTTTTTT',
  '....TTTTTTTT',
  '....PPPPPP..',
  '...PPP..PPP.',
  '...BB....BB.',
  '..BBB....BBB',
  '............',
  '............',
  '............',
];

export function getVoterSprite(converted: boolean, frame: number, shirtVariant: number): HTMLCanvasElement {
  const shirtColors = ['#dc2626', '#f59e0b', '#0d9488'];
  const palette: Palette = {
    H: '#1c1917',
    S: '#e5b887',
    E: '#0f172a',
    T: converted ? shirtColors[shirtVariant % shirtColors.length] : '#64748b',
    P: '#334155',
    B: '#1e293b',
    R: '#ef4444',
    W: '#ffffff',
  };
  const matrix = converted
    ? frame % 2 === 0
      ? VOTER_CHEER_0
      : VOTER_CHEER_1
    : frame % 2 === 0
    ? VOTER_WALK_0
    : VOTER_WALK_1;
  return renderMatrix(`voter_${converted ? 'c' : 'u'}_${frame % 2}_${shirtVariant % 3}`, matrix, palette);
}

// Buzzer Drone (14x12)
const BUZZER_FRAMES = [
  [
    '......YY......',
    '....RRRRRR....',
    '..DDDDDDDDDD..',
    '.DDDWWDDWWDDD.',
    '.DDDRWDDWRDDD.',
    '.DDDDDDDDDDDD.',
    '..DDDDWWDDDD..',
    '...DDGGGGDD...',
    '..DD......DD..',
    '.DD........DD.',
    '..............',
    '..............',
  ],
  [
    '......WW......',
    '....YYYYYY....',
    '..DDDDDDDDDD..',
    '.DDDWWDDWWDDD.',
    '.DDDRWDDWRDDD.',
    '.DDDDDDDDDDDD.',
    '..DDDDWWDDDD..',
    '...DDGGGGDD...',
    '...DD....DD...',
    '....DD..DD....',
    '..............',
    '..............',
  ],
];

export function getBuzzerSprite(frame: number, windup: boolean): HTMLCanvasElement {
  const palette: Palette = {
    Y: windup ? '#ef4444' : '#facc15',
    R: windup ? '#ffffff' : '#ef4444',
    D: '#1e293b',
    W: '#f8fafc',
    G: '#64748b',
  };
  return renderMatrix(`buzzer_${frame % 2}_${windup ? 'w' : 'n'}`, BUZZER_FRAMES[frame % 2], palette);
}

// Rumor Troll (14x18)
const RUMOR_FRAMES = [
  [
    '...PPPPPP.....',
    '..PPPPPPPP....',
    '..SSSSSSSS....',
    '..SRSSSRSS....',
    '..SSSSSSSS....',
    '..DDDDDDDD....',
    '.DDDDDDDDDD...',
    '.SSDDDDDDSS...',
    '...DDDDDD.....',
    '...BBBBBB.....',
    '...BB..BB.....',
    '...BB..BB.....',
    '..KKK..KKK....',
    '..............',
  ],
  [
    '..............',
    '...PPPPPP.....',
    '..PPPPPPPP....',
    '..SSSSSSSS....',
    '..SRSSSRSS....',
    '..SSSSSSSS....',
    '..DDDDDDDD....',
    '.DDDDDDDDDD...',
    '.SSDDDDDDSS...',
    '...DDDDDD.....',
    '...BBBBBB.....',
    '..BBB..BBB....',
    '..KK....KK....',
    '..............',
  ],
];

export function getRumorSprite(frame: number, windup: boolean): HTMLCanvasElement {
  const palette: Palette = {
    P: '#581c87',
    S: '#cbd5e1',
    R: windup ? '#facc15' : '#ef4444',
    D: '#3b0764',
    B: '#1e1b4b',
    K: '#09090b',
  };
  return renderMatrix(`rumor_${frame % 2}_${windup ? 'w' : 'n'}`, RUMOR_FRAMES[frame % 2], palette);
}

// Angkot / Bajaj (30x20)
const ANGKOT_FRAMES = [
  [
    '....BBBBBBBBBBBBBBBBBBBB......',
    '...BTTTTTTTTTTTTTTTTTTTTB.....',
    '..BTTWWWWWWTTWWWWWWTTWWWWB....',
    '..BTTWWWWWWTTWWWWWWTTWWWWBB...',
    '..BTTWWWWWWTTWWWWWWTTWWWWYYB..',
    '.BTTTTTTTTTTTTTTTTTTTTTTTTTTB.',
    '.BTTTTTTTTTTTTTTTTTTTTTTTTYYB.',
    '.BDDDDDDDDDDDDDDDDDDDDDDDDDDB.',
    '..BB.KKKKK........KKKKK..BBB..',
    '....KKWWWKK......KKWWWKK......',
    '....KKWWWKK......KKWWWKK......',
    '.....KKKKK........KKKKK.......',
  ],
  [
    '..............................',
    '....BBBBBBBBBBBBBBBBBBBB......',
    '...BTTTTTTTTTTTTTTTTTTTTB.....',
    '..BTTWWWWWWTTWWWWWWTTWWWWB....',
    '..BTTWWWWWWTTWWWWWWTTWWWWBB...',
    '..BTTWWWWWWTTWWWWWWTTWWWWYYB..',
    '.BTTTTTTTTTTTTTTTTTTTTTTTTTTB.',
    '.BTTTTTTTTTTTTTTTTTTTTTTTTYYB.',
    '.BDDDDDDDDDDDDDDDDDDDDDDDDDDB.',
    '..BB.KKKKK........KKKKK..BBB..',
    '....KKWWKKK......KKWWKKK......',
    '.....KKKKK........KKKKK.......',
  ],
];

export function getAngkotSprite(frame: number): HTMLCanvasElement {
  const palette: Palette = {
    B: '#0f172a',
    T: '#0ea5e9',
    W: '#bae6fd',
    Y: '#facc15',
    D: '#0284c7',
    K: '#1e293b',
  };
  return renderMatrix(`angkot_${frame % 2}`, ANGKOT_FRAMES[frame % 2], palette);
}

// Rival Boss (20x26)
const BOSS_IDLE = [
  '.....CCCCCCCCCC.....',
  '....CCCCCCCCCCCC....',
  '....CCGGGGGGGGCC....',
  '....SSSSSSSSSSSS....',
  '....SSBBSSSSBBSS....',
  '....SSSSSSSSSSSS....',
  '.....SSDDDDDDSS.....',
  '...BBBBBBBBBBBBBB...',
  '..BBBBWWBBBBWWBBBB..',
  '..BBBBWWWRRWBBBBBB..',
  '..BBBBBBBBBBBBBBBB..',
  '..SS.BBBBBBBBBB.SS..',
  '.....BBBBBBBBBB.....',
  '.....PPPPPPPPPP.....',
  '.....PPPPPPPPPP.....',
  '.....PPPP..PPPP.....',
  '.....PPPP..PPPP.....',
  '.....PPPP..PPPP.....',
  '....KKKKK..KKKKK....',
  '....................',
];

const BOSS_ATTACK = [
  '.....CCCCCCCCCC.....',
  '....CCCCCCCCCCCC....',
  '....CCGGGGGGGGCC....',
  '....SSSSSSSSSSSS....',
  '....SSRRSSSSRRSS....',
  '....SSSSWWWWSSSS....',
  '.....SSDDDDDDSS.....',
  '..SSBBBBBBBBBBBBSS..',
  '.SS.BBWWBBBBWWBB.SS.',
  '....BBWWWRRWBBBB....',
  '....BBBBBBBBBBBB....',
  '.....BBBBBBBBBB.....',
  '.....PPPPPPPPPP.....',
  '.....PPPPPPPPPP.....',
  '....PPPP....PPPP....',
  '....PPPP....PPPP....',
  '...KKKK......KKKK...',
  '....................',
  '....................',
  '....................',
];

export function getBossSprite(officeId: OfficeId, attacking: boolean): HTMLCanvasElement {
  const palettes: Record<OfficeId, Palette> = {
    lurah: {
      C: '#78350f',
      G: '#f59e0b',
      S: '#eab676',
      B: '#374151',
      D: '#b45309',
      W: '#ffffff',
      R: '#ef4444',
      P: '#1f2937',
      K: '#09090b',
    },
    walikota: {
      C: '#1e293b',
      G: '#fbbf24',
      S: '#f1c27d',
      B: '#1e1b4b',
      D: '#c68642',
      W: '#f8fafc',
      R: '#dc2626',
      P: '#0f172a',
      K: '#000000',
    },
    gubernur: {
      C: '#581c87',
      G: '#fde047',
      S: '#f1c27d',
      B: '#701a75',
      D: '#c68642',
      W: '#fdf4ff',
      R: '#f43f5e',
      P: '#3b0764',
      K: '#1e1b4b',
    },
    presiden: {
      C: '#450a0a',
      G: '#facc15',
      S: '#eab676',
      B: '#1c1917',
      D: '#b45309',
      W: '#ffffff',
      R: '#ef4444',
      P: '#0c0a09',
      K: '#000000',
    },
  };
  return renderMatrix(
    `boss_${officeId}_${attacking ? 'a' : 'i'}`,
    attacking ? BOSS_ATTACK : BOSS_IDLE,
    palettes[officeId]
  );
}

// Kotak Suara (Ballot Box) 20x22
const BALLOT_BOX = [
  '......RRRRRRRR......',
  '......WWWWWWWW......',
  '........GGGG........',
  '....BBBBBBBBBBBB....',
  '...BWWWWWWWWWWWWB...',
  '...BWGGGGGGGGGGWB...',
  '...BWWWWWWWWWWWWB...',
  '..BWWWWWWWWWWWWWWB..',
  '..BWWWRRRRRRRRWWWB..',
  '..BWWWRRRRRRRRWWWB..',
  '..BWWWWWWWWWWWWWWB..',
  '..BWWGGGGGGGGGGWWB..',
  '..BWWWWWWWWWWWWWWB..',
  '..BWWWWWWWWWWWWWWB..',
  '..BBBBBBBBBBBBBBBB..',
  '...DDDDDDDDDDDDDD...',
];

export function getBallotBoxSprite(): HTMLCanvasElement {
  return renderMatrix('ballot_box', BALLOT_BOX, {
    R: '#dc2626',
    W: '#f8fafc',
    G: '#f59e0b',
    B: '#1e293b',
    D: '#475569',
  });
}

// Pickups
const PICKUP_BALLOT = [
  '..BBBBBBBB..',
  '.BWWWWWWWWB.',
  '.BWWRRRRWWB.',
  '.BWWWWWWWWB.',
  '.BWWGGGGWWB.',
  '.BWWWWWWWWB.',
  '..BBBBBBBB..',
];

const PICKUP_KOPI = [
  '....WWWW....',
  '...W....W...',
  '..BBBBBBBB..',
  '.BCCCCCCCCB.',
  '.BWWWWWWWWB.',
  '.BCCCCCCCCB.',
  '.BCCCCCCCCB.',
  '..BBBBBBBB..',
];

const PICKUP_NASIKOTAK = [
  '..RRRRRRRR..',
  '.RWWWWWWWWR.',
  '.BBBBBBBBBB.',
  '.BYYYYYYYYB.',
  '.BGGGGGGGGB.',
  '..BBBBBBBB..',
];

export function getPickupSprite(kind: 'ballot' | 'kopi' | 'nasikotak'): HTMLCanvasElement {
  if (kind === 'kopi') {
    return renderMatrix('pickup_kopi', PICKUP_KOPI, {
      W: '#f8fafc',
      B: '#451a03',
      C: '#b45309',
    });
  }
  if (kind === 'nasikotak') {
    return renderMatrix('pickup_nasi', PICKUP_NASIKOTAK, {
      R: '#dc2626',
      W: '#ffffff',
      B: '#334155',
      Y: '#facc15',
      G: '#10b981',
    });
  }
  return renderMatrix('pickup_ballot', PICKUP_BALLOT, {
    B: '#0f172a',
    W: '#f8fafc',
    R: '#ef4444',
    G: '#f59e0b',
  });
}
