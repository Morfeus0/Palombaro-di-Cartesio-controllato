"""Campagna finale (storia E1, sottofase 6.1): le prove in sequenza fissa, comandate dal Mac, un CSV per prova.

Per ogni prova, sempre uguale:
1. il banco deve essere in HOLD (se no M,HOLD; se p0 non c'è, M,CALIBRAZIONE); in SAFE si ferma e chiede;
2. i guadagni del controllore (K, che sceglie anche l'anello esterno) e la quota di partenza (R);
3. aspetta P1 fermo entro ±5 mm dalla partenza per 5 s (stesse condizioni iniziali; al massimo 60 s);
4. ESPERIMENTO con la durata: il ponte apre il CSV e lo chiude da solo;
5. i passi dello scenario all'istante giusto; i disturbi li fa Gabriele, chiamato a voce e sullo schermo;
6. le metriche subito (pc/metriche.py): una riga nell'indice campagna_indice.md e una in campagna_indice.csv.
L'ordine è per ripetizione: prima tutte le prove della ripetizione 1, poi della 2…, così una deriva del banco
(P1 che si appesantisce, la temperatura) pesa uguale su tutti i controllori.

Usa i programmi che girano già: il ponte (pc/bridge.py) con la telecamera (pc/telecamera.py). La dashboard non si tocca.
Uso:  .venv/bin/python pc/campagna.py dati/<giorno> [--controllori cascata,pid,onoff]
          [--scenari quote,gradino,onda,colpetto,schiaccia] [--ripetizioni 3] [--a-vuoto]
I guadagni sono quelli del 6 dicembre (analisi/guadagni-platania.md): dopo le prove D vanno confermati qui.
"""
from __future__ import annotations

import argparse
import csv
import json
import os
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path
from typing import NamedTuple

from comanda import manda, prepara
from protocollo import analizza

# Guadagni del 6 dicembre (analisi/guadagni-platania.md), col supporto stampato e la telecamera a 30 fps:
# PI della pressione della 4.4 del 5 dicembre; PID della quota della M4 (39° di margine di fase a 30 fps);
# PID su un anello con lo stesso guadagno d'anello (K,U = K,Z / K,G, K,G = 30,2 Pa/° dalla A4–A5), così la 5.2
# confronta solo lo schema. Se il PID su un anello oscilla: K,U,13.25,0.394,13.25,10 (44°).
CONTROLLORI: dict[str, list[str]] = {
    "onoff": ["K,P,0.03,0.2", "K,O,5,1000"],               # isteresi 5 mm, ±1000 Pa (decisa da Gabriele il 7 dic)
    "pid": ["K,G,30.2", "K,U,15.73,0.394,13.25,10"],       # PID su un anello (firmware 0.3)
    "cascata": ["K,P,0.03,0.2", "K,Z,475,11.9,400,10"],    # PI della 4.4 + PID della quota della M4
}


class Scenario(NamedTuple):
    partenza_dmm: int
    durata_s: float
    passi: tuple[tuple[float, str], ...]                    # (secondi dall'inizio, comando o "!avviso a Gabriele")


SCENARI: dict[str, Scenario] = {
    "quote": Scenario(400, 120, ((40, "R,700"), (80, "R,1000"))),                  # RMS su 3 quote, 40 s ciascuna
    "gradino": Scenario(450, 70, ((30, "R,950"),)),                                # gradino di 5 cm
    "onda": Scenario(700, 130, ((5, "P,ONDA,700,300,40000"),)),                    # TRACKING, 3 periodi
    "colpetto": Scenario(700, 60, ((20, "!colpetto deciso sulla bottiglia G, adesso"),)),
    "schiaccia": Scenario(700, 60, ((20, "!stringi la bottiglia G con la mano per due secondi, poi lascia"),)),
}

FASCIA_PARTENZA_MM = 5.0
FERMO_PARTENZA_S = 5.0
ATTESA_PARTENZA_S = 60.0
ATTESA_CALIBRAZIONE_S = 180.0
CONTROLLO_S = 0.5
REGISTRO_FERMO_S = 2.0          # il ponte scrive 100 righe T al secondo: 2 s di silenzio = ponte o scheda fermi
QUOTA_VECCHIA_S = 1.0           # stato.json della telecamera: 5 volte al secondo
STATI = set("MCHST")


