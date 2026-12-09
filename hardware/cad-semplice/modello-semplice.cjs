// SUPPORTO SERVO-SIRINGA SEMPLIFICATO (V2 Snella)
// Tutte le quote in mm, con Z = 0 sulla faccia superiore della tavoletta di legno.
// Quote reali del banco da ../cad-base/requisiti-e-misure.md (rilievi del 12-13 novembre 2026).
//
// Obiettivo: massima semplicità di montaggio e stampa, stessa (o migliore) rigidezza e precisione:
//   - 2 blocchi compatti fissati alla tavoletta con 4 viti da legno (niente piastrona divisa + giunzione)
//   - 1 barra-dima rimovibile a incastro per posizionarli al millimetro senza righello
//   - siringa tenuta assialmente da una scanalatura rigida per la flangia + 2 fascette (zero morsetti a viti!)
//   - trasmissione a 3 pezzi con spallamenti stampati integrati (zero rondelle impilate!)
//   - un solo tipo di vite M3 in tutto il progetto: 8 viti M3x16 + 2 soli dadi M3 a vista (zero cave cieche!)

const jscad = require('../cad-base/node_modules/@jscad/modeling');
const { cuboid, cylinder, polygon } = jscad.primitives;
const { union, subtract } = jscad.booleans;
const { translate, rotateX, rotateY, rotateZ } = jscad.transforms;
const { extrudeLinear } = jscad.extrusions;
const { hull } = jscad.hulls;

const q = {
  versione: 'V2-semplice',
  // Misure reali confermate da Gabriele (12-13 novembre 2026)
  servo: {
    lunghezza: 40, larghezza: 20, altezza: 40,
    alette: 55, quota_alette: 30, spessore_alette: 2.5,
    asse_da_estremita: 10, interasse_lungo: 47.5, interasse_corto: 9.5,
    cavo_largo: 4.6, cavo_alto: 4.0, cavo_da_fondo: 8.0,
  },
  squadretta: {
    lunga: 37, larga_mozzo: 9.5, larga_punta: 5.5,
    spessa: 2.5, sotto_da_cassa: 8.0,
  },
  siringa: {
    diametro: 21.0, lunghezza: 105.0, cono_lungo: 12.0,
    flangia_larga: 37.5, flangia_alta: 25.0, flangia_spessa: 2.0,
    disco: 28.0, disco_spessore: 3.0, corsa: 70.0, asta_zero: 16.0,
    stelo_largo: 14.0, stelo_lungo: 106.0,
  },
  cinematica: {
    raggio: 35.0, biella: 92.0,
    centro: 86, minimo: 36, massimo: 146, ml_massimi: 20,
    // Disassamento ottimo in Y: minimizza l'obliquità massima su 36-146° (solo ±5,45°!)
    servo_y: -26.25,
  },
  viteria: {
    m3_lunga: 16.0, m3_gambo: 3.0, m3_testa_d: 5.6, m3_testa_h: 3.0,
    dado_chiave: 5.5, dado_h: 2.4,
    foro_autofilettante: 2.6, foro_passante_libero: 3.3, foro_legno: 4.5,
  },
  bloccoServo: {
    // Servo appeso alle alette a z = 32 mm, fondo aperto sulla tavoletta (2 mm di aria sotto il servo)
    z_alette: 32.0,
    base_h: 5.0,
    gioco_corpo: 0.7,         // per lato
    pilastro_oltre: 10.5,     // oltre la scatola da 40 mm -> totale 61 mm
    pilastro_largo: 32.0,
    guancia_lunga: 6.0,
    guancia_alta: 16.0,
    fessura_cavo: 5.5,
    fessura_z0: 5.0,          // sotto i 5 mm resta il ponte di base (cavo esce a z = 8-12 mm)
    foro_profondo: 15.0,      // cieco dall'alto per M3x16 (prende ~13 mm di filetto)
    orecchia_larga: 14.0,     // sporgenza laterale per viti legno
    orecchia_lunga: 14.0,
    tasca_dima_y_off: 11.0,   // spostata dalla fessura cavo
  },
  bloccoSiringa: {
    z_asse: 47.0,
    base_h: 6.0,
    base_larga: 46.0,
    // Testata con scanalatura verticale per la flangia (ZERO viti!)
    testata_ant: 5.8,         // lato cilindro
    testata_post: 5.8,        // lato stantuffo
    fessura_flangia: 2.4,     // per flangia spessa 2.0 mm (+0,4 mm per infilaggio facile)
    fessura_larga: 38.6,      // per flangia larga 37,5 mm
    testata_larga: 46.0,
    testata_sopra_asse: 12.5, // arriva fino al bordo superiore della flangia
    apertura_cilindro: 21.8,  // diametro U per cilindro Ø21
    apertura_stelo: 20.0,     // apertura U per stelo a croce
    // Due selle a U con tunnel passafascetta
    selle_da_flangia: [34.0, 78.0],
    sella_spessa: 14.0,
    sella_larga: 36.0,
    sella_sopra_asse: 4.0,    // abbraccia il cilindro fino a 4 mm sopra il centro
    tunnel_fascetta_x: 8.0,   // larghezza passaggio fascetta
    tunnel_fascetta_z0: 18.0,
    tunnel_fascetta_z1: 22.5,
    orecchia_sporge: 11.0,    // sporgenza laterale orecchie viti legno
    orecchia_lunga: 16.0,
  },
  dima: {
    barra_h: 4.0,
    piolo_h: 4.5,
    larga: 10.0,
    tasca_lunga: 10.0,
    gioco: 0.3,
  },
  braccio: {
    spesso: 5.0,
    spallamento_h: 1.5,
    spallamento_r: 3.8,
    mozzo_r: 9.0,
    punta_r: 6.0,
    corto_lungo: 21.0,
    corto_r: 5.0,
    foro_centrale: 10.0,
    asola_larga: 2.6,
    asola_da: 7.5,
    asola_a: 19.0,
  },
  biella: {
    larga: 12.0,
    spessa: 5.0,
  },
  clip: {
    gioco_disco: 0.5,         // sul raggio -> raggio interno 14,5 mm
    fessura: 4.0,             // accetta dischi fino a 3,8 mm
    labbro: 3.5,
    retro: 6.0,               // 6 mm di filetto M3 nel PLA
    parete: 3.0,              // raggio esterno 17,5 mm
    apertura_stelo: 20.0,
    sotto_asse: 21.5,         // fianchi dritti fino al piatto di stampa (zero isole sospese!)
    vite_pressione_dz: -4.0,  // al centro del disco, ben sotto il perno della biella
    piolo_dz: -16.0,          // 0,5 mm sotto il bordo inferiore del disco Ø28
    orecchia_lunga: 13.0,     // asse perno a +6,5 mm dal retro
    orecchia_larga: 17.0,
    canale_dado_largo: 9.5,   // aperto sotto fra le due mensole a 45° per avvitare il dado con le dita
  },
  stampa: { diametro: 200, margine_radiale: 5 },
};

