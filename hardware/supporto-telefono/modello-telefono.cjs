// SUPPORTO PER L'IPHONE che fa da telecamera del palombaro (revisione S01, 6 dicembre 2026, Claude).
// Sostituisce libri e appoggi di fortuna: base larga, culla a U per il telefono in orizzontale (come nella
// postazione del 5 dicembre, immagine 1920 × 1080) e snodo con due rosette dentate per inclinarlo a scatti di 5°.
// Con la base sullo stesso tavolo della bottiglia e lo snodo a 0° la lente sta a 15 cm dal tavolo e guarda in
// orizzontale, come chiede hardware/postazione-ripresa.md (h_lente = 15 cm, telecamera orizzontale).
//
// Quote in mm. X lungo il lato lungo del telefono e lungo l'asse dello snodo; Y verso chi guarda lo schermo
// (la fotocamera guarda verso −Y, cioè verso la bottiglia); Z in alto, Z = 0 sul piano d'appoggio.
//
// Pezzi stampati: base (con l'orecchia dello snodo), culla (sede del telefono con la sua orecchia), manopola,
// tre spessori. Viteria: una vite M3×20 e due dadi M3 normali (come quelli dei perni della trasmissione).
//
// Rosette dentate: 72 denti (uno ogni 5°) con i fianchi piani che passano per l'asse, come in un giunto Hirth.
// Le due rosette sono la STESSA superficie x = Xm + r·a·tri(θ), con a = π/(2·denti): combaciano a ogni multiplo
// di 5° e i fianchi sono a 90° a qualunque raggio (denti alti 0,24 mm all'interno, 0,74 mm all'esterno).

const m = require('../cad-base/node_modules/@jscad/modeling');
const { cuboid, cylinder, circle, rectangle, polygon, polyhedron, roundedRectangle } = m.primitives;
const { union, subtract } = m.booleans;
const { translate, rotateX, rotateZ } = m.transforms;
const { extrudeLinear } = m.extrusions;
const { hull } = m.hulls;
const { measureVolume } = m.measurements;

const q = {
  revisione: 'S01',
  lente_dal_piano: 150,                 // mm: centro della corsa del marcatore (7–23 cm), postazione-ripresa.md
  telefono: {
    nome: 'iPhone 15 Pro', lungo: 146.6, alto: 70.6, spesso: 8.25,
    con_cover: [151, 75, 11.5],         // stima con una cover comune: da misurare (vedi README)
    lente_dal_bordo_alto: 15,           // circa: telefono in orizzontale, fotocamere in alto
    lente_dal_lato_corto: 15,
  },
  base: { lunga: 120, profonda: 120, spessa: 5, raggio_angoli: 8,
          piedino_d: 12.5, piedino_h: 1.2, piedino_dal_bordo: 13 },
  snodo: {
    r_disco: 19, denti: 72, r_dentro: 5.5, r_fuori: 17, scostamento: 0.3,
    spessa_culla: 6, spessa_base: 8, foro: 3.4,
    inclinazione_max: 30, tacche_ogni: 5,   // oltre ±30° il baricentro esce troppo dalla base
  },
  culla: { lunga: 90, sede: 12.5, fondo: 4, schienale: 4, schienale_alto: 22,
           dente: 3, dente_alto: 8, sopra_asse: 22 },
  dado: { chiave: 5.5, cava_chiave: 5.8, alto: 2.4, cava_alta: 2.7 },
  vite: { lunga: 20, d: 3, testa_d: 5.5, testa_h: 3 },
  manopola: { d: 24, alta: 7.5, tacche: 10, r_tacca: 2.5, sede_testa_d: 6.0, sede_testa_h: 3.3 },
  spessori: [1, 2, 4],                  // mm, si infilano fra schermo e dente se il telefono balla
  spessore_lungo: 80, spessore_alto: 10,
  stampa: { diametro: 200, margine_radiale: 5, altezza: 250 },
};

