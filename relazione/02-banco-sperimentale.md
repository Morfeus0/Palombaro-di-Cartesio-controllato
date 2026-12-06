# 2. Il banco sperimentale

> **Bozza** (T4, prodotta con la sottofase 1.8, 24 ottobre 2026). Da rifinire in F6: figure, schema a blocchi disegnato, riferimenti incrociati. I numeri vengono da `diario.md`, `hardware/calibrazione-servo.md`, `hardware/taratura-palombaro.md` e `hardware/collegamenti.md`; i registri sono in `dati/`.

## 2.1 Panoramica

Il banco realizza un **diavoletto di Cartesio controllato**: un palombaro (una pipetta di plastica parzialmente piena d'acqua, con una bolla d'aria) galleggia in una bottiglia chiusa. Variando la pressione dell'aria nella bottiglia, la bolla si comprime o si espande, la spinta di Archimede cambia e il palombaro scende o sale. La pressione si regola con una siringa, il cui stantuffo è mosso da un servomotore comandato da un microcontrollore.

La catena è:

```
 PC (registro, dashboard) ⇄ seriale USB ⇄ ESP32 ── PWM ──> servo ── braccio + asticella ──> stantuffo della siringa
                                            ⇡ I²C                                              │ tubo A
                                         BMP280 nel tappo <── aria ── bottiglia principale <── bottiglia da 0,5 L <─┘
                                                                     (palombaro P1)          (tubo B)
```

Le grandezze misurate sono la pressione e la temperatura dell'aria sopra l'acqua (sensore BMP280 nel tappo, 50 letture al secondo). La quota del palombaro sarà misurata da una telecamera nella fase 2.

## 2.2 Parte pneumatica

- **Bottiglia principale:** PET da 1,5 L, acqua fino all'inizio della spalla. Dal 23 ottobre è una bottiglia nuova, con 50 ml d'acqua in più rispetto alla prima configurazione, per ridurre l'aria nel circuito.
- **Bottiglia da 0,5 L** in serie (tubo A dalla siringa, tubo B verso il tappo principale), con 500 ml d'acqua: ne restano circa 50 ml d'aria. Nel progetto iniziale doveva aggiungere aria (per avere più risoluzione); le misure hanno mostrato che di aria ce n'era già troppa. **Tolta il 28 ottobre** (decisione di Gabriele): da allora la siringa è collegata al tappo principale direttamente con il tubo B, con meno aria nel circuito e due giunti in meno che possono perdere. Lo schema qui sopra è da aggiornare.
- **Tubi** per acquario, 4 mm interni (A 50 cm, B 65 cm), incollati nei tappi con epossidica.
- **Siringa:** PIC Solution da 20 ml, 3,5 mm di corsa per ml.
- **Il tappo con il sensore:** forato per il tubo e per i 4 fili, sigillato con due colate di epossidica (1.3).

**Guadagno pressione/volume.** La legge di Boyle prevede, per circa 276 ml d'aria, circa 0,37 kPa per ml. Le misure danno meno: 0,10 kPa/ml con la prima configurazione (18 ottobre), 0,20 kPa/ml togliendo aria dalla bottiglia piccola, circa 0,15 kPa/ml con la bottiglia nuova (23 ottobre). La differenza viene dalle **pareti delle bottiglie che cedono** sotto pressione: equivalgono a circa 210–235 ml d'aria in più, quasi tutti nella bottiglia da 1,5 L, e si vedono anche come un lento calo (−10…−13 %) dopo ogni spinta, il cedimento viscoelastico. Questo effetto andrà nel modello (fase 3).

**Senza la bottiglia piccola (1 novembre).** Con il circuito chiuso alla pressione della stanza a 36, spingendo fino a 146 si arriva a circa **+4 kPa** (contro i 2,6 del 23 ottobre): meno aria, più guadagno. In depressione la stessa corsa dà solo **2,2 kPa**, perché le pareti sottili della bottiglia si incurvano verso l'interno molto più facilmente di quanto si gonfino: il banco va usato in sovrapressione.

**Tenuta.** Con la bottiglia a circa +1,8 kPa, dopo 10 minuti restava il 93 % della sovrapressione (18 ottobre, τ di molte ore); il 24 ottobre, dopo molte aperture del tappo, il 79 % (τ ≈ 43 min). Il requisito è τ ≥ 30 minuti. Una perdita lenta fa sì che il circuito "dimentichi" la pressione di chiusura nel giro di ore: il punto di lavoro va ritrovato a ogni sessione.

## 2.3 Il palombaro

