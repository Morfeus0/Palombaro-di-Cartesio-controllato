// TRASMISSIONE T03 (22 novembre 2026, corretta dopo la controanalisi): i tre pezzi mobili fra servo e stantuffo, da stampare insieme alla base.
//   - braccio UNIVERSALE: piatto sotto, con due asole radiali; si appoggia su qualunque squadretta originale del
//     sacchetto (croce, disco, stella) e si avvita con autofilettanti nei suoi forellini (niente dentatura stampata).
//     T01 aveva una tasca sagomata sulla barretta a doppio braccio, che però è finita tutta nella prolunga incollata;
//   - biella: barra rigida con due perni M3 (al posto dell'asticella di filo con i ganci a Z e a L);
//   - pinza: abbraccia il disco di spinta dello stantuffo sulle due facce, con due viti di registro.
// Non modifica la base della revisione 03 (già inviata): ne riusa coordinate e quote da modello.cjs. La lunghezza
// della biella è scelta perché lo stantuffo percorra esattamente la stessa corsa della revisione 03 (36–146°).
// Quote in mm. Nessuna misura nuova richiesta: il braccio non dipende dalla forma della squadretta.
const jscad = require('@jscad/modeling');
const { cuboid, cylinder, cylinderElliptic } = jscad.primitives;
const { union, subtract } = jscad.booleans;
const { translate, rotateY, rotateZ } = jscad.transforms;
const { hull } = jscad.hulls;
const M = require('./modello.cjs');
const { q } = M;

const t = {
  revisione: 'T03',
  // Squadretta originale: solo ingombro di riferimento per i controlli (disegnata come la barretta del 18 ottobre).
  squadretta: {
    lunga: 37, larga_mozzo: 9.5, larga_punta: 5.5,
    spessa: 2.5,          // fra 1,5 e 3,5 mm cambia solo l'altezza del braccio di ±1 mm (assorbita dai perni)
    // Faccia inferiore della parte piatta sopra la scatola: 8 mm misurati il 13 novembre sulla prolunga attuale,
    // che usa squadrette dello stesso sacchetto (stesso mozzo).
    sotto_da_cassa: 8,
  },
  // Asole radiali larghe 2 mm: l'autofilettante da 2,2 mm intaglia le pareti, quindi il braccio non può ruotare
  // rispetto alla squadretta qualunque sia la distanza dei suoi forellini dal centro (fra 6,5 e 19 mm).
  // T03: foro centrale da 10 mm, che scavalca la corona rialzata attorno alla vite centrale della squadretta (circa
  // 9 mm); asole PASSANTI da 2,6 mm: l'autofilettante da 2,2 morde solo nel forellino della squadretta, così la testa
  // tira la squadretta a pacco contro il braccio (con l'asola stretta della T02 la vite sarebbe stata filettata in
  // tutti e due i pezzi e non avrebbe potuto stringerli). Il gioco nell'asola (0,2 mm per lato) è circa 0,7° a 17 mm.
  braccio: { raggio: q.cinematica.raggio, sopra_squadretta: 5, mozzo_r: 9, punta_r: 5.5, corto_lungo: 21,
    corto_r: 5, foro_centrale: 10, asola_larga: 2.6, asola_da: 7.5, asola_a: 19 },
  // Fori da 3,1 mm (erano 3,3: fino a 0,6 mm di gioco complessivo, circa 1° al centro della corsa): stampati escono
  // di solito un po' più stretti; si rifiniscono a mano con una punta da 3 mm per un accoppiamento senza gioco.
  biella: { larga: 10, spessa: 5, foro: 3.1 },
  // Perni: M3×20 dall'alto, la testa trattiene la biella; dadi normali serrati sul pezzo fisso (vedi pernoDallAlto).
  perno: { diam: 3, lunga: 20, testa_alta: 3, testa_diam: 5.6, dado_alto: 2.4, rondella: 0.5, rondella_r: 3.5,
    foro_passante: 3.4, chiave_dado: 5.5 },
  pinza: {
    disco_r: q.siringa.disco / 2,         // Ø28 misurato
    disco_spesso: q.ipotesi.disco_spessore, // IPOTESI 3 mm, misura F: la fessura ne accetta fino a 4,2
    gioco_disco: 0.5,                     // sul raggio
    fessura: 4.5,                         // le viti di registro spingono il disco contro il labbro anteriore
    labbro: 3.5, retro: 5, parete: 2.5,
    apertura_stelo: 20,                   // come l'asola del fermo: passa qualunque stelo che entri nel cilindro
    // T03: fianchi dritti fino al piatto (larghi quanto il corpo): il labbro anteriore poggia sul piatto fin dal primo
    // strato. Nella T02 le sue due punte nascevano nel vuoto a 4,5 mm dal piatto (controanalisi del 22 novembre).
    sotto_asse: 24,
    // Due pioli sotto il disco (viti M3×16 autofilettanti nel retro) al posto del bullone di chiusura della T02, che
    // non attraversava niente davanti: impediscono alla pinza di sfilarsi verso l'alto dal disco.
    // 8,0 mm dall'asse (seconda controanalisi del 22 nov): a 8,5 il gambo toccava a filo la parete del labbro
    // (|y| = 10); così restano 0,5 mm dal labbro e circa 0,8 mm dal disco Ø28.
    piolo_dy: 8.0, piolo_dz: -14.2,
    orecchia_lunga: 14, orecchia_larga: 10, orecchia_alta: 7,
    registro_dy: 9, registro_dz: -2, foro_autofilettante: 2.6, svasatura_testa: 7,
  },
};

