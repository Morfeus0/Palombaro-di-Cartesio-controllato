# Supporto per l'iPhone (revisione S01, 6 dicembre 2026)

> Progettato da Claude mentre Gabriele era lontano dal banco. **Mai stampato né provato.** Due misure da prendere
> prima di stampare sono in fondo («Prima di stampare»).

Sostituisce libri e appoggi di fortuna. Base larga, culla a U per il telefono **in orizzontale** (come nella postazione del 5 dicembre) e uno snodo che **inclina il telefono a scatti di 5°** fra −30° e +30°. Lo snodo è fatto di due rosette dentate e si stringe con una manopola, senza attrezzi.

Con la base appoggiata **sullo stesso tavolo della bottiglia** e lo snodo a **0°**, la lente sta a **15 cm** dal tavolo e guarda **in orizzontale**. È proprio la posizione chiesta da `hardware/postazione-ripresa.md` (centro della corsa del marcatore, 7–23 cm).

![Supporto montato](anteprima-montato.png)

## Pezzi e viteria

| File (`da-stampare/`) | Cosa è | Ingombro in stampa (mm) | Volume pieno |
|---|---|---|---:|
| `01-base.stl` | Piastra 120 × 120 × 5 con l'orecchia dello snodo (rosetta, fessura del dado, tacche) | 120 × 120 × 83 | 94 cm³ |
| `02-culla.stl` | Sede del telefono: fondo, schienale (lato bottiglia), dente (lato schermo) e la sua orecchia con la rosetta | 67 × 40 × 90 | 25 cm³ |
| `03-manopola.stl` | Manopola Ø24 che tiene la vite | 24 × 24 × 7,5 | 3 cm³ |
| `04-spessore-1mm`, `-2mm`, `-4mm` | Lamelle da infilare fra schermo e dente se il telefono balla | 80 × 10 × 1/2/4 | — |

**Viteria:** 1 vite **M3×20** e 2 dadi **M3 normali** (non autobloccanti), dalla stessa scatola dei perni della trasmissione. Facoltativi: 4 piedini adesivi in gomma Ø12 (le sedi sono sotto la base) oppure biadesivo.

**Stampa:** nessun supporto, nessun pezzo oltre il piatto Ø200 (controllato da `esporta-telefono.cjs`). Le pose sono già quelle giuste nei file:
- base sulla piastra;
- culla **coricata sull'orecchia**, con i denti in alto e la sede che sale dritta;
- manopola sulla faccia con la cava esagonale.

PLA, 3 pareti, riempimento 20 %, strato **0,12–0,16 mm** almeno per la culla, perché i denti sono alti meno di 1 mm.

## Montaggio (circa 10 minuti)

Attrezzi: un cacciavite adatto alla testa della vite M3×20 e una pinza piatta (o le dita) per tenere il dado.

```
        vista dal lato della manopola (la bottiglia è a sinistra)

               dente ┐   ┌ schienale (lato bottiglia)
                     │███│
            schermo →│   │← dorso del telefono
                     └───┘  fondo della culla
                       ║    braccio della culla
                    ╔══╩══╗
                    ║  ◎  ║ ← manopola (fuori), vite, rosette, dado nella base
                    ╚══╦══╝
                       ║    orecchia della base (tacche sul bordo verso lo schermo)
              ═════════╩═════════  base
```

1. **Dado nella manopola.** Pezzo: `03-manopola` (il disco con 10 incavi sul bordo), riconoscibile dalla **cava esagonale su una faccia** e da un **foro tondo largo sull'altra**.
   - Infila la vite M3×20 dal lato del foro tondo: la **testa** entra nel foro e la vite esce dal centro della cava esagonale.
   - Avvita un dado sulla vite dal lato della cava finché entra nell'esagono, poi stringi la vite col cacciavite finché il dado tira la testa in fondo al foro.

   Perché: stretti fra loro, vite e dado non girano più rispetto alla manopola, quindi girare la manopola fa girare la vite. Finito quando: tieni la manopola e la vite non gira con le dita.
