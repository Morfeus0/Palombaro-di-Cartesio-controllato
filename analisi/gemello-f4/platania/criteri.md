# Criteri del foglio A4

12 prove · celle: valore peggiore sulle ripetizioni (media; quante misure) · ✅ superato, ❌ no, niente segno: non misurato o incompleto.

| Criterio | Soglia | PID in cascata | PID su un anello | On-Off |
|---|---|---|---|---|
| RMS di quota a regime | < 5 mm su 3 quote | ✅ 0,8 mm (media 0,7; 3 quote) | ✅ 0,9 mm (media 0,7; 3 quote) | ❌ 36,1 mm (media 34,8; 3 quote) |
| Gradino di 5 cm: assestamento | < 10 s | ✅ 2,1 s (media 2,1; 1 gradini) | ✅ 2,1 s (media 2,1; 1 gradini) | ❌ non assestato |
| Gradino di 5 cm: sovraelongazione | < 20 % | ✅ 5 % (media 5; 1 gradini) | ✅ 5 % (media 5; 1 gradini) | ❌ 107 % (media 107; 1 gradini) |
| Disturbo recuperato | < 10 s | — | ✅ 2,3 s (media 2,3; 1 disturbi) | — |
| TRACKING: RMS / errore massimo | da riportare | 1,7 / 3,8 mm | 1,6 / 4,0 mm | 35,7 / 59,4 mm |
| Fail-safe verso SAFE | prova di emergenza | da scrivere a mano | da scrivere a mano | da scrivere a mano |

![Criteri](figure/criteri.png)

## Prova per prova

| Prova | RMS a regime (peggiore) | Gradini: assestamento / sovraelongazione (peggiori) | Disturbi: recupero (peggiore) | TRACKING: RMS / max | Oscillazione: ampiezza / periodo | Esito |
|---|---|---|---|---|---|---|
| gemello_campagna_cascata_gradino_r1_01.csv.gz | 1,0 mm | 2,1 s / 5% | — | — | — | ✅ |
| gemello_campagna_cascata_onda_r1_01.csv.gz | — | — | — | 1,7 mm / 3,8 mm | — | — |
| gemello_campagna_cascata_quote_r1_01.csv.gz | 0,8 mm | 1,9 s / 16% | — | — | — | ✅ |
| gemello_campagna_cascata_schiaccia_r1_01.csv.gz | 0,5 mm | — | — | — | 1,1 mm / 3,7 s | ✅ |
| gemello_campagna_onoff_gradino_r1_01.csv.gz | 35,9 mm | non assestato / 107% | — | — | 51,5 mm / 8,8 s | ❌ |
| gemello_campagna_onoff_onda_r1_01.csv.gz | — | — | — | 35,7 mm / 59,4 mm | — | — |
| gemello_campagna_onoff_quote_r1_01.csv.gz | 36,1 mm | non assestato / 180% | — | — | 45,7 mm / 7,4 s | ❌ |
| gemello_campagna_onoff_schiaccia_r1_01.csv.gz | 35,6 mm | — | — | — | 50,7 mm / 8,6 s | ❌ |
| gemello_campagna_pid_gradino_r1_01.csv.gz | 1,0 mm | 2,1 s / 5% | — | — | — | ✅ |
| gemello_campagna_pid_onda_r1_01.csv.gz | — | — | — | 1,6 mm / 4,0 mm | — | — |
| gemello_campagna_pid_quote_r1_01.csv.gz | 0,9 mm | 2,0 s / 7% | — | — | 1,2 mm / 10,7 s | ✅ |
| gemello_campagna_pid_schiaccia_r1_01.csv.gz | 2,6 mm | — | 2,3 s | — | 4,9 mm / 14,1 s | ✅ |
