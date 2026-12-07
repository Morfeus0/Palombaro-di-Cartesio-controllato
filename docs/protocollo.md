# Protocollo tra Mac ed ESP32 (sottofase 2.4)

> **Versione 1, rivista con Gabriele il 1 novembre 2026** (bozza del 27 ottobre, Claude). Tutte le proposte della
> sezione 9, più tre nuove nate dalle prove del 1 novembre, sono state **approvate** (sezione 9). Questo documento è il
> contratto per il firmware (2.5) e per il ponte sul Mac (2.6); dove il testo più sotto dice ancora «[da decidere]»,
> vale la decisione della sezione 9.

## 1. Chi fa cosa

```
 iPhone ──60 fps──> Mac: telecamera.py ──Z (UDP locale)──> ponte ──seriale USB──> ESP32
                       (riconosce P1, quota)                (unico     <──T, C, A──    (anelli di controllo,
 dashboard ──comandi (M, R, P, K, S, E)──────────────────>  padrone    ──registro──>   macchina a stati,
                                                             della       dati/…csv     sicurezza)
                                                             porta)
```

- **ESP32:** legge la pressione, fa girare i due anelli (interno sulla pressione a 100 Hz, esterno sulla quota a 30 Hz),
  la macchina a stati e i controlli di sicurezza. Decide **da solo** di andare in SAFE: non aspetta il permesso del Mac.
- **Mac:** misura la quota (telecamera e riconoscimento, 2.2), la manda all'ESP32 a ogni fotogramma, inoltra i comandi
  della dashboard e registra tutto. Non chiude anelli: se il Mac si blocca, l'ESP32 se ne accorge (sezione 6).
- **Il ponte** (2.6) è l'evoluzione di `pc/registra_seriale.py`: resta l'unico programma che apre la porta seriale.
  `telecamera.py` gli manda la quota con un pacchetto UDP su 127.0.0.1 (meno di 1 ms), perché il file dei comandi letto
  ogni mezzo secondo, che oggi basta per i comandi a mano, è troppo lento per 60 quote al secondo.

## 2. Collegamento

| | Proposta | Perché |
|---|---|---|
| Porta | USB seriale del CP2102 dell'ESP32 (`/dev/cu.usbserial-0001`), 8N1 | quella di oggi |
| Velocità **[da decidere]** | **460 800 baud** (oggi 115 200) | la telemetria a 100 Hz occupa circa 8 kB/s: a 115 200 baud (11,5 kB/s) è il 70 % del canale e ogni riga impiega circa 5 ms ad uscire; a 460 800 è il 17 % e meno di 1,5 ms. Il CP2102 la regge; se dà errori, 230 400 |
| Reset all'apertura | DTR e RTS bassi, come oggi | aprire la porta non deve riavviare l'ESP32 |

## 3. Formato dei messaggi

Una riga di testo ASCII per messaggio, come oggi: si legge con qualunque terminale e il registro resta comprensibile.

```
$TIPO,campo1,campo2,…*CC\n
```

- `$` inizio; `TIPO` una o due lettere maiuscole; campi separati da virgole, senza spazi;
- `*CC` controllo: XOR di tutti i byte tra `$` e `*` (esclusi), in due cifre esadecimali maiuscole (come le righe NMEA
  dei GPS); una riga con il controllo sbagliato si scarta e si conta (messaggio `A`);
- righe lunghe al massimo **96 caratteri**: oltre, si scartano;
- **numeri interi con unità fisse** (niente virgole decimali da interpretare), tranne i guadagni:

| Grandezza | Unità nel messaggio | Esempio |
|---|---|---|
| quota | decimi di millimetro dal fondo interno della bottiglia **[da decidere: fondo o tavolo]** | `1523` = 152,3 mm |
| pressione | pascal, assoluta | `101325` |
| comando del servo | decimi di grado **[da decidere]** | `860` = 86,0° |
| tempi | millisecondi | `18` |
| guadagni | numero con il punto | `0.0125` |

- Le righe che cominciano con `#` restano **testo libero per le persone** (gli eventi di oggi, per esempio
  `# BMP280 perso a 0x76`): il registro le tiene, i programmi le mostrano ma non le interpretano.

## 4. Dal Mac all'ESP32

