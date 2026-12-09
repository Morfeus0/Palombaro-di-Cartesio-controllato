"""Sottofase 5.7: il supervisore del firmware come automa e come rete di Petri, con la verifica delle proprietà.

Il modello ricopia le regole di firmware/src/palombaro/principale.cpp (comandoModalita, comandoServo,
comandoProfilo, controlla, entraInSafe) e supervisore.cpp (motivoSafe) del firmware 0.3.4, con lo stato TRACKING
(dalla 0.3: P da HOLD con la quota fresca, fine del profilo → HOLD, stessi guasti degli altri stati automatici).
Allineato il 9 dicembre: le guardie di P e di S sono quelle del codice. Con --senza-tracking si ottiene la logica
del firmware 0.2, che non aveva TRACKING.

Rete di Petri: un posto per stato (uno solo marcato) e due posti complementari per ogni condizione
(sensore_ok/sensore_ko, servo_attivo/servo_spento, quota_fresca/quota_vecchia, p0_noto/p0_ignoto). Le condizioni
che una transizione legge senza cambiarle sono archi in ingresso e in uscita sullo stesso posto (cappio).

Proprietà controllate sul grafo di raggiungibilità (tutte le marcature raggiungibili dalla marcatura iniziale):
  P1 sicurezza strutturale: rete 1-limitata, un solo stato marcato in ogni marcatura;
  P2 assenza di blocchi: in ogni marcatura c'è almeno una transizione abilitata;
  P3 SAFE è raggiungibile da ogni marcatura, con una sola transizione dagli stati diversi da SAFE;
  P4 da SAFE si esce solo verso MANUALE (decide una persona);
  P5 CALIBRAZIONE, HOLD e TRACKING solo con servo attivo; HOLD e TRACKING solo con p0 noto;
  P6 ogni stato è raggiungibile (nessuno stato morto);
  P7 da ogni marcatura si può tornare a MANUALE (reversibilità verso lo stato di partenza).

Con --disegno CARTELLA scrive la rete di Petri completa (rete_petri.dot, .svg e .pdf, con Graphviz).

Uso:  .venv/bin/python analisi/supervisore.py [--senza-tracking] [--disegno analisi/figure]
"""
from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
from collections import deque
from dataclasses import dataclass
from pathlib import Path

CONDIZIONI = ("sensore", "servo", "quota", "p0")
NOMI_CONDIZIONI = {"sensore": ("sensore_ok", "sensore_ko"), "servo": ("servo_attivo", "servo_spento"),
                   "quota": ("quota_fresca", "quota_vecchia"), "p0": ("p0_noto", "p0_ignoto")}
AUTOMATICI = ("CALIBRAZIONE", "HOLD")


@dataclass(frozen=True)
class Transizione:
    nome: str
    da: str | None                   # stato di partenza (None: in qualunque stato, lo stato non cambia)
    a: str | None
    richiede: tuple[tuple[str, bool], ...] = ()   # condizioni lette
    imposta: tuple[tuple[str, bool], ...] = ()    # condizioni scritte
    tipo: str = "comando"            # comando (persona o Mac), automatico (firmware), guasto, ambiente


def stati_di(tracking: bool) -> list[str]:
    return ["MANUALE", "CALIBRAZIONE", "HOLD", "SAFE"] + (["TRACKING"] if tracking else [])