const E = 0.05;

const bb = (x0, x1, y0, y1, z0, z1) => cuboid({
  size: [Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)],
  center: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2],
});

const cilZ = (r, x, y, z0, z1, segments = 40) => cylinder({
  radius: r, height: Math.abs(z1 - z0), center: [x, y, (z0 + z1) / 2], segments,
});

const cilX = (r, x0, x1, y, z, segments = 48) => translate([(x0 + x1) / 2, y, z],
  rotateY(Math.PI / 2, cylinder({ radius: r, height: Math.abs(x1 - x0), segments })));

const pernoDaDisco = () => q.clip.fessura + q.clip.retro + q.clip.orecchia_lunga / 2;

function puntaBraccio(comando) {
  const phi = (90 + comando - q.cinematica.centro) * Math.PI / 180;
  return {
    phi,
    x: q.cinematica.raggio * Math.cos(phi),
    y: q.cinematica.servo_y + q.cinematica.raggio * Math.sin(phi),
  };
}

function pernoPinzaX(comando) {
  const pt = puntaBraccio(comando);
  const rad = q.cinematica.biella ** 2 - pt.y ** 2;
  if (rad <= 0) throw new Error('La biella non raggiunge l’asse dello stantuffo');
  return pt.x - Math.sqrt(rad);
}

function coordinate() {
  const s = q.servo, sq = q.squadretta, b = q.braccio, bs = q.bloccoServo, si = q.bloccoSiringa;
  const zSede = bs.z_alette;
  const zFondoServo = zSede - s.quota_alette;          // 2.0 mm sopra tavoletta
  const zCassa = zFondoServo + s.altezza;              // 42.0 mm
  const zSqSotto = zCassa + sq.sotto_da_cassa;         // 50.0 mm
  const zSqSopra = zSqSotto + sq.spessa;               // 52.5 mm
  const zA0 = zSqSopra;                                // 52.5 mm
  const zA1 = zA0 + b.spesso;                          // 57.5 mm
  const zB0 = zA1 + b.spallamento_h;                   // 59.0 mm (spallamento integrato!)
  const zB1 = zB0 + q.biella.spessa;                   // 64.0 mm

  const servoX = s.asse_da_estremita - s.lunghezza / 2; // -10.0 mm (alberino in X = 0)
  const servoY = q.cinematica.servo_y;                  // -26.25 mm

  // Posizione flangia centrata sulla corsa 36-146°
  const pMin = pernoPinzaX(q.cinematica.minimo) - pernoDaDisco();
  const pMax = pernoPinzaX(q.cinematica.massimo) - pernoDaDisco();
  const discoMedio = (pMin + pMax) / 2;
  const flangiaX = discoMedio - q.siringa.asta_zero - q.siringa.corsa / 2; // faccia lato stantuffo
  const fronteX = flangiaX - q.siringa.flangia_spessa;                     // faccia lato cilindro

  // Limiti testata (centrata sulla flangia)
  const flangiaCentroX = (flangiaX + fronteX) / 2;
  const fessuraX0 = flangiaCentroX - si.fessura_flangia / 2;
  const fessuraX1 = flangiaCentroX + si.fessura_flangia / 2;
  const testataX0 = fessuraX0 - si.testata_ant;
  const testataX1 = fessuraX1 + si.testata_post;

  const selleX = si.selle_da_flangia.map(v => fronteX - v);
  const siringaX0 = Math.floor(Math.min(...selleX) - si.sella_spessa / 2 - 4);
  const siringaX1 = testataX1;

  const servoX0 = servoX - s.lunghezza / 2 - bs.pilastro_oltre;
  const servoX1 = servoX + s.lunghezza / 2 + bs.pilastro_oltre;

  // Posizioni tasche dima (centri dei due fori quadrati 10x10 mm)
  const tascaSiringaX = siringaX1 + q.dima.tasca_lunga / 2 + 2.5;
  const tascaSiringaY = 0;
  const tascaServoX = servoX0 - q.dima.tasca_lunga / 2 - 2.5;
  const tascaServoY = servoY + bs.tasca_dima_y_off;

  return {
    zSede, zFondoServo, zCassa, zSqSotto, zSqSopra, zA0, zA1, zB0, zB1,
    zSiringa: si.z_asse,
    servoX, servoY, flangiaX, fronteX, flangiaCentroX,
    fessuraX0, fessuraX1, testataX0, testataX1,
    selleX, siringaX0, siringaX1, servoX0, servoX1,
    tascaSiringaX, tascaSiringaY, tascaServoX, tascaServoY,
  };
}