| Tipo | Campi | Esempio | Quando | Cosa fa l'ESP32 |
|---|---|---|---|---|
| `Z` | seq, quota, età_ms, vista | `$Z,4711,1523,18,0*CC` | a ogni fotogramma (60 Hz) | tiene l'ultima quota con l'istante a cui si riferisce: arrivo − età. `vista`: 0 trovato, 1 buco breve (ultima posizione tenuta), 2 perso |
| `B` | seq | `$B,812*CC` | ogni 200 ms, sempre | battito: il Mac è vivo (sezione 6) |
| `M` | modalità | `$M,HOLD*CC` | dalla dashboard | chiede il cambio di stato: MANUALE, CALIBRAZIONE, HOLD, TRACKING, SAFE |
| `R` | quota di riferimento | `$R,1500*CC` | dalla dashboard | nuovo riferimento, accettato solo dentro i limiti della colonna |
| `P` | profilo, centro, ampiezza, periodo_ms | `$P,ONDA,1500,300,20000*CC` | dalla dashboard (F5) | profilo per TRACKING: `GRADINI` o `ONDA` |
| `K` | anello, kp, ki, kd, n | `$K,Z,0.8,0.05,1.2,10*CC` | dalla dashboard | guadagni dell'anello `P` (pressione) o `Z` (quota); `n` è il filtro sul derivativo |
| `S` | comando del servo | `$S,860*CC` | solo in MANUALE | porta il servo lì, con la stessa rampa di oggi |
| `E` | — | `$E*CC` | pulsante di emergenza | SAFE subito, da qualunque stato |
| `V` | — | `$V*CC` | all'apertura della porta | risponde con la versione |

- **L'età invece dell'orario.** Mac ed ESP32 hanno orologi diversi e sincronizzarli è complicato. Il Mac manda quanti
  millisecondi sono passati dall'arrivo del fotogramma all'invio (riconoscimento compreso, circa 2 ms); l'ESP32 toglie
  l'età dal momento in cui riceve la riga. La latenza della telecamera, dall'esposizione all'arrivo sul Mac, si misura
  nella 2.3 e si aggiunge come costante: è quella che servirebbe al predittore di Smith (extra).
- **Numero di sequenza** in `Z` e `B`: un salto vuol dire righe perse, che l'ESP32 conta (messaggio `A`).

## 5. Dall'ESP32 al Mac

| Tipo | Campi | Esempio | Quando |
|---|---|---|---|
| `V` | firmware, protocollo | `$V,0.1,1*CC` | all'avvio e su richiesta |
| `T` | seq, t_ms, p, u, stato, p_rif, pi_p, pi_i | `$T,9001,123456,101410,860,H,101420,-3.1,12.0*CC` | 100 Hz, sempre |
| `C` | seq, t_ms, quota usata, età_ms, quota_rif, pid_p, pid_i, pid_d, p_rif | `$C,301,123460,1523,21,1500,-18.4,2.2,-5.0,101420*CC` | a ogni passo dell'anello esterno (30 Hz), solo in HOLD e TRACKING |
| `A` | t_ms, T_centesimi, letture/s, err_controllo, err_formato, persi, riavvio | `$A,124000,2412,100,0,0,3,POWERON*CC` | 1 Hz |
| `X` | da, a, motivo | `$X,HOLD,SAFE,PERSO*CC` | a ogni cambio di stato |
| `OK` / `NO` | tipo, motivo | `$OK,R*CC` · `$NO,R,FUORI_LIMITI*CC` | risposta a ogni `M`, `R`, `P`, `K`, `S`, `E` |

- **Firmware 0.1 (2.5, 1 novembre):** `T` ha in fondo un campo in più, la **temperatura in centesimi di grado**
  (la dashboard la mostra a ogni lettura); `A` ha in fondo tre campi in più: **scarto massimo del periodo** nell'ultimo
  secondo (µs, |periodo − 10 ms|: il «Fatto quando» della 2.5), **cicli in ritardo** di più di un periodo dall'avvio, e
  l'**indirizzo** a cui risponde il sensore (118 = 0x76, 119 = 0x77, 0 = assente). In 0.1 `p_rif` e i termini del PI
  valgono 0; `u` vale −1 finché il servo non ha ricevuto il primo comando (decisione 11).
- `T` porta tutto quello che serve a disegnare e registrare l'anello interno; `C` quello dell'anello esterno, con i
  **tre termini del PID separati**, come chiede il piano, per vedere chi lavora.
- Lo stato è una lettera: `M` MANUALE, `C` CALIBRAZIONE, `H` HOLD, `T` TRACKING, `S` SAFE.
- **Banda:** `T` circa 55 caratteri × 100 + `C` circa 70 × 30 + `A` ≈ 7,7 kB/s verso il Mac; `Z` circa 25 × 60 + `B`
  ≈ 1,6 kB/s verso l'ESP32.