def transizioni(tracking: bool) -> list[Transizione]:
    stati = stati_di(tracking)
    automatici = list(AUTOMATICI) + (["TRACKING"] if tracking else [])
    t: list[Transizione] = []
    entra = (("sensore", True), ("servo", True), ("quota", True))       # comandoModalita: SENSORE, SERVO_FERMO, QUOTA
    for s in stati:
        if s != "SAFE":
            t.append(Transizione(f"M,SAFE da {s}", s, "SAFE"))
            t.append(Transizione(f"E da {s}", s, "SAFE"))
            t.append(Transizione(f"guasto SENSORE da {s}", s, "SAFE", (("sensore", False),), tipo="guasto"))
            t.append(Transizione(f"guasto PRESSIONE da {s}", s, "SAFE", tipo="guasto"))
            t.append(Transizione(f"M,CALIBRAZIONE da {s}", s, "CALIBRAZIONE", entra))
            t.append(Transizione(f"M,HOLD da {s}", s, "HOLD", entra + (("p0", True),)))
        if s != "MANUALE":
            t.append(Transizione(f"M,MANUALE da {s}", s, "MANUALE", (("sensore", True),)))
    for s in automatici:
        for motivo in ("MAC_MUTO", "PERSO", "ERRORE"):
            t.append(Transizione(f"guasto {motivo} da {s}", s, "SAFE", tipo="guasto"))
        t.append(Transizione(f"guasto TELECAMERA_MUTA da {s}", s, "SAFE", (("quota", False),), tipo="guasto"))
    t += [
        Transizione("calibrazione fatta", "CALIBRAZIONE", "HOLD", imposta=(("p0", True),), tipo="automatico"),
        Transizione("calibrazione fallita", "CALIBRAZIONE", "SAFE", tipo="automatico"),
        Transizione("PARTENZA_BASSA", "CALIBRAZIONE", "SAFE", tipo="automatico"),
        Transizione("S in MANUALE (servo acceso)", "MANUALE", "MANUALE", imposta=(("servo", True),)),  # comandoServo
        Transizione("K,E (p0 dato a mano)", None, None, imposta=(("p0", True),)),
        Transizione("sensore perso", None, None, (("sensore", True),), (("sensore", False),), "ambiente"),
        Transizione("sensore ritrovato", None, None, (("sensore", False),), (("sensore", True),), "ambiente"),
        Transizione("telecamera ferma", None, None, (("quota", True),), (("quota", False),), "ambiente"),
        Transizione("telecamera riparte", None, None, (("quota", False),), (("quota", True),), "ambiente"),
    ]
    if tracking:
        t.append(Transizione("P (profilo) da HOLD", "HOLD", "TRACKING", (("quota", True),)))   # comandoProfilo
        t.append(Transizione("fine del profilo", "TRACKING", "HOLD", tipo="automatico"))
    return t


Marcatura = tuple[str, tuple[bool, ...]]   # (stato, valori delle condizioni nell'ordine di CONDIZIONI)
INIZIALE: Marcatura = ("MANUALE", (True, False, False, False))   # all'avvio: sensore ok, servo spento


def abilitata(m: Marcatura, tr: Transizione) -> bool:
    stato, valori = m
    if tr.da is not None and tr.da != stato:
        return False
    vale = dict(zip(CONDIZIONI, valori))
    return all(vale[c] == v for c, v in tr.richiede)


def scatta(m: Marcatura, tr: Transizione) -> Marcatura:
    stato, valori = m
    vale = {**dict(zip(CONDIZIONI, valori)), **dict(tr.imposta)}
    return (tr.a if tr.a is not None else stato, tuple(vale[c] for c in CONDIZIONI))


def raggiungibili(iniziale: Marcatura, rete: list[Transizione]) -> dict[Marcatura, list[tuple[str, Marcatura]]]:
    grafo: dict[Marcatura, list[tuple[str, Marcatura]]] = {}
    coda = deque([iniziale])
    while coda:
        m = coda.popleft()
        if m in grafo:
            continue
        grafo[m] = [(tr.nome, scatta(m, tr)) for tr in rete if abilitata(m, tr)]
        coda.extend(dopo for _, dopo in grafo[m] if dopo not in grafo)
    return grafo


def posti(m: Marcatura, stati: list[str]) -> dict[str, int]:
    """La marcatura come rete di Petri: token per posto (stati e coppie di condizioni complementari)."""
    marc = {s: int(m[0] == s) for s in stati}
    for c, v in zip(CONDIZIONI, m[1]):
        vero, falso = NOMI_CONDIZIONI[c]
        marc[vero], marc[falso] = int(v), int(not v)
    return marc


