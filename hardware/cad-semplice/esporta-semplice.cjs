// Esporta i 6 STL del supporto servo-siringa semplificato (V2 Snella)
// ed esegue tutte le verifiche: mesh manifold, isole sospese (zero supporti),
// piatto Ø200 mm, cinematica 36-146° e collisioni volumetriche.

const fs = require('fs');
const path = require('path');
const jscad = require('../cad-base/node_modules/@jscad/modeling');
const { intersect } = jscad.booleans;
const { measureBoundingBox, measureVolume, measureArea } = jscad.measurements;
const { geom3 } = jscad.geometries;
const mesh = require('../cad-base/mesh.cjs');
const M = require('./modello-semplice.cjs');

const DIR = __dirname;
const OUT_STL = path.join(DIR, 'da-stampare');
fs.mkdirSync(OUT_STL, { recursive: true });

function volumeIntersezione(a, b) {
  const ba = measureBoundingBox(a), bb = measureBoundingBox(b);
  for (let i = 0; i < 3; i++) {
    if (ba[1][i] <= bb[0][i] + 1e-4 || bb[1][i] <= ba[0][i] + 1e-4) return 0;
  }
  const inter = intersect(a, b);
  if (geom3.toPolygons(inter).length === 0) return 0;
  return measureVolume(inter);
}

function raggioMassimoXY(geom) {
  let maxR2 = 0;
  for (const p of geom3.toPolygons(geom)) {
    for (const [x, y] of p.vertices) {
      const r2 = x * x + y * y;
      if (r2 > maxR2) maxR2 = r2;
    }
  }
  return Math.sqrt(maxR2);
}

function stimaGrammiPLA(volMm3, areaMm2, pareti = 3, riemp = 0.2) {
  const volCm3 = volMm3 / 1000;
  const guscioCm3 = Math.min(volCm3, (areaMm2 * (pareti * 0.4)) / 1000);
  const internoCm3 = Math.max(0, volCm3 - guscioCm3);
  return (guscioCm3 + internoCm3 * riemp) * 1.24;
}

function poligoni(geom) {
  return geom3.toPolygons(mesh.triangola(geom)).map(p => p.vertices.map(v => v.map(x => +x.toFixed(3))));
}

console.log('=== Costruzione modello CAD semplificato (V2 Snella) ===');
const d = M.coordinate();
const P86 = M.posa(86);
const R86 = M.riferimenti(P86);

const listaPezzi = [
  { file: '01-blocco-servo.stl', nome: 'blocco-servo', geom: P86.bServo, pareti: 3, riemp: 0.2, colore: [0.13, 0.42, 0.58, 1] },
  { file: '02-blocco-siringa.stl', nome: 'blocco-siringa', geom: P86.bSiringa, pareti: 3, riemp: 0.2, colore: [0.13, 0.42, 0.58, 1] },
  { file: '03-dima-allineamento.stl', nome: 'dima-allineamento', geom: P86.dima, pareti: 2, riemp: 0.15, colore: [0.30, 0.65, 0.52, 1] },
  { file: '04-braccio.stl', nome: 'braccio', geom: M.braccioLocale(d), pareti: 4, riemp: 0.4, colore: [0.90, 0.45, 0.16, 1] },
  { file: '05-biella.stl', nome: 'biella', geom: M.biellaLocale(d), pareti: 4, riemp: 0.4, colore: [0.90, 0.45, 0.16, 1] },
  { file: '06-clip-stantuffo.stl', nome: 'clip-stantuffo', geom: M.clipLocale(d), pareti: 4, riemp: 0.4, colore: [0.90, 0.45, 0.16, 1] },
];

const riepilogoPezzi = [];
let totGrammi = 0;