function cinematica(comando = q.cinematica.centro) {
  const d = coordinate();
  const pt = puntaBraccio(comando);
  const px = pernoPinzaX(comando);
  const discoX = px - pernoDaDisco();
  const corsa = discoX - d.flangiaX - q.siringa.asta_zero;
  const obliquita = Math.atan2(pt.y, pt.x - px) * 180 / Math.PI;
  return {
    comando, phi: pt.phi,
    punta: [pt.x, pt.y],
    perno: [px, 0],
    discoX, corsa,
    ml: corsa / q.siringa.corsa * q.cinematica.ml_massimi,
    obliquita,
  };
}

// ---- Posizioni viteria ----
function vitiServo(d) {
  const s = q.servo;
  return [-1, 1].flatMap(sx => [-1, 1].map(sy => ({
    sx, sy,
    x: d.servoX + sx * s.interasse_lungo / 2,
    y: d.servoY + sy * s.interasse_corto / 2,
  })));
}

function foriLegnoServo(d) {
  const bs = q.bloccoServo;
  const dy = bs.pilastro_largo / 2 + bs.orecchia_larga / 2;
  return [-1, 1].flatMap(sx => [-1, 1].map(sy => ({
    x: d.servoX + sx * 18,
    y: d.servoY + sy * dy,
  })));
}

function foriLegnoSiringa(d) {
  const si = q.bloccoSiringa;
  const dy = si.base_larga / 2 + si.orecchia_sporge / 2;
  const xs = [d.siringaX0 + 16, d.testataX0 + 4];
  return xs.flatMap(x => [-1, 1].map(sy => ({ x, y: sy * dy })));
}