def raggiunge(grafo: dict, partenza: Marcatura, obiettivo) -> bool:
    visti, coda = {partenza}, deque([partenza])
    while coda:
        m = coda.popleft()
        if obiettivo(m):
            return True
        for _, dopo in grafo[m]:
            if dopo not in visti:
                visti.add(dopo)
                coda.append(dopo)
    return False


def verifica(tracking: bool) -> list[tuple[str, bool, str]]:
    rete, stati = transizioni(tracking), stati_di(tracking)
    grafo = raggiungibili(INIZIALE, rete)
    vale = lambda m, c: dict(zip(CONDIZIONI, m[1]))[c]  # noqa: E731
    esiti = []
    limitata = all(max(posti(m, stati).values()) <= 1 and sum(posti(m, stati)[s] for s in stati) == 1 for m in grafo)
    esiti.append(("P1 rete 1-limitata, un solo stato marcato", limitata, f"{len(grafo)} marcature raggiungibili"))
    bloccate = [m for m, archi in grafo.items() if not archi]
    esiti.append(("P2 nessun blocco", not bloccate, f"{len(bloccate)} marcature senza transizioni"))
    un_passo = all(any(d[0] == "SAFE" for _, d in grafo[m]) for m in grafo if m[0] != "SAFE")
    esiti.append(("P3 SAFE raggiungibile da ogni marcatura, in un passo", un_passo and
                  all(raggiunge(grafo, m, lambda x: x[0] == "SAFE") for m in grafo), "E e M,SAFE sempre abilitati"))
    uscite = {d[0] for m in grafo if m[0] == "SAFE" for _, d in grafo[m] if d[0] != "SAFE"}
    esiti.append(("P4 da SAFE si esce solo verso MANUALE", uscite == {"MANUALE"}, f"uscite: {sorted(uscite)}"))
    p5 = all(vale(m, "servo") for m in grafo if m[0] not in ("MANUALE", "SAFE")) and \
        all(vale(m, "p0") for m in grafo if m[0] in ("HOLD", "TRACKING"))
    esiti.append(("P5 stati automatici con servo attivo; HOLD/TRACKING con p0 noto", p5,
                  "invariante su tutte le marcature"))
    visti = {m[0] for m in grafo}
    esiti.append(("P6 ogni stato è raggiungibile", visti == set(stati), f"raggiunti: {sorted(visti)}"))
    attesa = sum(1 for m in grafo if m[0] == "SAFE" and not vale(m, "sensore"))
    ritorno = all(raggiunge(grafo, m, lambda x: x[0] == "MANUALE") for m in grafo)
    esiti.append(("P7 da ogni marcatura si torna a MANUALE", ritorno,
                  f"in {attesa} marcature di SAFE serve prima il ritorno del sensore"))
    return esiti


# --- La rete di Petri esplicita: posti, archi e disegno ---------------------------------------------------------

def _posto(condizione: str, valore: bool) -> str:
    return NOMI_CONDIZIONI[condizione][0 if valore else 1]


def _varianti(tracking: bool) -> list[tuple[str, frozenset, frozenset, str]]:
    """Ogni transizione del modello come transizione di Petri (nome, ingressi, uscite, tipo). Una condizione scritta
    senza essere letta dà due varianti, una per ciascun valore di partenza; le varianti che non cambiano nulla non
    servono e sono omesse."""
    rete = []
    for tr in transizioni(tracking):
        lette, scritte = dict(tr.richiede), dict(tr.imposta)
        libere = [c for c in scritte if c not in lette]
        for k in range(2 ** len(libere)):
            prima = {**lette, **{c: bool(k >> i & 1) for i, c in enumerate(libere)}}
            dopo = {**prima, **scritte}
            pre = {_posto(c, v) for c, v in prima.items()}
            post = {_posto(c, v) for c, v in dopo.items()}
            if tr.da is not None:
                pre.add(tr.da)
                post.add(tr.a if tr.a is not None else tr.da)
            if pre == post and tr.da is None:
                continue
            nome = tr.nome + "".join(f" [{_posto(c, prima[c])}]" for c in libere) if libere else tr.nome
            rete.append((nome, frozenset(pre), frozenset(post), tr.tipo))
    return rete


