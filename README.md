# Palombaro di Cartesio controllato

Un diavoletto di Cartesio (P1) in una bottiglia PET da 1,5 L, tenuto a una quota scelta da un controllore in retroazione. Confronto sperimentale fra On-Off, PID su un anello e PID in cascata. Progetto del corso di Automazione, prof. Alessandro Giuseppi, Sapienza, dicembre 2026.

```
iPhone (Continuity Camera) ──Wi-Fi──► Mac: pc/telecamera.py ──UDP──► pc/bridge.py ──USB──► ESP32 (firmware/)
                                         quota di P1                ponte e registro      anelli 100 Hz e 30 Hz,
                                                                                          supervisore, BMP280
            pc/dashboard (browser, http://localhost:8780) ◄── registro                           │
                                                                                     servo MG996R ─► siringa 20 ml
                                                                                                 ─► pressione ─► P1
```

## Cartelle

| Cartella | Cosa contiene |
|---|---|
| `firmware/` | progetto PlatformIO per l'ESP32 (ambiente `palombaro`; test del protocollo e del controllo in `protocollo`) |
| `pc/` | Python: telecamera e riconoscimento di P1, ponte seriale, dashboard, campagna di prove, metriche, verdetti, video |
| `analisi/` | MATLAB e Simulink: modello, identificazione, progetto dei controllori, gemello, margini |
| `dati/` | un giorno per cartella (`dati/AAAA-MM-GG/`): registri, CSV delle prove, video della telecamera |
| `relazione/` | capitoli della relazione in Markdown |
| `docs/` | protocollo seriale, guide, presentazione, scaletta del video, checklist di consegna |
| `hardware/` | collegamenti, tarature, CAD del supporto del servo e del supporto dell'iPhone |
| `media/` | video delle milestone |
| `landing/` | pagina del progetto con la simulazione e l'avanzamento |
| `tests/` | test Python e della landing |

Stato, decisioni e mappa dettagliata dei file: **`MEMORIA.md`**.

## Una volta sola: preparazione del Mac

```bash
python3 -m venv .venv && .venv/bin/pip install -r pc/requirements.txt
```

Servono anche:
- **PlatformIO**, per caricare il firmware;
- **ffmpeg**, per i video;
- facoltativi: **MATLAB** per `analisi/` e **Node** per CAD e landing.

Prima di tutto, `Terminal.app` deve avere il permesso della telecamera: Impostazioni di Sistema → Privacy e sicurezza → Fotocamera.

## Come si avvia tutto al banco

Tutti i comandi si lanciano dalla cartella del progetto. `<giorno>` è la data di oggi, per esempio `2026-12-07`.

1. **Banco.** Scheda collegata al Mac con il cavo USB-C **dati** (quello nuovo: il vecchio porta solo corrente). Alimentatore del servo acceso. Circuito aperto e P1 nella bottiglia.
2. **Firmware**, solo se è cambiato. Dalla cartella `firmware`:

   ```bash
   pio run -e palombaro -t upload --upload-port /dev/cu.usbserial-0001
   ```

3. **Cartella del giorno e ponte.** Il ponte è l'unico programma che apre la porta della scheda:

   ```bash
   mkdir -p dati/<giorno> && nohup .venv/bin/python pc/bridge.py dati/<giorno>/<giorno>_bridge.log dati/<giorno>/comandi.txt > dati/<giorno>/bridge.out 2>&1 &
   ```

4. **Dashboard**, poi aprire http://localhost:8780:

   ```bash
   nohup .venv/bin/python pc/dashboard/server.py --registro dati/<giorno>/<giorno>_bridge.log > dati/<giorno>/dashboard.out 2>&1 &
   ```

