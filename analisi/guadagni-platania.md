# Guadagni e previsioni col supporto stampato, a Platania (6 dicembre 2026)

> Lavoro di Claude al computer, lontano dal banco. Scopo: partire dalle prove D (5.1, 5.2) e dalla campagna con
> guadagni già controllati. Programmi: `analisi/margini_platania.m` (modello lineare, uscita in
> `margini_platania.txt`) e `analisi/gemello_platania.m` (gemello non lineare, uscita in
> `analisi/gemello-f4/platania/`, giudicata da `pc/rapporto_finale.py`).

## 1. Cosa è cambiato nei modelli

| Grandezza | Prima (10 nov, Roma) | Ora (5 dic, Platania) | Da dove |
|---|---|---|---|
| Pressione per grado | 25 Pa/° (0,16 ml/°) | **31 Pa/°** nei gradini (retta 26–156: 30,2) | A4–A5, 4.4 |
| Gioco del servo | 22° | **2,3°** | A5 |
| Servo vero | segue il comando | **parte 0,06 s dopo, al più 80°/s** | identificato sui 4 gradini della 4.4 (sotto) |
| Limiti del servo | 36–146 | **26–156** | A3 |
| Stanza, p0 | 101,6 / 101,5 kPa | **93,66 / 93,27 kPa** | 5 dic |
| Telecamera | 60 fps, 156 ms | **30 fps, circa 175 ms (stima)** | da misurare nella 5.6 |
| Perdita | costante di 90 min | **circa 15 ore** (98,9 % dopo 10 min) | A5 |

Nel gemello (`analisi/crea_gemello.m`) sono entrati tre parametri nuovi: ritardo e velocità vera del servo, e il
**PID su un anello** (`K,U`) accanto alla cascata. Con i valori di base il gemello vecchio dà esattamente le stesse
simulazioni (controllato: differenza 0 sulla quota).

**Il servo, identificato.** Nei gradini di ±391 Pa della 4.4 il comando sale con la rampa del firmware (200°/s) fino a
circa +20°, ma per circa 0,10 s la pressione non si muove; poi sale in circa 0,07 s e si ferma senza quasi superare il
valore voluto. Una simulazione dell'anello della pressione (PI, rampa, ritardo, velocità, gioco) riproduce i quattro
gradini con un errore quadratico medio di **26 Pa** con ritardo 0,06 s e velocità 80°/s (18 Pa aggiungendo una costante
di tempo di 0,08 s, che il gemello non ha). Un ritardo puro senza limite di velocità dava 61 Pa e il 30 % di
sovraelongazione.

## 2. Il gemello contro il banco (stesse prove del 5 dicembre)

| Prova | Banco | Gemello | Lineare (30 fps) |
|---|---|---|---|
| 4.4, PI 0,03 / 0,2: assestamento, sovraelongazione | 0,17–0,20 s, 5–9 % | 0,31 s, 15–18 % | 0,64 s, 25 % |
| 4.5, PID 475 / 11,9 / 400: assestamento, sovraelongazione | 5,5 s, 17 % | 2,1 s, 5 % | 1,9 s, 32 % |
| 4.5, PD 475 / 0 / 400 | 5,2 s, 21 % | 3,5 s, 2 % | 1,9 s, 32 % |
| RMS a regime (PID / PD) | 2,5 / 2,0 mm | 0,7 / 0,4 mm | — |
| Oscillazione lenta (PID) | 4,3 mm, 8,2 s | nessuna | — |

**Come leggerlo.** Sull'anello della pressione il gemello è un po' più lento e più oscillante del vero (prudente).
Sull'anello della quota è **ottimista**: al banco c'è un'oscillazione di circa 4 mm con periodo di 8 s, e dei «buchi»
di misura di circa 4 mm (quota che salta giù e torna, a 73–90 s della prova del PID) che il gemello non ha. Il
gemello serve quindi a **confrontare i controllori fra loro**, non a prevedere i numeri assoluti della campagna.

## 3. Margini (modello lineare, P1 a Platania, polo instabile 0,35 rad/s)

