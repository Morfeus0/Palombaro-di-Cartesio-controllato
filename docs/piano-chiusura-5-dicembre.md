# Piano di chiusura del progetto: sabato 5 dicembre 2026 (metodo agile)

Scritto alle 12:53 di sabato 5 dicembre su richiesta di Gabriele: «chiudere in giornata il progetto», **esclusi relazione e presentazione**. Fonti: `Piano operativo/piano-operativo-palombaro.md` (sottofasi da 4.4 a 6.7, «Fatto quando» e ordine dei tagli), `docs/guida-montaggio-4.7.md`, firmware 0.2 in `firmware/src/palombaro/`.

**Le stime sono in ore di lavoro effettivo**, senza le pause. Per ogni storia c'è una stima *probabile*, e tra parentesi l'intervallo da ottimista a pessimista. Le stime al banco tengono conto della regola «dopo due prove fallite, diagnosi con una misura».

**Punto di partenza (5 dicembre, mattina):**
- la pinza T04 è arrivata, si incastra sul disco e non ha gioco: il supporto servo–siringa è montato;
- croce in fase con il centro meccanico a comando **91**, mandato dalla dashboard;
- **non ancora fatti:** il passo 11 (banco vecchio smontato e base sulla tavoletta) e le misure della 4.7;
- sensore BMP280 scollegato dalla breadboard;
- sull'ESP32 c'è ancora `prova_banco`, non il firmware 0.2.

---

## 1. Obiettivo del prodotto

> Il palombaro tiene la quota con On-Off, PID su un anello e PID in cascata. Ogni criterio del foglio A4 ha il suo valore misurato e il suo verdetto, i dati della campagna finale sono indicizzati, e video e codice sono pronti nel pacchetto.

## 2. Definizione di «fatto» (vale per ogni storia)

1. Il «Fatto quando» della sottofase nel piano operativo è verificato **con una misura**: un CSV del ponte in `dati/2026-12-05/` e il verdetto di uno script, non a occhio.
2. Il codice nuovo ha i suoi test (`pio test -e protocollo`, `node --test tests/`, test Python) ed è compilato.
3. Il diario di laboratorio ha la sua riga, e la `MEMORIA.md` è aggiornata se cambia lo stato.
4. Commit in stile `tipo: descrizione` e push.

## 3. Ruoli

| Ruolo | Chi | Cosa fa |
|---|---|---|
| Product owner | **Gabriele** | decide priorità, tagli e milestone (M4, M5, M6); accetta le storie a ogni revisione |
| Banco | **Gabriele**, guidato da Claude | montaggio, prove, disturbi a mano, riprese |
| Sviluppo | **Claude** | firmware, script, analisi, verdetti, video, documenti; lavora fra un passo e l'altro del banco quando la storia non ha bisogno del banco |

---

## 4. Backlog del prodotto (in ordine di priorità)

Legenda «chi»: **B** = al banco (Gabriele, con Claude che guida e legge il registro) · **C** = solo Claude al computer.

### Epica A · Chiudere il montaggio (4.7)

| ID | Storia | Chi | Stima (h) | Dipende da | Accettata quando |
|---|---|---|---|---|---|
| A1 | Smontare il banco vecchio (foto prima, circuito pneumatico aperto prima di sganciare la siringa) e fissare la base alla tavoletta con le 8 viti da legno, raddrizzando la V alla giunta | B | 1,0 (0,75–1,5) | — | base piatta sulla tavoletta, nessuna vite che gira a vuoto |
| A2 | Ricollegare sensore BMP280, tubo e alimentazione; ricaricare il **firmware 0.2**; ricalibrare p0 | B | 0,5 (0,3–1) | A1 | registro con il sensore presente, HOLD raggiungibile |
| A3 | Corsa a circuito aperto e **limiti veri** con il centro a 91: volumi letti a 36, 91, 146 (o ai limiti nuovi) | B | 0,4 (0,3–0,75) | A2 | volumi annotati, nessun urto, limiti decisi da Gabriele |
| A4 | Tenuta dopo aver staccato e riattaccato il tubo (almeno 70 % dopo 10 minuti) | B | 0,3 (0,25–1) | A2 | percentuale misurata |
| A5 | Tabella comando → kPa e ripetibilità su 5 andate e ritorni; **gioco** a passi di 2° | B | 0,6 (0,5–1) | A3 | ±25 Pa; gioco in gradi, confrontato con 22° (10 nov) e 10° (23 ott) |

| A6 | **Tarare P1 da zero** (aggiunta il 5 dic): P1 era stato svuotato per conservarlo, quindi la taratura si rifà comunque. Obiettivo **relativo alla stanza**, valido a qualsiasi quota: soglia circa 0,75 kPa sotto la stanza (`hardware/taratura-palombaro.md`, «Taratura a qualsiasi quota»). Si rifà a ogni cambio di quota (Roma ↔ Platania: 7 kPa) | B | 1,0 (0,75–2) | A3 | `pc/chiusura.py` con la stanza e la p0 della CALIBRAZIONE dice «Chiudi il circuito a …» |

