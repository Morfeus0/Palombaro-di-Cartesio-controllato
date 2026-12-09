# Guida al report accademico del palombaro

> Scopo: trasformare tutto il lavoro del progetto in un **articolo tecnico-scientifico** pubblicabile (sito del progetto, GitHub, eventualmente un preprint), distinto dalla relazione di corso in `relazione/` e dal `diario.md`.
> **Lingua: italiano** (decisione di Gabriele, 8 dicembre). Titolo, abstract e parole chiave anche in inglese, in testa all'articolo: costa poco e lo rende trovabile in rete.
>
> **Formato: LaTeX con la classe IEEE** (`IEEEtran`, decisione di Gabriele, 8 dicembre). Sorgenti in `articolo/` (`main.tex`, una sezione per file in `articolo/sezioni/`, figure in `articolo/figure/`, `bibliografia.bib`); i punti ancora da scrivere compaiono in rosso nel PDF. Compilazione: `latexmk -pdf main.tex` dalla cartella `articolo/`.
>
> Scritta l'8 dicembre 2026 da una ricerca sulle guide degli editori (IEEE, Springer, MDPI) e dei centri di scrittura universitari: le fonti sono in fondo (§ 11).

---

## 0. Diario, relazione, articolo: che differenza c'è

| | `diario.md` | `relazione/` di oggi | **Articolo** |
|---|---|---|---|
| Domanda a cui risponde | Che cosa ho fatto oggi? | Che cosa abbiamo costruito, passo per passo? | **Che cosa si è imparato, e come lo si dimostra?** |
| Ordine | Cronologico | Cronologico per sottofase | **Logico**: problema → metodo → risultati → significato |
| Chi legge | Gabriele | Il prof, che conosce il progetto | Un ingegnere che **non sa nulla** del banco |
| Date, luoghi, persone | Sì | Sì («19 novembre», «Platania», «decisione di Gabriele») | **No**: solo condizioni sperimentali misurabili |
| Errori e tentativi | Tutti | Molti | Solo quelli che **insegnano qualcosa**, presentati come risultato |

Esempio di riscrittura:

- *Relazione:* «Tolta il 28 ottobre (decisione di Gabriele): da allora la siringa è collegata al tappo direttamente».
- *Articolo:* «La siringa è collegata al tappo con un solo tubo (4 mm di diametro interno, 65 cm). Una configurazione con un serbatoio intermedio da 0,5 L è stata scartata perché aumentava il volume d'aria del circuito, e quindi la sua cedevolezza, senza migliorare la risoluzione».

La regola: **ogni fatto del diario entra nell'articolo solo se serve a far capire o a giustificare il sistema finale.**

---

## 1. Struttura che quasi tutti gli articoli seguono: IMRaD

Gli editori e i centri di scrittura concordano su uno schema fisso, **IMRaD** (Introduction, Methods, Results and Discussion), preceduto da titolo e abstract e seguito da conclusioni e bibliografia. Ogni sezione risponde a una sola domanda:

| Sezione | Domanda | Tempo verbale prevalente |
|---|---|---|
| Titolo e abstract | Di che cosa si tratta e che cosa si è trovato? | Misto |
| Introduzione | Perché questo studio? Che cosa manca? Che cosa si propone? | Presente |
| Metodi | Come è stato fatto, abbastanza in dettaglio da poterlo rifare? | Passato (presente per il sistema) |
| Risultati | Che cosa si è misurato? (fatti, niente interpretazione) | Passato |
| Discussione | Che cosa significa, quanto è generale, dove non vale? | Presente |
| Conclusioni | Che cosa resta, e che cosa si può fare dopo? | Presente / futuro |

Per un articolo di **ingegneria del controllo sperimentale** (stile IEEE) i «Metodi» si dividono di solito in più sezioni: sistema fisico, modello, progetto dei controllori, implementazione, protocollo sperimentale.

---

## 2. Indice proposto per il palombaro