| Schema, guadagni | 60 fps | 30 fps |
|---|---|---|
| Cascata, PID della M4 (475 / 11,9 / 400, N = 10) | 41°, 7,8 dB | 39°, 7,0 dB |
| PID su un anello, `K,U,15.73,0.394,13.25,10` (`K,G,30.2`) | 41°, 6,4 dB | 38°, 5,7 dB |
| PID su un anello, `K,U,13.25,0.394,13.25,10` | 47°, 6,8 dB | 44°, 6,1 dB |

Passare da 60 a 30 fps costa circa **2–3° di margine di fase** e 1 dB di margine di guadagno: si può lavorare a 30 fps.

## 4. La campagna nel gemello (cascata, PID su un anello, On-Off)

| Criterio | Cascata | PID su un anello | On-Off ±1000 Pa |
|---|---|---|---|
| RMS a regime su 3 quote | 0,8 mm ✅ | 0,9 mm ✅ | 36 mm ❌ |
| Gradino 5 cm: assestamento / sovraelongazione | 2,1 s / 5 % ✅ | 2,1 s / 5 % ✅ | non assestato ❌ |
| Onda (TRACKING): RMS / massimo | 1,7 / 3,8 mm | 1,6 / 4,0 mm | 36 / 59 mm |
| **Bottiglia schiacciata (3 ml per 2 s, +0,8 kPa)** | **3,2 mm, rientro in 3,4 s** | **15,2 mm, rientro in 12 s** | — |

Figure: `analisi/gemello-f4/platania/figure/` (tutti e tre) e `analisi/gemello-f4/platania/senza-onoff/figure/`
(solo i due PID, per vedere il disturbo). Il modello lineare dà lo stesso ordine di grandezza (1,9 contro 13,6 mm).

**È la tesi della 5.2 in numeri:** con gli stessi guadagni d'anello i due PID inseguono la quota allo stesso modo, ma
la cascata ha un anello interno che vede il disturbo di pressione subito, prima che P1 si muova; il PID su un anello
lo scopre solo dalla telecamera, 175 ms dopo e quando P1 è già partito.

## 5. Guadagni consigliati per le prove D

| Prova | Comandi | Perché |
|---|---|---|
| 5.1 e 5.2, cascata | `K,P,0.03,0.2` · `K,Z,475,11.9,400,10` | quelli della M4, provati al banco; il gemello e il lineare li danno stabili a 30 fps (39°) |
| 5.1 e 5.2, PID su un anello | `K,G,30.2` · `K,U,15.73,0.394,13.25,10` | stesso guadagno d'anello della cascata: il confronto della 5.2 cambia solo lo schema. Se oscilla: `K,U,13.25,0.394,13.25,10` (44°) |
| On-Off | `K,P,0.03,0.2` · `K,O,5,1000` | vedi sotto: **±1000 Pa, deciso da Gabriele il 7 dicembre** |

**On-Off, ampiezza (decisa da Gabriele il 7 dicembre: ±1000 Pa).** Nel gemello a 30 fps, con isteresi 5 mm:
±300 Pa → a 10 cm P1 cade sul fondo e non si stacca più; ±500 Pa → ciclo di circa ±2,4 cm; ±700 → ±3,3 cm;
±1000 → ±4,5 cm. Per staccare P1 dal fondo con la quota voluta a 10 cm servono più di 978 Pa (ρg × 10 cm): ±1000 è
l'unico sicuro se P1 cade, ±500 dà un ciclo dimezzato ma senza ritorno dal fondo sopra i 5 cm.

## 6. Limiti

- Il ritardo della telecamera a 30 fps (175 ms) è stimato: la 5.6 lo misura. Con 200 ms il margine scenderebbe di circa
  altri 2°.
- Il gemello non ha l'oscillazione lenta di 4 mm vista al banco né i salti di misura: le cause (attrito della siringa,
  misura della quota) sono da guardare se l'RMS della campagna si avvicina ai 5 mm.
- Il colpetto non è simulato (servirebbe una spinta sulla velocità di P1).