**Totale epica A: 3,8 h (2,85–7,25).**

### Epica B · Controllo base sul supporto nuovo (4.4, 4.5 → M4)

| ID | Storia | Chi | Stima (h) | Dipende da | Accettata quando |
|---|---|---|---|---|---|
| B1 | 4.4: gradini di pressione, **prima il PI di progetto 0,02/0,4**, poi il tarato 0,02/0,1 | B | 0,6 (0,4–1) | A5 | `analisi_f4.py --prova 4.4`: assestamento < 0,5 s |
| B2 | 4.5: PID sulla quota, 60 s entro ±1 cm, più un clip video | B | 0,6 (0,4–1) | B1 | `analisi_f4.py --prova 4.5` superato → **Gabriele dichiara M4** |

**Totale epica B: 1,2 h (0,8–2).**

### Epica C · Firmware 0.3 (al computer, durante le epiche A e B)

Il firmware 0.2 ha già:
- la **cascata**: anello esterno PID con integrale, anti-windup, derivata filtrata sulla misura e feedforward p0 + ρ·g·h; anello interno PI a 100 Hz;
- l'On-Off.

Mancano:
- il PID **su un anello** da confrontare con la cascata;
- lo stato TRACKING;
- le misure real-time;
- il filtro α-β, se Gabriele lo vuole.

| ID | Storia | Chi | Stima (h) | Dipende da | Accettata quando |
|---|---|---|---|---|---|
| C1 | **PID su un anello** (quota → angolo del servo, senza anello di pressione), con il feedforward dalla tabella comando → kPa di A5: serve al confronto della 5.2 | C | 1,0 (0,75–1,5) | valori di A5 (si scrive prima con quelli del 10 nov) | test sul Mac superati; comando nuovo descritto in `docs/protocollo.md` |
| C2 | Stato **TRACKING** e comando `P` (profili a gradini e a onda), come già verificato nel modello del supervisore | C | 1,0 (0,75–1,5) | — | test del supervisore e del protocollo superati |
| C3 | Misure real-time nel firmware: periodo vero del ciclo (irregolarità) e tempo di calcolo (carico), nella telemetria | C | 0,5 (0,3–0,75) | — | colonne nuove nel CSV del ponte |
| C4 | Filtro **α-β** sull'ESP32 (solo se Gabriele lo decide: è una questione aperta) e limiti di corsa nuovi (se decisi in A3) | C | 0,5 (0,3–0,75) | decisione di Gabriele, A3 | test superati |
| C6 | **Firmware 0.3.1** (5 dic): limiti di pressione rispetto alla stanza misurata (`PRESSIONE` = stanza + 5 kPa, lettura oltre 6 kPa sotto la stanza = `SENSORE`, sensore accettato da 70 kPa, `K,S`), e `pc/chiusura.py` per il comando di chiusura del circuito | C | 0,75 | — | **fatto**: 47 test del firmware, 161 + 7 Python, compilato (`docs/protocollo.md` § 12) |
| C5 | Caricare la 0.3 e fare la prova di non regressione: la 4.5 ripetuta dà lo stesso verdetto della 0.2 | B | 0,3 (0,2–0,5) | C1–C4, B2 | stesso verdetto della B2 |

**Totale epica C: 3,3 h (2,3–5), di cui solo 0,3 al banco.**

### Epica D · Controllo avanzato al banco (5.1 → 5.8 → M5)

| ID | Storia | Chi | Stima (h) | Dipende da | Accettata quando |
|---|---|---|---|---|---|
| D1 | 5.1: PID su un anello a 3 quote | B | 0,6 (0,4–1) | C5 | errore a regime nullo con la perdita d'aria |
| D2 | 5.2: cascata contro PID su un anello, con il disturbo «schiaccia la bottiglia» | B | 0,75 (0,5–1,25) | D1 | la cascata recupera meglio, con i numeri |
| D3 | 5.3: α-β al banco, rumore della velocità confrontato con la differenza fra fotogrammi | B | 0,3 (0,2–0,5) | C4 | rumore diviso almeno per 5 |
| D4 | 5.4 + 5.5: gradini e onda in TRACKING, **guidati solo dal pannello** della dashboard | B | 0,6 (0,4–1) | C2 | errore di inseguimento misurato; prova fatta senza toccare il codice |
| D5 | 5.6: latenza dalla telecamera all'attuatore, irregolarità e carico misurati; effetto sul margine di fase | B + C | 0,75 (0,5–1,25) | C3 | tre numeri e il margine di fase ricalcolato |
| D6 | 5.7: rileggere insieme le sette proprietà del supervisore (con TRACKING) | B + C | 0,25 | C2 | Gabriele la dichiara chiusa |
| D7 | 5.8: taratura finale sui criteri del foglio A4 e video di M5 | B | 1,0 (0,75–1,5) | D1–D4 | **Gabriele dichiara M5**: RMS < 5 mm e inseguimento |

