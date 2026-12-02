// TRASMISSIONE T04 (2 dicembre 2026): pinza rifatta per la siringa vera (disco Ø24 × 1, croce da 15, asta 17); braccio e
// biella sono quelli della T03, già stampati, e la biella entra come misura fissa.
// T03 (22 novembre 2026, corretta dopo la controanalisi): i tre pezzi mobili fra servo e stantuffo, da stampare insieme alla base.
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

// Siringa vera, misurata da Gabriele il 2 dicembre (le quote P05 e P07 di modello.cjs erano sbagliate: disco Ø28 × 3,
// asta 16). Restano in modello.cjs perché la base è già stampata con quelle; qui servono solo alla pinza e alla corsa.
const siringa = {
  disco: 24,             // misura A
  disco_spesso: 1,       // misura B
  stelo_largo: 15,       // misura C: larghezza della croce dello stelo
  asta_zero: 17,         // misura D: dalla flangia alla faccia del disco, stantuffo tutto dentro
  aletta_spessa: 1.5,    // dalle foto
  raccordo_punta: 3.3,   // le punte delle alette si allargano verso il disco (foto): la croce arriva a circa 21,6 mm
  raccordo_faccia: 1,    // IPOTESI: raccordo fra le facce delle alette e il disco
  stelo_lungo: q.ipotesi.stelo_lungo,
};

const t = {
  revisione: 'T04',
  siringa,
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
  // T04: la biella è già stampata (T03) con questo interasse, scelto allora per riprodurre la corsa della revisione 03;
  // da qui in avanti è un dato fisso e si adattano gli altri pezzi.
  biella: { larga: 10, spessa: 5, foro: 3.1, interasse: 90.15228810780707 },
  // Perni: M3×20 dall'alto, la testa trattiene la biella; dadi normali serrati sul pezzo fisso (vedi pernoDallAlto).
  perno: { diam: 3, lunga: 20, testa_alta: 3, testa_diam: 5.6, dado_alto: 2.4, rondella: 0.5, rondella_r: 3.5,
    foro_passante: 3.4, chiave_dado: 5.5 },
  pinza: {
    disco_r: siringa.disco / 2,
    disco_spesso: siringa.disco_spesso,
    gioco_disco: 0.5,                     // sul raggio: entra anche un disco da 23 (prima lettura di Gabriele)
    // T04: fessura da 2 mm per il disco da 1 (era 4,5 per un disco ipotizzato da 3): le viti di registro recuperano
    // il millimetro e spingono il disco contro il labbro.
    fessura: 2,
    // retro da 6,5 (era 5): la distanza fra disco e perno scende da 16,5 a 15,5 mm e compensa l'asta più lunga di
    // 1 mm (17 invece di 16), così con la biella già stampata la corsa resta quella della revisione 03.
    labbro: 3.5, retro: 6.5, parete: 2.5,
    // Taglio del labbro per lo stelo a croce, aperto in basso (la pinza si cala dall'alto sul disco), con le alette
    // girate in verticale e in orizzontale: in basso largo 22 mm fino a 2,5 mm sopra l'asse (aletta orizzontale con
    // i raccordi di punta, 21,6 mm); sopra, un'asola larga 5 mm fino a 11,5 mm (aletta verticale, punta a 10,8).
    taglio_largo: 22, taglio_alto: 2.5, asola_larga: 5, asola_alta: 11.5,
    // T03: fianchi dritti fino al piatto (larghi quanto il corpo): il labbro anteriore poggia sul piatto fin dal primo
    // strato. Nella T02 le sue due punte nascevano nel vuoto a 4,5 mm dal piatto (controanalisi del 22 novembre).
    sotto_asse: 24,
    // Due pioli sotto il disco (viti M3×16 autofilettanti nel retro): impediscono alla pinza di sfilarsi verso l'alto.
    // T04: a 11,6 mm sotto l'asse il gambo passa a circa 0,6 mm dal bordo del disco Ø24 e dentro il taglio del labbro.
    piolo_dy: 8.0, piolo_dz: -11.6,
    orecchia_lunga: 14, orecchia_larga: 10, orecchia_alta: 7,
    // Viti di registro SOPRA l'asse (T04): la punta deve spingere il disco contro una parte piena del labbro, e sotto
    // i 2,5 mm il labbro è tagliato per l'aletta orizzontale. A 9 mm di lato le teste restano fuori dall'orecchia.
    registro_dy: 9, registro_dz: 4, foro_autofilettante: 2.6, svasatura_testa: 7,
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
// Biella stampata (T03): fino alla T03 l'interasse si calcolava qui perché lo stantuffo rifacesse la corsa della
// revisione 03 (stessa media dei fine corsa); ora il pezzo esiste e la sua misura è un dato.
function lunghezzaBiella() { return t.biella.interasse; }

function cinematicaT(comando, L = lunghezzaBiella()) {
  const z = quote(), d = z.d;
  const pt = puntaBraccio(comando, d);
  const perno = [pernoPinzaX(comando, L, d), d.ySiringa];
  const discoX = perno[0] - pernoDaDisco();
  const corsa = discoX - d.flangiaX - t.siringa.asta_zero;   // flangia dove la base la ferma, asta vera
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
    // Sede del disco, aperta in basso: la pinza si cala sul disco e i pioli, avvitati dopo, la chiudono.
    cilX(ra, 0, k.fessura, 0, 0), bb(0, k.fessura, -ra, ra, -k.sotto_asse - 1, 0),
    // Taglio del labbro per lo stelo a croce (T04), aperto in basso come la sede: largo per l'aletta orizzontale,
    // poi un'asola stretta per quella verticale.
    bb(xF - 1, E, -k.taglio_largo / 2, k.taglio_largo / 2, -k.sotto_asse - 1, k.taglio_alto),
    bb(xF - 1, E, -k.asola_larga / 2, k.asola_larga / 2, 0, k.asola_alta),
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
  return { squadretta, perni, registro, stantuffo: stantuffoReale(P) };
}

// Stantuffo vero (T04): disco Ø24 × 1 e stelo a croce largo 15 con alette da 1,5, girato con le alette in verticale e
// in orizzontale. I raccordi verso il disco sono disegnati come smussi dritti, che contengono il raccordo curvo vero:
// il controllo delle collisioni è quindi dalla parte della sicurezza.
function stantuffoReale(P) {
  const { d, k, z } = P, s = t.siringa, yc = d.ySiringa, zc = z.asse;
  const x1 = k.discoX, x0 = x1 - s.stelo_lungo, m = s.stelo_largo / 2, a = s.aletta_spessa / 2;
  const rp = s.raccordo_punta, rf = s.raccordo_faccia;
  const aletta = orizzontale => {
    const box = (xa, xb, lungo, spesso) => orizzontale
      ? bb(xa, xb, yc - lungo, yc + lungo, zc - spesso, zc + spesso)
      : bb(xa, xb, yc - spesso, yc + spesso, zc - lungo, zc + lungo);
    return union(box(x0, x1, m, a),
      hull(box(x1 - rp, x1 - rp + E, m, a), box(x1 - E, x1, m + rp, a)),
      hull(box(x1 - rf, x1 - rf + E, m, a), box(x1 - E, x1, m, a + rf)));
  };
  return union(aletta(true), aletta(false), cilX(s.disco / 2, x1, x1 + s.disco_spesso, yc, zc));
}

module.exports = { t, quote, cinematicaT, lunghezzaBiella, posa, riferimentiMobili, braccioLocale, biellaLocale,
  pinzaLocale, pernoDaDisco, stantuffoReale };