## 6. Sicurezza: cosa succede se qualcosa smette di arrivare

| Condizione | In MANUALE | In CALIBRAZIONE, HOLD, TRACKING |
|---|---|---|
| nessuna riga valida dal Mac da **2 s** (né `Z` né `B`; 500 ms fino al 10 novembre) | il servo resta dov'è | **SAFE** (`X,…,SAFE,MAC_MUTO`) |
| nessuna `Z` nuova da **2,5 s** (telecamera ferma, riconoscimento bloccato; 200 ms fino al 9 novembre, poi 300, 500 e 600 ms il 10) | niente | **SAFE** (`TELECAMERA_MUTA`) |
| `Z` con `vista = 2` (perso) | niente | **SAFE** (`PERSO`): il riconoscimento ha già scavalcato i buchi fino a 0,25 s |
| sovrapressione oltre **+3,5 kPa** o sensore senza risposta | servo fermo e avviso `#` | **SAFE** (`PRESSIONE` / `SENSORE`) |
| `E` dal Mac | SAFE | SAFE |

- **Da SAFE si esce solo con un `M` dal Mac**, mai da soli: dopo un problema decide una persona.
- **Cosa fa SAFE [da decidere]:** la proposta del progetto dice «risalita» (servo a tirare: P1 sale). Però P1 a galla
  si asciuga in punta e torna il menisco (21 ottobre: dopo due giorni non scendeva più), e la regola del banco è che non
  deve mai riemergere. Proposta: **SAFE = servo a 146 con la rampa, P1 a fondo**. Sul fondo la bolla è compressa,
  l'equilibrio è stabile (24 ottobre, 23:44) e P1 resta bagnato; +2,6 kPa sono innocui per bottiglie e tubi.
- L'ESP32 continua a mandare `T` e `A` anche in SAFE: dal Mac si vede sempre cosa sta succedendo.

## 7. Regole di lettura (per entrambi i lati)

1. Si legge senza bloccare: i caratteri si accumulano finché arriva `\n`.
2. Riga senza `$` iniziale: testo (`#`) o rumore, non si interpreta.
3. Controllo sbagliato, campi mancanti o di troppo, numeri non validi: riga scartata, contatore +1. Mai un valore
   «indovinato».
4. Valori fuori dai limiti (quota fuori colonna, guadagni negativi, servo fuori 36–146): `$NO,…,FUORI_LIMITI` e nessun
   effetto.
5. Tipo sconosciuto: `$NO,<tipo>,SCONOSCIUTO`.

## 8. Cosa cambia rispetto a oggi

- Il firmware `banco` (`prova_banco.cpp`) e la dashboard di oggi restano come sono finché il firmware 0.1 (2.5) non
  funziona: il nuovo è un ambiente PlatformIO separato. Poi `pc/dashboard/registro.py` impara a leggere le righe `T`.
- Il comando del servo in decimi di grado chiede `writeMicroseconds()` invece di `write()`: 1 µs vale circa 0,1°,
  cioè circa 0,02 ml. Oggi il passo minimo è 1°, circa 0,18 ml e 35 Pa: grosso per un PI sulla pressione.
- **Pressione a 100 Hz [da decidere]:** con il sovracampionamento di oggi (×4) il BMP280 impiega circa 13 ms per
  misura, quindi fa al massimo circa 75 letture al secondo, non 100. Con ×2 ne servono circa 7,5 ms: 100 Hz sì, con un
  po' più di rumore (da misurare, oggi ±10 Pa). L'alternativa è l'anello interno a 50 Hz.

## 9. Decisioni (1 novembre 2026, tutte approvate da Gabriele)