5. **Telecamera**, in **Terminal.app** (ha il permesso della telecamera). iPhone in carica, sbloccato una volta, risparmio energetico spento:

   ```bash
   .venv/bin/python pc/telecamera.py
   ```

   Dopo 5 s il programma controlla gli fps. Se scrive «telecamera a 30 fps invece di 60»:
   - chiudere il programma e riavviare il Mac;
   - controllare con `.venv/bin/python pc/misura_fps.py`;
   - se restano 30, ricollegare l'iPhone.

   Nella dashboard, pannello Telecamera: colonna, riferimento e zero, come a ogni sessione.
6. **Chiusura del circuito.** Dalla pressione della stanza e dalla soglia di distacco di P1 (`hardware/taratura-palombaro.md`), il comando a cui chiudere il tappo:

   ```bash
   .venv/bin/python pc/chiusura.py --stanza 93.66 --soglia 93.06
   ```

   Il 5 dicembre a Platania il risultato era **86**. Servo a quel comando dalla dashboard, poi chiudere il tappo.
7. **Guadagni e calibrazione.** A ogni avvio della scheda il PI della pressione va rimandato. Poi CALIBRAZIONE, che trova p0 e passa da sola in HOLD:

   ```bash
   .venv/bin/python pc/comanda.py "K,P,0.03,0.2" "M,CALIBRAZIONE"
   ```

8. **Campagna finale.** Serve il firmware **0.3.3**. A ogni prova la campagna manda `K,F,2`, il prefiltro del riferimento con τ = 2 s (deciso il 7 dicembre: gradino all'8 % con la cascata e al 4 % col PID, invece di 35 % e 31 %; `--prefiltro 0` lo spegne). Il disturbo della 5.2 lo dà la scheda (scenario `spinta`, `D,150,2000`); prima di ogni prova On-Off la campagna porta P1 sul fondo e ricalibra da sola. Gabriele interviene solo per il colpetto, chiamato a voce. Prima si guarda la sequenza a vuoto (45 prove, circa 81 minuti), poi si lancia davvero:

   ```bash
   .venv/bin/python pc/campagna.py dati/<giorno> --a-vuoto
   ```

   ```bash
   .venv/bin/python pc/campagna.py dati/<giorno>
   ```

   Nelle prove «colpetto» e «schiaccia» la campagna chiede il disturbo a voce e sullo schermo. Durante la campagna **non** si usa il pulsante «Registra» della telecamera: chiuderebbe il CSV della prova, vedi `docs/video-finale.md`.
9. **Verdetti sui criteri del foglio A4.** Il rapporto prende **tutti** i CSV della cartella che gli si dà, quindi prima si copiano in `dati/finale/` solo le prove della campagna e il loro indice. Poi scrive `criteri.md` e le figure:

   ```bash
   mkdir -p dati/finale && cp dati/<giorno>/*campagna* dati/finale/
   ```

   ```bash
   .venv/bin/python pc/rapporto_finale.py dati/finale
   ```

10. **Fine sessione:**
    - dalla dashboard, MANUALE e servo a 86;
    - Ctrl+C nella finestra della telecamera;
    - fermare ponte e dashboard:

      ```bash
      pkill -f pc/dashboard/server.py; pkill -f pc/bridge.py
      ```

**Se la scheda va in SAFE:** il motivo è nella riga `X` del registro (e nella dashboard). Dopo aver tolto la causa, «Esci da SAFE», poi di nuovo il passo 7. Il sensore si stacca se si muove il filo rosso (3V3) del suo cavo.

## Test

| Cosa | Comando |
|---|---|
| Python | `.venv/bin/python -m unittest discover -s tests` |
| Firmware (sul Mac, senza scheda) | `cd firmware && pio test -e protocollo` |
| Landing | `node --test tests/` |

## Altri documenti

- Protocollo Mac–ESP32: `docs/protocollo.md`
- Presentazione per il professore: `docs/presentazione/`
- Video finale (scaletta, riprese, montaggio): `docs/video-finale.md`
- Checklist di consegna: `docs/checklist-consegna.md`
- Guadagni e previsioni a Platania: `analisi/guadagni-platania.md`