// ============================================================================
// PEZZO 1: BLOCCO SERVO (compatto, fondo aperto, 4 viti M3x16 autofilettanti)
// ============================================================================
function bloccoServo(d) {
  const s = q.servo, bs = q.bloccoServo, v = q.viteria, dm = q.dima;
  const sy = d.servoY, mezzo = bs.pilastro_largo / 2;
  const gx = s.lunghezza / 2 + bs.gioco_corpo;
  const gy = s.larghezza / 2 + bs.gioco_corpo;

  // Corpo principale a cornice (fondo aperto sotto il servo!)
  const cornice = bb(d.servoX0, d.servoX1, sy - mezzo, sy + mezzo, 0, bs.base_h);
  // Due pilastrini pieni sui lati corti (sostengono le alette a z = 32)
  const pilastri = [-1, 1].map(sg => {
    const xInt = d.servoX + sg * gx;
    const xEst = d.servoX + sg * (s.lunghezza / 2 + bs.pilastro_oltre);
    return bb(xInt, xEst, sy - mezzo, sy + mezzo, bs.base_h - E, d.zSede);
  });
  // Guance laterali basse per impedire la rotazione del servo
  const guance = [-1, 1].flatMap(sx => [-1, 1].map(syL => {
    const x0 = d.servoX + sx * gx;
    const x1 = x0 - sx * bs.guancia_lunga;
    const y0 = sy + syL * gy;
    const y1 = sy + syL * mezzo;
    return bb(x0, x1, y0, y1, bs.base_h - E, bs.base_h + bs.guancia_alta);
  }));
  // 4 orecchie laterali per viti da legno (totalmente fuori dai pilastrini)
  const orecchie = foriLegnoServo(d).map(f => {
    const yEdge = f.y > sy ? sy + mezzo - E : sy - mezzo + E;
    return hull(
      cilZ(bs.orecchia_lunga / 2, f.x, f.y, 0, bs.base_h, 28),
      bb(f.x - bs.orecchia_lunga / 2, f.x + bs.orecchia_lunga / 2,
        yEdge, yEdge + (f.y > sy ? 1 : -1) * 1.5, 0, bs.base_h)
    );
  });
  // Mensolino con tasca chiusa 10,6x10,6 mm per la dima sul bordo -X
  const tascaL = dm.larga + 2 * dm.gioco;
  const tascaX = dm.tasca_lunga + 2 * dm.gioco;
  const mensolaDima = bb(
    d.tascaServoX - tascaX / 2 - 3, d.servoX0 + E,
    d.tascaServoY - tascaL / 2 - 3, d.tascaServoY + tascaL / 2 + 3,
    0, bs.base_h
  );

  const pieno = union(cornice, ...pilastri, ...guance, ...orecchie, mensolaDima);

  // Tagli: sede passante sotto il servo, fessure cavo, fori autofilettanti M3, fori legno, tasca dima
  const sede = bb(d.servoX - gx, d.servoX + gx, sy - gy, sy + gy, -1, d.zSede + 2);
  const fessureCavo = [-1, 1].map(sg => bb(
    d.servoX + sg * (gx - 1), d.servoX + sg * (s.lunghezza / 2 + bs.pilastro_oltre + 1),
    sy - bs.fessura_cavo / 2, sy + bs.fessura_cavo / 2,
    bs.fessura_z0, d.zSede + 2
  ));
  const foriM3 = vitiServo(d).map(p =>
    cilZ(v.foro_autofilettante / 2, p.x, p.y, d.zSede - bs.foro_profondo, d.zSede + 2, 24));
  const foriLegno = foriLegnoServo(d).map(f =>
    cilZ(v.foro_legno / 2, f.x, f.y, -1, bs.base_h + 2, 28));
  // Tasca dima chiusa sui 4 lati, aperta sopra e sotto (il piolo entra dall'alto!)
  const tascaDima = bb(
    d.tascaServoX - tascaX / 2, d.tascaServoX + tascaX / 2,
    d.tascaServoY - tascaL / 2, d.tascaServoY + tascaL / 2,
    -1, bs.base_h + 2
  );

  return subtract(pieno, sede, ...fessureCavo, ...foriM3, ...foriLegno, tascaDima);
}

// ============================================================================
// PEZZO 2: BLOCCO SIRINGA MONOBLOCCO (scanalatura flangia + 2 selle passafascetta)
// ============================================================================
function bloccoSiringa(d) {
  const si = q.bloccoSiringa, v = q.viteria, dm = q.dima;
  const mezzoB = si.base_larga / 2;

  // Base piana continua
  const base = bb(d.siringaX0, d.siringaX1, -mezzoB, mezzoB, 0, si.base_h);

  // Testata rigida per la flangia
  const zTestataTop = d.zSiringa + si.testata_sopra_asse;
  const testata = bb(d.testataX0, d.testataX1, -si.testata_larga / 2, si.testata_larga / 2,
    si.base_h - E, zTestataTop);

  // Due selle a U rialzate per il cilindro
  const zSellaTop = d.zSiringa + si.sella_sopra_asse;
  const selle = d.selleX.map(sx =>
    bb(sx - si.sella_spessa / 2, sx + si.sella_spessa / 2,
      -si.sella_larga / 2, si.sella_larga / 2, si.base_h - E, zSellaTop)
  );

  // 4 orecchie laterali per viti da legno
  const orecchie = foriLegnoSiringa(d).map(f => {
    const yEdge = f.y > 0 ? mezzoB - E : -mezzoB + E;
    return hull(
      cilZ(si.orecchia_lunga / 2, f.x, f.y, 0, si.base_h, 28),
      bb(f.x - si.orecchia_lunga / 2, f.x + si.orecchia_lunga / 2,
        yEdge, yEdge + (f.y > 0 ? 1 : -1) * 1.5, 0, si.base_h)
    );
  });

  // Mensolino tasca dima chiusa sul bordo +X (verso il servo)
  const tascaL = dm.larga + 2 * dm.gioco;
  const tascaX = dm.tasca_lunga + 2 * dm.gioco;
  const mensolaDima = bb(
    d.siringaX1 - E, d.tascaSiringaX + tascaX / 2 + 3,
    -tascaL / 2 - 3, tascaL / 2 + 3,
    0, si.base_h
  );

  const pieno = union(base, testata, ...selle, ...orecchie, mensolaDima);

  // Tagli nella testata:
  // 1) Scanalatura verticale per la flangia (37,5 x 25 x 2 mm -> sede 38,6 x 25+ x 2,4 mm)
  const zFondoFlangia = d.zSiringa - q.siringa.flangia_alta / 2 - 0.5;
  const sedeFlangia = bb(
    d.fessuraX0, d.fessuraX1,
    -si.fessura_larga / 2, si.fessura_larga / 2,
    zFondoFlangia, zTestataTop + 5
  );
  // Piccolo invito a 45° in cima alla fessura della flangia per infilarla senza fatica
  const invitoFlangia = hull(
    bb(d.fessuraX0, d.fessuraX1, -si.fessura_larga / 2, si.fessura_larga / 2, zTestataTop - 1.5, zTestataTop - 1.4),
    bb(d.fessuraX0 - 1.2, d.fessuraX1 + 1.2, -si.fessura_larga / 2 - 1.0, si.fessura_larga / 2 + 1.0, zTestataTop + 0.2, zTestataTop + 0.5)
  );
  // 2) Apertura a U per il cilindro (attraversa la parete anteriore e le due selle)
  const rCil = si.apertura_cilindro / 2;
  const sedeCilindro = union(
    cilX(rCil, d.siringaX0 - 2, d.fessuraX0 + 0.5, 0, d.zSiringa, 48),
    bb(d.siringaX0 - 2, d.fessuraX0 + 0.5, -rCil, rCil, d.zSiringa, zTestataTop + 10)
  );
  // 3) Apertura a U per lo stelo a croce (nella parete posteriore della testata)
  const rStelo = si.apertura_stelo / 2;
  const sedeStelo = union(
    cilX(rStelo, d.fessuraX1 - 0.5, d.testataX1 + 2, 0, d.zSiringa, 40),
    bb(d.fessuraX1 - 0.5, d.testataX1 + 2, -rStelo, rStelo, d.zSiringa, zTestataTop + 10)
  );
  // 4) Tunnel passafascetta sotto le due selle (ponte di 8 mm lungo X -> stampabile senza supporti!)
  const tunnelFascette = d.selleX.map(sx =>
    bb(sx - si.tunnel_fascetta_x / 2, sx + si.tunnel_fascetta_x / 2,
      -si.sella_larga / 2 - 2, si.sella_larga / 2 + 2,
      si.tunnel_fascetta_z0, si.tunnel_fascetta_z1)
  );
  // 5) Fori viti da legno
  const foriLegno = foriLegnoSiringa(d).map(f =>
    cilZ(v.foro_legno / 2, f.x, f.y, -1, si.base_h + 2, 28));
  // 6) Tasca dima chiusa sui 4 lati (il piolo della dima si infila dall'alto!)
  const tascaDima = bb(
    d.tascaSiringaX - tascaX / 2, d.tascaSiringaX + tascaX / 2,
    -tascaL / 2, tascaL / 2,
    -1, si.base_h + 2
  );

  return subtract(pieno, sedeFlangia, invitoFlangia, sedeCilindro, sedeStelo,
    ...tunnelFascette, ...foriLegno, tascaDima);
}