| # | Domanda | Proposta |
|---|---|---|
| 1 | Velocità della seriale | 460 800 baud |
| 2 | Testo con controllo, oppure binario | testo con controllo (leggibile, banda sufficiente) |
| 3 | Cosa fa SAFE | P1 a fondo, non risalita |
| 4 | `Z` a ogni fotogramma (60 Hz) o a 30 Hz | 60 Hz: l'anello esterno a 30 Hz usa la più fresca, con meno ritardo |
| 5 | Zero della quota | **cambiata il 1 novembre:** centro del marcatore con P1 fermo sul fondo (lo zero che `pc/righello.py` ritrova da solo), in decimi di millimetro |
| 6 | Servo in decimi di grado | sì, con `writeMicroseconds()` |
| 7 | Pressione a 100 Hz con sovracampionamento ×2, o anello interno a 50 Hz | ×2 a 100 Hz, se il rumore misurato resta sotto ±15 Pa |
| 8 | Dove gira il filtro α-β (5.3) | si decide nella 5.3; il protocollo va bene in tutti e due i casi (se gira sul Mac, `Z` prende un campo velocità) |
| 9 | Soglia di sovrapressione che porta in SAFE | **+5,0 kPa** (era +3,5): a 146 si arriva a +3,6–4,0 kPa. Con il motivo `PRESSIONE` SAFE **ferma** il servo invece di portarlo a 146 |
| 10 | Sensore fermo, riavviato o che non risponde | **SAFE** (`SENSORE`), con il conteggio nella telemetria `A` |
| 11 | Servo all'accensione | **non si muove** (nessun impulso) finché il Mac non manda il primo comando: oggi a ogni riavvio, anche solo riaprendo la porta, saltava a 86 |

Fuori dal protocollo: il ritardo della telecamera (156 ms) supera la soglia di 150 ms del rischio R5; il piano B (webcam
USB) resta da decidere a parte.

### 9.1 Cosa dicono le misure del 1 novembre (per la revisione, Claude)

Le proposte della tabella restano da decidere con Gabriele; qui solo i fatti nuovi che le riguardano.

- **3 · SAFE:** dopo il riequilibrio del 1 novembre P1 **galleggia alla pressione della stanza** (si stacca dal fondo a circa +1,1 kPa). Una «risalita» lo porterebbe al pelo dell'acqua, dove il menisco lo trattiene. Confermata la proposta: SAFE = servo all'estremo che spinge (146), P1 a fondo.
- **4 · `Z` a 60 Hz:** la telecamera ha dato 59 fps per 2 minuti senza interruzioni; il riconoscimento costa 1,5 ms per fotogramma. Latenza misurata alle 20:10: **156 ms** in mediana (138–266), dallo schermo all'arrivo del fotogramma. È l'età tipica di `Z` quando lascia il Mac (più 1–2 ms di riconoscimento): va bene per il campo `età_ms`, ma nel progetto del controllo (fase 4) pesa più dei 66 ms stimati. Il limite «nessuna `Z` nuova da 200 ms» della sezione 6 riguarda gli intervalli tra fotogrammi (al massimo 47 ms misurati), non l'età, e resta valido.
- **5 · Zero della quota:** il programma (`pc/righello.py`) ora misura la quota **sopra il centro del marcatore con P1 fermo sul fondo**, non sopra il fondo interno della bottiglia: è lo zero che si ritrova da solo a ogni sessione. Proposta aggiornata: `Z` in millimetri sopra quella posizione. Il fondo della bottiglia è circa 52 mm più in basso (spiedino).
- **7 · Pressione a 100 Hz:** con il sovracampionamento ×4 a 50 Hz il rumore misurato è **2,5 Pa** (deviazione su 500 letture, 1 novembre). Con ×2 dovrebbe restare sotto 4 Pa, molto sotto i ±15 Pa del criterio: da confermare con una misura nella 2.5.
- **8 · Filtro α-β:** al bordo delle costole della bottiglia il centro del marcatore salta di 35–47 px (circa 1 cm) in un solo fotogramma, perché la rifrazione ne nasconde un pezzo. Il filtro (dove che giri) deve sopportare salti isolati di questa ampiezza.
- **Sezione 6, sovrapressione oltre +3,5 kPa → SAFE:** senza la bottiglia piccola, con il circuito chiuso a 36, a 146 si arriva a **+3,6–4,0 kPa** (1 novembre). Con la proposta «SAFE = servo a 146» la soglia scatterebbe da sola: va alzata (bottiglie e tubi reggono ben di più) oppure SAFE va fermato prima di 146.
- **Nuovo, sezione 6:** il 1 novembre il BMP280 si è riavviato da solo e per 3 minuti ha dato valori fissi (85,51 kPa, 25,30 °C) rispondendo all'identità. Il firmware del banco ora lo riconosce dal registro `ctrl_meas`; nel firmware vero (2.5) un sensore «a riposo» o con valori fissi dovrebbe portare a SAFE e comparire nella telemetria come errore del sensore.

## 10. Firmware 0.2 (5 novembre, Claude, compilato e provato sul Mac, non ancora al banco)

