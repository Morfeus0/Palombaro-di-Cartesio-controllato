# MEMORIA del progetto: Palombaro di Cartesio controllato

> **Ultimo aggiornamento: mercoledì 9 dicembre 2026** (articolo: sezioni 2, 3, 4.A–4.B e 6 scritte, 7 divisa; supervisore allineato al firmware 0.3.4).
>
> **Per Claude, a ogni nuova chat:** leggi **solo questo file** per ripartire. Non rileggere diario, piano, relazione o guide per intero: aprili **solo** se il compito lo richiede, e solo la sezione indicata nella «Mappa» (§ 8). Alla fine di ogni lavoro **aggiorna questo file** seguendo le regole del § 9.

---

## 1. Il progetto in breve

- **Cosa:** un diavoletto di Cartesio (P1) in una bottiglia PET da 1,5 L, tenuto a una quota scelta da un controllore in retroazione. Confronto sperimentale On-Off, PID, PID in cascata. Corso di Automatica, prof. Alessandro Giuseppi.
- **Catena:** iPhone 15 Pro (Continuity Camera) → Mac, Python/OpenCV (quota, filtro, dashboard, registrazione) → seriale USB → ESP32 (anelli, macchina a stati, BMP280, servo MG996R) → siringa da 20 ml → pressione nella bottiglia → palombaro.
- **Frequenze:** anello interno (pressione) 100 Hz · anello esterno (quota) 30 Hz.
- **Criteri di successo:** RMS di quota < 5 mm su 3 setpoint; gradino di 5 cm con assestamento < 10 s e sovraelongazione < 20 %; disturbo recuperato in < 10 s; fail-safe verso SAFE.
- **Scadenze:** consegna interna **dom 13 dicembre 2026** (M6) · consegna al prof entro fine dicembre (14–31 dic solo correzioni, niente funzioni nuove). 8 dicembre festivo.
- **Repository:** GitHub `Morfeus0/Palombaro-di-Cartesio-controllato` (privato), ramo `main`.

## 2. Come lavorare con Gabriele (regole fisse)

1. **Sempre in italiano**, anche dopo lunghe sequenze di strumenti; tutti i passaggi spiegati.
2. **Il codice lo scrive Claude.** Gabriele decide a parole, non scrive codice.
3. **Calendario e tagli li decide Gabriele.** Mai tagliare o spostare sottofasi di testa propria: si segue il piano.
4. **Funziona prima della perfezione:** chiedere solo le sistemazioni necessarie; il resto solo se una misura lo richiede.
5. **Dopo due prove fallite al banco: diagnosi con una misura**, non un terzo tentativo. Controllare il registro della seriale a ogni messaggio.
6. **Non proporre mai di chiudere la giornata:** si va avanti finché lo dice lui.
7. **Più passi insieme** (Gabriele, 5 dic: risparmiare token): in un messaggio tutti i passi che si possono fare di fila, compatti, fermandosi solo dove serve una sua misura o una decisione. **Istruzioni meccaniche concrete:** per ogni passo il pezzo (e come riconoscerlo), gli attrezzi, le azioni riga per riga, il perché, «finito quando…»; disegni ASCII; mai «davanti/dietro/sopra» per le facce di un pezzo, ma riferimenti visibili (es. «lato orecchia», «lato cilindro») e da che parte sta la testa della vite. Se qualcosa cambia: **CORREZIONE** in cima.
8. **Commit e push una volta sola, a fine giornata** (Gabriele, 7 dic), non dopo ogni modifica; il push sempre insieme al commit, senza chiedere. Commit in stile `tipo: descrizione` in italiano.
9. **Aggiornare solo i `.md`**, mai rigenerare i PDF se non richiesto.
10. **MATLAB:** `matlab -batch` con uscita su file, **mai** in una pipe (`| tail` si blocca).
11. **Bollettino serale:** quando Gabriele manda il diario della sera si aggiorna **solo** `landing/progresso-dati.js` (pagina Avanzamento); la procedura è nel commento in cima a quel file.
12. **Articolo LaTeX (8 dic): lo compila Gabriele** in VS Code (cartella `articolo/`, file principale `main.tex`); Claude modifica solo i `.tex` e **non compila mai, nemmeno in copie di prova** (risparmio di token): se c'è un errore lo dice Gabriele.

