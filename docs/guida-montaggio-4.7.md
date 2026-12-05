# Guida al montaggio del supporto servo–siringa (sottofase 4.7)

Aggiornata il **2 dicembre 2026**. È la guida da seguire, passo per passo, per montare base, servo, siringa e trasmissione. Chi guida Gabriele (una nuova chat) parte dalla sezione **«Dove siamo»**. Poi dà **un passo alla volta**, aspetta il suo «fatto» e solo allora passa al successivo.

> **CORREZIONE del 4 dicembre (decisione di Gabriele): cambia l'ordine.** Prima la prova del servo di riserva al Mac, che lo lascia a comando 86. Poi il **passo 10** (croce sull'alberino in fase), poi una bozza della siringa appoggiata nelle selle, solo per guardare, e la si rismonta. Quando arriva la pinza T04: 5 → 6 → 9, con il braccio **già sul servo**. Al passo 6 la biella sta già all'altezza giusta: non serve più il libro sotto il braccio.

Decisione del 30 novembre: il **servo di riserva** e la **siringa nuova** sono quelli **definitivi**. Il banco vecchio resta montato finché non arriva il passo 11.

---

## Dove siamo (5 dicembre)

| # | Passo | Stato |
|---|---|---|
| 1 | Tavolo pronto e viteria divisa nei contenitori (M3×20 · M3×16 · dadi · rondelle · autofilettanti) | **fatto** |
| 2 | Fori della biella rifiniti con la punta da 3 mm | **fatto** |
| 3 | Perno braccio–biella (M3×20, due dadi serrati sul braccio) | **fatto**, controllato su video |
| 4 | Braccio avvitato sulla squadretta a croce (4 autofilettanti 2,2 × 9,5) | **fatto** |
| 5 | Pinza sul disco dello stantuffo | **fatto** il 5 dicembre con la pinza **T04**: si incastra sul disco e non ha gioco |
| 6 | Perno pinza–biella | **fatto** il 5 dicembre (M3×20, 7 rondelle, dado sotto; con la T04 l'orecchia è uguale alla T03) |
| 7 | Unione delle due basi con la piastra di giunzione | **fatto** il 4 dicembre. La base resta appena piegata a V alla giunta: poggia sulla giunta e le due estremità si alzano un poco. Riavvitare premendo non è bastato; si raddrizza al passo 11 (vedi la nota lì) |
| 8 | Servo di riserva nella base servo | **fatto** il 4 dicembre, con 4 **autofilettanti 2,5 × 10** al posto delle M3×16 (i fori da 2,6 sono usciti molto più stretti). Da controllare: tutte strette fino in fondo, nessuna che gira a vuoto, servo fermo spinto con le dita |
| 9 | Siringa nelle selle, con fermo flangia e ponticelli | **fatto** il 5 dicembre: supporto servo–siringa completo |
| 10 | Croce sull'alberino del servo, messa in fase | **fatto** il 4 dicembre. Con il dentino migliore il braccio era perpendicolare all'asse della siringa a comando **91**, non a 86 (errore del dentino circa 5°, entro i ±7,2° previsti). Gabriele ha stretto la vite centrale con il servo a 91, quindi il **centro meccanico è a comando 91** (comando mandato dalla dashboard, confermato da Gabriele il 5 dicembre: nel registro del 4 dicembre non compare perché il registro si era fermato alle 16:05). Con i limiti di oggi (36–146) la corsa va da circa 18,7 a 2,3 ml, con 4,6 mm di margine dalla parte dei 20 ml e 8 mm dalla parte dello 0, invece di 6,75 e 6,75. Nessun urto: il CAD è verificato fra 20° e 160°. Limiti nuovi (per esempio 41–151, che però supera il 146 del firmware e di SAFE) da decidere al banco, ritrovando i limiti veri. Il servo di riserva è stato provato con `prova_banco` (sensore staccato): l'ESP32 va **riportato al firmware 0.2** prima della prossima sessione |
| 11 | Smontaggio del banco vecchio e base fissata alla tavoletta | **fatto** il 5 dicembre (storia A1 del piano di chiusura) |

**Cosa è successo il 2 dicembre.** Al passo 5 la pinza T03 ballava sul disco e ne usciva. Le misure della siringa prese il 12 novembre erano sbagliate. Gabriele ha rimisurato:

| Misura | Valore vero | Valore usato prima |
|---|---|---|
| A · diametro del disco | 24 mm | 28 |
| B · spessore del disco | 1 mm | 3 |
| C · larghezza della croce dello stelo | 15 mm | — |
| D · distanza flangia–disco a 0 ml | 17 mm | 16 |

La prova a secco della siringa nella **base siringa** (cilindro nelle V, flangia contro la testata, fermo e ponticelli con 1–2 mm di spazio) è **riuscita**: la base va bene. Il solo pezzo da rifare è la pinza.

**Pinza T04.** È già disegnata e controllata:
- nessun urto da 36° a 146°;
- corsa identica a prima;
- si stampa senza supporti.

Il file è in `hardware/cad-base/da-stampare-pinza-T04/`. Gabriele la fa stampare in un negozio vicino casa oppure la stampa lui nel fine settimana (arrivo venerdì 4 o sabato 5 dicembre). Le 4 viti M3×16 e i 2 dadi della pinza vecchia si riusano.

**Ordine da qui:** 7 → 8 subito (non dipendono dalla pinza). Quando arriva la pinza: 5 → 6 → 9. Poi 10 e 11, da preparare insieme.

---

## Come spiegare (richieste esplicite di Gabriele)

- Scrivere **tutto passo passo**, senza rimandare a messaggi precedenti. Per ogni passo dire:
  - che pezzo prendere e **come riconoscerlo**;
  - quali attrezzi servono e come riconoscerli;
  - cosa fare, un'azione per riga;
  - il **perché**.
- **Mai «davanti/dietro/sopra»** per le facce di un pezzo: nominarle con un elemento visibile. Per la pinza: **«lato orecchia»** e **«lato cilindro»**. Dire sempre **da che parte sta la testa della vite**.
- Disegni ASCII e una frase «Finito quando…» per ogni passo. Se qualcosa cambia, scriverlo in cima come **CORREZIONE**.
- Gabriele è principiante: spiegazioni lunghe e chiare, non sintetiche.

---

## Passo 7 · Unire le due basi con la piastra di giunzione

*(Prima chiedere a Gabriele se per caso l'ha già fatto: in quel caso si salta.)*

**Perché:** la base è in due pezzi solo perché intera non stava sul piatto della stampante. La piastra di giunzione li unisce in un pezzo unico e rigido, così servo e siringa restano allineati.

**Pezzi**
- **Base siringa:** il pezzo più alto (7,3 cm), con due selle a V e la testata con l'intaglio a U. Togliere siringa, fermo e ponticelli se sono ancora appoggiati.
- **Base servo:** l'altra base, con la cavità del servo fra due colonnine.
- **Piastra di giunzione:** la piastra spessa 8,5 mm, 4 × 6 cm, con 4 fori.

Sul lato corto della base siringa, quello senza selle, sporgono **due linguette**. Sul lato corto della base servo ci sono **due intagli** della stessa forma.

**Viteria e attrezzi:** 4 viti M3×16, 4 rondelle, 4 dadi M3, nastro adesivo, cacciavite per le M3.

1. **Dadi sotto le basi.** Capovolgere la base siringa. Sulla faccia di sotto, vicino alle linguette, ci sono **due incavi a esagono**: un dado in ciascuno, spinto fino in fondo, coperto con un pezzetto di nastro. Fare lo stesso sotto la base servo (due incavi vicino agli intagli).
2. **Accostare le basi**, dritte sul tavolo, finché le linguette entrano negli intagli e i due lati si toccano. Controllare due cose:
   - le facce di sopra sono allo stesso livello;
   - un righello appoggiato lungo il lato lungo tocca tutte e due le basi.
3. **Piastra a cavallo della giunta:** due fori sopra una base, due sopra l'altra, ciascuno sopra un foro.
4. **Viti:** rondella sotto la testa, M3×16 dall'alto, avvitare finché la testa tocca. Se una vite gira a vuoto, il dado è sceso: spingerlo su da sotto, attraverso il nastro.
5. **Stringere a croce**, tenendo il righello lungo il lato: alto a sinistra, basso a destra, alto a destra, basso a sinistra.
6. **Prova:** sollevando la base da un'estremità non si piega alla giunta e non ha gioco.

**Finito quando:** le due basi sono un pezzo unico e rigido con i lati in linea.

---

## Passo 8 · Servo di riserva nella base servo

**Perché:** la base tiene fermo il corpo del servo. Nel banco vecchio il servo era legato con le fascette e si muoveva: era una delle cause del gioco.

**Pezzi**
- **Base servo**, già unita alla base siringa. Vicino a uno dei bordi lunghi ha una **cavità rettangolare** con due colonnine, una per lato corto. Ogni colonnina ha in cima **due forellini** e, in mezzo, una **fessura verticale larga 5 mm aperta in alto**.
- **Servo di riserva:** la scatolina con due **alette forate** ai lati corti e l'**alberino dentato** in cima, spostato verso un'estremità.

**Viteria e attrezzi:** 4 viti M3×16, 4 rondelle, cacciavite per le M3.

1. **Orientare il servo:** l'**alberino** va sul lato **lontano dalla piastra di giunzione**, cioè lontano dalla siringa.
   ```
      piastra di       cavità del servo (vista dall'alto)
      giunzione  ┌──────────────────────────────────────────┐
   ← siringa     │ [colonnina]  ███ servo ███ ◉  [colonnina] │
                 └──────────────────────────────────────────┘
                                              ↑ alberino: lato lontano dalla siringa
   ```
2. **Calarlo dall'alto, perfettamente diritto** (inclinato non entra). Il **cavo** scende nella **fessura** della colonnina dalla sua parte ed esce di lato. Il servo è giù quando le alette appoggiano sulla cima delle colonnine.
3. Controllare dall'alto che sotto i fori delle alette si vedano i forellini delle colonnine.
4. **Prima vite:** rondella sulla vite, vite nel foro dell'aletta. Avvitare **piano**: la vite si scava il filetto nella plastica. Se si blocca: mezzo giro avanti, un quarto indietro. **Fermarsi appena la rondella tocca l'aletta**: stringendo oltre il filetto si spana.
5. **Le altre tre viti in diagonale:** la seconda nell'aletta opposta, poi le altre due.
6. **Prova:** il servo non si muove spingendolo con le dita e il cavo non è schiacciato.

Le viti del servo si filettano nella plastica **una volta sola**: non smontarle e rimontarle senza motivo.

**Finito quando:** il servo è fermo nella sede con le 4 viti appoggiate.

---

## Passo 5 (con la pinza T04) · Pinza sul disco dello stantuffo

**Perché:** la pinza abbraccia il disco dello stantuffo, così la biella può spingerlo e tirarlo senza gioco.

**Come riconoscere la pinza T04** (diversa dalla T03, da mettere da parte):
- blocco alto 39 mm, largo 3 cm, con la **cima arrotondata** e il **fondo piatto**;
- in cima sporge l'**orecchia**, un'aletta orizzontale con un foro verticale, sostenuta sotto da uno scivolo inclinato;
- **lato cilindro:** la faccia opposta all'orecchia. Ha un taglio a **T rovesciata** aperto in basso: in basso è largo 22 mm, in alto si stringe in un'asola larga 5 mm;
- **fessura per il disco:** larga solo 2 mm, aperta in basso, fra le due facce;
- **lato orecchia:** **4 forellini** orizzontali. **Due in alto**, ai lati dell'orecchia, sono per le viti di registro; **due in basso**, ai lati dello scivolo, sono per i pioli.

```
   PINZA T04 VISTA DAL LATO CILINDRO        PINZA T04 VISTA DI LATO
                                            (cilindro a sinistra)
          ╭────────╮                        lato              lato
         ╱   ┌─┐    ╲  ← asola per          cilindro          orecchia
        │    │ │     │   l'aletta verticale  │ ┌┐ ┌──────┬─────────╮
        │ ┌──┘ └──┐  │                       │ ││ │      │ orecchia│
        │ │       │  │ ← parte larga per     │ ││ │      ├────╲────╯
        │ │       │  │   l'aletta orizzon-   │ ││ │      │     ╲ scivolo
        │ │       │  │   tale                │ ││ │      │      ╲
        └─┘       └──┘   aperto in basso     └─┘└─┴──────┴───────
                                               fessura del disco (2 mm)
```

**Viteria e attrezzi:**
- 4 viti M3×16: 2 pioli e 2 viti di registro;
- 2 dadi M3, che fanno da controdadi sulle viti di registro;
- cacciavite per le M3 e pinza a becchi.

1. **Stantuffo a metà** (circa 10 ml). **Girarlo** nel cilindro finché le alette della croce dello stelo sono **una verticale e una orizzontale** (come un segno +).
2. **Calare la pinza dall'alto sul disco**, con il lato cilindro verso il cilindro e l'orecchia in alto, rivolta lontano dal cilindro. Il disco entra nella fessura e la croce nel taglio a T rovesciata. Scendere finché il bordo del disco tocca la cima della fessura.
3. **Pioli:** le due M3×16 nei **due forellini in basso**, infilate **dal lato orecchia** con la **testa sul lato orecchia**, orizzontali. Avvitare finché la testa tocca: il filetto si scava nella plastica. Il gambo passa sotto il disco. **Controllo:** sollevando la pinza, non si sfila dal disco.
4. **Viti di registro:**
   - avvitare a mano un dado su ciascuna, fino a sotto la testa;
   - infilarle nei **due forellini in alto**, dal lato orecchia, con la testa sul lato orecchia;
   - avvitare piano finché la punta tocca il disco, poi **un quarto di giro e basta**.
5. **Controdadi:** tenendo ferma la vite con il cacciavite, portare il dado giù con la pinza a becchi fino alla faccia lato orecchia e stringerlo.
6. **Prova:** tenendo fermo il cilindro, la pinza si muove insieme al disco, senza «tic» e senza dondolare. Se c'è «tic»: allentare il controdado, dare 1/8 di giro alla vite di registro e ristringere.

**Attenzione:** oltre il quarto di giro la parete si piega. Se compare una crepa o una vite gira a vuoto, fermarsi.

**Finito quando:** la pinza non si sfila, si muove col disco senza gioco e i controdadi sono stretti.

---

## Passo 6 · Perno fra pinza e biella

**Perché:** collega l'altra estremità della biella alla pinza. Siringa, pinza, biella, braccio e croce diventano un gruppo unico snodato. La vite è bloccata sulla pinza e la biella le gira attorno.

**Viteria e attrezzi:** 1 vite M3×20, 7 rondelle (1 sotto la testa e 6 di spessore, circa 3 mm), 1 dado M3, cacciavite, pinza a becchi.

L'orecchia ha un foro verticale. Visto **da sotto**, si allarga in un incavo tondo che finisce a cono: lì va il dado.

```
            ┌─┴─┐          testa della vite
          ══════════       1 rondella
   ════════════════════    biella: GIRA libera
          ══════════ ┐
          ...6 rondelle    circa 3 mm
          ══════════ ┘
     ┌──────────────────┐
     │     orecchia     │  la vite si filetta da sola nella plastica
     └────╲   [■]   ╱───┘  dado nell'incavo, stretto contro il cono
```

1. **Stessa altezza.** La pinza sta in piedi sul suo fondo piatto (il cilindro va sostenuto con la mano o con uno spessore). Il gruppo braccio + croce va su un libro o una scatolina, così che il **braccio stia all'altezza dell'orecchia**. Portare il foro libero della biella sopra il foro dell'orecchia: la biella deve risultare **orizzontale**.
2. Una rondella sulla vite, fino a sotto la testa.
3. Vite **dall'alto** nel foro libero della biella; sotto la biella, le **6 rondelle** sul gambo.
4. **Avvitare dritto** nell'orecchia (la vite si scava il filetto) finché le rondelle appoggiano e la biella **comincia a frenare**.
5. Svitare di **un sesto di giro**.
6. **Dado da sotto:**
   - con la pinza a becchi portare il dado nell'incavo e avvitarlo sulla punta della vite, finché tocca il cono;
   - poi stringerlo **tenendo ferma la testa** della vite da sopra.
7. **Prova:** la biella gira con un dito e non scivola su e giù. Se frena o fa «tic»:
   - allentare il dado;
   - correggere la vite di un sesto di giro: svitare se frena, avvitare se fa «tic»;
   - ristringere il dado tenendo ferma la testa.

**Finito quando:** muovendo lo stantuffo a mano, la biella trascina il braccio con la croce, che ruota attorno al suo centro.

---

## Passo 9 · Siringa nelle selle

*(Da dettagliare quando ci si arriva, con la base davanti. Traccia, dal README del CAD:)*

1. Infilare i dadi nelle **cave laterali** di testata e selle.
2. Appoggiare la siringa nelle V, con la flangia contro la testata e la pinza verso il servo. Il gruppo braccio + croce resta libero accanto al servo, **non ancora sull'alberino**.
3. Montare il fermo flangia e i due ponticelli con le M3×16 e le rondelle.
4. **Stringere i ponticelli solo finché il cilindro non si muove**: stringendo di più lo stantuffo si indurisce.

## Passo 10 · Croce sull'alberino, messa in fase a 86° (da preparare insieme)

Serve l'ESP32 acceso con il servo collegato:

**Perché proprio 86° (chiarito il 4 dicembre).** Il numero è nato sul banco vecchio, con il servo coricato. Nel nuovo supporto però non è una misura: è il **riferimento del progetto**. In `modello.cjs` (`cinematica: centro 86, minimo 36, massimo 146, corsa_centrata`) braccio perpendicolare all'asse della siringa a comando 86, posizione della flangia, arretramento del servo e lunghezza della biella sono calcolati insieme. Così la corsa fra 36 e 146 resta centrata nel cilindro, con 6,75 mm di margine per parte (circa 18,1 / 10,3 / 1,9 ml). Con un altro numero la corsa uscirebbe spostata rispetto a quella calcolata. Il servo di riserva può dare un angolo fisico un po' diverso a parità di comando, ma la messa in fase lo assorbe: conta il **comando**, non l'angolo. La calibrazione invece riparte davvero da zero dopo il montaggio: limiti veri, tabella comando → kPa e gioco.

1. Portare il servo a **86°** in modalità manuale (comando `S,860` sulla seriale).
2. Infilare la croce sull'alberino, con il braccio orientato come vuole la corsa centrale.
3. Fissarla con la sua vite centrale, passando nel foro grande del braccio.

Prima di farlo, rileggere `hardware/cad-base/README.md` (perni, fase della squadretta) e il piano 4.7: c'è la tabella con i limiti veri del servo.

## Passo 11 · Smontaggio del banco vecchio e tavoletta (da preparare insieme)

1. **Foto** del banco vecchio prima di toccarlo.
2. Aprire il circuito dell'aria.
3. Smontare servo coricato, prolunga incollata e asticella.
4. Fissare la base alla tavoletta con **8 viti da legno** (prefori con un chiodo).
   - **Nota del 4 dicembre:** la base è appena piegata a V alla giunta. Causa probabile: il «piede d'elefante» dei primi strati sui due lati corti che si toccano. Lì le basi si toccano solo in basso e la piastra, stringendo dall'alto, le fa ruotare. Avvitare per prime le viti più vicine alla giunta, poi le altre alternando le due estremità, un giro per volta, così la base scende in modo uniforme. Se la giunta scricchiola o la piastra si stacca, fermarsi e limare il bordino in basso sui due lati corti.

Poi riprende la 4.7 al banco: corsa a circuito aperto, tenuta, tabella comando → kPa, gioco a passi di 2°.
