# Supporto servo–siringa: revisione 03 pronta per la stampa

**23 novembre 2026 · tutto in stampa (Gabriele, in autonomia).** I file mandati in stampa sono in [`da-stampare definitivo/`](<da-stampare definitivo/LEGGIMI-STAMPA.txt>) (e nello zip omonimo): i sei pezzi della base sono identici a quelli inviati al professore il 19 novembre, i tre della trasmissione alla T03 (controllati byte per byte il 24 novembre). **Non si modificano più.** Nuovi pezzi della trasmissione in preparazione: sezione [Trasmissione T03](#trasmissione-t03-braccio-universale-biella-e-pinza-22-novembre) in fondo. **2 dicembre:** la pinza T03 non tiene il disco vero (Ø24 × 1, non 28 × 3): pinza nuova in [Trasmissione T04](#trasmissione-t04-pinza-nuova-per-la-siringa-vera-2-dicembre), file in `da-stampare-pinza-T04/`.

**13 novembre 2026 · REVISIONE 03 con tutte le misure del servo confermate.** Resta solo l'anteprima nello slicer, a cura di chi stampa. Le bozze 01 e 02 restano nelle loro cartelle con i rispettivi sorgenti. La 03 conserva l’allineamento al centro della 02 (servo arretrato di 19 mm, asticella parallela allo scorrimento a 86°) e corregge i difetti emersi dalla verifica ingegneristica.

## Come guardarla, senza conoscere un programma CAD

1. Apri la cartella `bozza-03` e fai doppio clic su **`APRI-IL-CAD.html`**. Se si apre un editor, dal Finder scegli tasto destro → Apri con → Safari oppure Chrome.
2. **Clicca e trascina** nel modello per ruotarlo. Usa la rotella, oppure lo scorrimento del trackpad, per avvicinarti e allontanarti.
3. Premi **Dall’alto** per capire la disposizione di servo, asticella e siringa; **Vista iniziale** ripristina l’inquadratura.
4. Togli **Mostra servo e siringa** per vedere soltanto i pezzi stampati. Attiva **Separa i pezzi stampati** per riconoscere i componenti smontabili; è una vista esplosa illustrativa, non una simulazione del movimento.
5. Clicca un pezzo oppure sceglilo nel menu **Scopri un componente** per leggerne la funzione.

Il file HTML contiene il modello e il visualizzatore: non carica librerie da internet e non richiede installazioni. È una vista esplorabile, non un editor delle quote. Se il browser non riesce ad avviare la grafica 3D, apri **`anteprima-assieme.png`** e **`anteprima-supporti.png`**, immagini dello stesso modello. Il visualizzatore è stato controllato nel codice e nel bundle; la prova interattiva nel browser dell’agente non è stata eseguibile, perché quella superficie non consente URL `file:`.

## Cosa è cambiato rispetto alle bozze 01 e 02

| Difetto trovato | Correzione nella 03 |
|---|---|
| Il servo non scendeva nella sede: il passacavo, che sporge oltre 5 mm dal corpo, non passava né nella luce di 0,5 mm (bozza 01) né nella gola profonda 2,2 mm (prima versione della 03) | **Fessura passante larga 5 mm** al centro di ogni pilastrino, aperta in alto: il passacavo scende con il servo e il cavo esce di lato senza essere infilato. Corretto il 18 novembre dopo la controanalisi |
| Dadi del servo: prima con 2,5 mm di plastica sopra, poi con un canale che sfondava di 0,7 mm nella sede del servo, senza battuta | **Niente dadi nei pilastrini**: fori ciechi da 2,6 mm in cui la M3×16 si filetta da sola per 13 mm. A 3,75 mm dalla scatola un dado M3 non ci sta senza sfondare. Corretto il 18 novembre |
| Servo appoggiato sul fondo e insieme sulle alette: con alette più alte dei 26 mm nominali le viti le avrebbero piegate | Servo appeso alle alette, sede a 30,5 mm e fondo incassato di 2 mm: va bene per alette fra 28 e 32 mm dal fondo (Gabriele ne ha misurati 30 il 13 novembre) |
| Fermo della flangia: lamina da 5 mm alta 47 mm, cedevole (circa 0,24 mm ogni 10 N) | Testata piena spessa 16 mm, circa 35 volte più rigida |
| Cave dei dadi larghe 6,8 mm: il dado M3 girava a vuoto | Cave da 5,8 mm nei dodici punti con dado; esagoni incassati sotto la giunzione |
| Viti di quattro lunghezze diverse, e nessuna lunghezza valida per la giunzione | **Sedici M3×16 tutte uguali** (piastra di giunzione da 8,5 mm, ponticelli con orecchie basse) |
| Asola per lo stelo larga 18 mm su una misura ipotizzata | Asola da 20 mm: passa qualunque stelo che entri nel cilindro |
| Fori per il legno contro pilastrini e piastra; pilastrino sporgente dalla base; spigoli vivi | Fori spostati e verificati con l’ingombro di testa e cacciavite; base allungata; spigoli raggiati R6 |
| Corsa sbilanciata nella 02: 9,6 mm di margine a 0 ml, 4 mm a 20 ml | Flangia spostata di 2,8 mm: 6,8 mm di margine per parte, corsa nominale 1,94–18,06 ml, circa 10,2 ml al centro |
| Base più lunga del necessario | Base montata **283 × 86 mm**; la punta della siringa sporge 8 mm oltre il bordo |

## Cosa contiene

| Pezzo stampato | Funzione | Ingombro orientato per la stampa, mm |
|---|---|---:|
| Base servo | Pilastrini divisi da una fessura per il cavo, fori autofilettanti, guance agli angoli | 141,5 × 86 × 38,5 |
| Base siringa | Due selle a V e testata per la flangia | 149,5 × 86 × 73 |
| Piastra di giunzione | Collega i due moduli con quattro M3×16 | 40 × 60 × 8,5 |
| Ponticello sella 1 e 2 | Premono il cilindro nella V | 15 × 48 × 14 ciascuno |
| Fermo flangia | Stringe la flangia contro la testata | 30,5 × 56 × 5 |

Ogni pezzo, singolarmente, sta nel cerchio Ø200 mm: raggio massimo 84,1 mm, contro i 95 mm ammessi. Nessun pezzo richiede supporti di stampa. Ponticelli e fermo sono esportati coricati sul profilo, così gli strati lavorano nel piano in cui il pezzo flette. Volume pieno complessivo circa 355 cm³; il peso reale dipende da pareti e riempimento scelti nello slicer.

Servo, siringa, braccio, asticella e viteria compaiono nella vista 3D come riferimenti e **non sono inclusi negli STL**.

## Viteria e ordine di montaggio

Servono **16 viti M3×16, 12 dadi M3** e 16 rondelle M3: si usano al montaggio, non durante la stampa. Le quattro viti del servo non hanno dado: si filettano da sole nei fori dei pilastrini. Viti a testa cilindrica o bombata (non svasata), dadi esagonali normali alti 2,4 mm (non autobloccanti: sono più alti e non entrano nelle cave), rondelle piane Ø7 mm.

1. Infilare i quattro dadi negli esagoni sotto le due basi, accostare i moduli sulle linguette e avvitare la piastra di giunzione.
2. Fissare la base alla tavoletta con le otto viti da legno.
3. Calare il servo dall'alto, ben verticale (non entra inclinato), con il cavo nella fessura del pilastrino. Avvitare le quattro viti nei fori: la prima volta oppongono resistenza perché tagliano il filetto nella plastica. Avvitare piano e fermarsi appena la testa appoggia.
4. Infilare i dadi nelle cave laterali di testata e selle. Ruotare lo stantuffo nel cilindro finché la nervatura con il foro dell'asticella è orizzontale e rivolta verso il servo: l'asticella ora lavora in orizzontale e il suo gancio entra dall'alto. Appoggiare la siringa nelle V con la flangia contro la testata, montare il fermo e i due ponticelli.

Serrare i ponticelli solo finché il cilindro non si muove: stringendo troppo lo stantuffo si indurisce. Le viti del servo tengono nella plastica: non smontarle e rimontarle più volte del necessario, perché ogni volta il filetto si consuma un po'.

## Simulazione del movimento

In `bozza-03/APRI-IL-CAD.html`, riquadro **Guarda come si muove**: «Avvia il movimento» fa oscillare il servo fra 36° e 146°, il cursore porta a un comando preciso. Due disposizioni a confronto:

- **In linea (da stampare):** servo arretrato, asticella parallela allo scorrimento a metà corsa; inclinazione fra 0° e 9,2° lungo la corsa.
- **Disassata (come bozza 01):** stesso progetto con il servo non arretrato, solo per confronto; inclinazione fra 0,8° e 9,9°, massima proprio a metà corsa.

La linea arancione è l'arco descritto dal foro del braccio, la verde la retta su cui scorre il perno dello stantuffo; le grigie sono l'asticella in cinque posizioni. I valori di volume e inclinazione sono nominali, calcolati dal modello.

## Impostazioni di stampa proposte e materiale

PLA, ugello 0,4 mm, strato 0,2 mm, **3 pareti, 5 strati pieni sopra e sotto, riempimento 20 %**, nessun supporto, brim di 5 mm sulle due basi, scala 100 % in millimetri, orientamento come negli STL. Le due basi vanno su piatti separati.

Stima del PLA, calcolata da volume e superficie di ogni pezzo con densità 1,24 g/cm³ (non è il risultato di uno slicer):

| Pezzo | 2 pareti, 15 % | **3 pareti, 20 %** | 4 pareti, 30 % |
|---|---:|---:|---:|
| Base servo | 55 g | **72 g** | 92 g |
| Base siringa | 89 g | **117 g** | 150 g |
| Piastra di giunzione | 10 g | **13 g** | 17 g |
| Due ponticelli | 6 g | **10 g** | 12 g |
| Fermo flangia | 5 g | **6 g** | 8 g |
| **Totale** | 165 g | **218 g** | 278 g |

Con brim e spurghi conviene contare **circa 235 g**; lo slicer del professore darà il valore esatto.

## Controlli automatici eseguiti a ogni esportazione

L’esportazione si interrompe, senza scrivere file, se uno di questi controlli fallisce. Esito attuale in `bozza-03/verifica.json`.

- Mesh chiuse, a guscio unico, anche dopo la conversione in STL.
- 66 coppie di solidi senza interferenze: pezzi stampati fra loro, contro servo, cavo e siringa, contro le sedici viti con i dadi, il volume spazzato da corpo e passacavo del servo calato dall'alto con le misure massime, e ingombro di testa e cacciavite sopra ogni vite da legno. Una prova di controllo sposta apposta la viteria di 1,2 mm e pretende che l’errore venga rilevato.
- Collisioni di braccio, asticella e stantuffo contro supporti e viteria a ogni grado fra 36° e 146°.
- La M3×16 deve prendere tutto il dado e non urtare né sporgere in ciascuno dei quattro giunti; fra le lunghezze commerciali risulta valida per tutti solo la 16.
- Tenuta agli errori di misura, nella tabella seguente.

## Quanto errore di misura sopporta il progetto

| Quota | Valore usato | Campo in cui il progetto funziona senza modifiche |
|---|---:|---|
| Lunghezza della scatola del servo | 40 mm | 39,5–41 mm |
| Larghezza della scatola del servo | 20 mm | 19–20,6 mm |
| Altezza dal fondo alla faccia inferiore delle alette | 30 mm, misurata | 28–32 mm |
| Interasse lungo dei fori delle alette | 47,5 mm, misurato | 47–48 mm (recupero nel foro dell'aletta) |
| Interasse corto dei fori delle alette | 9,5 mm, fra i 9 misurati e i 10 nominali | 9–10 mm |
| Passacavo | uscita a 8 mm dal fondo | largo fino a 4,6 mm, sporgenza qualsiasi |
| Diametro del cilindro della siringa | 21 mm | 20,3–21,7 mm |
| Larghezza della flangia | 37,5 mm | 36,5–39 mm |
| Spessore della flangia | 2 mm | 1,5–2,5 mm |
| Catena braccio–asticella–stantuffo | 35, 110, 16, 3 mm | errori sommati fino a ±1, ±1,5, ±1, ±1,5 mm, più 0,75 mm sull’asse del servo e 0,5 mm di montaggio: lo stantuffo resta a 0,6 mm dal fondo corsa |

Fuori da questi campi si corregge una quota in `modello.cjs` e si rigenera: non serve ridisegnare.

## Misure ancora da confermare prima della stampa

Elenco con i riferimenti fisici in [requisiti-e-misure.md](requisiti-e-misure.md), sezione «Misure di conferma per la bozza 03». Nessuna: le quattro misure sul servo sono state prese il 13 novembre e sono nel modello. Alette a 30 mm dal fondo, cavo a 8 mm, interasse lungo dei fori 47,5 mm, braccio fra 8 e 14 mm sopra la scatola. Le viti le compra Gabriele.

## Limiti

Il braccio ha una sporgenza: la sua faccia interna è a 8 mm dalla scatola e quella esterna arriva a 14 mm. Il modello mette il piano dell'asticella a 12,5 mm e l'asse della siringa a 10,5 mm sopra la scatola, a metà di quel campo; i ganci dell'asticella assorbono la differenza. I fori delle alette risultano a 3,75 mm dalla scatola: fra foro e sede resta una parete di 1 mm, che non porta carico. Le resistenze sono stime a mano con PLA a 2500 MPa e forza massima di 30 N, non prove. Gli STL non sono stati aperti in uno slicer: pareti, riempimento e brim vanno scelti con il professore. La pagina 3D e l'animazione sono state provate in un browser il 13 novembre, in entrambe le disposizioni. La base tiene fermi servo e siringa: il gioco di 22° misurato al banco dipende anche dalla prolunga del braccio e dai ganci, che restano interventi separati. Nessuna nuova prova al banco e nessuna modifica alla dichiarazione di M4.

## File e rigenerazione

- `modello.cjs`: CAD parametrico modificabile; quote all’inizio, in `q`.
- `bozza-03/APRI-IL-CAD.html`: assieme navigabile, con geometrie incorporate. Usare il tasto Dall’alto per l’allineamento.
- `bozza-03/BOZZA-*.stl`: sei singoli pezzi, in millimetri, già orientati per lo studio della stampa. Il formato STL non registra l’unità: nello slicer usare mm e scala 100%.
- `bozza-03/verifica.json`: quote effettivamente usate e controlli automatici; `scena.json`: geometrie dell’assieme.
- `controlli.cjs`: viteria nei fori, accessi delle viti da legno, lunghezze delle viti e tenuta agli errori di misura.
- `mesh.cjs`: triangolazione e controlli di solidità; `esporta.cjs`: esportazione; `visore.js` e `crea-visore.cjs`: visualizzatore autonomo; `anteprima.py`: immagini statiche.

Con Node.js e npm, da questa cartella:

```sh
npm ci
npm run build
npm run viewer
```

Per rigenerare anche le immagini, dal progetto con l’ambiente Python già presente:

```sh
MPLCONFIGDIR=/private/tmp/palombaro-matplotlib .venv/bin/python hardware/cad-base/anteprima.py
```

Le dipendenze sono bloccate nel lockfile. Motore geometrico [JSCAD](https://github.com/jscad/OpenJSCAD.org), visualizzazione con [Three.js e OrbitControls](https://threejs.org/docs/pages/OrbitControls). La triangolazione evita lo snap prematuro di JSCAD 2.13 che rompeva alcuni spigoli obliqui; ogni STL viene verificato anche dopo la conversione delle coordinate in float32. L’esportatore verifica anche, ogni grado, braccio/biella/stantuffo contro i supporti e biella contro braccio/stantuffo, con tolleranza volumetrica 0,01 mm³. Sono controlli sul modello semplificato; non sostituiscono verifica degli accoppiamenti reali, preparazione nello slicer o collaudo meccanico.

## Trasmissione T03: braccio universale, biella e pinza (22 novembre)

La base tiene fermi corpo del servo e siringa, ma il gioco di 22° misurato il 10 novembre dipende anche dalla prolunga (due squadrette incollate con l'epossidica, che cede) e dal filo piegato a Z e a L nella nervatura dello stantuffo. La trasmissione sostituisce queste due parti con tre pezzi stampati, **senza cambiare la base già inviata**: la biella ha la lunghezza che riproduce la stessa corsa della revisione 03 (differenza massima 0,13 ml su tutta la corsa). Sorgente `trasmissione.cjs`, esportazione `npm run build:trasmissione`, uscita in `trasmissione-T03/` (dal 24 novembre l'esportazione non scrive più file di consegna: quelli in stampa sono in `da-stampare definitivo/`). **Stampa in autonomia di Gabriele, arrivo previsto venerdì 27 novembre**; piatto della stampante non noto: si assume lo stesso del professore (Ø200 mm), e ogni pezzo sta anche in 180 × 180 mm.

**Storia.** T01 (19 nov, in `trasmissione-T01/`): tasca sagomata sulla barretta a doppio braccio, che però è tutta nella prolunga incollata. T02 (22 nov, tolta): braccio piatto universale, ma la controanalisi ha trovato due errori, confermati sul modello. T03 li corregge:

| Problema della T02 | Correzione nella T03 |
|---|---|
| Pinza: le due punte inferiori del labbro anteriore nascevano nel vuoto a 4,5 mm dal piatto (il corpo era largo 16 mm sul fondo, le cave 20 e 29 mm) | Fianchi dritti fino al piatto, larghi quanto il corpo (34 mm): labbro e fianchi poggiano sul piatto dal primo strato |
| Pinza: il bullone di chiusura sotto il disco non attraversava niente davanti (lì c'è l'apertura per lo stelo) | Due **pioli** (M3×16 avvitate nel retro) appena sotto il disco, a 8 mm dall'asse: 0,5 mm dal labbro e circa 0,8 mm dal disco (seconda controanalisi: a 8,5 mm toccavano a filo il labbro) |
| Pinza: soffitto piatto della svasatura da 7 mm sotto l'orecchia | Svasatura che finisce con un cono a 45°; la vite del perno si filetta nell’orecchia; dal 24 novembre entra dall’alto e un dado sotto, contro il cono, la blocca (vedi «Montaggio dei perni») |
| Braccio: il foro centrale da 7,5 mm batteva sulla corona rialzata attorno alla vite centrale della squadretta (circa 9 mm) | Foro centrale da **10 mm** |
| Braccio: con l'asola da 2 mm l'autofilettante si filettava anche nel braccio, e non poteva tirare la squadretta a pacco | Asole **passanti da 2,6 mm**: la vite morde solo nel forellino della squadretta e la testa stringe il braccio contro la squadretta (gioco nell'asola circa 0,7° a 17 mm, tenuto dall'attrito del serraggio) |
| Biella: fori da 3,3 mm, fino a 0,6 mm di gioco complessivo (circa 1° al centro della corsa) | Fori da **3,1 mm**, rifiniti a mano con una punta da 3 mm: accoppiamento senza gioco sul gambo della vite |
| Braccio sul **disco** del kit: i suoi fori stanno su un solo cerchio, non due per asola | Si usa la squadretta a **croce** (39 mm, quattro bracci con i forellini in fila): due bracci opposti cadono nelle due asole. Anche la stella va bene; il disco no |

**Nuovo controllo delle luci dei gambi:** fuori dal retro della pinza, il gambo di pioli e viti di registro deve restare ad almeno 0,3 mm dalla plastica (con i pioli a 8,5 mm l'esportazione si blocca). Serviva perché la coppia vite/pinza è esclusa dal controllo delle collisioni (nel retro la vite si filetta apposta).

**Nuovo controllo di stampabilità** (`isoleSospese` in `mesh.cjs`): il pezzo orientato si campiona a colonne ogni 0,4 mm e strati di 0,2 mm, come in uno slicer; ogni zona di materiale di uno strato deve poggiare sullo strato sotto o sul piatto. Provato su forme note (cubo e ponte passano, una «stalattite» viene trovata); trova il difetto della pinza T02 a 4,7 mm. **I sei pezzi della base già inviata passano.** È nell'esportazione: una zona sospesa blocca la scrittura dei file.

| Pezzo | Cosa fa | Ingombro di stampa, mm |
|---|---|---:|
| Braccio | Piatto, foro centrale da 10 mm, due asole radiali passanti da 2,6 mm, foro del perno a 35 mm dall'asse | 67 × 18 × 5 |
| Biella | Barra rigida, 90,15 mm fra i perni (era l'asticella di filo da 110 mm) | 100 × 14 × 5 |
| Pinza dello stantuffo | Abbraccia il disco Ø28 sulle due facce; due viti di registro spingono il disco contro il labbro anteriore (niente gioco nei due versi); due pioli sotto il disco; perno sull'asse dello stantuffo, dietro il disco | 27 × 34 × 41 |

**Perché non si stampa la dentatura:** i dentini dell'alberino sono di qualche decimo di millimetro; in PLA si spanerebbero subito. Si usa sempre una squadretta originale.

**Controlli eseguiti** (esito in `trasmissione-T03/verifica.json`): mesh chiuse; nessuna zona sospesa; ogni pezzo entro il piatto Ø200; nessuna interferenza a ogni grado fra 36° e 146° fra braccio, biella, pinza, perni, viti di registro, pioli, squadretta e stantuffo, e contro i sei pezzi della base, la sua viteria, il servo e il cilindro (9102 coppie). Margini di fine corsa 6,75 mm per parte; obliquità della biella fra −8,6° e +2,5°. Stime a mano: braccio 10 MPa a 30 N, carico critico della biella circa 316 N.

**Ipotesi rimaste:** faccia inferiore della squadretta 8 mm sopra la scatola (misurata il 13 novembre sulla prolunga, stesse squadrette) e spessore 2,5 mm. Un errore di ±1 mm alza o abbassa la biella di altrettanto: i perni lo assorbono, al limite con una rondella in più.

**Viteria della trasmissione** (in aggiunta a quella della base):

| Dove | Pezzi |
|---|---|
| Braccio sulla squadretta | 4 viti autofilettanti per plastica 2,2 × 9,5 mm, testa tonda o a croce |
| Perno sul braccio | 1 vite M3×20, 2 dadi M3 normali, 2 rondelle M3 |
| Perno sulla pinza | 1 vite M3×20, 1 dado M3 normale, 7 rondelle M3 |
| Viti di registro della pinza | 2 viti M3×16 con 2 dadi M3 come controdadi |
| Pioli sotto il disco | 2 viti M3×16 |
| Rifinitura dei fori della biella | 1 punta da trapano da 3 mm (si gira a mano, con le dita o con una pinza) |

**Montaggio del braccio:** squadretta originale **a croce** (non il disco) sull'alberino con la sua vite centrale, stretta dall'alto attraverso il foro da 10 mm; braccio appoggiato sopra, con le asole sopra due file opposte di forellini della squadretta; due autofilettanti per asola, nei forellini più lontani dal centro. Avvitare piano: la prima volta tagliano il filetto nel forellino; stringere finché il braccio non si muove più rispetto alla squadretta.

**Fori della biella:** prima del montaggio passare a mano la punta da 3 mm nei due fori, girandola finché la vite M3 entra e la biella ci gira attorno senza ballare.

**Montaggio dei perni** (24 novembre: solo M3×20 e dadi normali, niente autobloccanti; controllato nel modello, nessuna interferenza). La vite entra **dall'alto** e la sua testa trattiene la biella, che gira libera fra la testa e il distanziale sotto; la vite è bloccata al pezzo fisso da dadi **serrati**, quindi nessun dado resta lento e l'autobloccante non serve.
- *Braccio:* vite dall'alto con una rondella sotto la testa → biella → rondella → un dado avvitato fino ad appoggiare sul braccio (distanziale) → foro del braccio → secondo dado sotto il braccio. Con la biella che gira libera ma senza gioco in altezza, serrare il dado sotto contro il distanziale tenendo fermo quello sopra.
- *Pinza:* vite dall'alto con una rondella sotto la testa → biella → sei rondelle (distanziale, circa 3 mm) → vite avvitata nell'orecchia, che si filetta da sola, finché le rondelle toccano l'orecchia e la biella gira libera senza gioco in altezza; poi, da sotto, un dado sul gambo che sporge nella svasatura, serrato contro il cono tenendo ferma la testa.
La biella gira sul gambo della vite: nessun incollaggio.

**Montaggio della pinza:** ruotare lo stantuffo in modo che la tacca del disco (siringa n. 2) sia in alto; infilare la pinza dal basso sul disco, avvitare i due pioli dal retro, poi le due viti di registro finché toccano il disco, ancora un quarto di giro, e bloccarle con i controdadi. *(Superato dalla T04, sotto.)*

Anteprime: `trasmissione-T03/anteprima-trasmissione*.png`.

## Trasmissione T04: pinza nuova per la siringa vera (2 dicembre)

Al montaggio la pinza T03 non teneva il disco: ballava in alto, in basso e usciva dalla U verso l'orecchia. Le misure P05 e P07 della siringa erano sbagliate (vedi `requisiti-e-misure.md`). Misure nuove di Gabriele sulla siringa definitiva:

| | Misura | Prima (ipotesi o misura sbagliata) |
|---|---|---|
| A | disco Ø**24** mm | 28 |
| B | disco spesso **1** mm | 3 (ipotesi) |
| C | croce dello stelo larga **15** mm, alette da circa 1,5 (foto) | 14 (ipotesi) |
| D | dalla flangia alla faccia del disco, stantuffo tutto dentro: **17** mm | 16 |

Dalle foto: le punte delle alette si raccordano al disco (circa 3,3 mm), quindi a filo del disco la croce arriva a circa 21,6 mm.

**Cosa cambia (solo la pinza; braccio, biella e base restano quelli stampati).**
- **Biella.** L'interasse è fissato a quello stampato (90,15 mm): non si ricalcola più.
- **Sede del disco.** Ø25 (0,5 mm di gioco sul raggio; entra anche un disco da 23). Fessura da **2** mm invece di 4,5.
- **Retro.** Spesso **6,5** mm invece di 5. La distanza disco–perno scende da 16,5 a 15,5 mm e compensa l'asta più lunga di 1 mm: la corsa resta identica (margini 6,75 mm per parte, come la T03).
- **Labbro.** Il taglio tondo da 20 mm diventa una **T rovesciata** aperta in basso:
  - larga 22 mm fino a 2,5 mm sopra l'asse, per l'aletta orizzontale con i raccordi;
  - sopra, un'asola larga 5 mm fino a 11,5 mm, per l'aletta verticale.

  Lo stantuffo va girato con le alette in verticale e in orizzontale.
- **Pioli.** A 11,6 mm sotto l'asse (erano 14,2): passano a circa 0,6 mm dal bordo del disco.
- **Viti di registro.** Si spostano **sopra** l'asse (9 mm di lato, 4 mm sopra). La punta deve spingere il disco contro una parte piena del labbro, e sotto i 2,5 mm il labbro è tagliato. A 9 mm di lato le teste restano fuori dall'orecchia.
- **Controlli.** Lo stantuffo di riferimento è quello vero (`stantuffoReale`). I raccordi sono disegnati come smussi dritti, che contengono quelli curvi veri, quindi il controllo è dalla parte della sicurezza.

**Controlli eseguiti** (`trasmissione-T04/verifica.json`):
- nessuna interferenza a ogni grado fra 36° e 146° (9102 coppie);
- luce dei gambi di pioli e registro di almeno 0,3 mm;
- mesh chiuse e nessuna zona sospesa: si stampa senza supporti;
- pinza 26 × 30 mm sul piatto, alta 39.

File per la stampa: [`da-stampare-pinza-T04/`](<da-stampare-pinza-T04/LEGGIMI-STAMPA-PINZA-T04.txt>).

**Montaggio della pinza T04.**
1. Girare lo stantuffo finché le alette della croce sono una verticale e una orizzontale.
2. Calare la pinza dall'alto sul disco: il disco entra nella fessura, la croce nel taglio a T rovesciata della parete dal lato del cilindro.
3. Avvitare i due pioli (M3×16) dal lato dell'orecchia, nei due forellini in basso, finché la testa tocca la pinza.
4. Avvitare le due viti di registro (M3×16), sempre dal lato dell'orecchia, nei due forellini in alto ai lati dell'orecchia, finché toccano il disco. Poi ancora un quarto di giro e bloccarle con i controdadi.

Anteprime: `trasmissione-T04/anteprima-trasmissione*.png` (`npm run preview:trasmissione`).
