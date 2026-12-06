// Esporta gli STL del supporto del telefono e controlla il progetto (6 dicembre 2026, Claude).
// Se un controllo fallisce non si scrive nessun file. Uso:  node hardware/supporto-telefono/esporta-telefono.cjs
//   - mesh chiuse, un solo guscio per pezzo (cad-base/mesh.cjs);
//   - stampabili senza supporti nella posa scelta (nessuna «isola» che nasce nel vuoto);
//   - nel piatto Ø200 e sotto l'altezza massima;
//   - culla e telefono non toccano la base da −30° a +30°, a ogni scatto di 5°;
//   - a metà scatto (2,5°) i denti si compenetrano: la prova che la rosetta tiene davvero;
//   - la vite M3×20 attraversa tutto il dado nella base; baricentro del telefono dentro la base.
const fs = require('node:fs');
const path = require('node:path');
const m = require('../cad-base/node_modules/@jscad/modeling');
const { triangola, verifica, stlBinario, isoleSospese } = require('../cad-base/mesh.cjs');
const M = require('./modello-telefono.cjs');

const { q, d } = M;
const OUT = path.join(__dirname, 'da-stampare');
const { measureBoundingBox, measureVolume } = m.measurements;
const { intersect } = m.booleans;
const SOGLIA = 0.05;                     // mm³: sotto, due pezzi si toccano soltanto

function volumeComune(a, b) {
  const ba = measureBoundingBox(a), bb = measureBoundingBox(b);
  for (let i = 0; i < 3; i++) if (ba[1][i] <= bb[0][i] || bb[1][i] <= ba[0][i]) return 0;
  const comune = intersect(a, b);
  return m.geometries.geom3.toPolygons(comune).length ? Math.abs(measureVolume(comune)) : 0;
}

// Posa di stampa: base sul piatto com'è; culla coricata sulla faccia esterna della sua orecchia (x = 45 in basso,
// così il profilo della culla sale dritto e i denti stanno in cima all'orecchia); manopola e spessori piatti.
function posa(pezzo) {
  let forma = pezzo.forma;
  if (pezzo.posa === 'orecchia') forma = m.transforms.rotateY(Math.PI / 2, forma);
  if (pezzo.posa === 'manopola') forma = M.manopola();
  const bb = measureBoundingBox(forma);
  return m.transforms.translate([-(bb[0][0] + bb[1][0]) / 2, -(bb[0][1] + bb[1][1]) / 2, -bb[0][2]], forma);
}

const gruppo = M.componenti(0);
const report = { revisione: q.revisione, data: '2026-12-06', quote: q, derivate: d, pezzi: [], controlli: {} };
const daScrivere = [];

// 1. pezzi: mesh, posa, volume di stampa, isole
for (const pezzo of [...gruppo.stampati, ...gruppo.spessori]) {
  const stampa = triangola(posa(pezzo));
  verifica(stampa);
  const bb = measureBoundingBox(stampa);
  const misura = bb[1].map((v, i) => +(v - bb[0][i]).toFixed(1));
  const r = Math.max(...m.geometries.geom3.toPolygons(stampa).flatMap(p => p.vertices.map(v => Math.hypot(v[0], v[1]))));
  if (r > q.stampa.diametro / 2 - q.stampa.margine_radiale || misura[2] > q.stampa.altezza) {
    throw new Error(`${pezzo.nome}: fuori dal volume di stampa`);
  }
  const isola = isoleSospese(stampa);
  if (isola) throw new Error(`${pezzo.nome}: zona sospesa da sostenere ${JSON.stringify(isola)}`);
  const raw = stlBinario(stampa);
  const volume = measureVolume(stampa) / 1000;
  daScrivere.push([`${pezzo.nome}.stl`, raw.dati]);
  report.pezzi.push({ nome: pezzo.nome, ingombro_stampa_mm: misura, raggio_mm: +r.toFixed(1),
    volume_cm3: +volume.toFixed(1), triangoli: raw.controllo.triangoli, senza_supporti: true });
}

