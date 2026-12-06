# Presentazione per il prof. Giuseppi (6 dicembre 2026)

File: **`palombaro-presentazione.pptx`** (10 slide, 16:9, con le note del relatore sotto ogni slide).

Preparata da Claude mentre Gabriele era lontano. Contiene **solo i temi del corso** di Automazione, presi dal programma (`Desktop/Automazione/Slide + appunti/programma e obiettivi.pdf`), con i nomi delle lezioni:
- RMPO, EDF e fattore di utilizzazione dalla 8c;
- hard e soft real-time dalla 8a;
- automi e reti di Petri dalla 13 ED.

In alto a sinistra di ogni slide c'è il modulo del corso a cui si collega.

| # | Slide | Modulo del corso |
|---|---|---|
| 1 | Titolo | — |
| 2 | Il problema: impianto instabile, un solo ingresso, criteri di successo | — |
| 3 | Tre livelli: supervisione (Mac), controllo (ESP32), campo | Architetture di controllo |
| 4 | Task periodici 10 e 30 ms, armonici; U ≤ 0,185 contro il limite di RMPO | Sistemi real-time e scheduling |
| 5 | Catena della telecamera e ritardo di circa 175 ms; margini a 60 e 30 fps | Sistemi real-time |
| 6 | Schema a blocchi della cascata e scelte del PID digitale | PID digitali |
| 7 | Disturbo: cascata 3,2 mm contro PID su un anello 15,2 mm (gemello) | Reiezione dei disturbi |
| 8 | Supervisore: automa e sette proprietà della rete di Petri | Sistemi a eventi discreti |
| 9 | M4 del 5 dicembre: grafico vero della prova e criteri rispettati | Risultati |
| 10 | Cosa è fatto e cosa manca alla consegna | — |

## Da controllare prima di presentarla (Gabriele)

- **Aprirla in PowerPoint o Keynote e scorrerla.** Claude l'ha vista solo con l'anteprima di macOS (Quick Look), che non disegna i due grafici nativi:
  - slide 5: margini di fase;
  - slide 9: quota della prova M4.

  I grafici superano il validatore e i dati ci sono (185 punti, uno ogni 0,5 s), ma non sono stati visti disegnati.
- Le slide 7 e 10 contengono cose ancora da fare: il risultato della 5.2 è del gemello, non del banco. Dopo la campagna conviene sostituire il grafico della slide 7 con quello vero e aggiornare la slide 10.
- Il ritardo di 175 ms è una stima, misurata nella 5.6: va corretto lì se la misura dice altro.

## Come rigenerarla

Lo script è `crea-presentazione.cjs`. I dati del grafico della slide 9 sono in `m4-pid.json`: `[tempo_s, quota_cm, quota_voluta_cm]`, tolti ogni 0,5 s da `dati/2026-12-05/2026-12-05_m4-pid_01.csv`.

pptxgenjs non fa parte del progetto: va installato in una cartella a parte, per esempio:

```bash
mkdir -p /tmp/pptx && cd /tmp/pptx && npm init -y && npm install pptxgenjs@3
```

```bash
NODE_PATH=/tmp/pptx/node_modules node docs/presentazione/crea-presentazione.cjs
```

Senza la variabile `APPLY_THEME` (il percorso di `apply_theme.js` della skill pptx di Claude) il file esce con i colori standard di Office al posto del bordeaux.
