# Checklist di consegna (sottofase 6.7, M6: domenica 13 dicembre 2026)

Preparata da Claude il 6 dicembre. Si spunta alla consegna interna; dal 14 al 31 dicembre solo correzioni, niente funzioni nuove.

## 1. Risultati sui criteri del foglio A4

Valori presi da `dati/finale/criteri.md`, scritto da `pc/rapporto_finale.py`.

- [ ] RMS della quota a regime **< 5 mm** su 3 quote, per ogni controllore (scenario «quote»)
- [ ] Gradino di 5 cm: assestamento **< 10 s** e sovraelongazione **< 20 %** (scenario «gradino»)
- [ ] Disturbo recuperato in **< 10 s** (scenari «colpetto» e «schiaccia»)
- [ ] Fail-safe verso SAFE: prova di emergenza a parte (ripresa R7 di `docs/video-finale.md`), descritta a mano nella relazione
- [ ] TRACKING (onda): RMS ed errore massimo riportati, senza soglia
- [ ] Confronto On-Off / PID su un anello / cascata con 3 ripetizioni: media e verdetto per criterio

## 2. Dati

- [ ] `dati/finale/` con i CSV delle 45 prove, `campagna_indice.csv` e `.md`, `criteri.md`, `figure/`
- [ ] Ogni prova scartata spiegata nell'indice (motivo: SAFE, P1 non fermo alla partenza, …)
- [ ] Registri della seriale delle giornate di campagna compressi (`.log.gz`), come gli altri giorni
- [ ] Le prove M4 del 5 dicembre (`dati/2026-12-05/*_m4-*.csv`) restano dove sono: la relazione le cita

## 3. Codice

- [ ] Test Python verdi: `.venv/bin/python -m unittest discover -s tests`
- [ ] Test del firmware verdi: `cd firmware && pio test -e protocollo`
- [ ] Firmware nel repository uguale a quello caricato: la versione nella riga `#` all'avvio coincide con `firmware/src/`
- [ ] Guadagni finali scritti in `pc/campagna.py` (`CONTROLLORI`) e nella relazione, uguali fra loro
- [ ] `README.md` nella radice: avvio provato da capo almeno una volta seguendo solo il README
- [ ] Niente file personali o di prova nel pacchetto: `brag-output/`, `firmware/.vscode/`, `hardware/cad-semplice/` e `produzione_video_2026-11-11/` restano fuori, se non deciso diversamente

## 4. Video

- [ ] `media/video-finale.mp4`, 2:30–3:00, 1920 × 1080 (`docs/video-finale.md`)
- [ ] Contiene instabilità, On-Off, PID, cascata, disturbo, emergenza
- [ ] Si capisce **senza audio** (guardato una volta col volume a zero)

## 5. Relazione

- [ ] Capitoli in `relazione/` aggiornati con il supporto stampato, Platania, il firmware 0.3.1 e i risultati della campagna
- [ ] PDF della relazione (modello LaTeX del corso), solo quando Gabriele lo chiede
- [ ] Figure della campagna inserite, con didascalie che dicono condizioni e data

## 6. Presentazione e demo

- [ ] `docs/presentazione/palombaro-presentazione.pptx` aperta in PowerPoint o Keynote e controllata, soprattutto i grafici delle slide 5 e 9
- [ ] Slide 7 e 10 aggiornate con i risultati della campagna
- [ ] Prova generale della demo (6.6): banco operativo in < 15 min partendo dalla borsa; piano B = video. **Da decidere se fa parte della consegna**

## 7. Ultimo controllo

- [ ] `MEMORIA.md` aggiornato (M6 nel § 3, decisioni nel § 7)
- [ ] `git status` pulito per i file del progetto, ultimo commit con push su `main`
- [ ] Pacchetto per il prof: relazione PDF, link al repository o archivio del codice, `dati/finale/`, video. La modalità di consegna è quella decisa nella 0.3