- **Costruzione:** pipetta da 3 ml accorciata a circa 6 cm (tettarella e un tratto di gambo), con circa 55 cm di filo di rame da 0,8 mm avvolto come zavorra e un marcatore rosso in cima per la telecamera. Si tara nella bottiglia d'uso; la correzione fine si fa con il rame (2 mm ≈ 0,009 g).
- **Sensibilità:** con una bolla di circa 2 ml, 1 kPa di pressione cambia la spinta di circa 0,02 g, meno di una goccia d'acqua: la taratura con le gocce non converge.
- **Tensione superficiale:** quando la punta sporge dall'acqua, il menisco trattiene il palombaro con una forza fino a circa 3 mN (0,3 g), più di quanto la siringa possa togliere. Rimedi: marcatore senza pieghe e qualche goccia di **soluzione** di detersivo (una goccia in un cucchiaino d'acqua) sul pelo dell'acqua e sulla punta. Troppo detersivo fa schiuma; l'acqua aggiunta senza detersivo lo diluisce e il menisco torna.
- **Soglie** (23 ottobre, bottiglia nuova, servo): va a fondo a circa **+2,2 kPa**, risale dal fondo a circa **+0,4 kPa**. La differenza (circa 1,8 kPa) corrisponde quasi tutta alla colonna d'acqua sopra il fondo (circa 22 cm, cioè 2,2 kPa): sul fondo la bolla è più compressa.
- **Deriva del punto di equilibrio:** la pressione atmosferica (±1 kPa in pochi giorni), la temperatura dell'acqua (circa 0,5 kPa per °C, tra gas e vapore) e l'aria della bolla che si scioglie nell'acqua spostano l'equilibrio di 1–2 kPa da un giorno all'altro. Il 21 ottobre il palombaro era troppo leggero, il 23 troppo pesante. Dal 28 ottobre al 1 novembre P1 è diventato più pesante di almeno 0,85 kPa a temperatura uguale (aria della bolla sciolta nell'acqua): a −2,2 kPa non si staccava più dal fondo. Ritarato togliendo e rimettendo acqua dentro il palombaro, ora si stacca a circa **+1,1 kPa**. Un palombaro che non vada riequilibrato è tra gli Extra (E4).

## 2.4 L'attuatore: servo, braccio e siringa

- **Servo** MG996R sdraiato su un fianco, fissato con 5 viti usate come pioli più colla a caldo; alberino a 9 mm dalla tavoletta.
- **Braccio:** due squadrette a doppio braccio incollate (prolunga), foro di lavoro a **35 mm** dall'asse.
- **Asticella** d'acciaio da 1,5 mm, 110 mm tra i perni: Z nel foro del braccio, L in un foro da 1,5 mm nella nervatura dello stantuffo (fatto con il filo stesso scaldato, per avere un foro senza gioco).
- **Siringa** su due distanziali, bloccata con viti attorno all'aletta: le sole fascette non bastavano, il cilindro scivolava.
- **Manovellismo:** con ±60° attorno al braccio verticale la corsa è di circa 60 mm (17 ml), non lineare: circa 0,6 mm per grado al centro e 0,3 mm per grado agli estremi.
- **Comando:** c0 = 86 (braccio verticale); comandi tra **36 e 146**. Il limite inferiore è stato portato da 26 a 36 dopo che, tirando fino a 26 con il circuito in depressione, la siringa si è spostata.

**Calibrazione** (23 ottobre, circuito chiuso a 36): da 36 a 146 la pressione sale di 2,37 kPa, poi **2,64 kPa** con l'acqua aggiunta. **Ripetibilità** sugli estremi: ±9 Pa su 5 cicli, ±11 Pa su 3 cicli, escursione 2,62–2,67 kPa su 10 cicli (24 ottobre).

**Zona morta.** A ogni inversione il servo gira circa 10° prima che lo stantuffo si muova (circa 1 ml): sono il gioco dei fori e degli ingranaggi, l'attrito di primo distacco della gomma e l'asticella che si accorcia sotto carico. Vale 15–200 Pa tra andata e ritorno. È ripetibile, quindi si potrà compensare nel programma (compensazione del gioco); è una non linearità di cui tenere conto nel progetto del controllo (cicli limite).

## 2.5 Elettronica

- **ESP32** DevKit sulla breadboard, alimentato dall'USB del PC.
- **BMP280** nel tappo, I²C a 3,3 V (SDA 21, SCL 22), cavo a 4 fili con pin rigidi saldati e ancorato al tavolo.
- **Servo** alimentato a parte (alimentatore 5 V 3 A con condensatore da 1000 µF), massa comune con l'ESP32 sulla striscia della breadboard; segnale su GPIO 18. Nessun brownout con il servo in movimento.
- **Firmware di banco** (`firmware/src/prova_banco.cpp`): pressione e temperatura a 50 Hz, servo comandato dalla seriale un grado ogni 15 ms entro i limiti; controllo ogni secondo che il sensore risponda (se no, lo segnala e riprova), motivo dell'ultimo riavvio all'avvio.

