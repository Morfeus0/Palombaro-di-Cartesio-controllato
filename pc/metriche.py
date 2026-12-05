"""Metriche dei criteri finali dai CSV del ponte (storia E3, sottofase 6.2), anche per tante prove insieme.

Criteri del foglio A4 (MEMORIA § 1) e come si misurano qui:
- **RMS di quota a regime < 5 mm**, su ogni quota tenuta almeno 20 s, saltando i primi 10 s (assestamento);
- **gradino**: assestamento entro ±5 mm in meno di 10 s e sovraelongazione sotto il 20 % (funzione di pc/analisi_f4.py,
  qui anche in TRACKING, dove i gradini li fa il profilo);
- **disturbo recuperato in meno di 10 s**: a quota ferma e già assestata, un'uscita oltre 1 cm (colpetto, bottiglia
  schiacciata) comincia quando l'errore esce da ±5 mm e finisce quando ci rientra e ci resta 2 s;
- **TRACKING**: RMS ed errore massimo mentre P1 segue il profilo (stato T, firmware 0.3).
Il ciclo limite (On-Off, ma anche l'ondeggiare del PID per il gioco) viene da pc/analisi_f4.py.

Una prova con un disturbo dà anche il suo RMS a regime, che il disturbo peggiora: per il criterio dell'RMS valgono le
prove senza disturbi.

Uso:  .venv/bin/python pc/metriche.py dati/finale/*.csv [--tabella dati/finale/metriche.md]
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path
from typing import NamedTuple

import numpy as np

import analisi_f4 as f4
from analisi_f4 import Campione

ASSESTAMENTO_S = 10.0           # a ogni nuova quota voluta, i primi 10 s non contano per il regime
REGIME_MIN_S = 20.0             # quota tenuta almeno tanto per dare un RMS
RMS_MAX_M = 0.005
FASCIA_M = 0.005
DISTURBO_M = 0.01
CONFERMA_S = 2.0
RECUPERO_MAX_S = 10.0
SOVRAELONGAZIONE_MAX = 0.20
STATI_QUOTA = ("H", "T")        # HOLD e TRACKING


class Regime(NamedTuple):
    quota_rif: float            # m
    inizio: float               # s, dopo l'assestamento
    durata: float
    rms: float                  # m
    errore_max: float
    superato: bool


class Disturbo(NamedTuple):
    inizio: float               # s: l'errore esce da ±5 mm
    picco: float                # m, errore massimo in valore assoluto
    recupero: float | None      # s dall'inizio al rientro (confermato); None se non rientra
    superato: bool


class Inseguimento(NamedTuple):
    durata: float
    rms: float
    errore_max: float


def _attivo(x: Campione) -> bool:
    return x.stato in STATI_QUOTA and x.quota_rif is not None


def _quote_ferme(c: list[Campione]) -> list[list[Campione]]:
    """Tratti consecutivi in HOLD o TRACKING con la stessa quota voluta."""
    return f4._tratti(c, lambda a, x: _attivo(x) and abs(x.quota_rif - a.quota_rif) < f4.STESSO_RIF_M)


def _assestato(tratto: list[Campione]) -> list[Campione]:
    return [x for x in tratto if x.t - tratto[0].t >= ASSESTAMENTO_S and x.quota is not None]


def regime(c: list[Campione]) -> list[Regime]:
    out = []
    for tratto in _quote_ferme(c):
        if f4._durata(tratto) < REGIME_MIN_S:
            continue
        parte = _assestato(tratto)
        if len(parte) < 2:
            continue
        e = np.array([x.quota - x.quota_rif for x in parte])
        rms = float(np.sqrt(np.mean(e ** 2)))
        out.append(Regime(tratto[0].quota_rif, parte[0].t, f4._durata(parte), rms, float(np.abs(e).max()),
                          rms < RMS_MAX_M))
    return out


def _disturbi_nel_tratto(parte: list[Campione], fine: float, largo: float) -> list[Disturbo]:
    out: list[Disturbo] = []
    fuori_da = None             # primo campione fuori da ±5 mm dell'uscita in corso
    inizio = None               # inizio del disturbo in corso
    picco = 0.0
    rientro = None              # primo campione di nuovo dentro, in attesa di conferma
    for x in parte:
        e = abs(x.quota - x.quota_rif) - largo
        if inizio is None:
            fuori_da = None if e <= FASCIA_M else (x.t if fuori_da is None else fuori_da)
            if e > DISTURBO_M:
                inizio, picco, rientro = fuori_da, e, None
            continue
        picco = max(picco, e)
        if e > FASCIA_M:
            rientro = None
        elif rientro is None:
            rientro = x.t
        elif x.t - rientro >= CONFERMA_S:
            recupero = rientro - inizio
            out.append(Disturbo(inizio, picco + largo, recupero, recupero < RECUPERO_MAX_S))
            inizio = fuori_da = None
    # ancora fuori alla fine della quota: «non recuperato» solo se c'è stato il tempo di recuperare; se no la quota
    # voluta è cambiata (o la prova è finita) troppo presto per dirlo (10 nov, M4: transitorio a 5 cm troncato)
    if inizio is not None and fine - inizio >= RECUPERO_MAX_S + CONFERMA_S:
        out.append(Disturbo(inizio, picco + largo, None, False))
    return out


def disturbi(c: list[Campione], ciclo: float = 0.0) -> list[Disturbo]:
    """ciclo: ampiezza del ciclo limite (On-Off); se supera ±5 mm le fasce si allargano di tanto, così il ciclo
    non è un disturbo e «recuperato» vuol dire tornato nel ciclo."""
    largo = ciclo if ciclo > FASCIA_M else 0.0
    return [d for tratto in _quote_ferme(c)
            for d in _disturbi_nel_tratto(_assestato(tratto), tratto[-1].t, largo)]


def inseguimento(c: list[Campione]) -> Inseguimento | None:
    t = [x for x in c if x.stato == "T" and x.quota_rif is not None and x.quota is not None]
    if len(t) < 2:
        return None
    e = np.array([x.quota - x.quota_rif for x in t])
    return Inseguimento(f4._durata(t), float(np.sqrt(np.mean(e ** 2))), float(np.abs(e).max()))


def gradini(c: list[Campione]) -> list[f4.Gradino]:
    """Come f4.gradini_quota, ma anche in TRACKING."""
    return f4._gradini(c, lambda x: x.quota, lambda x: x.quota_rif, _attivo, f4.SALTO_MIN_QUOTA_M,
                       lambda a: FASCIA_M, f4.FINESTRA_QUOTA_S, f4.CONFERMA_QUOTA_S, f4.ASSESTAMENTO_MAX_QUOTA_S)


def riassunto(c: list[Campione]) -> dict:
    ciclo = f4.ciclo_limite(c)
    return {"regime": regime(c), "gradini": gradini(c), "disturbi": disturbi(c, ciclo.ampiezza if ciclo else 0.0),
            "inseguimento": inseguimento(c), "ciclo": ciclo}


def superato(r: dict) -> bool | None:
    """Tutti i criteri che la prova misura sono superati; None se non ne misura nessuno."""
    esiti = [x.superato for x in r["regime"]] + [x.superato for x in r["disturbi"]]
    esiti += [g.superato and g.sovraelongazione < SOVRAELONGAZIONE_MAX for g in r["gradini"]]
    return all(esiti) if esiti else None


def _mm(v: float | None) -> str:
    return "—" if v is None else f"{v * 1000:.1f} mm".replace(".", ",")


def _s(v: float | None) -> str:
    return "—" if v is None else f"{v:.1f} s".replace(".", ",")


def _massimo(valori: list) -> float | None:
    return max(valori) if valori else None


INTESTAZIONE = ("| Prova | RMS a regime (peggiore) | Gradini: assestamento / sovraelongazione (peggiori) "
                "| Disturbi: recupero (peggiore) | TRACKING: RMS / max | Oscillazione: ampiezza / periodo | Esito |\n"
                "|---|---|---|---|---|---|---|")


def riga_tabella(nome: str, r: dict) -> str:
    g = r["gradini"]
    if g:
        lento = None if any(x.assestamento is None for x in g) else max(x.assestamento for x in g)
        gradino = f"{_s(lento) if lento is not None else 'non assestato'} / {max(x.sovraelongazione for x in g):.0%}"
    else:
        gradino = "—"
    d = r["disturbi"]
    if d:
        disturbo = "non recuperato" if any(x.recupero is None for x in d) else _s(max(x.recupero for x in d))
    else:
        disturbo = "—"
    ins = r["inseguimento"]
    ciclo = r["ciclo"]
    esito = {True: "✅", False: "❌", None: "—"}[superato(r)]
    return (f"| {nome} | {_mm(_massimo([x.rms for x in r['regime']]))} | {gradino} | {disturbo} | "
            f"{_mm(ins.rms) + ' / ' + _mm(ins.errore_max) if ins else '—'} | "
            f"{_mm(ciclo.ampiezza) + ' / ' + _s(ciclo.periodo) if ciclo else '—'} | {esito} |")


def main(argomenti: list[str]) -> int:
    parser = argparse.ArgumentParser(description="Metriche dei criteri finali dai CSV del ponte.")
    parser.add_argument("csv", nargs="+", type=Path)
    parser.add_argument("--tabella", type=Path, help="scrive la tabella Markdown anche in questo file")
    a = parser.parse_args(argomenti)
    righe = [INTESTAZIONE]
    for percorso in a.csv:
        try:
            _, c = f4.apri(percorso)
        except (OSError, KeyError, ValueError) as errore:
            print(f"{percorso}: non leggibile ({errore})", file=sys.stderr)
            continue
        righe.append(riga_tabella(percorso.name, riassunto(c)))
    testo = "\n".join(righe)
    print(testo)
    if a.tabella:
        a.tabella.write_text(testo + "\n", encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