const E = 0.01;
const bb = (x0, x1, y0, y1, z0, z1) => cuboid({
  size: [Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)],
  center: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2] });
const cilZ = (r, x, y, z0, z1, segments = 40) => cylinder({
  radius: r, height: Math.abs(z1 - z0), center: [x, y, (z0 + z1) / 2], segments });
const cilX = (r, x0, x1, y, z, segments = 48) => translate([(x0 + x1) / 2, y, z],
  rotateY(Math.PI / 2, cylinder({ radius: r, height: Math.abs(x1 - x0), segments })));

// ---- Quote verticali: tutte riferite alla faccia superiore della scatola del servo ----
function quote() {
  const d = M.coordinate();
  const s = t.squadretta, b = t.braccio, p = t.perno;
  const zSqSotto = d.zCassa + s.sotto_da_cassa;
  const zSqSopra = zSqSotto + s.spessa;
  const zA0 = zSqSopra;                               // il braccio poggia sulla faccia piatta della squadretta
  const zA1 = zSqSopra + b.sopra_squadretta;
  const zB0 = zA1 + p.dado_alto + p.rondella;         // dado di serraggio e rondella sopra il pezzo fisso
  const zB1 = zB0 + t.biella.spessa;
  const zL1 = zA1, zL0 = zL1 - t.pinza.orecchia_alta;   // orecchia della pinza alla stessa quota del braccio
  return { d, zSqSotto, zSqSopra, zA0, zA1, zB0, zB1, zL0, zL1, asse: d.z };
}

// Distanza fra la faccia anteriore del disco (verso il cilindro) e l'asse del perno della pinza.
const pernoDaDisco = () => t.pinza.fessura + t.pinza.retro + t.pinza.orecchia_lunga / 2;

function puntaBraccio(comando, d) {
  const phi = (90 + comando - q.cinematica.centro) * Math.PI / 180;
  return { phi, x: t.braccio.raggio * Math.cos(phi), y: d.servoY + t.braccio.raggio * Math.sin(phi) };
}
function pernoPinzaX(comando, biella, d) {
  const pt = puntaBraccio(comando, d);
  const r = biella ** 2 - (pt.y - d.ySiringa) ** 2;
  if (r <= 0) throw new Error('La biella non raggiunge l’asse dello stantuffo');
  return pt.x - Math.sqrt(r);
}
// Disco della revisione 03 (perno nella nervatura, 3 mm davanti al disco, 4 mm fuori asse).
function discoRevisione03(comando) { return M.cinematica(comando).discoX; }

// Biella che riproduce la corsa della revisione 03: stessa media dei fine corsa, quindi stessi margini.
function lunghezzaBiella() {
  const d = M.coordinate(), c = q.cinematica, k = pernoDaDisco();
  const obiettivo = (discoRevisione03(c.minimo) + discoRevisione03(c.massimo)) / 2;
  const media = L => (pernoPinzaX(c.minimo, L, d) + pernoPinzaX(c.massimo, L, d)) / 2 - k;
  let a = 60, b = 140;
  for (let i = 0; i < 80; i++) {
    const m = (a + b) / 2;
    if (media(m) < obiettivo) b = m; else a = m;  // biella più lunga: perno e disco più lontani dal servo (X minore)
  }
  return (a + b) / 2;
}

function cinematicaT(comando, L = lunghezzaBiella()) {
  const z = quote(), d = z.d;
  const pt = puntaBraccio(comando, d);
  const perno = [pernoPinzaX(comando, L, d), d.ySiringa];
  const discoX = perno[0] - pernoDaDisco();
  const corsa = discoX - d.flangiaX - q.siringa.asta_zero;
  const obliquita = Math.atan2(pt.y - perno[1], pt.x - perno[0]) * 180 / Math.PI;
  return { comando, phi: pt.phi, punta: [pt.x, pt.y], perno, discoX, corsa,
    ml: corsa / q.siringa.corsa * q.cinematica.ml_massimi, obliquita, L };
}

