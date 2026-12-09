# Supporto Servo–Siringa Semplificato (V2 Snella)

Versione riprogettata da zero per eliminare viteria superflua, cave cieche per dadi e rondelle impilate, mantenendo (e migliorando) la rigidezza e la precisione del banco.

| Confronto | Versione precedente (Rev 03 + T03) | **V2 Snella (questa)** |
|---|---|---|
| Pezzi stampati | 9 pezzi (~235 g PLA, 3 piatti) | **6 pezzi (~112 g PLA, 1 solo piatto Ø200 mm)** |
| Viti M3 | 20 M3×16 + 2 M3×20 | **8 M3×16** (un solo formato!) |
| Dadi M3 | 17 (di cui 12 in cave cieche) | **2** (entrambi completamente a vista) |
| Rondelle M3 | 25 (di cui 6 impilate) | **0** (spallamenti distanziali già stampati!) |
| Fissaggio siringa | 3 morsetti + 6 viti + 6 dadi | **Fessura verticale per flangia + 2 fascette** |
| Allineamento su legno | Base divisa + piastra giunzione + 4 M3 | **Barra-dima a incastro rimovibile** + 4 viti da legno |
| Obliquità max biella | ±9,2° (Rev 03) / ±8,6° (T03) | **±5,46°** (ancora meno attrito sullo stantuffo) |
| Corsa utile (36°–146°) | 1,94–18,06 ml (margine 6,75 mm) | **1,89–18,11 ml (margine 6,61 mm per lato)** |

---

## 1. Materiale occorrente (oltre ai 6 pezzi stampati)

- **8 viti M3×16** (testa cilindrica o bombata) — *un solo formato per tutto!*
- **2 dadi M3 normali** (alti 2,4 mm; vanno bene anche 2 autobloccanti se li hai)
- **2–4 viti autofilettanti 2,2×9,5 mm** (per fissare il braccio alla squadretta originale a croce del servo)
- **4 viti da legno** Ø3,5–4 mm lunghe 20–25 mm (puoi metterne 8 se vuoi, ma 4 — due in diagonale per blocco — bastano e avanzano)
- **2 fascette da elettricista** (larghezza 2,5–4,8 mm, lunghezza 150–200 mm)
- **Attrezzi:** solo un cacciavite (o brugola per le M3). **Nessun trapano, nessuna punta da 3 mm.**

---

## 2. Istruzioni di stampa (da passare al professore)

Tutti i file sono nella cartella [`da-stampare/`](da-stampare/) e nel riepilogo [`da-stampare/LEGGIMI-STAMPA.txt`](da-stampare/LEGGIMI-STAMPA.txt).

- **Scala:** 100 % in millimetri.
- **Orientamento:** tutti e 6 gli STL sono **già orientati sul piatto** (non ruotarli).
- **Supporti:** **NESSUNO** (tutti e 6 i pezzi sono verificati senza isole sospese).
- **Piatto:** entrano **tutti e 6 insieme su un unico piatto Ø200 mm** (vedi [`piatto-di-stampa.png`](piatto-di-stampa.png)).
- **Materiale:** PLA basic, ugello 0,4 mm, strato 0,2 mm.
- **Pareti e riempimento:**
  - Profilo unico comodissimo su tutto il piatto: **4 pareti, 5 strati sopra/sotto, 25–30 % infill** (~115–125 g totali).
  - Oppure differenziato: `01`, `02`, `03` a **3 pareti / 20 %**; `04`, `05`, `06` (trasmissione) a **4 pareti / 40 %**.
- **Brim:** 4–5 mm consigliato solo su `02-blocco-siringa` e `05-biella`.

| File STL | Dimensioni (mm) | Peso PLA stimato | Ruolo |
|---|---:|---:|---|
| `01-blocco-servo.stl` | 76,8 × 60,0 × 32,0 | ~21 g | Sede del servo verticale (fondo aperto) |
| `02-blocco-siringa.stl` | 113,8 × 73,0 × 59,5 | ~60 g | Culla monoblocco siringa + fessura flangia |
| `03-dima-allineamento.stl` | 112,5 × 28,3 × 8,5 | ~5 g | Posiziona i due blocchi senza righello |
| `04-braccio.stl` | 67,0 × 18,0 × 6,5 | ~5 g | Braccio servo con spallamento integrato |
| `05-biella.stl` | 104,0 × 12,0 × 5,0 | ~7 g | Biella rigida (fori Ø3,3 mm già pronti) |
| `06-clip-stantuffo.stl` | 28,5 × 35,0 × 39,0 | ~14 g | Clip disco stantuffo con spallamento integrato |

---

## 3. Istruzioni di montaggio (5 passi, ~5 minuti)

### Passo 1 — Fissa i due blocchi sulla tavoletta (usando la dima)
1. Appoggia **`01-blocco-servo`** e **`02-blocco-siringa`** sulla tavoletta di legno (lascia circa 1,5 cm dal bordo sinistro per il beccuccio della siringa).
2. Capovolgi **`03-dima-allineamento`** (con i due pioli quadrati verso il basso) e infilala **dall'alto** nelle due tasche quadrate dei due blocchi: ora distanza e disassamento sono bloccati al decimo di millimetro, senza usare il righello.
3. Fissa i due blocchi alla tavoletta con **4 viti da legno** (2 per blocco in diagonale, oppure tutte e 8 se preferisci).
4. **Sfila la dima verso l'alto** e mettila da parte.

