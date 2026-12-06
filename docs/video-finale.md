# Video finale (sottofase 6.3): scaletta, riprese e montaggio

Preparato da Claude il 6 dicembre 2026, lontano dal banco. **Nessuna ripresa è ancora fatta.**

- **Uscita:** `media/video-finale.mp4`, 1920 × 1080, 30 fps, **2:45 circa**.
- **Fatto quando:** il video si capisce **senza audio**. Ogni scena ha il suo testo scritto sopra, e i numeri compaiono sullo schermo.
- **Contenuto richiesto dal piano:** instabilità, On-Off, PID, cascata, disturbi, emergenza.

## 1. Scaletta (circa 168 s)

| # | Tempo | Durata | Cosa si vede | Testo a schermo | Sorgente |
|---|---|---|---|---|---|
| 1 | 0:00 | 8 s | Cartello del titolo | «Palombaro di Cartesio controllato» | slide 1 della presentazione, esportata in PNG |
| 2 | 0:08 | 17 s | Il banco intero: bottiglia, siringa, servo, iPhone | «Una siringa mossa da un servo cambia la pressione nella bottiglia» | `media/m4-video/assets/esterno.mp4` (c'è già) oppure ripresa **R1** |
| 3 | 0:25 | 20 s | P1 lasciato a metà con il servo fermo: scappa verso il fondo o verso l'alto | «Senza controllo P1 non sta fermo: l'equilibrio è instabile» | ripresa **R2** |
| 4 | 0:45 | 20 s | On-Off: P1 oscilla di ±4,5 cm attorno alla quota voluta | «On-Off: tiene P1 vicino alla quota, ma oscilla sempre» | **R3** con i numeri sopra |
| 5 | 1:05 | 25 s | Cascata: gradino da 5 a 10 cm | «PID in cascata: gradino di 5 cm in 5,5 s, poi fermo entro pochi millimetri» | **R4** con i numeri sopra |
| 6 | 1:30 | 25 s | Bottiglia schiacciata con la mano: prima il PID su un anello, poi la cascata, affiancati | «Disturbo: la cascata lo ferma nell'anello della pressione» | **R5** e **R6** affiancate |
| 7 | 1:55 | 20 s | Mano davanti alla telecamera: la scheda va in SAFE e P1 va a fondo | «Emergenza: se la misura manca, la scheda va in sicurezza da sola» | **R7** con i numeri sopra |
| 8 | 2:15 | 25 s | Tabella dei criteri con i verdetti della campagna | «Risultati della campagna finale» | `dati/finale/criteri.md` o `criteri.png` di `pc/rapporto_finale.py`, oppure una slide |
| 9 | 2:40 | 8 s | Cartello finale | nome, corso, anno | slide finale |

**Testo a schermo:**
- nelle scene 4–7 è il titolo che `pc/video_esperimento.py` disegna sopra il video, con l'opzione `--titolo`. Lo stesso script mostra quota, pressione e comando del servo, con i grafici della prova;
- nelle scene 1, 8 e 9 il testo sta nel cartello;
- nelle scene 2 e 3 serve un cartello di 3 s prima della ripresa, oppure va scritto nella ripresa stessa con `video_esperimento.py`, se è registrata con la telecamera del banco.

## 2. Riprese da fare al banco

> **Attenzione, da non fare durante la campagna.** Il pulsante «Registra» del pannello Telecamera della dashboard apre anche un file di esperimento nel ponte (`<giorno>_prova_NN.csv`). Il ponte tiene **un solo esperimento aperto alla volta**, quindi chiude il CSV della prova di campagna in corso (`pc/bridge.py`, `apri_esperimento`).
>
> Le riprese si fanno **dopo la campagna**, come prove dimostrative a parte: hanno il loro CSV e quindi possono avere i numeri sopra.

Come si registra con la telecamera del banco: pannello Telecamera della dashboard, **«Registra»** (2 minuti). Escono:
- `dati/<giorno>/telecamera/<giorno>_postazione_NN.mp4`, con il suo `_fotogrammi.csv`;
- nella stessa cartella del giorno, il CSV dell'esperimento.

Le riprese «esterne» (R1) si fanno con un secondo telefono in orizzontale, 1080p a 30 fps, fermo su un appoggio.

| Ripresa | Stato e comandi | Cosa fare | Durata | Finito quando |
|---|---|---|---|---|
| **R1** esterno (se serve nuova) | qualsiasi | secondo telefono a circa 1 m, inquadra bottiglia, siringa, servo e iPhone | 30 s | si vedono tutti i pezzi e il servo che si muove |
| **R2** instabilità | MANUALE, servo al comando di chiusura (oggi 86) | portare P1 a metà colonna con il servo, poi lasciare il servo fermo e registrare | 60 s | P1 arriva da solo al fondo o in cima |
| **R3** On-Off | `K,P,0.03,0.2`, `K,O,5,1000`, HOLD a 7 cm | registrare dopo 10 s di HOLD | 60 s | almeno 3 cicli completi |
| **R4** cascata | `K,P,0.03,0.2`, `K,Z,475,11.9,400,10`, HOLD a 5 cm | a 20 s dalla partenza mandare `R,1000` (10 cm) | 60 s | gradino e 30 s fermo a 10 cm |
| **R5** disturbo, PID su un anello | `K,G,30.2`, `K,U,15.73,0.394,13.25,10`, HOLD a 7 cm | a 20 s schiacciare la bottiglia con la mano per 3 s, sempre nello stesso punto | 60 s | P1 è tornato alla quota |
| **R6** disturbo, cascata | come R4, HOLD a 7 cm | stessa stretta di R5, stessa mano, stesso punto | 60 s | P1 è tornato alla quota |
| **R7** emergenza | cascata in HOLD a 7 cm | a 15 s coprire la telecamera con la mano: P1 «perso» → SAFE | 40 s | la dashboard mostra SAFE e P1 è sul fondo; poi «Esci da SAFE» |

Dopo R7 si torna in MANUALE con «Esci da SAFE» e si rifà CALIBRAZIONE prima di altre prove.

## 3. Montaggio

### Strada A, solo ffmpeg (provata il 6 dicembre su un video della M4)

Comandi da lanciare dalla cartella del progetto, con i video in `media/video-finale/`. Ogni pezzo diventa un MP4 con la stessa misura e gli stessi fps, poi si uniscono senza ricodificare.

1. **Numeri sopra il video** (R3–R7). Usare la pressione della stanza del giorno (a Platania 93,66 kPa):

   ```bash
   .venv/bin/python pc/video_esperimento.py dati/<giorno>/telecamera/<giorno>_postazione_NN.mp4 dati/<giorno>/<giorno>_prova_NN.csv media/video-finale/04-onoff-grezzo.mp4 --riferimento-kpa 93.66 --titolo "On-Off: tiene P1 vicino alla quota, ma oscilla sempre"
   ```

2. **Taglio e formato comune.** `-ss` e `-to` sono i secondi di inizio e fine del pezzo da tenere. Per accelerare, mettere `setpts=PTS/2,` all'inizio di `-vf` (doppia velocità):

   ```bash
   ffmpeg -y -ss 12 -to 32 -i media/video-finale/04-onoff-grezzo.mp4 -vf "scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=black,fps=30,format=yuv420p" -c:v libx264 -crf 20 -an media/video-finale/04.mp4
   ```

3. **Cartelli da un'immagine.** Esportare la slide come PNG da PowerPoint o Keynote, con File → Esporta:

   ```bash
   ffmpeg -y -loop 1 -t 8 -i media/video-finale/titolo.png -vf "scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=black,fps=30,format=yuv420p" -c:v libx264 -crf 20 -an media/video-finale/01.mp4
   ```

4. **Due riprese affiancate** (scena 6: R5 a sinistra, R6 a destra), ognuna ridotta a metà larghezza:

   ```bash
   ffmpeg -y -i media/video-finale/06-anello.mp4 -i media/video-finale/06-cascata.mp4 -filter_complex "[0:v]scale=960:-2,pad=960:1080:0:(oh-ih)/2[a];[1:v]scale=960:-2,pad=960:1080:0:(oh-ih)/2[b];[a][b]hstack,fps=30,format=yuv420p" -c:v libx264 -crf 20 -an media/video-finale/06.mp4
   ```

5. **Unione.** Scrivere in `media/video-finale/lista.txt` una riga per pezzo, nell'ordine della scaletta (`file '01.mp4'`, `file '02.mp4'`, …), poi:

   ```bash
   ffmpeg -y -f concat -safe 0 -i media/video-finale/lista.txt -c copy media/video-finale.mp4
   ```

6. **Controllo.** La durata deve essere fra 150 e 180 s:

   ```bash
   ffprobe -v error -show_entries format=duration -of csv=p=0 media/video-finale.mp4
   ```

   Poi guardarlo **senza audio**: ogni scena si deve capire dal solo testo.

**Limite:** l'ffmpeg di questo Mac non ha `drawtext` (né `subtitles`), quindi non può scrivere testo sul video. Il testo viene dai cartelli o da `video_esperimento.py`.

### Strada B, la produzione dell'11 novembre (più curata, con voce)

In `produzione_video_2026-11-11/` (fuori da git) c'è un progetto HyperFrames con tre film già montati il 10 novembre e il suo README.
- Il **divulgativo** (2:54) copre già oggetto, instabilità, meccanica, misura, PID e gradino.
- Mancano On-Off, cascata, disturbo ed emergenza, e i numeri sono quelli del 10 novembre.

Aggiornarlo vuol dire:
- cambiare le riprese in `script/prepara.py` (righe con `banco.mp4` ed `esterno.mp4`);
- aggiungere le scene in `script/componi.py`;
- rigenerare la voce e renderizzare, come spiega quel README.

Va scelta solo se c'è tempo: la strada A basta per il «Fatto quando».

## 4. Da decidere (Gabriele)

1. Strada A o B per il montaggio.
2. Se la campagna debba registrare anche il video di ogni prova da sola. Oggi non lo fa, e il pulsante «Registra» durante la campagna rovinerebbe il CSV della prova: servirebbe una modifica a `pc/campagna.py` e al ponte. **Proposta prudente: no, riprese a parte dopo la campagna.**