// ---- Pezzi stampati, nella posa del comando dato ----
function profiloSquadretta(gioco, z0, z1) {
  const s = t.squadretta, rc = s.larga_mozzo / 2 + gioco, rp = s.larga_punta / 2 + gioco;
  const xp = s.lunga / 2 - s.larga_punta / 2;
  return union(hull(cilZ(rc, 0, 0, z0, z1), cilZ(rp, xp, 0, z0, z1)),
    hull(cilZ(rc, 0, 0, z0, z1), cilZ(rp, -xp, 0, z0, z1)));
}

// Braccio nel suo sistema: asse del servo nell'origine, punta su +X.
function braccioLocale(z) {
  const b = t.braccio, p = t.perno;
  const corpo = union(hull(cilZ(b.mozzo_r, 0, 0, z.zA0, z.zA1), cilZ(b.punta_r, b.raggio, 0, z.zA0, z.zA1)),
    hull(cilZ(b.mozzo_r, 0, 0, z.zA0, z.zA1), cilZ(b.corto_r, -b.corto_lungo, 0, z.zA0, z.zA1)));
  const asola = (da, a) => hull(cilZ(b.asola_larga / 2, da, 0, z.zA0 - 1, z.zA1 + 1, 24),
    cilZ(b.asola_larga / 2, a, 0, z.zA0 - 1, z.zA1 + 1, 24));
  return subtract(corpo,
    cilZ(b.foro_centrale / 2, 0, 0, z.zA0 - 1, z.zA1 + 1),          // vite centrale della squadretta e cacciavite
    asola(b.asola_da, b.asola_a), asola(-b.asola_a, -b.asola_da),
    cilZ(p.foro_passante / 2, b.raggio, 0, z.zA0 - 1, z.zA1 + 1, 24));
}

function biellaLocale(L, z) {
  const b = t.biella;
  return subtract(hull(cilZ(b.larga / 2, 0, 0, z.zB0, z.zB1), cilZ(b.larga / 2, L, 0, z.zB0, z.zB1)),
    cilZ(b.foro / 2, 0, 0, z.zB0 - 1, z.zB1 + 1, 24), cilZ(b.foro / 2, L, 0, z.zB0 - 1, z.zB1 + 1, 24));
}

// Pinza nel sistema del disco: X = 0 sulla faccia anteriore del disco, asse dello stantuffo in Y = 0, Z = 0.
function pinzaLocale(z) {
  const k = t.pinza, ra = k.disco_r + k.gioco_disco, ro = ra + k.parete;
  const xF = -k.labbro, xR = k.fessura + k.retro, xP = pernoDaDisco();
  const zL0 = z.zL0 - z.asse, zL1 = z.zL1 - z.asse;
  const cono = (k.svasatura_testa - t.perno.foro_passante) / 2;
  const corpo = hull(cilX(ro, xF, xR, 0, 0), bb(xF, xR, -ro, ro, -k.sotto_asse, 0));
  // Orecchia del perno, sostenuta da uno svaso a 45° verso il retro: si stampa senza supporti.
  const orecchia = hull(bb(xR - E, xR + k.orecchia_lunga, -k.orecchia_larga / 2, k.orecchia_larga / 2, zL0, zL1),
    bb(xR - E, xR, -k.orecchia_larga / 2, k.orecchia_larga / 2, zL0 - k.orecchia_lunga, zL1));
  const tagli = [
    // Sede del disco, aperta in basso: il disco entra dal basso e il bullone inferiore chiude la pinza.
    cilX(ra, 0, k.fessura, 0, 0), bb(0, k.fessura, -ra, ra, -k.sotto_asse - 1, 0),
    // Apertura del labbro per lo stelo a croce, aperta in basso come la sede.
    cilX(k.apertura_stelo / 2, xF - 1, E, 0, 0), bb(xF - 1, E, -k.apertura_stelo / 2, k.apertura_stelo / 2,
      -k.sotto_asse - 1, 0),
    // Perno della biella (T03): M3×25 che si filetta da sola nell'orecchia (foro da 2,6 mm) e si blocca con un dado
    // sopra; la testa resta libera nella svasatura, che finisce con un cono a 45°: niente soffitto piatto nel vuoto.
    cilZ(k.foro_autofilettante / 2, xP, 0, zL0 - k.orecchia_lunga - 1, zL1 + 1, 24),
    cilZ(k.svasatura_testa / 2, xP, 0, zL0 - k.orecchia_lunga - 1, zL0 - cono, 32),
    translate([xP, 0, zL0 - cono / 2], cylinderElliptic({ height: cono + E,
      startRadius: [k.svasatura_testa / 2, k.svasatura_testa / 2],
      endRadius: [t.perno.foro_passante / 2, t.perno.foro_passante / 2], segments: 32 })),
    // Viti di registro e pioli: autofilettanti nel retro.
    ...[-1, 1].map(s => cilX(k.foro_autofilettante / 2, k.fessura - 1, xR + 1, s * k.registro_dy, k.registro_dz, 24)),
    ...[-1, 1].map(s => cilX(k.foro_autofilettante / 2, k.fessura - 1, xR + 1, s * k.piolo_dy, k.piolo_dz, 24)),
  ];
  return subtract(union(corpo, orecchia), ...tagli);
}

