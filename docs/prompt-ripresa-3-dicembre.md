Ciao. Riprendo il progetto Palombaro di Cartesio controllato dalla chat chiusa la sera di mercoledì 2 dicembre (tutto su GitHub). Sono a metà del **montaggio del nuovo supporto servo–siringa** (sottofase 4.7) e voglio che tu mi guidi passo passo.

**Prima di tutto leggi `docs/guida-montaggio-4.7.md`.** Contiene:
- dove sono arrivato: i passi da 1 a 4 sono fatti, il 5 va rifatto con la pinza nuova, dal 6 all'11 non sono fatti;
- l'ordine da seguire;
- come voglio che mi spieghi;
- il testo completo dei passi che restano.

Poi, se serve, leggi:
- `hardware/cad-base/README.md`, sezioni «Trasmissione T03» e «Trasmissione T04»;
- la sottofase 4.7 del piano operativo.

In breve:
- **Il 2 dicembre ho scoperto che le misure della siringa erano sbagliate.** Il disco è Ø24 × 1, non 28 × 3; la distanza flangia–disco è 17, non 16. La pinza stampata (T03) non tiene il disco.
- **La pinza T04 è già ridisegnata e controllata**, file in `hardware/cad-base/da-stampare-pinza-T04/`. La faccio stampare in un negozio vicino casa, oppure la stampo io nel fine settimana (venerdì 4 o sabato 5 dicembre).
- **La base siringa va bene:** l'ho provata con la siringa, senza viti.
- **Ordine:**
  - subito il passo 7 (unire le due basi con la piastra di giunzione: chiedimi prima se l'ho già fatto) e l'8 (servo di riserva nella base servo);
  - quando arriva la pinza: 5 (pinza T04 sul disco), 6 (perno pinza–biella), 9 (siringa nelle selle);
  - poi 10 (croce sull'alberino a 86°, con l'ESP32) e 11 (smontaggio del banco vecchio e tavoletta), da preparare insieme.

**Come voglio essere guidato:**
- un passo alla volta, scritto per intero, senza rimandare ai messaggi precedenti;
- per ogni passo:
  - che pezzo prendere e come riconoscerlo;
  - che attrezzi servono e come riconoscerli;
  - cosa fare riga per riga;
  - il perché;
  - «finito quando…»;
- disegni ASCII;
- mai «davanti/dietro/sopra» per le facce di un pezzo. Nominale con qualcosa che si vede (per la pinza: «lato orecchia» e «lato cilindro») e dimmi sempre da che parte sta la testa della vite;
- se qualcosa cambia, scrivilo in cima come CORREZIONE.

**Questioni aperte, da chiedermi a una pausa del montaggio (decido io):**
1. **5.3 filtro α-β:** α = 0,5 riduce il rumore sulla velocità di 5 volte con 50 ms di ritardo. Da decidere dove eseguirlo (proposta: sull'ESP32, a ogni fotogramma) e se metterlo nel firmware 0.3.
2. **5.7:** rileggere insieme le sette proprietà del supervisore (capitolo 6) e decidere se la 5.7 è chiusa.
3. **5.4 e 5.5:** TRACKING nel firmware (stati e comando P) e prova del pannello «Controllo» della dashboard al banco.
4. **Dopo la 4.7:**
   - la 4.4, provando **prima il PI di progetto** (0,02/0,4);
   - la 4.5, che porta alla decisione su M4.
5. **Restano dal 10 novembre:**
   - la 4.2: `PRESSIONE` e `PARTENZA_BASSA` sono provate solo sul Mac, bastano?
   - la conservazione di P1 sospeso nel vasetto;
   - una goccia in meno a P1, che è pesante;
   - le pause di `telecamera.py`;
   - lo zero del righello con P1 inclinato.

**Stato del banco:** il montaggio vecchio è ancora in piedi; firmware 0.2; il PI tarato 0,02/0,1 va rimandato a ogni avvio; p0 va ricalibrato a ogni sessione.

**Come voglio lavorare,** come nelle sessioni precedenti:
- in italiano, con tutti i passaggi spiegati;
- il codice lo scrivi tu;
- dopo due prove fallite si fa una diagnosi con una misura;
- non chiedermi di chiudere la giornata;
- calendario e tagli li decido io;
- MATLAB va lanciato con l'uscita su file, mai in una pipe.