**Lunghezza: massimo 10–12 pagine IEEE a due colonne in tutto**, introduzione, bibliografia e appendici comprese (decisione di Gabriele, 8 dicembre). Budget indicativo: titolo e abstract 0,5 · introduzione 1 · sistema 1,25 · **modello 2,25** (in evidenza per il corso di Modellistica e simulazione; Gabriele, 8 dicembre) · controllo 1,5 · tempo reale 0,75 · supervisore 1 · protocollo 0,5 · risultati 2 · discussione 1 · conclusioni 0,25 · ringraziamenti, dichiarazioni e bibliografia 0,75 = circa 12,75: se alla fine si supera il limite, si accorcia dove serve (decisione di Gabriele). Le appendici solo se resta spazio: il resto va nel repository.

**Metodo di lavoro:** una sottosezione alla volta; Claude propone il contenuto (punti, numeri, figure), Gabriele lo approva, poi si scrive il testo. Fra parentesi quadre le fonti del repository da cui prendere il materiale.

### Front matter
- **Titolo** (≤ 15 parole, con le parole chiave vere). Esempio: *«Controllo in cascata della quota di un diavoletto di Cartesio con misura visiva e attuazione pneumatica a basso costo»*.
- **Autori e affiliazione** (Sapienza, corso di Automatica; il prof nei ringraziamenti o come supervisore: da chiedere a lui).
- **Abstract**, 150–250 parole, un solo paragrafo, **senza** citazioni, sigle non spiegate, formule o tabelle. Cinque mosse: contesto (1 frase) → problema (1) → che cosa si è fatto (2–3) → risultati **con i numeri** (2–3) → significato (1). Si scrive **per ultimo**.
- **Parole chiave** (4–6, in ordine alfabetico): es. *controllo in cascata, diavoletto di Cartesio, PID, sistemi a eventi discreti, sistemi embedded in tempo reale, visione artificiale*.