## 3. Stato attuale

**Milestone:** M0 ✔ · M1 ✔ (24 ott) · M2 ✔ (5 nov) · M3 ✔ (5 nov) · **M4 ✔ (5 dic sera, dichiarata da Gabriele)**: col supporto stampato, a Platania e a 30 fps, PID 86,9 s e PD 85,6 s entro ±1 cm (RMS 2,8 e 2,2 mm) · **M5 ✔ (7 dic, dichiarata da Gabriele)**: RMS 2,0 / 2,1 mm, onda 4,8 / 5,0 mm, gradino ✅ col prefiltro · M6 da fare.

**Fasi:** F0–F3 chiuse. F4: fatte 4.1–4.6 al banco col montaggio vecchio; **4.4 e 4.5 rifatte e superate col supporto stampato** (5 dic sera); **4.7 fatta** (montaggio, A3–A6) (montaggio del supporto stampato). F5 anticipata solo al computer (5.3, 5.7, parti di 5.4–5.5), niente al banco.

**Banco:** **dal 5 dic a Platania (Calabria), circa 750 m**: stanza a **93,66 kPa** contro 100,6–101,6 di Roma. **P1 ritarato** (A6, 5 dic sera): soglia di distacco **93,06 kPa** (−0,60 dalla stanza; misurata a mano tre volte, comandi 76/82/84), `pc/chiusura.py` → **chiudere a 86**, fascia di lavoro 50–132. Taratura con l'obiettivo relativo alla stanza (soglia circa 0,75 kPa sotto; `hardware/taratura-palombaro.md`), da rifare a ogni cambio di quota (fra pochi giorni Roma). **Il progetto deve funzionare a qualsiasi quota** (Gabriele, 5 dic). Supporto stampato sulla tavoletta · **firmware 0.3.1 caricato** (5 dic sera, riga `# stanza = 93661 Pa`) · **cavo USB-C sostituito** (il vecchio dava corrente ma non dati: tre distacchi il 5 dic) · **il sensore BMP280 si stacca (errori I2C → SAFE) quando si muove il filo rosso (3V3)** del suo cavo: 4 volte il 5 dic sera; Gabriele non ha tempo di risaldarlo, ci fa attenzione (con «Esci da SAFE» si riparte); da risaldare se interrompe le prove · dashboard: «letture/s» di nuovo visibile (dalla riga `A`) · **PI della pressione 0,03 / 0,2** (4.4 superata il 5 dic sera) da rimandare a ogni avvio con `K,P,0.03,0.2` · **p0 da ricalibrare a ogni sessione** · dashboard: centro a 91 e pulsante «Esci da SAFE» accanto al cursore.

**Montaggio 4.7** (guida: `docs/guida-montaggio-4.7.md`, «Dove siamo»):
- **montaggio finito** (passi 1–11, 5 dic): pinza **T04** senza gioco;
- **croce rimessa in fase a 91** la sera del 5 dic (rimontata con il servo fermo a 91; era stata rimessa a mano a servo spento e il centro si era perso);
- **A3 fatto** (5 dic sera, misura fermo flangia → inizio pinza): 72 mm a 36 · 46 a 91 · 21 a 146; il servo ruota circa l'**85 %** del comando, quindi **limiti allargati a 26–156** (firmware caricato, provati a passi di 2°, nessun urto): **76 mm a 26, 18 a 156 → corsa 58 mm ≈ 16,6 ml**. SAFE resta a 146;
- **A4 e A5 fatte** (5 dic sera, `pc/scala_pressione.py`, `dati/2026-12-05/2026-12-05_scala_01.txt`): circuito chiuso a 26, **30,2 Pa/grado** (retta; 34–40 al centro, 7–20 agli estremi), escursione 26→156 **3,62 kPa**, **gioco ≈ 80 Pa ≈ 2,3°** (era 22° col montaggio vecchio), **tenuta 98,9 % dopo 10 minuti**. Ripetibilità andata/andata bis 27–92 Pa, dominata da una deriva termica dopo aver avvitato il tappo (non ancora i ±25 Pa del piano).