### Passo 2 — Monta il servo (4 viti M3×16)
1. Porta il servo a **86°** prima di montare il braccio (se è già collegato, oppure fallo al passo 4).
2. Cala il servo **dritto dall'alto** dentro `01-blocco-servo` facendo scorrere il cavo nella fessura laterale (può uscire a destra o a sinistra, la fessura c'è su entrambi i lati). Le alette poggiano sulla cima dei pilastrini; sotto il corpo restano 2 mm di aria.
3. Avvita **4 viti M3×16** dall'alto nei fori da 2,6 mm dei pilastrini: la prima volta tagliano il filetto nella plastica, avvita piano e fermati appena la testa appoggia sull'aletta.

### Passo 3 — Inserisci la siringa (0 viti, 2 fascette)
1. Infila la siringa da 20 ml **dall'alto** dentro `02-blocco-siringa`, facendo entrare la flangia ovale nella scanalatura verticale della testata fino in fondo.
   - *Controllo:* spingendo e tirando il cilindro lungo l'asse, non deve muoversi. (Se la flangia della tua siringa fosse un pelo più sottile di 2 mm e sentissi 0,3 mm di gioco, metti una strisciolina di nastro carta sulla flangia prima di infilarla).
2. Passa **2 fascette da elettricista** nei due tunnel rettangolari sotto le selle, avvolgile sopra il cilindro della siringa e chiudile **quanto basta perché il cilindro non si sollevi** (non stringere a morte per non ovalizzare il cilindro e indurire lo stantuffo). Taglia la coda in eccesso.

### Passo 4 — Monta clip sullo stantuffo e braccio sul servo (2 viti M3×16 + 2–4 autofilettanti)
1. **Clip stantuffo (`06-clip-stantuffo`):** infilala **dall'alto** a cavallo del disco Ø28 mm dello stantuffo, con l'orecchia del perno rivolta verso il servo.
   - Avvita **1 vite M3×16 nel foro inferiore sul retro** (il piolo) finché la testa appoggia sulla plastica: passa sotto il disco e impedisce alla clip di sfilarsi verso l'alto.
   - Avvita **1 vite M3×16 nel foro centrale sul retro** (vite di pressione) finché la punta tocca il disco e lo spinge a battuta contro il labbro anteriore (un quarto di giro in più: gioco assiale = zero!). Non serve controdado: il filetto nel PLA da 2,6 mm frena da solo.
2. **Braccio (`04-braccio`):** appoggia il braccio piatto sopra la **squadretta originale a croce** (con lo spallamento cilindrico rivolto verso l'alto), centra i bracci della croce sotto le due asole e stringi con **2–4 autofilettanti 2,2×9,5 mm** nei forellini più esterni. Poi monta la squadretta sull'alberino del servo (con il servo a **86°**, braccio perpendicolare alla siringa, verso l'asse della siringa) e stringi la vite centrale passando dal foro da 10 mm.

### Passo 5 — Collega la biella (2 viti M3×16 + 2 dadi M3, 0 rondelle!)
1. Appoggia **`05-biella`** sopra gli spallamenti integrati del braccio e della clip (i due spallamenti sono già alla stessa altezza e tengono la biella staccata di 1,5 mm, senza nessuna rondella).
2. Su ciascuno dei due perni (braccio e clip):
   - Infila **1 vite M3×16 dall'alto** attraverso il foro della biella e avvitala nel foro da 2,6 mm sottostante (la vite si filetta nel PLA).
   - Fermati quando la testa della vite arriva a sfiorare la biella lasciandola **libera di ruotare senza gioco verticale**.
   - Tieni ferma la testa col cacciavite e avvita **1 dado M3 normale da sotto** (sia sotto il braccio sia nel vano aperto sotto l'orecchia della clip) stringendolo contro la plastica: blocca la vite per trazione senza schiacciare la biella!

---

## 4. Verifica finale prima di accendere
- Muovi lentamente il comando da **36° a 146°** (o prova a mano a servo spento):
  - La biella deve scorrere fluida senza impuntamenti.
  - A **146°** lo stantuffo resta a ~6,6 mm dal fondo 0 ml (~1,9 ml).
  - A **36°** lo stantuffo resta a ~6,6 mm dal fondo 20 ml (~18,1 ml).
  - Zero gioco fra stantuffo e clip, zero movimento del corpo siringa nella testata.

---

## File e immagini in questa cartella
- [`assieme-finale.png`](assieme-finale.png) — Render 3D CAD dell'assieme completo montato sulla tavoletta.
- [`foto-assieme-finale.jpg`](foto-assieme-finale.jpg) — Simulazione fotografica realistica dell'assieme finito.
- [`assieme-con-dima.png`](assieme-con-dima.png) — Uso della dima verde di allineamento e vista dall'alto.
- [`dettagli-tecnici.png`](dettagli-tecnici.png) — Dettaglio della testata a fessura + fascette e della trasmissione semplificata.
- [`piatto-di-stampa.png`](piatto-di-stampa.png) — Disposizione di tutti e 6 gli STL su un unico piatto Ø200 mm.
- [`verifica.json`](verifica.json) — Report delle verifiche automatiche (1182 coppie collisione, mesh manifold, isole sospese, cinematica).