### 1. Introduzione [piano operativo, `docs/presentazione/`]
1. Il diavoletto di Cartesio come sistema dimostrativo: **instabile in anello aperto**, non lineare, poco costoso.
2. Che cosa esiste già (stato dell'arte, § 7): esperienze didattiche, controlli di galleggiamento e di profondità, banchi a basso costo.
3. Il vuoto: che cosa non è stato fatto (per esempio un confronto sperimentale di più leggi di controllo sullo stesso banco, con supervisore formalizzato e analisi del tempo reale).
4. **Contributi**, in un elenco puntato di 3–4 voci verificabili. Es.: (i) banco aperto e riproducibile da circa 70 €; (ii) modello non lineare identificato e gemello digitale; (iii) confronto sperimentale On-Off / PID / PID in cascata sugli stessi criteri; (iv) supervisore progettato come SFC, automa e rete di Petri, con proprietà verificate.
5. Organizzazione dell'articolo (una frase per sezione).

### 2. Il sistema sperimentale [`relazione/02`, `relazione/03`, `hardware/*.md`, `hardware/cad-base/README.md`]
- Schema a blocchi della catena: telecamera → PC → seriale → ESP32 → servo → siringa → pressione → palombaro (**una figura vera**, non ASCII).
- Parte pneumatica, palombaro, attuatore (cinematica braccio-biella, corsa, gioco misurato), sensori (BMP280, telecamera a circa 60 fps), elettronica.
- Tabella dei componenti con le grandezze che contano (le marche solo se servono a rifarlo).
- Le condizioni ambientali **come parametri**: pressione ambiente (93,7 kPa), temperatura; non «a Platania».

### 3. Modello [`relazione/04`, `analisi/modello.m`, `analisi/parametri.md`]
- Ipotesi (gas ideale a temperatura costante, acqua incomprimibile, attrito…), equazioni, equilibrio, linearizzazione, funzione di trasferimento con i valori numerici.
- Identificazione dei parametri: metodo e incertezza.
- Gemello digitale: che cosa contiene e come è stato validato (confronto con i dati).

### 4. Progetto del controllo [`relazione/05`, `analisi/guadagni-platania.md`, `analisi/margini_platania.m`]
- Architettura in cascata (anello interno della pressione a 100 Hz, esterno della quota a 30 Hz): **perché** due anelli (separazione delle dinamiche).
- Controllori confrontati: On-Off con isteresi, PID su un anello, PID in cascata; prefiltro del riferimento; filtro α-β sulla quota.
- Progetto in frequenza: margini di fase e di guadagno, banda; effetto del ritardo della misura.
- Discretizzazione (metodo, periodo), saturazioni, anti-windup: **tutto ciò che serve per rifarlo**.

### 5. Implementazione e tempo reale [`relazione/03`, `docs/protocollo.md`, `pc/tempo_reale.py`, `analisi/tempo_reale.m`]
- Ripartizione dei compiti fra PC ed ESP32, protocollo seriale (sintesi; il dettaglio in appendice).
- Analisi del tempo reale: periodi, tempo di calcolo (medio 1,98 ms, carico circa 20 %), età della misura, latenza complessiva e suo effetto sul margine di fase.

### 6. Supervisore a eventi discreti [`relazione/06`]
- Stati (SAFE, CALIBRAZIONE, HOLD, TRACKING…), SFC, automa, rete di Petri, proprietà verificate sul grafo di raggiungibilità.
- Fail-safe: quali guasti portano in SAFE e in quanto tempo.

### 7. Protocollo sperimentale [`pc/campagna.py`, `pc/metriche.py`, `pc/rapporto_finale.py`, criteri del foglio A4]
- Scenari (quote, gradino, onda, disturbo di spinta, perdita), numero di ripetizioni, ordine, durata, condizioni iniziali (ricalibrazione).
- **Definizione esatta delle metriche** (RMS a regime e su quale finestra, tempo di assestamento con quale fascia, sovraelongazione, tempo di recupero).
- Criteri di successo fissati **prima** delle prove (è un punto di forza: dirlo).

### 8. Risultati [`dati/`, campagna finale, `pc/rapporto_finale.py`]
- Una tabella riassuntiva controllore × scenario: media ± deviazione standard su *n* ripetizioni.
- Figure tipiche: risposta al gradino delle tre leggi sovrapposte, reiezione del disturbo, inseguimento dell'onda, confronto gemello/banco.
- Solo fatti: «la cascata riporta il palombaro entro ±3 mm in X s», non «la cascata è molto migliore».

### 9. Discussione
- Interpretazione: perché la cascata rigetta meglio i disturbi di pressione (l'anello interno li corregge prima che diventino errore di quota); perché il PID su un anello è vicino all'instabilità.
- Confronto con il modello: dove il gemello è ottimista e perché.
- **Limiti** (sottosezione esplicita): una sola bottiglia e un solo palombaro, dipendenza dalla quota del luogo e dalla temperatura, gioco meccanico, misura visiva a 60 fps, numero limitato di ripetizioni, affidabilità del collegamento del sensore.
- Generalità: che cosa vale anche per altri sistemi a galleggiamento (veicoli subacquei a zavorra variabile, palloni).

### 10. Conclusioni
Un paragrafo che risponde ai contributi dell'introduzione, uno sugli sviluppi futuri. Niente risultati nuovi, niente ripetizione della discussione.

### Back matter
- **Ringraziamenti** (prof, chi ha prestato attrezzature).
- **Disponibilità di dati e codice**: link al repository (o a un archivio con DOI, es. Zenodo) con licenza.
- **Dichiarazione sull'uso dell'intelligenza artificiale** (§ 6.3).
- **Bibliografia** (§ 7).
- **Appendici**: parametri completi, protocollo seriale, guadagni, distinta dei componenti con costi, sintesi del montaggio.

---

## 3. Stile di scrittura

### 3.1 Principi
1. **Chiarezza prima dell'eleganza.** Una frase, un'idea. Frasi sotto le 30 parole quando possibile.
2. **Precisione.** Ogni aggettivo valutativo («veloce», «piccolo», «buono») va sostituito da un numero con unità e da un termine di confronto.
3. **Concisione.** Togliere «come si può notare», «è importante sottolineare che», «in pratica».
4. **Coerenza dei termini.** Un oggetto, un nome per tutto l'articolo: se è «palombaro» non diventa «diavoletto», «ludione» o «P1» a seconda della pagina (definirlo una volta: «il diavoletto di Cartesio, nel seguito *palombaro*»).

### 3.2 Persona e voce (in italiano)
- Due registri accettati: **impersonale** («si è misurato», «è stato progettato») o **noi accademico** («abbiamo misurato»). Sceglierne uno e tenerlo. Mai la prima persona singolare.
- Il passivo va bene nei Metodi (conta l'operazione, non chi la fa); altrove la forma attiva è più chiara. Evitare il passivo quando non si capisce chi o che cosa agisce.
- Attenzione ai pronomi vaghi («questo», «ciò», «esso») quando il riferimento non è ovvio.

### 3.3 Tempi verbali
- Fatti generali e proprietà del sistema: **presente** («il servo ruota di circa l'85 % dell'angolo comandato»).
- Ciò che è stato fatto e misurato: **passato prossimo** («le prove sono state ripetute cinque volte»).
- Futuro solo nelle conclusioni.

### 3.4 Affermazioni proporzionate all'evidenza
- *dimostra*, *garantisce* → solo con una prova (teorema, criterio di Routh) o misure ripetute che escludono le alternative;
- *indica*, *mostra* → dati chiari ma da un solo banco;
- *suggerisce*, *è compatibile con* → interpretazioni plausibili non verificate.
- Una sola cautela per affermazione: «sembrerebbe forse suggerire» è troppo.
- **«Significativo»** solo in senso statistico. Altrimenti «rilevante», «marcato», o meglio un numero.

### 3.5 Numeri, unità, simboli (convenzioni SI e italiane)
- Virgola decimale, spazio fra numero e unità: `93,7 kPa`, `2,0 mm`, `30 Hz`, `85 %`.
- Unità in tondo, simboli delle grandezze in corsivo (*p*, *h*, *K*ₚ); vettori e matrici in grassetto.
- Cifre significative coerenti con l'incertezza: non `2,0473 mm` se la risoluzione è 0,5 mm.
- Equazioni numerate a destra, richiamate come «(3)», punteggiate come parte della frase; ogni simbolo definito alla prima comparsa e raccolto in una tabella dei simboli.
- Sigle definite alla prima occorrenza nel testo (e di nuovo nell'abstract, se servono): «proporzionale-integrale-derivativo (PID)».

### 3.6 Figure e tabelle
- **Autosufficienti**: si capiscono leggendo solo figura e didascalia.
- Didascalia **sotto** la figura, titolo **sopra** la tabella; numerate e tutte citate nel testo **prima** di comparire.
- La didascalia dice che cosa si vede e in quali condizioni (controllore, scenario, *n* ripetizioni, che cosa sono le bande d'errore), non ripete i nomi degli assi.
- Ogni asse con grandezza e unità: «Quota *h* (mm)», «Tempo (s)».
- Stesso colore per lo stesso controllore in tutte le figure; leggibili anche in bianco e nero e da chi non distingue rosso e verde (tratteggi e marcatori oltre ai colori).
- Grafici vettoriali (PDF/SVG), scritte grandi quanto il testo. Niente schermate della dashboard come figura di risultato (vanno bene solo per mostrare lo strumento).
- Foto del banco: una, pulita, con le parti indicate da etichette.

---

## 4. Che cosa DEVE esserci

- [ ] Una **domanda di ricerca** o un obiettivo esplicito, ripreso nelle conclusioni.
- [ ] I **contributi** elencati e verificabili.
- [ ] Lo **stato dell'arte** con citazioni vere (non solo libri di testo).
- [ ] Abbastanza dettagli per **rifare l'esperimento**: geometrie, parametri, guadagni con unità, periodi di campionamento, metodo di discretizzazione, versioni del software, condizioni ambientali.
- [ ] **Metriche definite** prima dei risultati, e criteri di successo fissati prima delle prove.
- [ ] **Ripetizioni** e dispersione (media ± deviazione standard, oppure mediana e intervallo), con il numero *n*.
- [ ] **Confronto equo**: stesse condizioni, stesso scenario, stessa durata per tutti i controllori.
- [ ] Il confronto **modello ↔ esperimento**.
- [ ] Una sezione di **limiti**, onesta.
- [ ] Disponibilità di dati e codice; dichiarazione sull'uso dell'IA; ringraziamenti.

## 5. Che cosa NON deve esserci

- **Cronologia e diario**: date delle prove (salvo dove servono come condizione), «il giorno dopo», «dopo due tentativi falliti».
- **Nomi di persone e luoghi personali** come attori («Gabriele ha deciso», «a Platania»): si scrivono le condizioni («pressione ambiente 93,7 kPa, circa 750 m s.l.m.») e le **motivazioni tecniche** delle scelte.
- **Codici interni del progetto** nel corpo del testo: milestone M4, sottofase 4.7, sprint S3, pinza T04, nomi di file (`pc/campagna.py`), versioni del firmware (0.3.3). Se servono, in appendice o nella sezione sulla disponibilità del codice.
- **Comandi seriali** (`K,P,0.03,0.2`): si scrivono i guadagni con simboli e unità.
- **Istruzioni di montaggio** passo per passo (restano nel repository).
- **Linguaggio colloquiale o enfatico**: «funziona benissimo», «incredibilmente», punti esclamativi, emoji, «ovviamente».
- **Risultati non supportati** dai dati presentati, e promesse («in futuro sarà sicuramente…»).
- **Dati ritoccati** o prove scartate senza dirlo: se una prova è esclusa, si dice quale e perché (es. distacco del sensore).
- **Tutto ciò che non serve all'argomento**, anche se è costato tanto lavoro (supporto dell'iPhone, sito, video): al massimo una riga.
- **Testo copiato** senza virgolette e citazione, anche da materiale proprio già consegnato (slide, relazione di corso): in quel caso si cita.
- Elenchi che finiscono con «ecc.».

---

## 6. Integrità e trasparenza

### 6.1 Riproducibilità
Nel controllo la riproducibilità è riconosciuta come un problema aperto, e la condivisione del codice nelle conferenze di controllo e robotica è in crescita. Il progetto parte avvantaggiato: codice, dati, CAD e test sono già nel repository. Nell'articolo: link al repository e, possibilmente, un'istantanea con DOI (Zenodo) per citare la versione esatta.

### 6.2 Dati
Dire quali dati grezzi sono pubblicati (CSV delle prove), in che formato, con quale licenza, e come rigenerare tabelle e figure.

### 6.3 Uso dell'intelligenza artificiale
Le politiche degli editori (Elsevier, APA e altri) concordano su tre punti: l'IA **non può essere autore**, gli autori **restano responsabili** di tutto il contenuto, e l'uso rilevante va **dichiarato**. In questo progetto il codice e parte delle analisi sono stati scritti con Claude: va detto in una dichiarazione apposita (che cosa ha fatto l'IA, e che le scelte e le verifiche al banco sono dell'autore).

---

## 7. Bibliografia

- Stile **IEEE numerico**: [1], [2] in ordine di prima citazione; è lo standard dell'ingegneria del controllo.
- Ogni voce citata deve essere stata letta; ogni affermazione non ovvia che non viene dai propri dati ha una citazione.
- Da cercare (Google Scholar, IEEE Xplore): libri di riferimento del corso (controllo, PID, sistemi a eventi discreti e reti di Petri), articoli sul controllo del diavoletto di Cartesio e di sistemi a galleggiamento variabile, banchi didattici a basso costo, controllo in cascata, stima della posizione da visione, effetto del ritardo sul margine di fase. **Nessun riferimento senza averlo verificato**: si cercano quando si scrive l'introduzione.
- Obiettivo indicativo: 15–30 voci.

---

## 8. Ordine di scrittura consigliato

Le guide degli editori consigliano di **non** scrivere nell'ordine di lettura:

1. Figure e tabelle dei risultati (dopo la campagna finale).
2. Metodi (sistema, modello, controllo, implementazione, supervisore, protocollo): si possono scrivere **già adesso**, riprendendo `relazione/` e togliendo cronologia e codici interni.
3. Risultati.
4. Discussione e limiti.
5. Introduzione (con la ricerca bibliografica).
6. Conclusioni.
7. Abstract e titolo, per ultimi, rivisti più volte.

---

## 9. Mappa: dalle fonti del progetto all'articolo

| Sezione dell'articolo | Materiale di partenza | Da togliere |
|---|---|---|
| 2 Sistema | `relazione/02`, `relazione/03`, `hardware/*.md`, CAD | date, versioni del supporto, storia del gioco (resta il numero e la sua causa) |
| 3 Modello | `relazione/04`, `analisi/modello.m`, `analisi/parametri.md` | riferimenti alle sottofasi |
| 4 Controllo | `relazione/05`, `analisi/guadagni-platania.md`, `analisi/margini_platania.m` | «prove del 10 novembre» → condizioni della prova |
| 5 Tempo reale | `docs/protocollo.md`, `pc/tempo_reale.py`, `analisi/tempo_reale.txt` | sintassi dei comandi |
| 6 Supervisore | `relazione/06` | — |
| 7–8 Protocollo e risultati | `pc/campagna.py`, `pc/metriche.py`, `pc/rapporto_finale.py`, `dati/` | nomi dei file CSV |
| 1, 9, 10 | `docs/presentazione/`, obiettivi del piano operativo | — |

Manca del tutto: l'introduzione con lo stato dell'arte e l'abstract (la relazione parte dal capitolo 2).

---

## 10. Lista di controllo finale

- [ ] L'abstract da solo dice problema, metodo, risultati numerici e significato.
- [ ] Ogni figura e tabella è citata nel testo e si capisce da sola.
- [ ] Ogni simbolo e sigla è definito alla prima comparsa.
- [ ] Unità SI, virgola decimale, spazi corretti, cifre significative sensate.
- [ ] Nessuna data, nome proprio, codice interno o nome di file nel corpo del testo.
- [ ] Ogni affermazione forte ha dati o una citazione.
- [ ] I limiti sono dichiarati.
- [ ] Le conclusioni rispondono ai contributi dell'introduzione.
- [ ] Disponibilità di dati e codice, dichiarazione sull'IA, ringraziamenti.
- [ ] Riletto da qualcuno che non conosce il progetto.

---

## 11. Fonti consultate

- IEEE Author Center, *Structure your article*: <https://journals.ieeeauthorcenter.ieee.org/create-your-ieee-journal-article/create-the-text-of-your-article/structure-your-article/>
- IEEE, *Paper Structure*: <https://edu.ieee.org/eg-ejust/paper-structure>
- Purdue OWL, *IEEE General Format*: <https://owl.purdue.edu/owl/research_and_citation/ieee_style/ieee_general_format.html>
- Springer, *Structuring your manuscript*: <https://www.springer.com/in/authors-editors/authorandreviewertutorials/writing-a-journal-manuscript/author-academy/10534936>
- MDPI Blog, *IMRaD structure*: <https://blog.mdpi.com/2026/07/30/imrad-structure/>
- University of Minnesota Libraries, *Structure of a Research Paper: IMRaD*: <https://libguides.umn.edu/StructureResearchPaper>
- UVU Writing Center, *Scientific Writing: IMRaD*: <https://www.uvu.edu/writingcenter/handouts/scientific-writing.html>
- KTH, *Scientific style*: <https://www.kth.se/en/larande/sprak/utbildning/sprak/eng/writing-guide/scientific-style>
- Nature Scitable, scientific writing: <https://www.nature.com/scitable/ebooks/cntNm-14053993/126083980>
- CASRAI, *Hedging in academic writing*: <https://casrai.org/guides/hedging-in-academic-writing>
- Universitat de Barcelona, *Do not hedge to excess*: <https://www.ub.edu/llibre-estil/criteri.php?id=3460>
- Caltech Hixon Writing Center, figure captions: <https://writing.caltech.edu/documents/27629/HWC-FigureCaptionHandout.1-2024.pdf>
- MIT CommLab, *Figure design*: <https://mitcommlab.mit.edu/aeroastro/commkit/figure-design/>
- University of Illinois, *Style guide for figures*: <https://writersworkshop.illinois.edu/resources-2/writer-resources/academic-writing/style-guide-for-science-writing/>
- J. How, editoriale sulla riproducibilità, IEEE Control Systems Magazine (2018): <https://www.mit.edu/~JHOW/Editorials/Aug18%20Control%20Systems%20Reproducibility%20Challenge.pdf>
- Elsevier, *Generative AI policies for journals*: <https://www.elsevier.com/about/policies-and-standards/generative-ai-policies-for-journals>
- APA, *Generative AI policy*: <https://www.apa.org/pubs/journals/resources/publishing-tips/policy-generative-ai>