**Firmware 0.3** (5 dic, `docs/protocollo.md` § 11): TRACKING con `P`, PID su un anello `K,U`/`K,G`, tempo di calcolo nella riga `A`. Caricata sull'ESP32 il 5 dic: primo dato della 5.6, calcolo medio circa 1,25 ms e massimo 1,85 ms (circa il 12 % del ciclo da 10 ms). La **0.3.1** aggiunge stanza misurata, `PRESSIONE` = stanza + 5 kPa, `K,S` (47 test del firmware, 194 Python). La **0.3.2** (7 dic) aggiunge il prefiltro del riferimento in HOLD, `K,F,<τ s>` (0 = spento, come la 0.3.1), contro la sovraelongazione del gradino; `pc/campagna.py --prefiltro τ` (`docs/protocollo.md` § 13). La **0.3.3** (7 dic, **caricata alle 16:09**) aggiunge `D,<decimi>,<ms>`: disturbo sul servo sempre uguale, solo in HOLD, per la 5.2 (§ 14; 54 test del firmware, 234 Python).

**Strumenti nuovi (5 dic):** `pc/chiusura.py` (comando di chiusura del circuito, o di quanto ritarare P1) · `pc/campagna.py` (E1 fatta: 45 prove, indice e metriche) · `pc/metriche.py` (E3: RMS a regime, gradini, disturbi, TRACKING) · `analisi/robustezza_quota.m` (Platania: −3° di margine di fase; il PI 0,4 dà +13°).

**Lavoro al computer del 6 dicembre (Claude, Gabriele lontano; niente firmware, niente comandi alla scheda):**
- **E3 fatto:** `pc/rapporto_finale.py` giudica le prove sui criteri del foglio A4 (`criteri.md` + figure per controllore).
- **Gemello e margini a Platania:** `analisi/guadagni-platania.md` (sintesi), `margini_platania.m`, `gemello_platania.m`. Servo identificato (ritardo 0,06 s, 80°/s); margini della cascata M4 39° a 30 fps; nel gemello la bottiglia schiacciata sposta P1 di 3,2 mm con la cascata e 15,2 mm col PID su un anello (tesi della 5.2). Il gemello è ottimista sull'anello della quota (al banco oscillazione di 4 mm, 8 s).
- **Campagna** (`pc/campagna.py`) coi guadagni nuovi: cascata `K,P,0.03,0.2`+`K,Z,475,11.9,400,10`; PID su un anello `K,G,30.2`+`K,U,15.73,0.394,13.25,10`; On-Off `K,O,5,1000`. Prova a vuoto: 45 prove, 81 min.
- **Controllo degli fps all'avvio** in `pc/telecamera.py` (avviso sotto 55, solo avviso): provato con telecamera finta e, il 7 dic, **con l'iPhone: 60,7 fps all'avvio, nessun avviso**.
- **CAD del supporto per l'iPhone** in `hardware/supporto-telefono/` (README con stampa e montaggio): snodo a rosette, scatti di 5° fra ±30°, lente a 15 cm in orizzontale; M3×20 + 2 dadi. Mai stampato.
- **Presentazione per il prof** (`docs/presentazione/`, 10 slide, solo temi del corso: architettura, real-time e scheduling, PID digitali, eventi discreti; note del relatore). Vista solo con Quick Look: **da aprire in PowerPoint/Keynote** (i grafici delle slide 5 e 9 non sono stati visti disegnati).
- **`README.md` di avvio** (E5) nella radice, **`docs/video-finale.md`** (scaletta di 2:48, riprese R1–R7, montaggio ffmpeg provato), **`docs/checklist-consegna.md`**.
- **Relazione aggiornata (.md):** § 2.10 supporto montato e Platania, § 3.5 firmware 0.3/0.3.1 e fps, § 5.9 prove 4.4 e M4 del 5 dic.

**Piano di chiusura del 5 dicembre:** `docs/piano-chiusura-5-dicembre.md` (backlog agile, stime, sprint S1–S6). Lavoro totale stimato 22,3 h (al banco 12,55), percorso critico circa 14,3 h: chiudere tutto in giornata non è realistico; le decisioni del § 7 di quel file spettano a Gabriele.

## 4. Prossimi passi (in ordine)