// ---- Grandezze derivate ----
const s = q.snodo, c = q.culla;
const Zsede_su_asse = c.sopra_asse + c.fondo;                      // appoggio del telefono sopra l'asse
const Za = q.lente_dal_piano - Zsede_su_asse - (q.telefono.con_cover[1] - q.telefono.lente_dal_bordo_alto);
if (Za - s.r_disco < q.base.spessa + 3) throw new Error('Asse dello snodo troppo basso per la base');
const a = Math.PI / (2 * s.denti);                                 // pendenza dei denti: fianchi a 90°
const f = a * s.r_fuori + s.scostamento;                           // faccia piana delle orecchie dal piano medio
const xCullaFuori = c.lunga / 2;                                   // faccia esterna dell'orecchia della culla
const Xm = xCullaFuori - s.spessa_culla - f;                       // piano medio delle rosette
const culla = { x0: Xm + f, x1: xCullaFuori };                     // orecchia della culla
const orecchia = { x0: Xm - f - s.spessa_base, x1: Xm - f };       // orecchia della base
const Zf = Za + c.sopra_asse;                                      // sotto del fondo della culla
const Zsede = Zf + c.fondo;                                        // dove appoggia il telefono
const yDietro = -c.sede / 2 - c.schienale;                         // schienale, dal lato della bottiglia
const yDavanti = c.sede / 2 + c.dente;
const d = { Za, a, f, Xm, culla, orecchia, Zf, Zsede, yDietro, yDavanti };

const SEG = 96;

// (u, v, w) → (w, u, v): un profilo disegnato nel piano (y, z) ed estruso lungo z diventa un prisma lungo x.
const lungoX = solido => rotateZ(Math.PI / 2, rotateX(Math.PI / 2, solido));
function prismaX(forma2d, x0, x1) {
  return translate([x0, 0, 0], lungoX(extrudeLinear({ height: x1 - x0 }, forma2d)));
}
const cilindroX = (r, x0, x1) => prismaX(circle({ radius: r, center: [0, Za], segments: SEG }), x0, x1);
const rettangolo = (y0, y1, z0, z1) => rectangle({ size: [y1 - y0, z1 - z0], center: [(y0 + y1) / 2, (z0 + z1) / 2] });
const scatola = (x0, x1, y0, y1, z0, z1) => cuboid({ size: [x1 - x0, y1 - y0, z1 - z0],
  center: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2] });

// Una corona di denti fra la superficie comune e il piano xb (dentro l'orecchia di 0,5 mm, per unirsi bene).
// lato = +1: materiale verso +x (culla); lato = −1: verso −x (base).
function rosetta(lato) {
  const n = 2 * s.denti, xb = Xm + lato * (f + 0.5);
  const punti = [];
  for (let k = 0; k < n; k++) {
    const th = k * Math.PI / s.denti, t = k % 2 === 0 ? 1 : -1, cs = Math.cos(th), sn = Math.sin(th);
    for (const [x, r] of [[Xm + s.r_dentro * a * t, s.r_dentro], [Xm + s.r_fuori * a * t, s.r_fuori],
                          [xb, s.r_dentro], [xb, s.r_fuori]]) {
      punti.push([x, r * cs, Za + r * sn]);
    }
  }
  const facce = [];
  for (let k = 0; k < n; k++) {
    const j = (k + 1) % n, I = 4 * k, O = I + 1, Ib = I + 2, Ob = I + 3, I2 = 4 * j, O2 = I2 + 1, Ib2 = I2 + 2, Ob2 = I2 + 3;
    facce.push([I, O, O2, I2], [Ib, Ib2, Ob2, Ob], [O, Ob, Ob2, O2], [I, I2, Ib2, Ib]);
  }
  let solido = polyhedron({ points: punti, faces: facce });
  if (measureVolume(solido) < 0) solido = polyhedron({ points: punti, faces: facce.map(x => [...x].reverse()) });
  return solido;
}

// Esagono con due lati orizzontali, nel piano (u, v): «chiave» è la distanza fra i lati.
function esagono(chiave, centro = [0, 0]) {
  const r = chiave / Math.sqrt(3);
  return polygon({ points: [0, 1, 2, 3, 4, 5].map(i => [centro[0] + r * Math.cos(i * Math.PI / 3),
                                                       centro[1] + r * Math.sin(i * Math.PI / 3)]) });
}