// ============================================================================
// PEZZO 3: DIMA DI ALLINEAMENTO (si appoggia dall'alto con 2 pioli quadrati,
// poi si sfila verso l'alto dopo aver avvitato i due blocchi alla tavoletta!)
// ============================================================================
function dimaAllineamento(d) {
  const dm = q.dima;
  // La barra poggia a z = 6.2 mm (appena sopra la base da 6 mm del blocco siringa e 5 mm del servo)
  const zBarra0 = Math.max(q.bloccoSiringa.base_h, q.bloccoServo.base_h) + 0.2;
  const zBarra1 = zBarra0 + dm.barra_h;
  const zPiolo0 = zBarra0 - dm.piolo_h;
  const w = dm.larga, lx = dm.tasca_lunga;

  const pioloSiringa = bb(
    d.tascaSiringaX - lx / 2, d.tascaSiringaX + lx / 2,
    d.tascaSiringaY - w / 2, d.tascaSiringaY + w / 2,
    zPiolo0, zBarra0 + E
  );
  const pioloServo = bb(
    d.tascaServoX - lx / 2, d.tascaServoX + lx / 2,
    d.tascaServoY - w / 2, d.tascaServoY + w / 2,
    zPiolo0, zBarra0 + E
  );
  const barra = hull(
    cilZ(w / 2 + 1.5, d.tascaSiringaX, d.tascaSiringaY, zBarra0, zBarra1, 24),
    cilZ(w / 2 + 1.5, d.tascaServoX, d.tascaServoY, zBarra0, zBarra1, 24)
  );
  const foroPresa = cilZ(3.5, (d.tascaSiringaX + d.tascaServoX) / 2,
    (d.tascaSiringaY + d.tascaServoY) / 2, zBarra0 - 1, zBarra1 + 1, 24);
  return subtract(union(pioloSiringa, pioloServo, barra), foroPresa);
}