def rete_petri(tracking: bool) -> list[tuple[str, frozenset, frozenset]]:
    """Le transizioni di Petri come (nome, posti d'ingresso, posti d'uscita)."""
    return [(nome, pre, post) for nome, pre, post, _ in _varianti(tracking)]


COLORI = {"comando": "black", "automatico": "blue3", "guasto": "red3", "ambiente": "gray45"}


def dot_della_rete(tracking: bool) -> str:
    """Il disegno della rete in linguaggio DOT: cerchi per i posti (● dove c'è il gettone iniziale), rettangoli per
    le transizioni, colorate per tipo; un arco con due punte è una condizione letta senza cambiarla."""
    stati = stati_di(tracking)
    marcati = {k for k, v in posti(INIZIALE, stati).items() if v}
    righe = ["digraph rete_petri {", '  graph [rankdir=LR, fontname="Helvetica", nodesep=0.15, ranksep=1.2];',
             '  node [fontname="Helvetica", fontsize=9]; edge [arrowsize=0.5];']
    for nome in stati + [n for coppia in NOMI_CONDIZIONI.values() for n in coppia]:
        gettone = "\\n●" if nome in marcati else ""
        stile = ", style=filled, fillcolor=gray92" if nome in stati else ""
        righe.append(f'  "{nome}" [shape=circle, label="{nome}{gettone}"{stile}];')
    for i, (nome, pre, post, tipo) in enumerate(_varianti(tracking)):
        righe.append(f'  t{i} [shape=box, height=0.2, label="{nome}", color={COLORI[tipo]}, fontcolor={COLORI[tipo]}];')
        for posto in sorted(pre | post):
            if posto in pre and posto in post:
                righe.append(f'  "{posto}" -> t{i} [dir=both, color=gray60];')
            elif posto in pre:
                righe.append(f'  "{posto}" -> t{i};')
            else:
                righe.append(f'  t{i} -> "{posto}";')
    righe.append("}")
    return "\n".join(righe) + "\n"


def disegna(tracking: bool, cartella: Path) -> list[Path]:
    """Scrive rete_petri.dot e, se Graphviz c'è, rete_petri.svg e rete_petri.pdf."""
    cartella.mkdir(parents=True, exist_ok=True)
    sorgente = cartella / "rete_petri.dot"
    sorgente.write_text(dot_della_rete(tracking), encoding="utf-8")
    scritti = [sorgente]
    if shutil.which("dot") is None:
        print("Graphviz (dot) non trovato: scritto solo il file .dot", file=sys.stderr)
        return scritti
    for formato in ("svg", "pdf"):
        uscita = cartella / f"rete_petri.{formato}"
        subprocess.run(["dot", f"-T{formato}", str(sorgente), "-o", str(uscita)], check=True)
        scritti.append(uscita)
    return scritti


def main(argomenti: list[str]) -> int:
    p = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    p.add_argument("--senza-tracking", action="store_true", help="la logica del firmware 0.2, senza TRACKING")
    p.add_argument("--disegno", type=Path, help="cartella in cui scrivere la rete di Petri completa (.dot/.svg/.pdf)")
    a = p.parse_args(argomenti)
    if a.disegno is not None:
        for f in disegna(not a.senza_tracking, a.disegno):
            print(f"scritto: {f}")
    esiti = verifica(not a.senza_tracking)
    print("Supervisore del firmware " + ("0.2 (senza TRACKING)" if a.senza_tracking else "0.3.4 (con TRACKING)"))
    print("| proprietà | esito | dettaglio |\n|---|---|---|")
    for nome, ok, dettaglio in esiti:
        print(f"| {nome} | {'verificata' if ok else 'NON VERIFICATA'} | {dettaglio} |")
    return 0 if all(ok for _, ok, _ in esiti) else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