// Tacche sul bordo dell'orecchia della base, ogni 5° fra −30° e +30° (0° = fotocamera orizzontale): quella dello
// 0 è larga il doppio, quelle dei multipli di 10° più profonde. Sopra l'asse il bordo è l'arco di raggio 19,
// sotto è il fianco piano y = 19. L'indice è la punta sul disco della culla.
function tacche() {
  const tagli = [];
  for (let g = -s.inclinazione_max; g <= s.inclinazione_max; g += s.tacche_ogni) {
    const th = g * Math.PI / 180, rs = th >= 0 ? s.r_disco : s.r_disco / Math.cos(th);
    const largo = g === 0 ? 1.6 : 0.7, fondo = g % 10 === 0 ? 1.4 : 0.8;
    const taglio = cuboid({ size: [3.5, fondo + 3, largo], center: [orecchia.x1 - 1.25, rs - fondo + (fondo + 3) / 2, 0] });
    tagli.push(translate([0, 0, Za], rotateX(th, taglio)));
  }
  return tagli;
}

function base() {
  const b = q.base;
  const piastra = extrudeLinear({ height: b.spessa },
    roundedRectangle({ size: [b.lunga, b.profonda], roundRadius: b.raggio_angoli, segments: 32 }));
  const profilo = hull(circle({ radius: s.r_disco, center: [0, Za], segments: SEG }),
                       rettangolo(-s.r_disco, s.r_disco, 0, b.spessa + 1));
  const forma = union(piastra, prismaX(profilo, orecchia.x0, orecchia.x1), rosetta(-1));
  // dado infilato dall'alto in una fessura a metà spessore: non gira e non cade quando entra la vite
  const xc = (orecchia.x0 + orecchia.x1) / 2, angoli = q.dado.cava_chiave / Math.cos(Math.PI / 6);
  const fessura = scatola(xc - q.dado.cava_alta / 2, xc + q.dado.cava_alta / 2, -angoli / 2 - 0.1, angoli / 2 + 0.1,
                          Za - q.dado.cava_chiave / 2, Za + s.r_disco + 1);
  const px = b.lunga / 2 - b.piedino_dal_bordo, py = b.profonda / 2 - b.piedino_dal_bordo;
  const piedini = [[px, py], [-px, py], [px, -py], [-px, -py]].map(([x, y]) =>
    cylinder({ radius: b.piedino_d / 2, height: b.piedino_h, center: [x, y, b.piedino_h / 2], segments: 48 }));
  return subtract(forma, cilindroX(s.foro / 2, orecchia.x0 - 1, Xm + 1), fessura, ...piedini, ...tacche());
}

// Positivo = fotocamera verso l'alto: la cima del telefono va verso chi guarda (+y), il dorso guarda più in alto.
const ruota = (forma, gradi) => translate([0, 0, Za], rotateX(-gradi * Math.PI / 180, translate([0, 0, -Za], forma)));

// La culla con inclinazione «gradi» (positiva: la fotocamera guarda verso l'alto).
function cullaTelefono(gradi = 0) {
  const profilo = union(rettangolo(yDietro, yDavanti, Zf, Zsede),
                        rettangolo(yDietro, yDietro + c.schienale, Zf, Zsede + c.schienale_alto),
                        rettangolo(yDavanti - c.dente, yDavanti, Zf, Zsede + c.dente_alto));
  // il rettangolo del braccio sta 0,3 mm dentro il fondo: niente facce coincidenti nell'unione
  const braccio = hull(circle({ radius: s.r_disco, center: [0, Za], segments: SEG }),
                       rettangolo(yDietro + 0.3, yDavanti - 0.3, Zf - 0.01, Zf + c.fondo / 2));
  const indice = polygon({ points: [[s.r_disco - 0.6, Za - 1.6], [s.r_disco + 2, Za], [s.r_disco - 0.6, Za + 1.6]] });
  const forma = subtract(
    union(prismaX(profilo, -c.lunga / 2, c.lunga / 2), prismaX(braccio, culla.x0, culla.x1),
          prismaX(indice, culla.x0, culla.x1), rosetta(+1)),
    cilindroX(s.foro / 2, Xm - 1, culla.x1 + 1));
  return ruota(forma, gradi);
}

