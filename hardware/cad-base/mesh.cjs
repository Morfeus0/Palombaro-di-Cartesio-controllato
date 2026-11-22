// JSCAD 2.13: lo snap di generalize prima dell'inserimento delle T-junction può
// spostare un vertice fuori dal suo spigolo obliquo. Si mantiene la precisione
// a 0,0000001 mm e si triangola a ventaglio senza perdere i vertici sul bordo.
const m = require('@jscad/modeling');
const inserisciGiunzioni = require('@jscad/modeling/src/operations/modifiers/insertTjunctions');

function triangola(forma) {
  const g = m.modifiers.generalize({ snap: false, simplify: true, triangulate: false }, forma);
  let poligoni = m.geometries.geom3.toPolygons(g).map(p => m.geometries.poly3.create(
    p.vertices.map(v => v.map(x => Math.round(x * 1e7) / 1e7))))
    .filter(p => m.geometries.poly3.measureArea(p) > 1e-8);
  poligoni = inserisciGiunzioni(poligoni);
  const triangoli = poligoni.flatMap(p => {
    if (p.vertices.length === 3) return [p];
    const centro = [0, 1, 2].map(i => p.vertices.reduce((s, v) => s + v[i], 0) / p.vertices.length);
    return p.vertices.map((v, i) => m.geometries.poly3.create([centro, v, p.vertices[(i + 1) % p.vertices.length]]));
  });
  return m.geometries.geom3.create(triangoli);
}

function verifica(forma) {
  m.geometries.geom3.validate(forma);
  const triangoli = m.geometries.geom3.toPolygons(forma);
  const lati = new Map();
  const adiacenti = triangoli.map(() => []);
  for (const [i, t] of triangoli.entries()) {
    if (t.vertices.length !== 3) throw new Error('La mesh non è triangolata');
    for (let j = 0; j < 3; j++) {
      const a = t.vertices[j].join(','), b = t.vertices[(j + 1) % 3].join(',');
      const chiave = [a, b].sort().join('/');
      if (!lati.has(chiave)) lati.set(chiave, []);
      lati.get(chiave).push(i);
    }
  }
  for (const facce of lati.values()) {
    if (facce.length !== 2) throw new Error('Spigolo aperto o condiviso da più di due facce');
    adiacenti[facce[0]].push(facce[1]);
    adiacenti[facce[1]].push(facce[0]);
  }
  const viste = new Set();
  let solidi = 0;
  for (let i = 0; i < triangoli.length; i++) {
    if (viste.has(i)) continue;
    solidi++;
    const pila = [i];
    while (pila.length) {
      const n = pila.pop();
      if (viste.has(n)) continue;
      viste.add(n);
      for (const v of adiacenti[n]) if (!viste.has(v)) pila.push(v);
    }
  }
  if (solidi !== 1) throw new Error(`Il pezzo comprende ${solidi} gusci scollegati`);
  return { triangoli: triangoli.length, spigoli: lati.size, gusci: solidi };
}

// Esporta solo triangoli già validati. Il serializer standard applicherebbe di nuovo
// lo snap: qui si controlla invece anche il risultato DOPO la conversione STL float32.
function stlBinario(forma) {
  const triangoli = m.geometries.geom3.toPolygons(forma).map(p =>
    m.geometries.poly3.create(p.vertices.map(v => v.map(Math.fround))));
  const geometriaSTL = m.geometries.geom3.create(triangoli);
  const controllo = verifica(geometriaSTL);
  const dati = Buffer.alloc(84 + triangoli.length * 50);
  dati.write('PALOMBARO - BOZZA DIMENSIONALE - mm', 0, 'ascii');
  dati.writeUInt32LE(triangoli.length, 80);
  let offset = 84;
  for (const t of triangoli) {
    const normale = m.geometries.poly3.plane(t).slice(0, 3);
    for (const v of [...normale, ...t.vertices.flat()]) {
      dati.writeFloatLE(v, offset);
      offset += 4;
    }
    offset += 2;
  }
  return { dati, controllo };
}