for (const item of listaPezzi) {
  const orientato = M.orientaPerStampa(item.geom, item.nome);
  const tri = mesh.triangola(orientato);
  const { dati, controllo } = mesh.stlBinario(tri);
  const bbox = measureBoundingBox(orientato);
  const dim = [0, 1, 2].map(i => +(bbox[1][i] - bbox[0][i]).toFixed(2));
  const rMax = +raggioMassimoXY(orientato).toFixed(2);
  if (rMax > M.q.stampa.diametro / 2 - M.q.stampa.margine_radiale) {
    throw new Error(`${item.nome} esce dal piatto Ø200 mm (raggio ${rMax} mm)`);
  }
  const isola = mesh.isoleSospese(tri, 0.4, 0.2);
  if (isola) {
    throw new Error(`${item.nome} ha una zona sospesa senza supporto: ${JSON.stringify(isola)}`);
  }
  const vol = measureVolume(tri);
  const area = measureArea(tri);
  const grammi = +stimaGrammiPLA(vol, area, item.pareti, item.riemp).toFixed(1);
  totGrammi += grammi;

  fs.writeFileSync(path.join(OUT_STL, item.file), dati);
  riepilogoPezzi.push({
    file: item.file, nome: item.nome, dimensioni_mm: dim, raggio_max_mm: rMax,
    triangoli: controllo.triangoli, gusci: controllo.gusci, isole_sospese: null,
    volume_cm3: +(vol / 1000).toFixed(2), pla_stimato_g: grammi,
  });
  console.log(`  OK ${item.file.padEnd(28)} ${dim.join(' x ').padEnd(22)} mm | R=${String(rMax).padEnd(5)} mm | ~${grammi} g | 0 isole sospese`);
}
console.log(`  TOTALE PLA STIMATO: ~${totGrammi.toFixed(1)} g (contro ~235 g della Rev 03)`);

// ---- Controllo cinematica e collisioni da 36° a 146° ----
console.log('\n=== Verifica cinematica e collisioni (36° -> 146°, ogni 2°) ===');
let minMl = Infinity, maxMl = -Infinity, maxObl = 0;
let coppieControllate = 0;
const k36 = M.cinematica(36), k86 = M.cinematica(86), k146 = M.cinematica(146);

// Controllo statico blocchi vs servo, cavo, siringa, dima
const coppieStatiche = [
  ['blocco-servo', P86.bServo, 'servo', R86.servo],
  ['blocco-servo', P86.bServo, 'cavo', R86.cavo],
  ['blocco-servo', P86.bServo, 'dima', P86.dima],
  ['blocco-siringa', P86.bSiringa, 'siringa', R86.siringaCorpo],
  ['blocco-siringa', P86.bSiringa, 'dima', P86.dima],
  ['blocco-servo', P86.bServo, 'blocco-siringa', P86.bSiringa],
];
for (const [na, ga, nb, gb] of coppieStatiche) {
  const v = volumeIntersezione(ga, gb);
  coppieControllate++;
  if (v > 0.01) throw new Error(`Collisione statica ${na} <-> ${nb}: ${v.toFixed(3)} mm³`);
}

// Controllo dinamico su tutta la corsa
for (let ang = 36; ang <= 146; ang += 2) {
  const P = M.posa(ang);
  const R = M.riferimenti(P);
  if (P.k.ml < minMl) minMl = P.k.ml;
  if (P.k.ml > maxMl) maxMl = P.k.ml;
  if (Math.abs(P.k.obliquita) > maxObl) maxObl = Math.abs(P.k.obliquita);

  const coppie = [
    ['braccio', P.braccio, 'biella', P.biella],
    ['braccio', P.braccio, 'blocco-servo', P.bServo],
    ['braccio', P.braccio, 'servo', R.servo],
    ['braccio', P.braccio, 'clip', P.clip],
    ['biella', P.biella, 'clip', P.clip],
    ['biella', P.biella, 'blocco-servo', P.bServo],
    ['biella', P.biella, 'blocco-siringa', P.bSiringa],
    ['biella', P.biella, 'siringa', R.siringaCorpo],
    ['clip', P.clip, 'blocco-siringa', P.bSiringa],
    ['clip', P.clip, 'siringa', R.siringaCorpo],
    ['clip', P.clip, 'stantuffo', R.stantuffo],
    ['clip', P.clip, 'blocco-servo', P.bServo],
    ['squadretta', R.squadretta, 'blocco-servo', P.bServo],
    ['squadretta', R.squadretta, 'braccio', P.braccio],
    ['stantuffo', R.stantuffo, 'blocco-siringa', P.bSiringa],
    ['viti-trasmissione', R.vitiTrasmissione, 'servo', R.servo],
    ['viti-trasmissione', R.vitiTrasmissione, 'blocco-servo', P.bServo],
    ['viti-trasmissione', R.vitiTrasmissione, 'siringa', R.siringaCorpo],
    ['viti-trasmissione', R.vitiTrasmissione, 'blocco-siringa', P.bSiringa],
    ['perno-clip', R.pernoClip, 'vite-pressione', R.vitePressione],
    ['vite-piolo', R.vitePiolo, 'stantuffo', R.stantuffo],
  ];
  for (const [na, ga, nb, gb] of coppie) {
    const v = volumeIntersezione(ga, gb);
    coppieControllate++;
    if (v > 0.01) {
      throw new Error(`Collisione a ${ang}° fra ${na} e ${nb}: ${v.toFixed(3)} mm³`);
    }
  }
}