## 2.6 Software sul PC

- **Registratore** (`pc/registra_seriale.py`): scrive la seriale su file con l'orario al millisecondo, riapre la porta se l'USB viene staccato, e inoltra all'ESP32 i comandi scritti in un file. È l'unico programma che usa la porta seriale.
- **Dashboard** (`pc/dashboard/`, bozza del 24 ottobre, solo su localhost): segue il registro (Server-Sent Events) e mostra pressione, sovrapressione, temperatura, angolo del servo, grafici ed eventi; comanda il servo con un cursore verticale (in alto tira e il palombaro sale, in basso spinge). Il verso è pensato per il comando della quota che verrà.
- **Telecamera** (`pc/telecamera.py`, `pc/tracking.py`): fotogrammi dell'iPhone a 1920 × 1080 e 59 fps, marcatore rosso cercato in ogni fotogramma dentro la colonna d'acqua (1,5 ms per fotogramma); P1 trovato nel 99,9 % dei fotogrammi in 2 minuti di movimento, nessuna perdita (2.2).
- **Quota** (`pc/righello.py`, 2.3): la bottiglia deforma l'immagine a tratti (2 cm valgono da 46 a 106 pixel). Uno spiedino segnato ogni 2 cm, messo una volta sola nella bottiglia, dà la tabella pixel → millimetri; a ogni sessione il programma ricava solo lo zero (P1 fermo sul fondo) e la scala (altezza del marcatore sul fondo). Errore 1,3 mm su 12 quote note, rumore 0,32 mm con P1 fermo.
- **Ritardo della telecamera** (`pc/latenza.py`): lo schermo del Mac lampeggia agli istanti esatti dell'orologio con cui il programma data i fotogrammi; mediana **156 ms** (138–266) dall'evento all'arrivo dell'immagine, contro i 66 ms stimati nella simulazione. Pesa sul progetto del controllo (fase 4).

## 2.7 Sicurezza e affidabilità

- **Acqua ed elettronica (R8):** nell'aria satura della bottiglia la schedina del sensore si è bagnata di condensa (21 ottobre): il chip rispondeva all'accensione e spariva appena misurava. Rimedi: asciugatura, smalto protettivo (da fare), mai stringere la bottiglia con l'acqua al collo, tappo del sensore fuori dalla bottiglia quando il banco è fermo.
- **Contatti:** il sensore si è perso tre volte per un contatto (jumper della massa allentato, pin mossi avvitando il tappo). Rimedi: continuità misurata con il multimetro, tappo avvitato tenendo fermo il cavo e girando la bottiglia, e la segnalazione automatica nel firmware e nella dashboard. Il 1 novembre il sensore si è anche riavviato da solo restando a riposo (valori fissi a 85,51 kPa e 25,30 °C, i valori di fabbrica dei registri): rispondeva all'identità, quindi il firmware non se ne accorgeva. Il firmware del banco ora controlla anche il modo di misura e lo riconfigura.
- **Pressioni:** stringendo la bottiglia con il tubo collegato si superano +25 kPa, fuori dalla scala del sensore (110 kPa assoluti): non si fa.
- **Servo:** limiti di corsa nel firmware e nella dashboard, movimento graduale, servo riportato al centro prima di spegnere.

## 2.8 Lezioni dalla costruzione

- Misurare prima di provare: quando una prova fallisce due volte si cerca la causa con una misura (multimetro, registro, conto), non con un altro tentativo.
- Le grandezze "di contorno" (cedimento delle pareti, tensione superficiale, meteo, temperatura) valgono quanto quelle di progetto: il margine della siringa era piccolo e ognuna bastava a farlo saltare.
- Il punto di lavoro non è una costante del banco: il controllore dovrà ritrovarlo a ogni avvio (stato CALIBRAZIONE) e il palombaro non dovrà mai riemergere (il menisco è un'isteresi).

## 2.9 Il supporto stampato (bozza, 19 novembre)

**Perché.** Il 10 novembre il gioco a ogni inversione era salito a circa **22°** (550 Pa a vuoto). La ripresa del montaggio mostra tre cedimenti in serie: il corpo del servo che si solleva nonostante 5 fascette, la prolunga incollata con l'epossidica che flette, l'asticella di filo che ruota nel suo foro prima di trascinare lo stantuffo. Il professore ha offerto la stampa 3D di un componente; il progetto è stato fatto in CAD parametrico (JSCAD, `hardware/cad-base/`).

**Requisiti** (da `hardware/cad-base/requisiti-e-misure.md`): servo e siringa fermi nei due versi di carico; asticella parallela allo scorrimento dello stantuffo a metà corsa; stessa corsa utile (36–146°); pezzi entro il piatto Ø200 mm, senza supporti di stampa; viteria tutta M3; montaggio smontabile senza attrezzi speciali.

**Progetto.** Base di 283 × 86 mm in due moduli uniti da una piastra: il servo è verticale, appeso alle alette e arretrato di 19 mm perché l'asticella sia parallela allo scorrimento a 86°; la siringa sta in due selle a V con ponticelli, la flangia è stretta da una testata piena di 16 mm. La **trasmissione** (T01) sostituisce prolunga e asticella: braccio stampato avvitato su una squadretta originale (la dentatura sull'alberino non si stampa), biella rigida da 90,15 mm con perni a vite M3, pinza che abbraccia il disco dello stantuffo con due viti di registro che tolgono il gioco nei due versi.