**Totale epica D: 4,25 h (3–6,75).**

### Epica E · Validazione e pacchetto (F6, senza relazione e presentazione)

| ID | Storia | Chi | Stima (h) | Dipende da | Accettata quando |
|---|---|---|---|---|---|
| E1 | Script della campagna: sequenza fissa di comandi dal Mac, stesse condizioni iniziali, un CSV per prova, indice automatico | C | 1,0 (0,75–1,5) | C5 | **fatto (5 dic):** `pc/campagna.py`, 45 prove in circa 81 minuti più le pause, indice con le metriche dopo ogni prova; prova a vuoto e lettura del registro vero superate. **I guadagni vanno aggiornati dopo le prove D** |
| E2 | 6.1 campagna: (On-Off, PID, cascata) × (quota fissa, gradino, onda) × (colpetto, schiaccia la bottiglia) × **3 ripetizioni**, con le riprese per il video | B | 3,0 (2,5–4) | D7, E1 | `dati/finale/` con l'indice, tutte le prove valide |
| E3 | 6.2: metriche (RMS, sovraelongazione, assestamento, recupero), figure con lo stesso stile, tabella confrontata con il foglio A4. Gli script si scrivono durante S3–S5 sui dati di prova; dopo la campagna resta solo da eseguirli e controllarli | C | 2,0 (1,5–3) | E2 | ogni criterio ha valore e verdetto |
| E4 | 6.3: video di 2–3 minuti (instabilità, On-Off, PID, cascata, disturbi, emergenza), che si capisca senza audio | C | 1,5 (1–2,5) | E2 | `media/video-finale.mp4` |
| E5 | 6.7: pacchetto (README per avviare tutto, codice, dati, video) e checklist di consegna | C | 0,75 (0,5–1) | E3, E4 | checklist spuntata, tranne la relazione |
| E6 | 6.6: prova generale della demo (smontare e rimontare cronometrando, piano B) | B | 1,0 (0,75–1,5) | E2 | operativo in < 15 min · **da decidere: conta come «presentazione»?** |
| E7 | 6.5: landing con i parametri e il video veri (facoltativa nel piano) | C | 1,5 (1–2) | E3, E4 | pagina ripubblicata |

**Totale epica E: 10,75 h (8–15,5), di cui 4 al banco (E2, E6).**

---

## 5. Totali e confronto con la giornata

| | Probabile | Intervallo |
|---|---|---|
| **Al banco** (Gabriele presente): A, B, C5, D, E2, E6 | **12,55 h** | 9,35–20 |
| **Solo Claude**: C1–C4, E1, E3, E4, E5, E7 | **9,75 h** | 6,85–14,5 |
| **Lavoro totale** | **22,3 h** | 16,2–34,5 |
| **Percorso critico** (contando il lavoro in parallelo) | **≈ 14,3 h** | 10,6–22,5 |

Il percorso critico è la catena che il lavoro in parallelo non accorcia:
- **al banco:** A → B → C5 → D → E2, cioè 11,55 h;
- **dopo la campagna:** esecuzione delle metriche, montaggio del video e pacchetto, circa 2,75 h.

Firmware 0.3 (C1–C4), script della campagna (E1) e script delle metriche li scrivo fra un passo e l'altro del banco, quindi non allungano la giornata.

**Partendo alle 13:00**, con circa 1,5 h di pause (pranzo tardi e cena), e con le stime probabili:
- il lavoro **al banco** finisce verso le **02:00**;
- la coda **al computer** verso le **05:00** di domenica;
- con le stime ottimiste, tutto finisce verso l'01:00; con le pessime, ben oltre.

**Chiudere tutto oggi non è realistico.** Chiudere oggi **tutto il lavoro al banco** (fino a M5 e alla campagna) è possibile ma lungo. La coda al computer (E3–E5) non ha bisogno di Gabriele.

Cosa e quando tagliare lo decide Gabriele. L'ordine dei tagli già scritto nel piano operativo è:
1. E7 (landing);
2. D4 con soli gradini, senza onda;
3. 5.7 (D6) con il solo SFC.