class Prova(NamedTuple):
    controllore: str
    scenario: str
    ripetizione: int

    @property
    def nome(self) -> str:
        return f"campagna_{self.controllore}_{self.scenario}_r{self.ripetizione}"


class Fermata(Exception):
    """Il banco è andato in SAFE o non risponde: decide una persona."""


def piano(controllori: list[str], scenari: list[str], ripetizioni: int) -> list[Prova]:
    sconosciuti = [c for c in controllori if c not in CONTROLLORI] + [s for s in scenari if s not in SCENARI]
    if sconosciuti:
        raise ValueError(f"sconosciuti: {', '.join(sconosciuti)}")
    return [Prova(c, s, r) for r in range(1, ripetizioni + 1) for s in scenari for c in controllori]


def ultima_t(testo: str) -> tuple[str, str] | None:
    """(orario, stato) dell'ultima riga T valida del registro («HH:MM:SS.mmm $T,seq,t,p,u,stato,…*CC»):
    il controllo deve tornare e lo stato deve essere uno di quelli del firmware; le righe rovinate si saltano."""
    righe = testo.splitlines() if testo.endswith("\n") else testo.splitlines()[:-1]
    for riga in reversed(righe):
        if " $T," not in riga:
            continue
        ora, frame = riga.split(" ", 1)
        messaggio = analizza(frame)
        if messaggio and messaggio[0] == "T" and len(messaggio[1]) > 4 and messaggio[1][4] in STATI:
            return ora, messaggio[1][4]
    return None


def ultimo_stato(testo: str) -> str | None:
    trovata = ultima_t(testo)
    return trovata[1] if trovata else None


def secondi_fa(ora: str, adesso: float) -> float:
    """Quanti secondi fa è stato scritto «HH:MM:SS.mmm» (ora locale, anche a cavallo della mezzanotte)."""
    try:
        h, m, sec = ora.split(":")
        scritta = int(h) * 3600 + int(m) * 60 + float(sec)
    except ValueError:
        return float("inf")
    locale = time.localtime(adesso)
    ora_adesso = locale.tm_hour * 3600 + locale.tm_min * 60 + locale.tm_sec + adesso % 1
    return (ora_adesso - scritta) % 86400


def nome_pulito(esperimento: str) -> str:
    """Come lo scrive il ponte nel nome del CSV (pc/bridge.py, nome_esperimento)."""
    return re.sub(r"[^a-z0-9]+", "-", esperimento.lower()).strip("-") or "esperimento"