console.log(`  OK ${coppieControllate} coppie verificate senza alcuna interferenza!`);
console.log(`  Corsa: ${minMl.toFixed(2)} ml (146°) -> ${k86.ml.toFixed(2)} ml (86°) -> ${maxMl.toFixed(2)} ml (36°)`);
console.log(`  Margini fine corsa: ${(k146.corsa).toFixed(2)} mm a 0 ml | ${(70 - k36.corsa).toFixed(2)} mm a 20 ml`);
console.log(`  Obliquità massima biella: ±${maxObl.toFixed(2)}° (Rev 03 era 9,2°, T03 era 8,6°)`);

// ---- Salvataggio verifica.json e scena.json (per il rendering 3D) ----
const verifica = {
  versione: M.q.versione,
  data: new Date().toISOString().slice(0, 10),
  pezzi: riepilogoPezzi,
  pla_totale_stimato_g: +totGrammi.toFixed(1),
  cinematica: {
    comando_min: 36, comando_centro: 86, comando_max: 146,
    ml_min: +minMl.toFixed(2), ml_centro: +k86.ml.toFixed(2), ml_max: +maxMl.toFixed(2),
    margine_0ml_mm: +k146.corsa.toFixed(2),
    margine_20ml_mm: +(70 - k36.corsa).toFixed(2),
    obliquita_max_gradi: +maxObl.toFixed(2),
  },
  ingombro_sulla_tavoletta_mm: {
    lunghezza_x: +(d.servoX1 - d.siringaX0).toFixed(1),
    larghezza_y: +((M.q.bloccoSiringa.base_larga / 2 + M.q.bloccoSiringa.orecchia_sporge) -
      (d.servoY - M.q.bloccoServo.pilastro_largo / 2 - M.q.bloccoServo.orecchia_larga)).toFixed(1),
    altezza_max_z: +d.zB1.toFixed(1),
  },
  collisioni_verificate: coppieControllate,
};
fs.writeFileSync(path.join(DIR, 'verifica.json'), JSON.stringify(verifica, null, 2));

const scena = [
  { nome: 'tavoletta', stampato: false, colore: [0.80, 0.67, 0.49, 1], poligoni: poligoni(R86.tavoletta) },
  { nome: 'blocco-servo', stampato: true, colore: [0.14, 0.44, 0.62, 1], poligoni: poligoni(P86.bServo) },
  { nome: 'blocco-siringa', stampato: true, colore: [0.14, 0.44, 0.62, 1], poligoni: poligoni(P86.bSiringa) },
  { nome: 'dima-allineamento', stampato: true, colore: [0.22, 0.65, 0.50, 1], poligoni: poligoni(P86.dima) },
  { nome: 'braccio', stampato: true, colore: [0.92, 0.46, 0.16, 1], poligoni: poligoni(P86.braccio) },
  { nome: 'biella', stampato: true, colore: [0.95, 0.58, 0.18, 1], poligoni: poligoni(P86.biella) },
  { nome: 'clip-stantuffo', stampato: true, colore: [0.92, 0.46, 0.16, 1], poligoni: poligoni(P86.clip) },
  { nome: 'servo', stampato: false, colore: [0.18, 0.19, 0.21, 1], poligoni: poligoni(R86.servo) },
  { nome: 'cavo', stampato: false, colore: [0.75, 0.22, 0.18, 1], poligoni: poligoni(R86.cavo) },
  { nome: 'squadretta', stampato: false, colore: [0.94, 0.94, 0.92, 1], poligoni: poligoni(R86.squadretta) },
  { nome: 'siringa', stampato: false, colore: [0.82, 0.88, 0.92, 0.55], poligoni: poligoni(R86.siringaCorpo) },
  { nome: 'stantuffo', stampato: false, colore: [0.88, 0.89, 0.90, 1], poligoni: poligoni(R86.stantuffo) },
  { nome: 'fascette', stampato: false, colore: [0.12, 0.12, 0.13, 1], poligoni: poligoni(R86.fascette) },
  { nome: 'viteria-m3', stampato: false, colore: [0.42, 0.45, 0.49, 1], poligoni: poligoni(R86.viteriaM3) },
  { nome: 'viti-legno', stampato: false, colore: [0.68, 0.58, 0.30, 1], poligoni: poligoni(R86.vitiLegno) },
];
fs.writeFileSync(path.join(DIR, 'scena.json'), JSON.stringify(scena));
console.log('\nEsportazione completata in hardware/cad-semplice/da-stampare/ e scena.json.');