// Manopola nel suo sistema: faccia d'appoggio sul piatto (z = 0), dado nella cava esagonale aperta sotto,
// testa della vite nella sede sopra. Vite e dado stretti fra loro: la manopola fa girare la vite.
function manopola() {
  const k = q.manopola;
  const incavi = Array.from({ length: k.tacche }, (_, i) => {
    const th = 2 * Math.PI * i / k.tacche;
    return circle({ radius: k.r_tacca, center: [(k.d / 2 + 0.5) * Math.cos(th), (k.d / 2 + 0.5) * Math.sin(th)], segments: 32 });
  });
  const disco = extrudeLinear({ height: k.alta }, subtract(circle({ radius: k.d / 2, segments: SEG }), ...incavi));
  return subtract(disco,
    cylinder({ radius: s.foro / 2, height: k.alta + 2, center: [0, 0, k.alta / 2], segments: 48 }),
    cylinder({ radius: k.sede_testa_d / 2, height: k.sede_testa_h + 1,
               center: [0, 0, k.alta - k.sede_testa_h + (k.sede_testa_h + 1) / 2], segments: 48 }),
    translate([0, 0, -1], extrudeLinear({ height: q.dado.cava_alta + 1 }, esagono(q.dado.cava_chiave))));
}
const manopolaMontata = () => translate([culla.x1, 0, Za], lungoX(manopola()));

const spessore = t => scatola(-q.spessore_lungo / 2, q.spessore_lungo / 2, 0, q.spessore_alto, 0, t);

// ---- Riferimenti (non si stampano): telefono con cover, lente, vite e dadi ----
function telefono(gradi = 0) {
  const [L, H, T] = q.telefono.con_cover;
  const y0 = -c.sede / 2;                           // appoggiato allo schienale
  const corpo = scatola(-L / 2, L / 2, y0, y0 + T, Zsede, Zsede + H);
  const centroLente = [-L / 2 + q.telefono.lente_dal_lato_corto, y0, Zsede + H - q.telefono.lente_dal_bordo_alto];
  const lente = translate(centroLente, rotateX(Math.PI / 2, cylinder({ radius: 6, height: 3, center: [0, 0, 1.5], segments: 48 })));
  return { corpo: ruota(corpo, gradi), lente: ruota(lente, gradi), centroLente };
}
function viteria() {
  const xTesta = culla.x1 + q.manopola.alta - q.manopola.sede_testa_h;   // sotto della testa
  const xPunta = xTesta - q.vite.lunga;
  const xDado = (orecchia.x0 + orecchia.x1) / 2;
  return {
    xTesta, xPunta, xDado,
    forma: union(cilindroX(q.vite.d / 2 - 0.05, xPunta, xTesta),
                 cilindroX(q.vite.testa_d / 2, xTesta, xTesta + q.vite.testa_h),
                 prismaX(esagono(q.dado.chiave, [0, Za]), xDado - q.dado.alto / 2, xDado + q.dado.alto / 2),
                 prismaX(esagono(q.dado.chiave, [0, Za]), culla.x1, culla.x1 + q.dado.alto)),
  };
}

function componenti(gradi = 0) {
  const tel = telefono(gradi);
  return {
    d, q,
    stampati: [
      { nome: '01-base', forma: base(), colore: '#2f80d1', posa: 'piatto' },
      { nome: '02-culla', forma: cullaTelefono(gradi), colore: '#f2a33a', posa: 'orecchia' },
      { nome: '03-manopola', forma: manopolaMontata(), colore: '#5b5f97', posa: 'manopola' },
    ],
    spessori: q.spessori.map(t => ({ nome: `04-spessore-${t}mm`, forma: spessore(t), colore: '#8a8f98' })),
    riferimenti: [
      { nome: 'telefono-con-cover', forma: tel.corpo, colore: '#2b2b2b' },
      { nome: 'lente', forma: tel.lente, colore: '#d93b3b' },
      { nome: 'vite-e-dadi', forma: viteria().forma, colore: '#b8bcc4' },
    ],
  };
}

module.exports = { q, d, componenti, base, cullaTelefono, manopola, telefono, viteria, ruota };