2. **Dado nella base.** Pezzo: `01-base`. L'orecchia alta ha in cima una **fessura stretta**: lascia cadere il secondo dado dall'alto, **di piatto** (con le facce piatte rivolte ai due lati dell'orecchia). Il dado si ferma all'altezza del foro dello snodo.

   Perché: nella fessura il dado non gira e non cade, e la vite lo trova da sola. Finito quando: guardando nel foro dello snodo vedi il buco filettato del dado al centro.
3. **Culla sulla base.** Pezzo: `02-culla`.
   - Accosta l'orecchia della culla all'orecchia della base, **denti contro denti**. La culla sta sopra la base con lo schienale (la parete alta) dal lato della bottiglia, e la manopola andrà **fuori**, sul lato dell'orecchia della culla senza denti.
   - Infila la vite della manopola nel foro dell'orecchia della culla e avvitala nel dado della base.

   Finito quando: stringendo la manopola a mano la culla non ruota più.
4. **Inclinazione.** Allenta la manopola di circa un giro e mezzo: i denti si staccano e la culla gira. Mettila allo scatto voluto e stringi di nuovo.
   - Sul bordo dell'orecchia della base, dal lato dello schermo, ci sono le **tacche ogni 5°** (quella dello **0** è larga il doppio, quelle dei multipli di 10° sono più profonde).
   - La **punta triangolare** sul disco della culla indica lo scatto.
   - **Positivo** = la fotocamera guarda **in alto**.

   Finito quando: la punta è sulla tacca voluta e la culla non si muove spingendola con un dito.
5. **Telefono.** Appoggia il telefono **in orizzontale** nella sede, **con le fotocamere in alto** e il dorso contro lo schienale (verso la bottiglia). Se balla avanti e indietro, infila uno spessore (1, 2 o 4 mm, anche due insieme) fra lo schermo e il dente.

   Finito quando: muovendo il tavolo il telefono non oscilla nella sede.

## Come usarlo

- **Sullo stesso tavolo della bottiglia:** snodo a **0°**. Distanza lente–bottiglia 70–80 cm come in `hardware/postazione-ripresa.md`.
- **Su un piano più alto o più basso:** se puoi, porta la base al livello del tavolo della bottiglia (un libro sotto la base va benissimo, la base è piatta). La telecamera resta orizzontale ed è il caso migliore per la misura.

  Altrimenti inclina: ogni scatto di 5° sposta il centro dell'inquadratura di circa **6 cm a 70 cm**. Ma l'inclinazione aggiunge errore di quota: con 10° circa ±4,5 mm agli estremi della corsa (`postazione-ripresa.md`), quindi meglio **non oltre 5°**.
- **Su un piano storto:** lo snodo corregge solo a scatti di 5°. Per piccole pendenze usa uno spessore sotto un lato della base.
- **Dopo ogni spostamento:** ricontrolla l'inquadratura e la scala dalla dashboard (pannello «Telecamera», CALIBRAZIONE della scala), come a ogni avvio.

## Prima di stampare (due misure di Gabriele)

1. **Spessore del telefono con la cover**, misurato sul lato lungo che va nella sede: la sede è larga 12,5 mm.
   - Se misura **12,5 mm o meno**, va tutto bene con gli spessori.
   - Se misura **di più**, cambiare `culla.sede` in `modello-telefono.cjs` e rilanciare l'esportazione.
2. **Altezza della lente dal bordo lungo** con il telefono in orizzontale e le fotocamere in alto (nel modello: 15 mm dal bordo alto). Decide se la lente sta proprio a 15 cm. Un errore di 5 mm qui non conta: la dashboard ricalibra la scala.

Nel modello la cover è stimata 151 × 75 × 11,5 mm.

## Come rigenerare

```bash
node hardware/supporto-telefono/esporta-telefono.cjs
```

```bash
MPLCONFIGDIR=/private/tmp/palombaro-matplotlib .venv/bin/python hardware/supporto-telefono/anteprima-telefono.py
```

Il primo comando riscrive gli STL e `da-stampare/verifica.json` solo se passano tutti i controlli:
- mesh chiuse;
- nessuna zona sospesa nella posa di stampa;
- piatto Ø200;
- nessun urto fra culla, telefono e base da −30° a +30° a ogni scatto;
- denti in presa a metà scatto (108 mm³ compenetrati a 2,5°: la rosetta non può scivolare);
- vite che attraversa tutto il dado (3,3 mm di filetto in più);
- baricentro del telefono a 32 mm dal centro, contro i 60 di mezza base, a ±30°.

## Limiti

- Non stampato né provato. Nessuna prova di resistenza; i denti (0,24–0,74 mm) sono al limite di una stampante con ugello da 0,4 mm. Se escono arrotondati, lo snodo tiene comunque per attrito, stringendo bene la manopola (circa 6 volte la coppia del telefono a 30°).
- Misure dell'iPhone 15 Pro da scheda tecnica (146,6 × 70,6 × 8,25 mm); cover e posizione della lente stimate.