// Stampabilità senza supporti (aggiunto il 22 novembre). Il pezzo, già orientato sul piatto, si campiona come fa
// uno slicer: colonne verticali ogni `passo` mm, strati alti `strato` mm. In ogni strato le zone di materiale
// (celle piene collegate fra loro) devono appoggiare su materiale dello strato sotto, o sul piatto: una zona che
// nasce nel vuoto è una «stalattite» e senza supporti l'ugello estruderebbe nel nulla. Ponti e sbalzi collegati a
// materiale appoggiato passano (si giudicano nello slicer). Si lavora sui triangoli, non sulla topologia della mesh.
function isoleSospese(stampa, passo = 0.4, strato = 0.2) {
  const tri = m.geometries.geom3.toPolygons(stampa).map(p => p.vertices);
  const b = m.measurements.measureBoundingBox(stampa);
  const sfasa = 0.0137;   // le colonne non passano mai esattamente su uno spigolo
  const nx = Math.ceil((b[1][0] - b[0][0]) / passo), ny = Math.ceil((b[1][1] - b[0][1]) / passo);
  const nz = Math.ceil(b[1][2] / strato);
  const cx = i => b[0][0] + (i + 0.5) * passo + sfasa, cy = j => b[0][1] + (j + 0.5) * passo + sfasa;
  const cesti = Array.from({ length: nx * ny }, () => []);
  for (const [k, t] of tri.entries()) {
    const xs = t.map(v => v[0]), ys = t.map(v => v[1]);
    const i0 = Math.max(0, Math.floor((Math.min(...xs) - b[0][0] - sfasa) / passo - 0.5));
    const i1 = Math.min(nx - 1, Math.ceil((Math.max(...xs) - b[0][0] - sfasa) / passo - 0.5));
    const j0 = Math.max(0, Math.floor((Math.min(...ys) - b[0][1] - sfasa) / passo - 0.5));
    const j1 = Math.min(ny - 1, Math.ceil((Math.max(...ys) - b[0][1] - sfasa) / passo - 0.5));
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) cesti[i * ny + j].push(k);
  }
  const pieno = Array.from({ length: nz }, () => new Uint8Array(nx * ny));
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const x = cx(i), y = cy(j), quote = [];
    for (const k of cesti[i * ny + j]) {
      const [a, c, d] = tri[k];
      const den = (c[1] - d[1]) * (a[0] - d[0]) + (d[0] - c[0]) * (a[1] - d[1]);
      if (Math.abs(den) < 1e-12) continue;                         // triangolo verticale
      const l1 = ((c[1] - d[1]) * (x - d[0]) + (d[0] - c[0]) * (y - d[1])) / den;
      const l2 = ((d[1] - a[1]) * (x - d[0]) + (a[0] - d[0]) * (y - d[1])) / den;
      const l3 = 1 - l1 - l2;
      if (l1 < 0 || l2 < 0 || l3 < 0) continue;
      quote.push(l1 * a[2] + l2 * c[2] + l3 * d[2]);
    }
    quote.sort((p, q) => p - q);
    for (let s = 0; s + 1 < quote.length; s += 2) {
      for (let z = Math.max(0, Math.ceil(quote[s] / strato - 0.5)); z < nz && (z + 0.5) * strato < quote[s + 1]; z++) {
        pieno[z][i * ny + j] = 1;
      }
    }
  }
  for (let z = 1; z < nz; z++) {
    const visto = new Uint8Array(nx * ny);
    for (let s = 0; s < nx * ny; s++) {
      if (!pieno[z][s] || visto[s]) continue;
      const zona = [s];
      visto[s] = 1;
      let appoggiata = false;
      for (let q = 0; q < zona.length; q++) {
        const c = zona[q];
        if (pieno[z - 1][c]) appoggiata = true;
        const i = Math.floor(c / ny), j = c % ny;
        for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const ii = i + di, jj = j + dj, n = ii * ny + jj;
          if (ii >= 0 && ii < nx && jj >= 0 && jj < ny && pieno[z][n] && !visto[n]) { visto[n] = 1; zona.push(n); }
        }
      }
      if (!appoggiata && zona.length >= 3) {
        const c = zona[0];
        return { quota_mm: +((z + 0.5) * strato).toFixed(2), celle: zona.length,
          x_mm: +cx(Math.floor(c / ny)).toFixed(1), y_mm: +cy(c % ny).toFixed(1) };
      }
    }
  }
  return null;
}

module.exports = { triangola, verifica, stlBinario, isoleSospese };