class Banco:
    def __init__(self, cartella: Path, registro: Path | None):
        self.cartella = cartella
        self.giorno = cartella.name
        self.registro = registro or cartella / f"{self.giorno}_bridge.log"
        self.stato_telecamera = cartella / "telecamera" / "stato.json"

    def stato(self) -> str:
        """Lo stato della scheda adesso; Fermata se il registro è fermo o non ha righe T valide (mai uno stato vecchio)."""
        # conta l'orario dell'ultima riga T valida, non la data del file: le righe «#» del ponte non sono la scheda
        try:
            with self.registro.open("rb") as f:
                f.seek(max(0, f.seek(0, os.SEEK_END) - 4096))
                trovata = ultima_t(f.read().decode("utf-8", "replace"))
        except OSError as errore:
            raise Fermata(f"non posso leggere {self.registro.name}: {errore}") from errore
        if trovata is None:
            raise Fermata("nel registro del ponte non c'è una riga T valida")
        fermo = secondi_fa(trovata[0], time.time())
        if fermo > REGISTRO_FERMO_S:
            raise Fermata(f"nessuna riga T da {fermo:.0f} s: ponte o scheda scollegati")
        return trovata[1]

    def quota_mm(self) -> float | None:
        try:
            d = json.loads(self.stato_telecamera.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return None
        if not isinstance(d.get("t"), (int, float)) or time.time() - d["t"] > QUOTA_VECCHIA_S:
            return None                                   # telecamera.py fermo: una quota vecchia non vale
        m = d.get("marcatore") or {}
        if not (d.get("fps") or 0) > 0 or not (m.get("fps") or 0) > 0:
            return None                                   # niente fotogrammi o niente riconoscimenti recenti
        return m["quota_mm"] if m.get("trovato") and m.get("quota_mm") is not None else None

    def manda(self, *corpi: str) -> None:
        manda([prepara(c) for c in corpi], self.cartella)

    def esperimento(self, riga: str) -> None:
        file = self.cartella / "esperimento.txt"
        temporaneo = file.with_name(".esperimento.txt.tmp")
        temporaneo.write_text(riga + "\n", encoding="utf-8")
        os.replace(temporaneo, file)

    def aspetta_stato(self, voluto: str, secondi: float) -> bool:
        limite = time.time() + secondi
        while time.time() < limite:
            s = self.stato()
            if s == voluto:
                return True
            if s == "S":
                raise Fermata("il banco è in SAFE")
            time.sleep(CONTROLLO_S)
        return False

    def csv_della_prova(self, prova: Prova) -> Path | None:
        trovati = sorted(self.cartella.glob(f"{self.giorno}_{nome_pulito(prova.nome)}_*.csv"),
                         key=lambda p: p.stat().st_mtime)
        return trovati[-1] if trovati else None


def avvisa(testo: str) -> None:
    print(f"\a>>> {testo.upper()}", flush=True)
    if shutil.which("say"):
        subprocess.Popen(["say", "-v", "Alice", testo], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def in_hold(banco: Banco) -> None:
    stato = banco.stato()
    if stato == "S":
        raise Fermata("il banco è in SAFE: rimettilo in MANUALE e poi rilancia la campagna")
    if stato == "H":
        return
    banco.manda("M,HOLD")
    if banco.aspetta_stato("H", 3):
        return
    print("HOLD rifiutato (manca p0?): calibrazione", flush=True)
    banco.manda("M,CALIBRAZIONE")
    if not banco.aspetta_stato("H", ATTESA_CALIBRAZIONE_S):
        raise Fermata("la calibrazione non è finita in HOLD")


def partenza(banco: Banco, prova: Prova) -> bool:
    """Guadagni e quota di partenza; True se P1 è fermo lì entro ±5 mm per 5 s."""
    s = SCENARI[prova.scenario]
    banco.manda(*CONTROLLORI[prova.controllore], f"R,{s.partenza_dmm}")
    limite, dentro_da, vista = time.time() + ATTESA_PARTENZA_S, None, False
    while time.time() < limite:
        if banco.stato() == "S":
            raise Fermata("SAFE prima della prova")
        q = banco.quota_mm()
        vista = vista or q is not None
        if q is not None and abs(q - s.partenza_dmm / 10) <= FASCIA_PARTENZA_MM:
            dentro_da = dentro_da or time.time()
            if time.time() - dentro_da >= FERMO_PARTENZA_S:
                return True
        else:
            dentro_da = None
        time.sleep(CONTROLLO_S)
    if not vista:
        raise Fermata("nessuna quota dalla telecamera in 60 s: telecamera.py gira?")
    return False


def esegui(banco: Banco, prova: Prova) -> dict:
    s = SCENARI[prova.scenario]
    in_hold(banco)
    assestata = partenza(banco, prova)
    if not assestata:
        print("P1 non si è fermato alla partenza in 60 s: la prova va avanti, segnata nell'indice", flush=True)
    banco.esperimento(f"ESPERIMENTO {prova.nome} durata={s.durata_s:g} controllore={prova.controllore} "
                      f"scenario={prova.scenario} ripetizione={prova.ripetizione} "
                      f"guadagni={'|'.join(CONTROLLORI[prova.controllore])}")
    inizio, safe = time.time(), False
    passi = list(s.passi)
    while time.time() - inizio < s.durata_s + 1:
        while passi and time.time() - inizio >= passi[0][0]:
            _, azione = passi.pop(0)
            if azione.startswith("!"):
                avvisa(azione[1:])
            else:
                banco.manda(azione)
        if banco.stato() == "S":
            safe = True
            banco.esperimento("FINE")
            break
        time.sleep(CONTROLLO_S)
    time.sleep(1.5)                                   # il ponte chiude il CSV
    return {"assestata": assestata, "safe": safe, "csv": banco.csv_della_prova(prova)}


def registra(banco: Banco, prova: Prova, esito: dict) -> str:
    import analisi_f4
    import metriche

    riga = f"| {prova.nome} | file non trovato | | | | | ❌ |"
    if esito["csv"] is not None:
        _, c = analisi_f4.apri(esito["csv"])
        riga = metriche.riga_tabella(esito["csv"].name, metriche.riassunto(c))
    tabella = banco.cartella / "campagna_indice.md"
    if not tabella.exists():
        tabella.write_text(metriche.INTESTAZIONE + "\n", encoding="utf-8")
    with tabella.open("a", encoding="utf-8") as f:
        f.write(riga + "\n")
    indice = banco.cartella / "campagna_indice.csv"
    nuovo = not indice.exists()
    with indice.open("a", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        if nuovo:
            w.writerow(["ora", "prova", "controllore", "scenario", "ripetizione", "csv", "partenza_assestata", "safe"])
        w.writerow([time.strftime("%H:%M:%S"), prova.nome, prova.controllore, prova.scenario, prova.ripetizione,
                    esito["csv"].name if esito["csv"] else "", int(esito["assestata"]), int(esito["safe"])])
    return riga


def a_vuoto(prove: list[Prova]) -> None:
    totale = 0.0
    for n, p in enumerate(prove, 1):
        s = SCENARI[p.scenario]
        totale += s.durata_s + 20                     # circa 20 s per partire fermi
        passi = ", ".join(f"{t:g} s {a}" for t, a in s.passi)
        print(f"{n:3d}. {p.nome}: {' '.join(CONTROLLORI[p.controllore])} R,{s.partenza_dmm} → "
              f"{s.durata_s:g} s ({passi})")
    print(f"{len(prove)} prove, circa {totale / 60:.0f} minuti senza le pause")


def main(argomenti: list[str]) -> int:
    parser = argparse.ArgumentParser(description="Campagna finale: prove in sequenza fissa, un CSV per prova.")
    parser.add_argument("cartella", type=Path, help="dati/<giorno>, dove scrive il ponte")
    parser.add_argument("--controllori", default="onoff,pid,cascata")
    parser.add_argument("--scenari", default="quote,gradino,onda,colpetto,schiaccia")
    parser.add_argument("--ripetizioni", type=int, default=3)
    parser.add_argument("--registro", type=Path, help="registro del ponte, se non è <giorno>_bridge.log")
    parser.add_argument("--a-vuoto", action="store_true", help="stampa la sequenza senza mandare niente")
    a = parser.parse_args(argomenti)
    try:
        prove = piano(a.controllori.split(","), a.scenari.split(","), a.ripetizioni)
    except ValueError as errore:
        parser.error(str(errore))
    if a.a_vuoto:
        a_vuoto(prove)
        return 0
    banco = Banco(a.cartella, a.registro)
    if not banco.registro.exists():
        parser.error(f"{banco.registro} non esiste: il ponte è avviato?")
    for n, prova in enumerate(prove, 1):
        print(f"\n[{n}/{len(prove)}] {prova.nome}", flush=True)
        try:
            esito = esegui(banco, prova)
        except Fermata as motivo:
            banco.esperimento("FINE")                 # se il ponte è vivo chiude il CSV; se no non fa niente
            avvisa(f"campagna ferma: {motivo}")
            print(f"Per riprendere dalla prova {n}: rilancia con le prove che mancano.", flush=True)
            return 1
        except Exception as errore:                   # qualunque altro guasto: CSV chiuso e avviso, poi si ferma
            banco.esperimento("FINE")
            avvisa("campagna ferma per un errore")
            print(f"errore: {errore!r}", flush=True)
            return 1
        except KeyboardInterrupt:
            banco.esperimento("FINE")
            print("\ninterrotta: CSV chiuso, il banco resta nello stato in cui è", flush=True)
            return 130
        print(registra(banco, prova, esito), flush=True)
    avvisa("campagna finita")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