Cosa aggiunge alla versione 1 del protocollo, senza cambiare il formato delle righe:

| Riga | Formato e unità | Note |
|---|---|---|
| `M` | `MANUALE`, `CALIBRAZIONE`, `HOLD`, `SAFE` | CALIBRAZIONE e HOLD si accettano solo fuori da SAFE, con il sensore e la quota fresca e dopo almeno un `S` (servo attivo); HOLD solo se p0 è noto (da CALIBRAZIONE o da `K,E`). Risposte nuove: `NO,M,QUOTA`, `NO,M,SERVO_FERMO`, `NO,M,EQUILIBRIO` |
| `R` | quota voluta in decimi di mm, da 100 a 1700 (1–17 cm) | `NO,R,FUORI_LIMITI` fuori |
| `K,P` | `kp` [°/Pa], `ki` [°/(Pa·s)] | PI della pressione |
| `K,Z` | `kp` [Pa/cm], `ki` [Pa/(cm·s)], `kd` [Pa·s/cm], `n` [1/s] | PID della quota; lo sceglie per HOLD |
| `K,O` | `isteresi` [mm], `ampiezza` [Pa] | On-Off; lo sceglie per HOLD |
| `K,E` | `p0` [Pa, assoluta] tra 90 000 e 110 000 | equilibrio con P1 sul fondo, senza calibrare |
| `T` | `p_rif` = pressione voluta [Pa], `pi_p` [°], `pi_i` [°] | prima valevano 0; in MANUALE e SAFE restano 0 |
| `C` | seq, t_ms, quota_dmm, età_ms, quota_rif_dmm, pid_p, pid_i, pid_d [Pa], p_rif [Pa] | in HOLD, ogni 30 ms (anello esterno a circa 33 Hz) |
| `X` | motivi nuovi: `CALIBRATO` (CALIBRAZIONE → HOLD), `CALIBRAZIONE` (fallita: P1 non si stacca → SAFE), `PARTENZA_BASSA` (9 nov: P1 si stacca nei primi 3 s della discesa → SAFE), `MAC_MUTO`, `TELECAMERA_MUTA`, `PERSO`, `ERRORE` | |

**Guadagni iniziali** (dal progetto in simulazione, `analisi/progetto_controllori.m`): PI 0,02 °/Pa e 0,4 °/(Pa·s);
PID 475 Pa/cm, 11,9 Pa/(cm·s), 400 Pa·s/cm, N = 10; On-Off ±5 mm e ±700 Pa.

**CALIBRAZIONE** (`firmware/src/palombaro/calibrazione.cpp`): +1,5 kPa finché P1 è fermo sul fondo da 3 s (almeno
6 s), poi rampa a −30 Pa/s da +0,6 kPa sopra la pressione di partenza; quando P1 supera 1,5 cm, p0 = pressione voluta
+ 30 Pa/s × 4 s (il tempo che P1 impiega a salire fino a 1,5 cm); se la rampa scende di 3 kPa senza stacco → SAFE.
**Controllo della partenza (9 novembre, decisione di Gabriele):** se P1 supera 1 cm nei primi 3 s della discesa, la
rampa è partita già sotto la soglia (calibrazione avviata con la pressione troppo bassa) e p0 uscirebbe troppo basso:
la calibrazione si annulla → SAFE (`PARTENZA_BASSA`). Si riparte con la pressione poco sopra la soglia.

**Servo:** rampa di 0,7° per ciclo in MANUALE e SAFE (come la 0.1), 2,0° per ciclo (200 °/s) in CALIBRAZIONE e HOLD.

**Decisioni (Gabriele, 9 novembre):**
1. **Errore troppo grande troppo a lungo → SAFE (`ERRORE`): 6 cm per più di 5 s.** Nel gemello il PID resta sotto
   1 cm a regime e un cambio di quota di 5 cm si assesta in circa 3 s: la soglia scatta solo se qualcosa è rotto.