// ============================================================================
// PEZZO 4: BRACCIO SERVO (universale + spallamento distanziale integrato)
// ============================================================================
function braccioLocale(d) {
  const b = q.braccio, v = q.viteria, r = q.cinematica.raggio;
  const corpo = union(
    hull(cilZ(b.mozzo_r, 0, 0, d.zA0, d.zA1), cilZ(b.punta_r, r, 0, d.zA0, d.zA1)),
    hull(cilZ(b.mozzo_r, 0, 0, d.zA0, d.zA1), cilZ(b.corto_r, -b.corto_lungo, 0, d.zA0, d.zA1)),
    // Spallamento integrato alto 1,5 mm attorno al foro del perno (sostituisce dado+rondella!)
    cilZ(b.spallamento_r, r, 0, d.zA1 - E, d.zB0, 32)
  );
  const asola = (da, a) => hull(
    cilZ(b.asola_larga / 2, da, 0, d.zA0 - 1, d.zA1 + 1, 20),
    cilZ(b.asola_larga / 2, a, 0, d.zA0 - 1, d.zA1 + 1, 20)
  );
  return subtract(corpo,
    cilZ(b.foro_centrale / 2, 0, 0, d.zA0 - 1, d.zA1 + 1, 32),
    asola(b.asola_da, b.asola_a),
    asola(-b.asola_a, -b.asola_da),
    // Foro autofilettante M3x16 (si filetta nel braccio + dado di sicurezza sotto)
    cilZ(v.foro_autofilettante / 2, r, 0, d.zA0 - 1, d.zB0 + 1, 24)
  );
}

// ============================================================================
// PEZZO 5: BIELLA RIGIDA (fori 3,3 mm pronti senza trapano)
// ============================================================================
function biellaLocale(d) {
  const b = q.biella, L = q.cinematica.biella, v = q.viteria;
  return subtract(
    hull(cilZ(b.larga / 2, 0, 0, d.zB0, d.zB1, 32), cilZ(b.larga / 2, L, 0, d.zB0, d.zB1, 32)),
    cilZ(v.foro_passante_libero / 2, 0, 0, d.zB0 - 1, d.zB1 + 1, 28),
    cilZ(v.foro_passante_libero / 2, L, 0, d.zB0 - 1, d.zB1 + 1, 28)
  );
}

// ============================================================================
// PEZZO 6: CLIP STANTUFFO SEMPLIFICATA (2 viti M3x16, spallamento integrato, vano dado aperto)
// Sistema locale: X = 0 sulla faccia anteriore del disco, asse siringa in Y = 0, Z = 0
// ============================================================================
function clipLocale(d) {
  const c = q.clip, v = q.viteria;
  const rDisco = q.siringa.disco / 2;
  const ra = rDisco + c.gioco_disco;          // 14.5 mm
  const ro = ra + c.parete;                   // 17.5 mm
  const xF = -c.labbro;                       // -3.5 mm
  const xR = c.fessura + c.retro;             // +10.0 mm
  const xP = pernoDaDisco();                  // +16.5 mm

  const zL0 = d.zA0 - d.zSiringa;             // 52.5 - 47.0 = +5.5 mm
  const zL1 = d.zA1 - d.zSiringa;             // 57.5 - 47.0 = +10.5 mm
  const zSpal = d.zB0 - d.zSiringa;           // 59.0 - 47.0 = +12.0 mm

  // Corpo principale a fianchi dritti fino al piatto di stampa (zero isole sospese!)
  const corpo = hull(
    cilX(ro, xF, xR, 0, 0, 48),
    bb(xF, xR, -ro, ro, -c.sotto_asse, 0)
  );

  // Orecchia del perno (piatta sopra + spallamento integrato fino a zB0)
  const halfOrec = c.orecchia_larga / 2;
  const orecchiaPiatto = union(
    bb(xR - E, xP, -halfOrec, halfOrec, zL0, zL1),
    cilZ(halfOrec, xP, 0, zL0, zL1, 32),
    // Spallamento integrato alto 1,5 mm (elimina le 6 rondelle impilate!)
    cilZ(q.braccio.spallamento_r, xP, 0, zL1 - E, zSpal, 32)
  );

  // Due mensole laterali a 45° sotto l'orecchia: lasciano un vano centrale aperto largo 9,5 mm
  // per avvitare il dado M3 con le dita e si stampano SENZA SUPPORTI!
  const halfCan = c.canale_dado_largo / 2;
  const mensole = [-1, 1].map(sg => {
    const y0 = sg * halfCan;
    const y1 = sg * halfOrec;
    return hull(
      bb(xR - E, xR + c.orecchia_lunga - 2, y0, y1, zL0 - 0.5, zL0 + E),
      bb(xR - E, xR, y0, y1, zL0 - (c.orecchia_lunga - 2), zL0 + E)
    );
  });

  const pieno = union(corpo, orecchiaPiatto, ...mensole);

  const tagli = [
    // Sede del disco Ø28 aperta in basso (entra dall'alto sul disco)
    cilX(ra, 0, c.fessura, 0, 0, 48),
    bb(0, c.fessura, -ra, ra, -c.sotto_asse - 1, 0),
    // Apertura nel labbro anteriore per lo stelo a croce (larga 20 mm, aperta in basso)
    cilX(c.apertura_stelo / 2, xF - 1, E, 0, 0, 40),
    bb(xF - 1, E, -c.apertura_stelo / 2, c.apertura_stelo / 2, -c.sotto_asse - 1, 0),
    // Foro autofilettante M3x16 del perno biella (attraversa spallamento + orecchia)
    cilZ(v.foro_autofilettante / 2, xP, 0, zL0 - 1, zSpal + 1, 24),
    // 1) Vite centrale di pressione disco (elimina gioco assiale, zero controdadi)
    cilX(v.foro_autofilettante / 2, c.fessura - 1, xR + 1, 0, c.vite_pressione_dz, 24),
    // 2) Vite inferiore singola a piolo sotto il disco (impedisce sfilamento verso l'alto)
    cilX(v.foro_autofilettante / 2, c.fessura - 1, xR + 1, 0, c.piolo_dz, 24),
  ];

  return subtract(pieno, ...tagli);
}