1. **7 dic, fatto:** F5 al banco con la cascata e il PID su un anello (diario del 7 dic): RMS, onda (5.4), 5.5, gradino ✅ con il prefiltro τ = 2 s (0.3.2), colpetti col guanto (P1 entro ±3 mm), **5.2 con il disturbo dal firmware** (0.3.3, `spinta`: cascata 1,4 mm, PID su un anello 13 mm e oscillazione), **On-Off sistemato** (ricalibrazione prima di ogni prova e centro p0 + 250 Pa: 120 s senza SAFE). M5 dichiarata.
1b. **7 dic sera, in corso (Claude):** firmware **0.3.4 caricata alle 16:42** (filtro α-β sulla quota, `K,A,<α>`, spento di base; campagna `--alfa`, 59 test firmware, 242 Python). Confronto al banco lanciato (cascata e pid, `quote` e `spinta`, α = 1 poi 0,5: CSV `…_a50`): da leggere con `pc/metriche.py` e far decidere a Gabriele. **5.6 fatta al computer:** `pc/tempo_reale.py` (età quota 3 ms mediana, 7 cicli in ritardo in tutto il 7 dic, calcolo medio 1,98 ms = 20 % di carico) e `analisi/tempo_reale.m`/`.txt` (PM cascata 40,7° col ritardo tipico 174 ms, 39,1° a 190; un anello 46,4°; margine di ritardo circa 400 ms; il filtro α = 0,5 toglie solo 0,1°). Da scrivere nella relazione e nel diario; restano campagna 6.1, 6.2, demo 6.6, commit di fine giornata.
1b2. **Articolo, prossima sessione:** proporre il contenuto di 7.A (scenari), 7.B (ripetizioni, ordine, condizioni iniziali), 7.C (metriche e criteri, con tabella); poi sezione 5 (tempo reale, numeri del 7 dic in arancione) e introduzione con bibliografia verificata. 4.C–4.E, 8–10 e abstract dopo la campagna di Roma.
1c. **A Roma, prima della campagna: seguire `docs/misure-roma.md`** (circa 1,5 h: stanza e temperatura, ritaratura di P1 e H, `pc/scala_pressione.py`, gradini di pressione per il servo, 12 fughe con `pc/anello_aperto.py`, latenza facoltativa). `pc/anello_aperto.py` già aggiornato (8 dic: limiti 26–156, `--pa-grado`, `--chiusura`, arresto in SAFE; 242 test Python). Poi Claude rifà identificazione, modello, gemello e margini con i dati di Roma e sostituisce i valori arancioni (`\daroma{…}`) nell'articolo. Se la pendenza cambia molto da 30,2 Pa/°, aggiornare `K,G`.
2. Ad ogni avvio della scheda: `K,P,0.03,0.2` e `K,Z,475,11.9,400,10`, poi CALIBRAZIONE (con il circuito chiuso all'avvio: `K,S,<stanza>` e P1 sul fondo con `S,1460` prima). Chiudere il tubo A toccando **solo il tubo**. Colonna della telecamera larga quanto tutta la bottiglia più un dito per lato.
3. **Prima della campagna:** il PID su un anello oscilla (6,3 mm, 3,4 s dopo la spinta): provare `K,U,13.25,0.394,13.25,10` (44°) su `quote` e `spinta`, poi decide Gabriele quali guadagni mettere in `pc/campagna.py`.
4. Filo rosso 3V3 del sensore (spiegato il 7 dic): niente nastro che lega i quattro fili separati; un nastro sulla **guaina** a circa 10 cm dalla breadboard e uno **solo sul filo rosso**, sul tavolo a 2–3 cm dal suo foro (colonna 30 riga a), con una curva morbida in mezzo. Poi prova toccando tre punti con la dashboard accesa per capire da che parte si stacca.
5. F6: campagna finale (`README.md` passi 7–9), poi **riprese del video a parte, dopo la campagna** (`docs/video-finale.md`), grafici, relazione, demo, consegna (`docs/checklist-consegna.md`; M6, 13 dic).
6. Presentazione: aprirla e controllarla; dopo la campagna aggiornare le slide 7 e 10.
7. Supporto dell'iPhone: due misure prima di stampare (spessore con la cover sul lato lungo, ≤ 12,5 mm; lente dal bordo lungo), poi stampa (README in `hardware/supporto-telefono/`).

## 5. Questioni aperte (da chiedere a Gabriele a una pausa del montaggio; decide lui)

1. **5.3 filtro α-β:** α = 0,5 → rumore sulla velocità 5 volte più basso, 50 ms di ritardo. Dove eseguirlo (proposta: ESP32, a ogni fotogramma) e se metterlo nel firmware 0.3.
2. **5.4–5.5:** TRACKING nel firmware (stati e comando P) e prova del pannello «Controllo» della dashboard al banco.
3. **4.2:** `PRESSIONE` e `PARTENZA_BASSA` provate solo sul Mac: bastano?
4. P1: conservazione sospeso nel vasetto; una goccia in meno (è pesante); zero del righello con P1 inclinato.
5. Le pause di `pc/telecamera.py` (carico).
6. **Supporto fisso per l'iPhone** (idea di Gabriele, 5 dic, ci pensa da lunedì 7): stampato su misura (base larga con biadesivo, sede a U con dente) o treppiedino comprato; distanza 50–80 cm, lente a metà colonna. Servono stampante sì/no, altezza, distanza, spessore con la cover.

7. **Osservazione (6 dic):** nei dati della 4.5 del 5 dic la quota ha «buchi» rettangolari di circa 4 mm (73–90 s del PID) a cui il controllore reagisce: da guardare se l'RMS della campagna si avvicina a 5 mm.
8. **Da decidere (6 dic): video** — strada A (solo ffmpeg, basta per il «fatto quando») o B (produzione HyperFrames dell'11 nov, con voce). E se la campagna debba registrare da sola il video di ogni prova: oggi il pulsante «Registra» della telecamera **chiude il CSV della prova in corso** (il ponte tiene un solo esperimento); proposta prudente: no, riprese dopo la campagna.
9. **PID su un anello vicino all'instabilità (7 dic):** oscilla già prima del disturbo (±3 mm, servo fra 92° e 124°) e dopo la spinta resta a 6,3 mm / 3,4 s. Strada: il K,U più prudente (44° di margine); da provare al banco e decidere.

10. **Articolo accademico (8 dic):** guida in `docs/guida-report-accademico.md` (IMRaD, indice per il palombaro, stile, cosa sì / cosa no). **Lingua: italiano** (abstract e parole chiave anche in inglese). **Formato: LaTeX IEEE**, scheletro in `articolo/` (IEEEtran installata l'8 dic, `latexmk -pdf main.tex` compila senza avvisi; 2 pagine di segnaposto in rosso). **Massimo 10–12 pagine in tutto**, una sottosezione alla volta con proposta approvata prima. **Sezione 2 scritta tutta (2.A–2.E)**; **sezione 3 scritta tutta (3.A–3.F)**; **sezione 4 divisa in 4.A–4.E, scritte 4.A e 4.B** (4.A cascata e anticipo sull'equilibrio; 4.B PI della pressione: progetto sul modello fallito al banco per il cedimento, taratura 0,03 / 0,2, separazione delle bande); si scrive fino a 4.B, poi 4.C–4.E dopo i dati della campagna di Roma; **sezione 7 divisa in 7.A–7.C** (segnaposto, contenuto da proporre); **sezione 6 scritta tutta (6.A–6.D)** (6.D fail-safe al banco: cause provocate, difetto del servo in SAFE trovato solo al banco, interventi non voluti, conteggio in arancione da Roma; 6.C Tab. VI delle sette proprietà, mutazioni, limiti; 6.A stati, guardie, Tab. V delle cause di SAFE; 6.B SFC/automa/Petri, Fig. 5 diagramma degli stati in TikZ, link in nota al disegno completo `analisi/figure/rete_petri.svg`, generato da `analisi/supervisore.py --disegno analisi/figure`: 13 posti, 53 transizioni; il repository è privato, il link funziona solo se lo si rende pubblico); `analisi/supervisore.py` allineato al firmware 0.3.4 il 9 dic (guardie di P e S come nel codice; P1–P7 verificate, 48 marcature; 247 test Python) (3.B con la derivazione in quattro passi e la forma di stato; 3.C con il cedimento delle pareti come modello del primo ordine, α 0,10–0,13, collegato al termine integrale della sezione 4; 3.D con retta di equilibrio, rigidezza negativa, polo instabile λ 0,33, sensibilità e validità del modello lineare; 3.E con fughe, soluzione esatta, valle piatta lungo β, servo e Fig. 3 segnaposto; 3.F con Tab. IV dei blocchi del gemello e Fig. 4 in TikZ, l'esportazione Simulink in `articolo/figure/gemello_simulink.pdf` come alternativa) (Tab. III dei parametri con provenienza; impostazione a scatola grigia); in arancione i valori di Platania da rimisurare a Roma. Fatte e approvate **2.A** (con lo schema a blocchi in TikZ); foto del banco (Fig. 2) da scattare durante la campagna finale; **costo del banco omesso**; **modello matematico in evidenza** (corso di Modellistica e simulazione): **2,25 pagine**, le altre sezioni restano come previsto; se alla fine si sfora, si accorcia. Scritte e approvate anche **2.B, 2.C (Tab. I) e 2.D (Tab. II, iPhone 15 Pro nominato, mezza riga sui 30 fps)**; il filo rosso del sensore va nei limiti della discussione. Da decidere: dove pubblicarlo; i Metodi si possono scrivere già ora dalla `relazione/`.

Quando una questione è decisa: toglierla da qui e scriverla nel registro delle decisioni (§ 7).

## 6. Numeri da tenere a mente

| Cosa | Valore |
|---|---|
| Siringa nuova (misure vere, 2 dic) | disco Ø24 × 1 mm · croce dello stelo 15 mm · flangia–disco a 0 ml 17 mm · cilindro Ø21 · corsa 70 mm · flangia 37,5 × 25 × 2 |
| Trasmissione | braccio 35 mm · biella rigida 90,15 mm · perni M3×20 con dadi normali (niente autobloccanti) |
| Servo | centro meccanico a **91**; limiti **26–156** senza urti (5 dic); corsa 58 mm ≈ 16,6 ml; SAFE a 146; rotazione vera ≈ 85 % del comando |
| PI pressione | **0,03 / 0,2** (5 dic, supporto stampato: gradini di ±391 Pa in 0,17–0,20 s, 5–9 %) · progetto 0,02 / 0,4 (61–70 %) · vecchio tarato 0,02 / 0,1 (0,6 s) |
| Gioco del vecchio montaggio | ~22° (causa principale del supporto stampato) |
| Telecamera | ~58,7 fps misurati; indice 0, via Wi-Fi |
| Budget | ≈ 70 € previsti, tetto 90 € |

## 7. Registro delle decisioni (le più recenti in cima, una riga ciascuna, massimo 15)

- **9 dic** — **5.7 chiusa** (Gabriele): approvate le sette proprietà del supervisore (P1–P7, 48 marcature, modello allineato al firmware 0.3.4) nella sezione 6.C dell'articolo.
- **9 dic** — articolo, sezione 4: si scrive fino a 4.B; 4.C–4.E (Routh, margini, leggi di confronto, guadagni) dopo i dati ufficiali della campagna di Roma (Gabriele).
- **8 dic** — modello coerente con la campagna (Gabriele): a Roma si rifanno taratura, scala, servo e fughe prima della campagna (`docs/misure-roma.md`).
- **8 dic** — **campagna finale a Roma** (Gabriele, in viaggio l'8 dic): tutti i valori dei test e della campagna nell'articolo vengono da Roma.
- **8 dic** — articolo: costo del banco omesso; modello matematico in evidenza (Modellistica e simulazione); lo compila Gabriele in VS Code (Gabriele).
- **8 dic** — articolo di **massimo 10–12 pagine in tutto** (Gabriele), introduzione, bibliografia e appendici comprese; si scrive **una sottosezione alla volta**, con il contenuto proposto e approvato prima di scriverlo.
- **8 dic** — articolo in **LaTeX con la classe IEEE** (Gabriele), in `articolo/`.
- **8 dic** — articolo accademico **in italiano** (Gabriele), con titolo, abstract e parole chiave anche in inglese.
- **7 dic** — **M5 dichiarata** (Gabriele).
- **7 dic** — 5.2 con il disturbo dal firmware, strada A (Gabriele): firmware 0.3.3, scenario `spinta` al posto di `schiaccia`.
- **7 dic** — On-Off: ricalibrazione prima di ogni prova e centro a p0 + 250 Pa (provato: 120 s senza SAFE); niente più prove della F5 senza On-Off.
- **7 dic** — prefiltro del riferimento τ = **2 s** nella campagna finale (Gabriele, dopo i gradini con la 0.3.2: 8 % e 4 % invece di 35 % e 31 %).
- **7 dic** — On-Off della campagna a **±1000 Pa** (Gabriele): l'unica ampiezza che stacca P1 dal fondo con la quota a 10 cm (servono 978 Pa); ciclo di circa ±4,5 cm.
- **5 dic** — **M4 dichiarata** (Gabriele): 4.5 superata con PID e PD col supporto stampato; i 60 fps si sistemano un'altra volta.
- **5 dic** — 4.4 superata con il PI 0,03 / 0,2 (tutti e sei i gradini sotto 0,5 s).

## 8. Mappa: dove trovare cosa (aprire solo la sezione che serve)

| Serve… | File · sezione |
|---|---|
| «Fatto quando» di una sottofase | `Piano operativo/piano-operativo-palombaro.md` · cercare `### 4.7` ecc. (non leggerlo tutto) |
| Storia di una sessione | `diario.md` · cercare `## 2026-MM-GG` (oltre 1100 righe: mai per intero) |
| Montaggio 4.7 | `docs/guida-montaggio-4.7.md` |
| CAD, trasmissioni T03/T04 | `hardware/cad-base/README.md` · sezioni «Trasmissione T03/T04»; modelli `modello.cjs`, `trasmissione.cjs` |
| Protocollo seriale | `docs/protocollo.md` (§ 9 decisioni, § 10 firmware 0.2) |
| Firmware ESP32 | `firmware/src/` (PlatformIO); 0.3 descritta in `docs/protocollo.md` § 11 |
| Lato Mac | `pc/` (`bridge.py`, `telecamera.py`, `filtro_ab.py`, `analisi_f4.py`, `dashboard/`) |
| Modello e controllori | `analisi/` (`modello.m`, `progetto_controllori.m`, `palombaro.slx`, `parametri.md`) |
| Relazione | `relazione/` (02 banco · 03 sensori · 04 modello · 05 controllo · 06 supervisore) |
| Dati e video | `dati/AAAA-MM-GG/` · `media/` |
| Piano di chiusura (backlog, stime, sprint) | `docs/piano-chiusura-5-dicembre.md` |
| Campagna finale e metriche | `pc/campagna.py` (`--a-vuoto` per vedere la sequenza) · `pc/metriche.py` · `pc/rapporto_finale.py` (criteri del foglio A4) |
| Guadagni e previsioni col supporto stampato | `analisi/guadagni-platania.md` · `analisi/margini_platania.m` · `analisi/gemello_platania.m` |
| Supporto dell'iPhone (CAD, STL, montaggio) | `hardware/supporto-telefono/README.md` |
| Avvio di tutto al banco, test | `README.md` (radice) |
| Presentazione, video finale, checklist di consegna | `docs/presentazione/README.md` · `docs/video-finale.md` · `docs/checklist-consegna.md` |
| Sito e bollettino | `landing/` (`progresso-dati.js` per il bollettino serale) · test con `node --test tests/` |
| Hardware, taratura, collegamenti | `hardware/*.md` |
| Articolo accademico (struttura, stile, cosa sì / no) | `docs/guida-report-accademico.md` · sorgenti LaTeX in `articolo/` · misure da rifare a Roma: `docs/misure-roma.md` |

I vecchi `docs/prompt-ripresa-*.md` sono superati da questo file: non servono più per ripartire.

## 9. Come aggiornare questo file (regola per ogni chat)

**Quando:** alla fine di ogni sessione di lavoro, e subito quando succede una di queste cose: un passo del montaggio è fatto, una milestone cambia, Gabriele prende una decisione, una questione aperta si chiude o se ne apre una, cambia un numero del § 6, nasce un file importante.

**Come:**
1. Cambia la data in cima.
2. **Sostituisci, non accumulare:** §§ 3, 4 e 5 descrivono *l'oggi*; riscrivili, non aggiungere paragrafi in coda. La storia va nel `diario.md`, non qui.
3. Nel § 7 aggiungi **una riga** in cima per ogni decisione nuova; oltre le 15 righe togli le più vecchie (restano nel diario).
4. Nuove regole di lavoro date da Gabriele → § 2, una riga.
5. Tieni il file **sotto le 200 righe**: è questo che fa risparmiare token a ogni nuova chat.
6. Commit (`docs: memoria aggiornata …`) e push **a fine giornata**, insieme al resto del lavoro.