2. **Aggiornamento del 10 novembre (decisione di Gabriele, «sii più chill»): Mac muto dopo 2 s, telecamera muta dopo
   2,5 s.** Al banco l'avvio della registrazione video ha fermato il ponte per 1,15 s e l'iPhone ha avuto pause fino a
   1,9 s; in una pausa il PI della pressione tiene l'ultima pressione voluta e P1 deriva piano (costante di tempo circa
   3 s). La telecamera resta sopra il Mac perché la quota si conta dal fotogramma, qualche ms prima dell'arrivo: con
   soglie uguali un Mac fermo risultava sempre `TELECAMERA_MUTA`. Lo stesso giorno: SAFE non accende più il servo se non
   ha mai ricevuto un comando (prima andava a 146 senza rampa). Storia della soglia della telecamera, prima del 10:
   **Telecamera muta dopo 300 ms** (era 200 ms, decisione del 1 novembre): il 5 novembre l'avvio della registrazione
   video ha fermato i fotogrammi per 184 ms, e il 1 novembre c'è stata una pausa di 256 ms con il Mac fermo; con
   300 ms nessuna delle due porta in SAFE. Con il polo instabile a 0,33 rad/s, 300 ms al buio fanno crescere l'errore
   di circa il 10 %. La soglia è `supervisore::Soglie`; il test `test_telecamera_muta_e_p1_perso` prova 184, 256 e 301 ms.
3. **PID come regolatore predefinito in HOLD** (già così nel firmware: `usaOnOff = false`). Il solo P e il PD della 4.5
   si scelgono con `K,Z` (ki = 0, e kd = 0 per il solo P), l'On-Off con `K,O`.

## 11. Firmware 0.3 (5 dicembre, Claude, caricato sull'ESP32 il 5 dicembre)

Aggiunge alla 0.2 tre cose del piano di chiusura (`docs/piano-chiusura-5-dicembre.md`, storie C1–C3), senza cambiare il
formato delle righe esistenti: la riga `A` ha due campi in fondo.

| Riga | Formato e unità | Note |
|---|---|---|
| `P` | `GRADINI` o `ONDA`, centro [dmm], ampiezza [dmm], periodo [ms] | **solo da HOLD**, con la quota fresca: entra in TRACKING (`X,HOLD,TRACKING,PROFILO`). GRADINI: centro − ampiezza, centro, centro + ampiezza, centro, un periodo ciascuno. ONDA: centro + ampiezza · sin(2π t / periodo) per tre periodi. Alla fine torna in HOLD da solo (`X,TRACKING,HOLD,FINE_PROFILO`) con il riferimento al centro. Tutto il profilo fra 1 e 17 cm, periodo fra 2 e 120 s. Risposte: `OK,P`, `NO,P,FUORI_LIMITI`, `NO,P,SCONOSCIUTO`, `NO,P,<stato>` (non in HOLD), `NO,P,QUOTA` |
| `M` | `TRACKING` | `NO,M,USA_P`: in TRACKING si entra solo con `P` (modello `analisi/supervisore.py --tracking`). `M,HOLD` da TRACKING interrompe il profilo e tiene l'ultimo riferimento |
| `R` | | in TRACKING `NO,R,TRACKING`: il riferimento lo dà il profilo |
| `K,U` | `kp` [°/cm], `ki` [°/(cm·s)], `kd` [°·s/cm], `n` [1/s] | **PID su un anello** (5.2): la quota comanda direttamente il servo, il PI della pressione è spento. Angolo = angolo di equilibrio + PID. Angolo di equilibrio: la retta comando → pressione fissata all'avvio del controllo sul punto in cui si trova il banco (angolo del servo e pressione misurata in quell'istante), con la pendenza `K,G`; dopo l'avvio la pressione non si usa più. Anti-windup sui limiti veri del servo. Lo sceglie per HOLD e TRACKING. Iniziali: i guadagni della cascata divisi per 36 Pa/° (13,2 °/cm, 0,33 °/(cm·s), 11,1 °·s/cm, N = 10) |
| `K,G` | Pa per grado, fra 5 e 500 | pendenza della tabella comando → pressione (4.7); iniziale 36 Pa/° |
| `K,Z`, `K,O`, `K,U` | | se cambiano l'anello esterno in HOLD o TRACKING, il controllo riparte da dove è il servo (come all'avvio) |
| `T` | `pi_p`, `pi_i` | 0 anche con il PID su un anello (PI spento); `p_rif` = 0 |
| `C` | `pid_p`, `pid_i`, `pid_d` | in **gradi** con il PID su un anello, in Pa con la cascata; `p_rif` = 0 con il PID su un anello. Anche in TRACKING |
| `A` | … , `calcolo_max_us`, `calcolo_medio_us` | 5.6: tempo di calcolo del ciclo da 10 ms nell'ultimo secondo, dal risveglio alla fine (righe T e C comprese); carico = medio / 10 000 µs. L'irregolarità del periodo c'era già (`scarto_max_us`, `ritardi`) |
| `V` | `0.3,1` | |