**Verifiche sul modello** (a ogni esportazione; un controllo fallito blocca la scrittura dei file): mesh chiuse; interferenze fra tutti i pezzi, la viteria e i componenti reali a ogni grado fra 36° e 146°; lunghezze delle viti nei giunti; tenuta agli errori di misura (ad esempio alette fra 28 e 32 mm dal fondo, cilindro fra 20,3 e 21,7 mm). La biella della T01 riproduce la corsa della base con una differenza massima di 0,13 ml e margini di 6,75 mm ai due fine corsa; l'obliquità della biella resta fra −8,6° e +2,5°.

**Cosa la stampa non risolve.** Il gioco degli ingranaggi del servo resta. L'effetto reale si misura dopo il montaggio (sottofase 4.7) con la stessa prova a passi di 2° del 10 novembre, poi con i gradini di pressione della 4.4.

## 2.10 Il supporto montato e il banco a 750 m (4.7, 5 dicembre)

**Montaggio.** Pinza della revisione T04, ridisegnata dopo aver rimisurato la siringa il 2 dicembre: si incastra sul disco dello stantuffo **senza gioco**. La croce del servo è stata rimessa in fase **rimontandola con il servo fermo al comando 91**, che è il centro meccanico. Rimessa a mano a servo spento, il centro si era perso.

**Misure dopo il montaggio** (`pc/scala_pressione.py`, `dati/2026-12-05/2026-12-05_scala_01.txt`):

| Grandezza | Montaggio vecchio (10 novembre) | Supporto stampato (5 dicembre) |
|---|---|---|
| Gioco a ogni inversione | circa 22° (550 Pa a vuoto) | **circa 2,3° (80 Pa)** |
| Limiti del servo senza urti | 36–146° | **26–156°**, provati a passi di 2° |
| Corsa dello stantuffo | — | 58 mm ≈ 16,6 ml (76 mm a 26°, 18 mm a 156°) |
| Pendenza pressione / comando | — | 30,2 Pa/° in media (34–40 al centro, 7–20 agli estremi) |
| Escursione di pressione 26 → 156 | — | 3,62 kPa |
| Tenuta del circuito chiuso | 79 % in 10 min (24 ottobre) | **98,9 % in 10 min** |

Il servo ruota circa l'**85 %** dell'angolo comandato: misurato dalla posizione dello stantuffo a 36, 91 e 146 (72, 46 e 21 mm). Per questo i limiti si sono potuti allargare. SAFE resta a 146.

**Il banco a Platania (Calabria, circa 750 m).** Dal 5 dicembre la stanza è a **93,66 kPa**, contro 100,6–101,6 kPa a Roma. Due conseguenze:
- i limiti di sicurezza del firmware sulla pressione erano assoluti. Dalla 0.3.1 sono **relativi alla pressione della stanza**, misurata all'avvio: la sovrapressione scatta a stanza + 5 kPa;
- la taratura di P1 si fa rispetto alla stanza: P1 deve staccarsi dal fondo circa 0,6–0,75 kPa sotto la pressione della stanza (`hardware/taratura-palombaro.md`). A Platania la soglia misurata a mano è 93,06 kPa e `pc/chiusura.py` dà il comando a cui chiudere il circuito: **86**.

Il progetto deve funzionare a qualsiasi quota, e con queste due regole non dipende più dalla pressione del luogo.

**Lezioni della giornata.**
- Un cavo USB-C che dava corrente ma non dati ha fatto sparire la scheda tre volte.
- Il sensore BMP280 si stacca, con errori I²C e passaggio in SAFE, quando si muove il filo rosso (3V3) del suo cavo. È da fermare con nastro o da risaldare.