Non si tagliano mai M4, 6.1 e 6.2. Dentro la campagna (E2), il taglio che fa risparmiare di più senza toccare i criteri del foglio A4 è:
- togliere la combinazione **On-Off con onda** (l'On-Off non insegue un riferimento che si muove);
- **ridurre a 2 ripetizioni** le prove con il colpetto.

Così la campagna scende da circa 3 h a circa 2 h. **Anche questo lo decide Gabriele.**

---

## 6. Sprint (blocchi di circa 2 ore, ognuno chiuso da una revisione di 5 minuti)

Orari con le stime probabili, partendo alle 13:00.

| Sprint | Orario | Obiettivo dello sprint | Banco (Gabriele) | Fra un passo e l'altro (Claude) | Revisione: cosa si decide |
|---|---|---|---|---|---|
| **S1** | 13:00–15:00 | Supporto definitivo sul banco, misurato | A1, A2, A3 | C1, C2 | limiti di corsa (36–146 o nuovi) |
| **S2** | 15:00–17:00 | **M4** sul supporto nuovo | A4, A5, B1, B2 | C3, C4 | 4.7 chiusa? **M4 dichiarata?** |
| — | 17:00–17:45 | pausa | | E1 | |
| **S3** | 17:45–19:45 | Firmware 0.3 al banco, 5.1, 5.2 e 5.3 | C5, D1, D2, D3 | analisi di D1–D3, script delle metriche | la cascata batte il PID su un anello? |
| **S4** | 19:45–22:20 | **M5** | D4, D5, D6, D7 | verdetti, margine di fase | **M5 dichiarata?** 5.7 chiusa? |
| — | 22:20–23:05 | cena | | scaletta del video | |
| **S5** | 23:05–02:05 | Campagna finale | E2, con le riprese | indice e validità prova per prova | campagna completa o ridotta |
| **S6** | 02:05 → | Pacchetto | E6, se Gabriele la vuole | E3, E4, E5, (E7) | **M6 pronta** (senza relazione) |

**Avanzamento:**
- **S1 in corso** (5 dic): **A1 fatto**, con il passo 6 (perno pinza–biella) che era rimasto indietro; ora A2.
- **C1, C2 e C3 fatti al computer:** firmware 0.3 caricato sull'ESP32 il 5 dic (`docs/protocollo.md` § 11).
- **E1 fatto e script di E3 pronto** (5 dic, al computer): `pc/campagna.py` e `pc/metriche.py` (RMS a regime per quota, gradini anche in TRACKING, recupero dai disturbi, errore in TRACKING, oscillazione). Provati sui CSV del 10 novembre: a 10 cm RMS 3,4 mm come nel diario; i gradini col montaggio vecchio non rispettano il criterio (16 s, 23 %). A E3 resta eseguirli sulla campagna e fare le figure.
- **Banco a Platania** (circa 750 m, stanza 93,7 kPa): **C6 fatto** (firmware 0.3.1, limiti relativi alla stanza, da caricare all'inizio di A2) e storia **A6** (taratura di P1 da zero, relativa alla stanza).
- C4 aspetta la decisione su α-β e sui limiti di corsa.

**Giornaliero** (2 minuti, all'inizio di ogni sprint): cosa è fatto, cosa si fa ora, cosa blocca. Prima di dire qualunque cosa leggo il registro della seriale.

**Andamento** (ore di lavoro restanti, da aggiornare a ogni revisione):

| Dopo | Previste | Vere |
|---|---|---|
| inizio | 22,3 | 22,3 |
| S1 | 18,4 | |
| S2 e pausa | 14,3 | |
| S3 | 12,35 | |
| S4 | 9,75 | |
| S5 | 6,75 | |
| S6 | 0 | |

---

## 7. Decisioni che servono **prima di S1** (product owner)

1. **Obiettivo di oggi:** tutto il banco oggi e la coda al computer dopo, oppure un taglio (quale) per finire prima?
2. **α-β (5.3):** sull'ESP32 a ogni fotogramma, dentro la 0.3, come proposto? Oppure resta l'analisi sui dati registrati?
3. **4.2:** `PRESSIONE` e `PARTENZA_BASSA` sono state provate solo sul Mac. Bastano, o le proviamo al banco in S2 (circa 10 min)?
4. **E6, prova generale della demo:** fa parte della «presentazione» esclusa, o resta?

## 8. Rischi della giornata

| Rischio | Effetto | Cosa si fa |
|---|---|---|
| P1 fuori equilibrio (deriva di circa 0,2 kPa al giorno) | prove sporche | p0 ricalibrato in A2 e a ogni sprint |
| Tenuta peggiorata dopo lo smontaggio (A4) | il PI insegue la perdita | si sistema subito: tutto il resto dipende da qui |
| Viti della base nella plastica (piede d'elefante, base a V) | base che si muove | ordine delle viti della guida, passo 11 |
| Stanchezza dopo 10 ore al banco | errori e prove ripetute | in S5 lo script fa la sequenza fissa: Gabriele fa solo i disturbi |
| Il firmware 0.3 rompe qualcosa che andava | regressione | C5 rifà la 4.5 con la 0.3 prima di andare avanti; la 0.2 si ricarica in 1 minuto |