function posa(comando = q.cinematica.centro) {
  const z = quote(), d = z.d, k = cinematicaT(comando);
  const braccio = translate([0, d.servoY, 0], rotateZ(k.phi, braccioLocale(z)));
  const ang = Math.atan2(k.perno[1] - k.punta[1], k.perno[0] - k.punta[0]);
  const biella = translate([k.punta[0], k.punta[1], 0], rotateZ(ang, biellaLocale(k.L, z)));
  const pinza = translate([k.discoX, d.ySiringa, z.asse], pinzaLocale(z));
  return { z, d, k, braccio, biella, pinza };
}

// ---- Riferimenti non stampati: squadretta originale, perni con dadi, viti di registro ----
// Perni (24 novembre, viteria comprata da Gabriele: solo M3×20 e dadi normali, niente autobloccanti): la vite entra
// DALL'ALTO e la sua testa trattiene la biella, che gira libera fra la testa e il distanziale; la vite è bloccata al
// pezzo fisso dai dadi normali serrati sotto (nessun dado lasciato lento, quindi niente autobloccante).
// parti: elenco di [z0, z1, raggio] per dadi e rondelle; gambo: per una vite che si filetta da sola si disegna con il
// diametro del foro (il filetto lo intaglia), come in modello.cjs.
function pernoDallAlto(x, y, zSottoTesta, parti, gambo = t.perno.diam) {
  const p = t.perno;
  return union(cilZ(p.testa_diam / 2, x, y, zSottoTesta, zSottoTesta + p.testa_alta),
    cilZ(gambo / 2, x, y, zSottoTesta - p.lunga, zSottoTesta + E),
    ...parti.map(([z0, z1, r]) => cilZ(r, x, y, z0, z1, r === p.rondella_r ? 32 : 6)));
}

function riferimentiMobili(P) {
  const { z, d, k } = P, kp = t.pinza;
  const squadretta = translate([0, d.servoY, 0], rotateZ(k.phi, profiloSquadretta(0, z.zSqSotto, z.zSqSopra)));
  const pe = t.perno, rd = pe.chiave_dado / Math.sqrt(3), sopra = z.zB1 + pe.rondella;
  // Braccio: rondella e testa sopra la biella; sotto la biella rondella e dado distanziale sul braccio; dado sotto il
  // braccio, serrato contro il distanziale (la vite resta ferma al braccio).
  const sulBraccio = pernoDallAlto(k.punta[0], k.punta[1], sopra, [
    [z.zA1, z.zA1 + pe.dado_alto, rd], [z.zA0 - pe.dado_alto, z.zA0, rd]]);
  // Pinza: la vite si filetta nell'orecchia; sotto la biella sei rondelle (circa 3 mm) come distanziale; sotto
  // l'orecchia un dado serrato contro il cono della svasatura la blocca.
  const contatto = z.zL0 - (rd - pe.foro_passante / 2);   // gli spigoli del dado toccano il cono a 45°
  const sullaPinza = pernoDallAlto(k.perno[0], k.perno[1], sopra, [
    [z.zL1, z.zB0, pe.rondella_r], [contatto - pe.dado_alto, contatto, rd]], kp.foro_autofilettante - 0.1);
  const perni = union(sulBraccio, sullaPinza);
  // Viti di registro: la punta tocca la faccia posteriore del disco, la testa sporge dietro la pinza.
  const xR = k.discoX + kp.fessura + kp.retro;
  const registro = union(...[-1, 1].map(sg => cilX(t.perno.diam / 2, k.discoX + kp.disco_spesso, xR + 8,
    d.ySiringa + sg * kp.registro_dy, z.asse + kp.registro_dz)),
  // Pioli: M3×16 avvitate dal retro, la testa fuori e il gambo che attraversa la fessura sotto il disco.
  ...[-1, 1].map(sg => union(cilX(t.perno.diam / 2, xR - t.perno.lunga + 4, xR, d.ySiringa + sg * kp.piolo_dy,
    z.asse + kp.piolo_dz), cilX(t.perno.testa_diam / 2, xR, xR + t.perno.testa_alta, d.ySiringa + sg * kp.piolo_dy,
    z.asse + kp.piolo_dz))));
  return { squadretta, perni, registro };
}

module.exports = { t, quote, cinematicaT, lunghezzaBiella, posa, riferimentiMobili, braccioLocale, biellaLocale,
  pinzaLocale, pernoDaDisco };