Prove sul Mac: 43 test (`pio test -e protocollo`: 5 nuovi sui profili, 5 sul PID su un anello) e 161 test Python
(`comanda.py` accetta `P`, `K,U`, `K,G`; il ponte registra la quota voluta anche in TRACKING).


## 12. Firmware 0.3.1 (5 dicembre, Claude, caricato sull'ESP32 la sera del 5 dicembre)

**Perché:** il 5 dicembre il banco è a Platania, circa 750 m, con la stanza a **93,7 kPa** invece dei 100,5–101,6 di
Roma. Il progetto deve funzionare **a qualsiasi quota**. Nella 0.3 due limiti erano numeri assoluti pensati per Roma:

- la soglia `PRESSIONE` a 106,5 kPa: a Platania voleva dire +12,8 kPa sopra la stanza invece dei +5 della decisione 9;
- il controllo di plausibilità del sensore, che scartava sotto 90 kPa: a 1000 m, o a Platania con il brutto tempo, il
  sensore sarebbe sembrato guasto e il banco sarebbe andato in SAFE.

**Cosa cambia:**

| Cosa | 0.3 | 0.3.1 |
|---|---|---|
| Pressione della stanza | non misurata | media di 50 letture dopo l'accensione (scartate le prime 10): pronta in circa 0,6 s, riga `# stanza = … Pa (misurata)`. Si può scrivere con `K,S` |
| `PRESSIONE` (SAFE) | oltre 106,5 kPa assoluti | oltre **stanza + 5 kPa** (decisione 9); finché la stanza non è nota resta 106,5 kPa |
| Lettura molto bassa | sotto 90 kPa: `SENSORE` | sotto 70 kPa (circa 3000 m): `SENSORE`; e, nel supervisore, più di **6 kPa sotto la stanza**: `SENSORE` (la siringa ne toglie al massimo circa 4; la firma del chip riavviato del 1 novembre, 85,51 kPa, resta fermata) |
| `K,E` | fra 90 e 110 kPa | fra 70 e 110 kPa |
| `K,S` | — | **nuovo:** `K,S,<Pa>`, pressione della stanza fra 70 e 110 kPa; risposta `OK,K` e riga `# stanza = … Pa (da K,S)` |
| `V` | `0.3,1` | `0.3.1,1` (il protocollo non cambia: nessuna riga nuova, solo un valore di `K`) |

**Attenzione:** la stanza si misura all'accensione con il servo fermo (nessun impulso finché il Mac non manda `S`, `M` o
`E`). Se l'ESP32 si riavvia con il circuito chiuso e in pressione, la stanza esce più alta: controllare la riga
`# stanza` e, se serve, correggerla con `K,S` (il valore si legge con il tubo A staccato).

Prove sul Mac: 47 test (`pio test -e protocollo`: 4 nuovi nel supervisore, con i numeri di Platania e di Roma) e
161 test Python (`comanda.py` accetta `K,S`). Compilato per l'ESP32 (`pio run -e palombaro`).

## 13. Firmware 0.3.2 (7 dicembre, Claude, compilato e provato sul Mac, non ancora caricato)

**Perché.** Il 7 dicembre il gradino di 5 cm (prove della F5) supera il 20 % di sovraelongazione: 35 % con la
cascata, 31 % col PID su un anello. Il derivativo è già sulla misura: il colpo viene dal **proporzionale** e dal
feedforward. Al gradino il riferimento salta di 5 cm in un colpo solo, il PID chiede 475 Pa/cm × 5 cm (tagliato a
2000 Pa) più i 490 Pa del feedforward, la siringa scatta e P1 parte troppo veloce.