// 2. movimento dello snodo: niente urti a ogni scatto, denti in presa a metà scatto
const base = gruppo.stampati[0].forma, manopola = gruppo.stampati[2].forma;
const urti = [];
for (let g = -q.snodo.inclinazione_max; g <= q.snodo.inclinazione_max; g += 5) {
  const cullaG = M.cullaTelefono(g), tel = M.telefono(g);
  const v = { gradi: g, culla_base: volumeComune(cullaG, base), telefono_base: volumeComune(tel.corpo, base) };
  if (v.culla_base > SOGLIA || v.telefono_base > SOGLIA) throw new Error(`Urto a ${g}°: ${JSON.stringify(v)}`);
  urti.push(v);
}
const aMeta = volumeComune(M.cullaTelefono(2.5), base);
if (aMeta < 1) throw new Error(`A 2,5° i denti non si compenetrano (${aMeta} mm³): la rosetta non terrebbe`);
const vManopola = volumeComune(manopola, base) + volumeComune(manopola, M.cullaTelefono(0));
if (vManopola > SOGLIA) throw new Error(`La manopola tocca base o culla: ${vManopola} mm³`);
report.controlli.snodo = { scatti_provati: urti.length, massimo_comune_mm3: Math.max(...urti.map(u => Math.max(u.culla_base, u.telefono_base))),
  denti_a_meta_scatto_mm3: +aMeta.toFixed(1), manopola_mm3: vManopola };

// 3. vite e dadi: la vite M3×20 deve attraversare tutto il dado nella base
const v = M.viteria();
const dadoDa = v.xDado - q.dado.alto / 2;
if (v.xPunta > dadoDa - 0.5) throw new Error('La vite non attraversa tutto il dado della base');
report.controlli.vite = { sotto_testa_x: v.xTesta, punta_x: +v.xPunta.toFixed(2),
  filetto_oltre_il_dado_mm: +(dadoDa - v.xPunta).toFixed(1),
  sporge_dalla_base_mm: +Math.max(0, d.orecchia.x0 - v.xPunta).toFixed(1) };

// 4. lente e stabilità: lente a 15 cm a 0°; baricentro del telefono dentro la base fino a ±30°
const [, H, T] = q.telefono.con_cover;
const sopraAsse = d.Zsede - d.Za + H / 2, davanti = -q.culla.sede / 2 + T / 2;
const spostamento = gr => Math.abs(davanti * Math.cos(gr * Math.PI / 180) + sopraAsse * Math.sin(gr * Math.PI / 180));
const peggiore = Math.max(spostamento(q.snodo.inclinazione_max), spostamento(-q.snodo.inclinazione_max));
if (peggiore > q.base.profonda / 2 - 10) throw new Error('Baricentro del telefono troppo vicino al bordo della base');
const lente = M.telefono(0).centroLente;
report.controlli.lente = { altezza_dal_piano_mm: lente[2], x_mm: lente[0],
  spostamento_ogni_5_gradi_a_70_cm_mm: +(700 * Math.tan(5 * Math.PI / 180)).toFixed(0) };
report.controlli.stabilita = { baricentro_telefono_a_30_gradi_mm: +peggiore.toFixed(1), meta_base_mm: q.base.profonda / 2 };

// 5. scena per le anteprime: montato a 0° e a +20°
const scena = gradi => {
  const g = M.componenti(gradi);
  return [...g.stampati.map(p => ({ ...p, stampato: true })), ...g.riferimenti.map(p => ({ ...p, stampato: false }))]
    .map(p => ({ nome: p.nome, stampato: p.stampato, colore: p.colore,
      poligoni: m.geometries.geom3.toPolygons(triangola(p.forma)).map(f => f.vertices.map(x => x.map(y => Math.round(y * 100) / 100))) }));
};
daScrivere.push(['scena-0.json', JSON.stringify(scena(0))], ['scena-20.json', JSON.stringify(scena(20))],
                ['verifica.json', JSON.stringify(report, null, 2)]);

fs.mkdirSync(OUT, { recursive: true });
for (const [nome, dati] of daScrivere) fs.writeFileSync(path.join(OUT, nome), dati);
console.log(JSON.stringify({ pezzi: report.pezzi, controlli: report.controlli }, null, 1));