// ============================================================================
// ASSIEME COMPLETO A UN DATO COMANDO SERVO + RIFERIMENTI NON STAMPATI
// ============================================================================
function posa(comando = q.cinematica.centro) {
  const d = coordinate();
  const k = cinematica(comando);
  const bServo = bloccoServo(d);
  const bSiringa = bloccoSiringa(d);
  const dima = dimaAllineamento(d);
  const braccio = translate([0, d.servoY, 0], rotateZ(k.phi, braccioLocale(d)));
  const angBiella = Math.atan2(k.perno[1] - k.punta[1], k.perno[0] - k.punta[0]);
  const biella = translate([k.punta[0], k.punta[1], 0], rotateZ(angBiella, biellaLocale(d)));
  const clip = translate([k.discoX, 0, d.zSiringa], clipLocale(d));
  return { d, k, bServo, bSiringa, dima, braccio, biella, clip };
}

function orientaPerStampa(geom, nome) {
  let g = geom;
  // La dima si stampa capovolta (barra piatta sul piatto, 2 pioli rivolti in alto -> zero supporti!)
  if (nome === 'dima-allineamento') g = rotateX(Math.PI, g);
  const b = jscad.measurements.measureBoundingBox(g);
  const cx = (b[0][0] + b[1][0]) / 2;
  const cy = (b[0][1] + b[1][1]) / 2;
  return translate([-cx, -cy, -b[0][2]], g);
}