**Cosa.** Un **prefiltro del primo ordine** sul riferimento, 1/(1 + τs), solo in HOLD: il PID (o l'On-Off) e il
feedforward vedono un riferimento che arriva in qualche secondo invece che a scalino. È il «PID a due gradi di
libertà con prefiltro»: la risposta ai disturbi non cambia (il prefiltro non è nell'anello), cambia solo quella ai
cambi di riferimento. Scartato il peso sul riferimento (b < 1 sul proporzionale): con questo schema il PID dà una
correzione sopra il feedforward, e con b < 1 l'integrale, lentissimo (Ki/Kp ≈ 0,025 /s), dovrebbe recuperare da
solo kp·(1 − b)·Δr: una coda lunga, peggio dei 10 s di assestamento.

| Cosa | 0.3.1 | 0.3.2 |
|---|---|---|
| `K,F` | — | **nuovo:** `K,F,<τ s>`, fra 0 e 10 s; risposta `OK,K` e riga `# prefiltro del riferimento: tau = … s`. All'accensione τ = 0 (spento): **senza `K,F` il firmware fa esattamente come la 0.3.1** |
| HOLD | il PID vede `R` subito | il PID vede `R` passato dal prefiltro (Eulero all'indietro, Ts = 30 ms); all'avvio del controllo il riferimento filtrato parte dalla quota misurata |
| TRACKING | profilo com'è | uguale: il profilo non passa dal prefiltro (l'onda non deve arrivare in ritardo); il prefiltro lo segue, così tornando in HOLD riparte dall'ultimo punto del profilo |
| Riga `C` | `h_rif` | invariata: `h_rif` è il riferimento **chiesto** (non filtrato), le metriche misurano il gradino su quello; `pid_p` è calcolato sull'errore dal riferimento filtrato |
| Supervisore | errore dal riferimento | errore dal riferimento filtrato (con τ ≤ 10 s non cambia la regola dei 6 cm per 5 s) |

**Al banco (7 dicembre, una prova per τ):** τ = 0 → 23 % / 13,6 s (cascata) e 35 % / non assestato (PID); τ = 1 s →
27 % / 7,5 s e 12 % / 4,5 s; **τ = 2 s → 8 % / 5,0 s e 4 % / 4,6 s**. Gabriele ha scelto **τ = 2 s** per la campagna
(valore normale di `pc/campagna.py`).

Con τ = 1 s il riferimento fa il 63 % del gradino in 1 s e il 90 % (la fascia di ±5 mm su 5 cm) in 2,3 s; con
τ = 2 s in 4,6 s: c'è posto nei 10 s di assestamento. Il τ si sceglie al banco (prove di gradino con τ = 0, 1, 2 s).
La campagna lo manda a ogni prova: `pc/campagna.py … --prefiltro <τ>` (sempre `K,F`, anche 0, così un τ rimasto da
prima non vale; con τ > 0 il nome della prova finisce con `_tau<ms>ms`).

Test: 51 del firmware (4 nuovi sul prefiltro), 232 Python (`comanda.py` accetta `K,F`; la campagna manda `K,F`).
Compilato per l'ESP32 (`pio run -e palombaro`).

## 14. Firmware 0.3.3 (7 dicembre, Claude, caricato sull'ESP32 alle 16:09)

**Perché.** La 5.2 (cascata contro PID su un anello) ha bisogno di un disturbo **sempre uguale**: la stretta a mano
cambiava ogni volta (picchi di +1,4 e +4,4 kPa) e il colpetto non fa uscire P1 dalla fascia di ±1 cm. Gabriele ha
scelto la strada A: il disturbo lo dà la scheda.

| Cosa | 0.3.2 | 0.3.3 |
|---|---|---|
| `D` | — | **nuovo:** `D,<decimi di grado>,<durata ms>`, solo in HOLD; ±300 decimi (±30°), da 100 a 10 000 ms. Per la durata somma i gradi al comando del servo, **dopo** il controllore (PI della cascata o PID su un anello). Risposte `OK,D` e riga `# disturbo sul servo: …`; `NO,D,FUORI_LIMITI`, `NO,D,<stato>` fuori da HOLD |
| Cambio di stato | — | ogni cambio di stato ferma il disturbo (in SAFE il servo va subito a 146) |

Positivo = più pressione = P1 scende. Il disturbo entra nell'anello della pressione: con la cascata il PI vede subito
l'errore di pressione e lo toglie in qualche decimo di secondo; col PID su un anello lo corregge solo l'anello della
quota, quando P1 si è già mosso. È la tesi della 5.2 messa alla prova con lo stesso disturbo per tutti e due.

Lato Mac: `pc/comanda.py` accetta `D`; `pc/campagna.py` ha lo scenario **`spinta`** (P1 a 7 cm, dopo 20 s
`D,150,2000`: +15° per 2 s, circa +450 Pa), che nella campagna finale prende il posto di `schiaccia` (che resta
disponibile con `--scenari`). Nella stessa versione della campagna: prima di ogni prova On-Off P1 va sul fondo, si
ricalibra e l'On-Off si centra a p0 + 250 Pa (l'On-Off non ha integrale; P1 si alleggerisce durante la sessione).

Test: 54 del firmware (3 nuovi sul disturbo), 234 Python.
