# Misure da fare a Roma prima della campagna finale

> **Perché:** l'articolo deve usare **un solo insieme di numeri**, quelli di Roma, dove si fa la campagna finale (decisione di Gabriele, 8 dicembre). Molti valori del banco dipendono dalla **pressione assoluta** (Boyle) e il palombaro va **ritarato** a ogni cambio di quota: quelli misurati a Platania (93,7 kPa) non valgono più.
> Nell'articolo questi valori sono **in arancione** (`\daroma{…}` in `articolo/sezioni/02-sistema.tex` e `03-modello.tex`): dopo queste misure Claude li sostituisce e controlla che non resti niente di arancione.
>
> Tempo in più stimato: **circa 1 ora e mezza**, prima della campagna. Se non c'è tempo, decide Gabriele che cosa tagliare (le misure segnate «facoltativa»).

## 0. Prima di andare al banco (Claude, al computer)

- [x] `pc/anello_aperto.py` aggiornato (8 dicembre): limiti **26–156**, guadagno dalla pendenza del passo 3 (`--pa-grado`), a fine prova il servo torna al comando di chiusura (`--chiusura`), si ferma se la scheda va in SAFE. 242 test Python verdi.

## 1. Avvio e pressione della stanza (5 min)

- Firmware acceso con il tubo A **staccato**: la riga `# stanza = … Pa` del registro è la pressione della stanza. Annotarla con l'ora.
- Annotare anche la **temperatura dell'aria** (colonna della temperatura del sensore nello stesso registro): serve per la densità dell'acqua.
- **Finito quando:** stanza e temperatura scritte nel diario della giornata.

## 2. Ritaratura del palombaro e profondità H (20–30 min)

- Seguire `hardware/taratura-palombaro.md`: obiettivo soglia circa **0,75 kPa sotto la stanza** di Roma. Misurare la soglia di distacco **tre volte**, come a Platania.
- `pc/chiusura.py --stanza <stanza kPa> --soglia <soglia kPa>` → comando a cui chiudere il circuito.
- **H:** con il palombaro fermo sul fondo, righello appoggiato fuori dalla bottiglia, misurare in mm la distanza fra il **pelo dell'acqua** e il **centro della bolla** del palombaro (la bolla è la parte chiara sotto la tettarella). Leggere il righello con l'occhio all'altezza del pelo dell'acqua.
- **Finito quando:** soglia (media delle tre), comando di chiusura e H nel diario.

## 3. Scala della pressione: pendenza, escursione, gioco, tenuta (25 min)

- Circuito chiuso con il servo a **26** (stantuffo tutto fuori). Poi: `.venv/bin/python pc/scala_pressione.py --da 26 --a 156 --passo 10 --attesa 4 --tenuta 600`
- Dà: pendenza in Pa/°, escursione 26 → 156, gioco in Pa, tenuta dopo 10 minuti; da pendenza e stanza si ricava il volume d'aria efficace.
- **Se la pendenza è lontana da 30,2 Pa/°** (atteso circa 32–33 a Roma): aggiornare `K,G` del PID su un anello e `pc/campagna.py` prima della campagna.
- **Finito quando:** il file `dati/<giorno>/<giorno>_scala_NN.txt` esiste e la pendenza è nel diario.

## 4. Gradini di pressione per il servo (10 min)

- Gli stessi gradini di **±391 Pa** della prova 4.4 (diario del 5 dicembre, PI `K,P,0.03,0.2`), quattro gradini.
- Servono a identificare di nuovo ritardo e velocità massima del servo a Roma.
- **Finito quando:** i quattro gradini sono registrati in un CSV della giornata.

## 5. Fughe in anello aperto (30 min)

- `.venv/bin/python pc/anello_aperto.py dati/<giorno> --soglia-kpa <soglia del passo 2> --pa-grado <pendenza del passo 3> --chiusura <comando del passo 2>`
- Se la scheda va in SAFE il programma si ferma: «Esci da SAFE» nella dashboard e rilanciare con `--primo <numero della prova da rifare>`.
- 12 fughe come a novembre: 8 verso l'alto dal fondo, 4 verso il basso dalla superficie. La dashboard **non si tocca** durante le prove.
- Servono a identificare il polo instabile λ e l'attrito con il palombaro ritarato.
- **Finito quando:** ci sono almeno 8 fughe complete (il palombaro arriva in cima o in fondo).

## 6. Ritardo della telecamera (10 min, facoltativa)

- `pc/latenza.html` a tutto schermo sul Mac, ripreso dall'iPhone nella postazione della campagna; poi `.venv/bin/python pc/latenza.py <video>`.
- **Finito quando:** la mediana del ritardo è nel diario. Se si salta, resta il valore di novembre (156 ms, già misurato a Roma).

## Cosa NON serve misurare a parte

- **Retta di equilibrio (pendenza ρg):** si ricava dalla campagna stessa. Nello scenario «quote» la pressione media a regime a ogni quota è la pressione di equilibrio.
- **Rumore del sensore e della quota:** si ricavano dai tratti fermi dei registri della campagna (palombaro sul fondo durante la CALIBRAZIONE).

## Dopo (Claude, al computer)

- Rifare `analisi/identificazione.m` (fughe), l'identificazione del servo, `analisi/modello.m`, `analisi/verifica_gemello.m` e i margini con i parametri di Roma.
- Sostituire i valori arancioni nell'articolo e nella Tab. III; controllare che non ne resti nessuno.