// ---- Riferimenti reali (solo per visualizzazione 3D e controlli collisione) ----
function riferimenti(P) {
  const { d, k } = P, s = q.servo, si = q.siringa, v = q.viteria, c = q.clip;

  // Tavoletta di legno (298,5 x 159 x 27 mm, centrata sotto l'assieme)
  const tavX0 = d.siringaX0 - 12;
  const tavX1 = tavX0 + 298.5;
  const tavYCentro = -15;
  const tavoletta = bb(tavX0, tavX1, tavYCentro - 79.5, tavYCentro + 79.5, -27, 0);

  // Servo HAXIHA A097
  const scatola = bb(d.servoX - s.lunghezza / 2, d.servoX + s.lunghezza / 2,
    d.servoY - s.larghezza / 2, d.servoY + s.larghezza / 2, d.zFondoServo, d.zCassa);
  const alette = bb(d.servoX - s.alette / 2, d.servoX + s.alette / 2,
    d.servoY - s.larghezza / 2, d.servoY + s.larghezza / 2, d.zSede, d.zSede + s.spessore_alette);
  const alberino = cilZ(3, 0, d.servoY, d.zCassa, d.zCassa + 4, 24);
  const cavo = bb(d.servoX + s.lunghezza / 2, d.servoX + s.lunghezza / 2 + 12,
    d.servoY - s.cavo_largo / 2, d.servoY + s.cavo_largo / 2,
    d.zFondoServo + s.cavo_da_fondo - s.cavo_alto / 2,
    d.zFondoServo + s.cavo_da_fondo + s.cavo_alto / 2);
  const servo = union(scatola, alette, alberino);

  // Squadretta originale (a croce semplificata)
  const sq = q.squadretta;
  const braccioSq = (ang) => rotateZ(ang, hull(
    cilZ(sq.larga_mozzo / 2, 0, 0, d.zSqSotto, d.zSqSopra, 24),
    cilZ(sq.larga_punta / 2, sq.lunga / 2 - sq.larga_punta / 2, 0, d.zSqSotto, d.zSqSopra, 20),
    cilZ(sq.larga_punta / 2, -(sq.lunga / 2 - sq.larga_punta / 2), 0, d.zSqSotto, d.zSqSopra, 20)
  ));
  const squadretta = translate([0, d.servoY, 0], rotateZ(k.phi, union(braccioSq(0), braccioSq(Math.PI / 2))));

  // Siringa PIC 20 ml (cilindro + flangia ovale + cono)
  const cilSiringa = cilX(si.diametro / 2, d.fronteX - (si.lunghezza - si.cono_lungo), d.fronteX, 0, d.zSiringa, 40);
  const conoSiringa = cilX(2.2, d.fronteX - si.lunghezza, d.fronteX - (si.lunghezza - si.cono_lungo), 0, d.zSiringa, 24);
  const flangia = hull(
    cilX(si.flangia_alta / 2, d.fronteX, d.flangiaX, 0, d.zSiringa, 32),
    ...[-1, 1].map(sg => cilX(4, d.fronteX, d.flangiaX, sg * (si.flangia_larga / 2 - 4), d.zSiringa, 20))
  );
  const siringaCorpo = union(cilSiringa, conoSiringa, flangia);

  // Stantuffo (disco Ø28 + stelo a croce)
  const disco = cilX(si.disco / 2, k.discoX, k.discoX + si.disco_spessore, 0, d.zSiringa, 40);
  const stelo1 = bb(k.discoX - si.stelo_lungo, k.discoX, -si.stelo_largo / 2, si.stelo_largo / 2,
    d.zSiringa - 1.5, d.zSiringa + 1.5);
  const stelo2 = bb(k.discoX - si.stelo_lungo, k.discoX, -1.5, 1.5,
    d.zSiringa - si.stelo_largo / 2, d.zSiringa + si.stelo_largo / 2);
  const stantuffo = union(disco, stelo1, stelo2);

  // Fascette da elettricista (2 anelli attorno alle selle e al cilindro)
  const fascette = union(...d.selleX.map(sx => {
    const esterno = hull(
      cilX(si.diametro / 2 + 1.5, sx - 2.2, sx + 2.2, 0, d.zSiringa, 32),
      bb(sx - 2.2, sx + 2.2, -q.bloccoSiringa.sella_larga / 2 - 1.5, q.bloccoSiringa.sella_larga / 2 + 1.5,
        q.bloccoSiringa.tunnel_fascetta_z0 + 0.5, q.bloccoSiringa.tunnel_fascetta_z1 - 0.5)
    );
    const interno = hull(
      cilX(si.diametro / 2 + 0.2, sx - 3, sx + 3, 0, d.zSiringa, 32),
      bb(sx - 3, sx + 3, -q.bloccoSiringa.sella_larga / 2 + 0.5, q.bloccoSiringa.sella_larga / 2 - 0.5,
        q.bloccoSiringa.tunnel_fascetta_z1 - 0.2, d.zSiringa)
    );
    return subtract(esterno, interno);
  }));

  // Tutte le 8 viti M3x16 + 2 dadi M3 (solo 10 pezzi!)
  const rDado = v.dado_chiave / Math.sqrt(3);
  const viteZ = (x, y, zTestaSotto, conDado = false, zDadoTop = 0) => {
    const parti = [
      cilZ(v.m3_testa_d / 2, x, y, zTestaSotto, zTestaSotto + v.m3_testa_h, 24),
      cilZ(v.m3_gambo / 2, x, y, zTestaSotto - v.m3_lunga, zTestaSotto + E, 20),
    ];
    if (conDado) parti.push(cilZ(rDado, x, y, zDadoTop - v.dado_h, zDadoTop, 6));
    return union(...parti);
  };
  const viteX = (xTestaSotto, y, z) => union(
    cilX(v.m3_testa_d / 2, xTestaSotto, xTestaSotto + v.m3_testa_h, y, z, 24),
    cilX(v.m3_gambo / 2, xTestaSotto - v.m3_lunga, xTestaSotto + E, y, z, 20)
  );

  const vitiM3Servo = union(...vitiServo(d).map(p => viteZ(p.x, p.y, d.zSede + s.spessore_alette)));
  const pernoBraccio = viteZ(k.punta[0], k.punta[1], d.zB1, true, d.zA0);
  const pernoClip = viteZ(k.perno[0], k.perno[1], d.zB1, true, d.zA0);
  const xRClip = k.discoX + c.fessura + c.retro;
  // Vite pressione: punta tocca il retro del disco (k.discoX + 3 mm), quindi testa a discoX + 3 + 16
  const vitePressione = viteX(k.discoX + si.disco_spessore + v.m3_lunga, 0, d.zSiringa + c.vite_pressione_dz);
  // Vite piolo inferiore: testa appoggiata sul retro della clip
  const vitePiolo = viteX(xRClip, 0, d.zSiringa + c.piolo_dz);

  const vitiTrasmissione = union(pernoBraccio, pernoClip, vitePressione, vitePiolo);
  const viteriaM3 = union(vitiM3Servo, vitiTrasmissione);

  // Viti da legno (teste a vista)
  const vitiLegno = union(...[...foriLegnoServo(d), ...foriLegnoSiringa(d)].map(f =>
    cilZ(3.8, f.x, f.y, d.zFondoServo + 3, d.zFondoServo + 5.5, 20) // testa a z=5..7.5
  ));

  return {
    tavoletta, servo, cavo, squadretta, siringaCorpo, stantuffo, fascette,
    viteriaM3, vitiM3Servo, vitiTrasmissione, pernoClip, vitePressione, vitePiolo, vitiLegno,
  };
}

module.exports = {
  q, coordinate, cinematica, posa, orientaPerStampa, riferimenti,
  bloccoServo, bloccoSiringa, dimaAllineamento, braccioLocale, biellaLocale, clipLocale,
  vitiServo, foriLegnoServo, foriLegnoSiringa, pernoDaDisco,
};
