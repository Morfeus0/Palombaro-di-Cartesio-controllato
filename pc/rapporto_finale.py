"""Rapporto finale della campagna (storia E3, sottofase 6.2): verdetti sui criteri del foglio A4 e figure.

Dai CSV del ponte (una prova per file, come li scrive pc/campagna.py) produce:
- `criteri.md`: una tabella con i criteri per riga e i controllori per colonna; in ogni cella il valore peggiore
  sulle ripetizioni, la media e il verdetto. Sotto, il dettaglio prova per prova (pc/metriche.py);
- `figure/scenario_<nome>.png`: la quota di tutti i controllori sullo stesso grafico, uno per scenario;
- `figure/criteri.png`: i valori peggiori confrontati con le soglie, un riquadro per criterio;
- con --tutte, anche `figure/prova_<nome>.png`: quota, pressione e servo di ogni prova.

Criteri (MEMORIA § 1), da quali scenari vengono:
- RMS di quota a regime < 5 mm su 3 quote: scenario «quote» (prove senza disturbi);
- gradino di 5 cm, assestamento < 10 s e sovraelongazione < 20 %: scenario «gradino»;
- disturbo recuperato in < 10 s: scenari «colpetto» e «schiaccia»;
- TRACKING (onda): RMS ed errore massimo, senza soglia sul foglio A4 (solo da riportare).
Il fail-safe non si misura da qui: si prova a parte (emergenza) e si scrive a mano.
Le prove che non vengono dalla campagna (es. dati/2026-12-05/…_m4-pid_01.csv) hanno lo scenario «libera»: valgono
per tutti i criteri che contengono, così lo script si prova anche sui dati vecchi.

Uso:  .venv/bin/python pc/rapporto_finale.py dati/finale [altri .csv…] [--uscita dati/finale] [--tutte]
"""
from __future__ import annotations

import argparse
import csv
import re
import sys
from pathlib import Path
from typing import NamedTuple

import numpy as np

import analisi_f4 as f4
import metriche as M

# --- prove -----------------------------------------------------------------------------------------------------

NOMI_CONTROLLORI = {"cascata": "PID in cascata", "pid": "PID su un anello", "onoff": "On-Off"}
NOMI_SCENARI = {"quote": "tre quote", "gradino": "gradino di 5 cm", "onda": "onda (TRACKING)",
                "colpetto": "colpetto", "schiaccia": "bottiglia schiacciata", "libera": "prova libera"}
ORDINE_CONTROLLORI = ("cascata", "pid", "onoff")
GRADINO_MIN_M = 0.045           # «gradino di 5 cm»: i salti più piccoli (es. il PID che sposta il riferimento) no
QUOTE_MIN = 3                   # il foglio A4 chiede l'RMS su 3 quote

_CAMPAGNA = re.compile(r"campagna_([a-z0-9]+)_([a-z]+)_r(\d+)")
_GIORNO = re.compile(r"^\d{4}-\d{2}-\d{2}_(.+?)(_\d+)?$")


class Prova(NamedTuple):
    percorso: Path
    controllore: str
    scenario: str
    ripetizione: int


def identifica(percorso: Path, indice: dict[str, tuple[str, str, int]] | None = None) -> Prova:
    """Controllore, scenario e ripetizione: dall'indice della campagna, se no dal nome del file."""
    nome = percorso.name
    if indice and nome in indice:
        return Prova(percorso, *indice[nome])
    m = _CAMPAGNA.search(nome)
    if m:
        return Prova(percorso, m.group(1), m.group(2), int(m.group(3)))
    radice = nome.split(".")[0]
    g = _GIORNO.match(radice)
    return Prova(percorso, g.group(1) if g else radice, "libera", 1)


def leggi_indice(cartella: Path) -> dict[str, tuple[str, str, int]]:
    """campagna_indice.csv di pc/campagna.py: nome del CSV → (controllore, scenario, ripetizione)."""
    indice = cartella / "campagna_indice.csv"
    if not indice.exists():
        return {}
    with indice.open(encoding="utf-8") as f:
        return {r["csv"]: (r["controllore"], r["scenario"], int(r["ripetizione"]))
                for r in csv.DictReader(f) if r.get("csv")}


def trova(argomenti: list[Path]) -> list[Prova]:
    prove: list[Prova] = []
    for a in argomenti:
        if a.is_dir():
            indice = leggi_indice(a)
            file = sorted(list(a.glob("*.csv")) + list(a.glob("*.csv.gz")))
            prove += [identifica(p, indice) for p in file if not p.name.startswith("campagna_indice")]
        else:
            prove.append(identifica(a, leggi_indice(a.parent)))
    return prove


# --- verdetti --------------------------------------------------------------------------------------------------

class Verdetto(NamedTuple):
    valore: str                 # testo della cella
    peggiore: float | None      # nell'unità del criterio (mm, s, %), per la figura
    superato: bool | None       # None: non misurato o incompleto
    prove: int


class Criterio(NamedTuple):
    chiave: str
    nome: str
    soglia: str
    scenari: tuple[str, ...]
    unita: str
    limite: float | None


CRITERI = (
    Criterio("rms", "RMS di quota a regime", "< 5 mm su 3 quote", ("quote", "libera"), "mm", M.RMS_MAX_M * 1000),
    Criterio("assestamento", "Gradino di 5 cm: assestamento", "< 10 s", ("gradino", "libera"), "s",
             f4.ASSESTAMENTO_MAX_QUOTA_S),
    Criterio("sovraelongazione", "Gradino di 5 cm: sovraelongazione", "< 20 %", ("gradino", "libera"), "%",
             M.SOVRAELONGAZIONE_MAX * 100),
    Criterio("disturbo", "Disturbo recuperato", "< 10 s", ("colpetto", "schiaccia", "libera"), "s",
             M.RECUPERO_MAX_S),
    Criterio("tracking", "TRACKING: RMS / errore massimo", "da riportare", ("onda",), "mm", None),
)


def _n(v: float, cifre: int = 1) -> str:
    return f"{v:.{cifre}f}".replace(".", ",")


def _vuoto() -> Verdetto:
    return Verdetto("—", None, None, 0)


def verdetto_rms(riassunti: list[dict]) -> Verdetto:
    regimi = [r for x in riassunti for r in x["regime"]]
    if not regimi:
        return _vuoto()
    peggiore = max(r.rms for r in regimi) * 1000
    media = float(np.mean([r.rms for r in regimi])) * 1000
    quote = {round(r.quota_rif, 3) for r in regimi}
    testo = f"{_n(peggiore)} mm (media {_n(media)}; {len(quote)} quote)"
    if len(quote) < QUOTE_MIN:
        return Verdetto(testo + ", incompleto", peggiore, None, len(riassunti))
    return Verdetto(testo, peggiore, all(r.superato for r in regimi), len(riassunti))


def _gradini_grandi(riassunti: list[dict]) -> list[f4.Gradino]:
    return [g for x in riassunti for g in x["gradini"] if abs(g.ampiezza) >= GRADINO_MIN_M]


def verdetto_assestamento(riassunti: list[dict]) -> Verdetto:
    g = _gradini_grandi(riassunti)
    if not g:
        return _vuoto()
    if any(x.assestamento is None for x in g):
        return Verdetto("non assestato", None, False, len(riassunti))
    tempi = [x.assestamento for x in g]
    return Verdetto(f"{_n(max(tempi))} s (media {_n(float(np.mean(tempi)))}; {len(g)} gradini)", max(tempi),
                    max(tempi) < f4.ASSESTAMENTO_MAX_QUOTA_S, len(riassunti))


def verdetto_sovraelongazione(riassunti: list[dict]) -> Verdetto:
    g = _gradini_grandi(riassunti)
    if not g:
        return _vuoto()
    s = [x.sovraelongazione * 100 for x in g]
    return Verdetto(f"{_n(max(s), 0)} % (media {_n(float(np.mean(s)), 0)}; {len(g)} gradini)", max(s),
                    max(s) < M.SOVRAELONGAZIONE_MAX * 100, len(riassunti))


def verdetto_disturbo(riassunti: list[dict]) -> Verdetto:
    d = [x for r in riassunti for x in r["disturbi"]]
    if not d:
        return _vuoto()
    if any(x.recupero is None for x in d):
        return Verdetto(f"non recuperato ({len(d)} disturbi)", None, False, len(riassunti))
    tempi = [x.recupero for x in d]
    return Verdetto(f"{_n(max(tempi))} s (media {_n(float(np.mean(tempi)))}; {len(d)} disturbi)", max(tempi),
                    all(x.superato for x in d), len(riassunti))


def verdetto_tracking(riassunti: list[dict]) -> Verdetto:
    t = [r["inseguimento"] for r in riassunti if r["inseguimento"] is not None]
    if not t:
        return _vuoto()
    rms = max(x.rms for x in t) * 1000
    return Verdetto(f"{_n(rms)} / {_n(max(x.errore_max for x in t) * 1000)} mm", rms, None, len(riassunti))


VERDETTI = {"rms": verdetto_rms, "assestamento": verdetto_assestamento,
            "sovraelongazione": verdetto_sovraelongazione, "disturbo": verdetto_disturbo,
            "tracking": verdetto_tracking}


def ordina_controllori(nomi: set[str]) -> list[str]:
    fissi = [c for c in ORDINE_CONTROLLORI if c in nomi]
    return fissi + sorted(nomi - set(fissi))


def tabella_criteri(prove: list[Prova], riassunti: dict[Path, dict]) -> tuple[list[str], dict]:
    """(righe Markdown, {(criterio, controllore): Verdetto})."""
    controllori = ordina_controllori({p.controllore for p in prove})
    esiti: dict[tuple[str, str], Verdetto] = {}
    for crit in CRITERI:
        for c in controllori:
            scelti = [riassunti[p.percorso] for p in prove if p.controllore == c and p.scenario in crit.scenari]
            esiti[crit.chiave, c] = VERDETTI[crit.chiave](scelti) if scelti else _vuoto()
    segno = {True: "✅", False: "❌", None: ""}
    nomi = [NOMI_CONTROLLORI.get(c, c) for c in controllori]
    righe = ["| Criterio | Soglia | " + " | ".join(nomi) + " |", "|---|---|" + "---|" * len(controllori)]
    for crit in CRITERI:
        celle = [f"{segno[esiti[crit.chiave, c].superato]} {esiti[crit.chiave, c].valore}".strip()
                 for c in controllori]
        righe.append(f"| {crit.nome} | {crit.soglia} | " + " | ".join(celle) + " |")
    righe.append("| Fail-safe verso SAFE | prova di emergenza | " + " | ".join("da scrivere a mano" for _ in controllori)
                 + " |")
    return righe, esiti


# --- figure ----------------------------------------------------------------------------------------------------

# tavolozza categorica in ordine fisso (dataviz, primi tre posti validati anche tutti contro tutti):
# il colore segue il controllore, mai l'ordine in cui compare
COLORI = {"cascata": "#257de0", "pid": "#f47230", "onoff": "#00b894"}
ALTRI_COLORI = ("#6a4ce2", "#008a17", "#f2a600", "#ee7fac", "#ec4647")
TESTO = "#191919"
TESTO_2 = "#666666"
GRIGLIA = "#e3e3e3"
FASCIA = "#ececec"


def colori(controllori: list[str]) -> dict[str, str]:
    altri = iter(ALTRI_COLORI)
    return {c: COLORI[c] if c in COLORI else next(altri, TESTO_2) for c in controllori}


def stile():
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    plt.rcParams.update({
        "font.family": ["Helvetica Neue", "Helvetica", "DejaVu Sans"],
        "font.size": 10, "axes.titlesize": 12, "axes.titleweight": "bold", "axes.titlelocation": "left",
        "axes.labelcolor": TESTO_2, "axes.edgecolor": GRIGLIA, "axes.spines.top": False,
        "axes.spines.right": False, "axes.grid": True, "grid.color": GRIGLIA, "grid.linewidth": 0.8,
        "xtick.color": TESTO_2, "ytick.color": TESTO_2, "text.color": TESTO, "lines.linewidth": 1.4,
        "legend.frameon": False, "axes.axisbelow": True, "figure.dpi": 150, "savefig.dpi": 150, "savefig.bbox": "tight",
    })
    return plt


def _virgola(asse) -> None:
    from matplotlib.ticker import FuncFormatter
    f = FuncFormatter(lambda v, _: f"{v:g}".replace(".", ","))
    asse.xaxis.set_major_formatter(f)
    asse.yaxis.set_major_formatter(f)


def _serie(c: list[f4.Campione]):
    t = np.array([x.t for x in c])
    q = np.array([np.nan if x.quota is None else x.quota * 100 for x in c])
    r = np.array([np.nan if x.quota_rif is None else x.quota_rif * 100 for x in c])
    return t, q, r


def figura_scenario(scenario: str, prove: list[Prova], campioni: dict[Path, list], uscita: Path) -> None:
    """Quota di tutti i controllori: la prima ripetizione piena, le altre leggere dietro."""
    plt = stile()
    controllori = ordina_controllori({p.controllore for p in prove})
    tinta = colori(controllori)
    fig, a = plt.subplots(figsize=(9, 4.2))
    rif_fatto = False
    posto = {c: i for i, c in enumerate(controllori)}
    # le ripetizioni dopo la prima disegnate prima (sotto); legenda nell'ordine fisso dei controllori
    for p in sorted(prove, key=lambda x: (x.ripetizione == 1, posto[x.controllore])):
        t, q, r = _serie(campioni[p.percorso])
        prima = p.ripetizione == min(x.ripetizione for x in prove if x.controllore == p.controllore)
        if prima and not rif_fatto:
            a.fill_between(t, r - M.FASCIA_M * 100, r + M.FASCIA_M * 100, color=FASCIA, lw=0, label="voluta ±5 mm")
            a.plot(t, r, "--", color=TESTO_2, lw=1.0, label="quota voluta")
            rif_fatto = True
        a.plot(t, q, color=tinta[p.controllore], lw=1.4 if prima else 0.8, alpha=1.0 if prima else 0.35,
               label=NOMI_CONTROLLORI.get(p.controllore, p.controllore) if prima else None)
    a.set_xlabel("tempo [s]")
    a.set_ylabel("quota di P1 [cm]")
    a.set_title(f"Scenario: {NOMI_SCENARI.get(scenario, scenario)}")
    a.legend(loc="upper left", bbox_to_anchor=(0, -0.16), ncol=5)
    _virgola(a)
    fig.savefig(uscita)
    plt.close(fig)


def figura_criteri(esiti: dict, controllori: list[str], uscita: Path) -> None:
    """Un riquadro per criterio con soglia: barre orizzontali per controllore, valore peggiore scritto a fianco."""
    plt = stile()
    con_soglia = [c for c in CRITERI if c.limite is not None]
    tinta = colori(controllori)
    fig, assi = plt.subplots(1, len(con_soglia), figsize=(3.0 * len(con_soglia), 1.3 + 0.55 * len(controllori)),
                             sharey=True, layout="constrained")
    y = np.arange(len(controllori))
    for a, crit in zip(np.atleast_1d(assi), con_soglia):
        valori = [esiti[crit.chiave, c].peggiore for c in controllori]
        alti = [0 if v is None else v for v in valori]
        a.barh(y, alti, height=0.5, color=[tinta[c] for c in controllori])
        a.axvline(crit.limite, color=TESTO, lw=1.0, ls="--")
        cima = max([crit.limite] + alti) * 1.45
        a.set_xlim(0, cima)
        for yi, v, c in zip(y, valori, controllori):
            esito = esiti[crit.chiave, c].superato
            segno = {True: " sì", False: " no", None: ""}[esito]
            testo = "n.d." if v is None else _n(v, 0 if crit.unita == "%" else 1) + segno
            a.text((0 if v is None else v) + cima * 0.02, yi, testo, va="center", fontsize=9, color=TESTO,
                   bbox={"facecolor": "white", "edgecolor": "none", "pad": 1.0})
        a.set_title(f"{crit.nome.split(': ')[-1]} [{crit.unita}]", fontsize=10)
        a.text(crit.limite, -0.55, f"soglia {_n(crit.limite, 0)}", fontsize=8, color=TESTO_2, ha="center",
               va="bottom")
        a.grid(axis="y", visible=False)
        _virgola(a)
    a0 = np.atleast_1d(assi)[0]
    a0.set_yticks(y, [NOMI_CONTROLLORI.get(c, c) for c in controllori])
    a0.set_ylim(len(controllori) - 0.5, -0.8)
    fig.suptitle("Criteri del foglio A4: valore peggiore sulle ripetizioni (sì/no = superato)", x=0.01, ha="left",
                 fontweight="bold", fontsize=12)
    fig.savefig(uscita)
    plt.close(fig)


def figura_prova(prova: Prova, c: list[f4.Campione], uscita: Path, tinta: str | None = None) -> None:
    plt = stile()
    tinta = tinta or colori([prova.controllore])[prova.controllore]
    t, q, r = _serie(c)
    fig, (a, b, s) = plt.subplots(3, 1, figsize=(9, 6.5), sharex=True, height_ratios=(2, 1, 1))
    a.fill_between(t, r - M.FASCIA_M * 100, r + M.FASCIA_M * 100, color=FASCIA, lw=0)
    a.plot(t, r, "--", color=TESTO_2, lw=1.0, label="voluta")
    a.plot(t, q, color=tinta, label="misurata")
    a.set_ylabel("quota [cm]")
    a.legend(loc="lower right", ncol=2)
    b.plot(t, [x.p_rif / 1000 if x.p_rif > 0 else np.nan for x in c], "--", color=TESTO_2, lw=1.0)
    b.plot(t, [x.p / 1000 for x in c], color=tinta)
    b.set_ylabel("pressione [kPa]")
    s.plot(t, [x.u for x in c], color=tinta)
    s.set_ylabel("servo [°]")
    s.set_xlabel("tempo [s]")
    a.set_title(f"{NOMI_CONTROLLORI.get(prova.controllore, prova.controllore)} · "
                f"{NOMI_SCENARI.get(prova.scenario, prova.scenario)} · ripetizione {prova.ripetizione}")
    for asse in (a, b, s):
        _virgola(asse)
    fig.savefig(uscita)
    plt.close(fig)


# --- main ------------------------------------------------------------------------------------------------------

def rapporto(prove: list[Prova], uscita: Path, tutte: bool = False) -> Path:
    campioni = {p.percorso: f4.apri(p.percorso)[1] for p in prove}
    riassunti = {p.percorso: M.riassunto(campioni[p.percorso]) for p in prove}
    righe, esiti = tabella_criteri(prove, riassunti)
    figure = uscita / "figure"
    figure.mkdir(parents=True, exist_ok=True)
    for scenario in sorted({p.scenario for p in prove}):
        figura_scenario(scenario, [p for p in prove if p.scenario == scenario], campioni,
                        figure / f"scenario_{scenario}.png")
    controllori = ordina_controllori({p.controllore for p in prove})
    figura_criteri(esiti, controllori, figure / "criteri.png")
    if tutte:
        tinta = colori(controllori)
        for p in prove:
            figura_prova(p, campioni[p.percorso], figure / f"prova_{p.percorso.name.split('.')[0]}.png",
                         tinta[p.controllore])
    dettaglio = [M.INTESTAZIONE] + [M.riga_tabella(p.percorso.name, riassunti[p.percorso]) for p in prove]
    testo = ["# Criteri del foglio A4", "",
             f"{len(prove)} prove · celle: valore peggiore sulle ripetizioni (media; quante misure) · "
             "✅ superato, ❌ no, niente segno: non misurato o incompleto.", "", *righe, "",
             "![Criteri](figure/criteri.png)", "", "## Prova per prova", "", *dettaglio, ""]
    md = uscita / "criteri.md"
    md.write_text("\n".join(testo), encoding="utf-8")
    return md


def main(argomenti: list[str]) -> int:
    parser = argparse.ArgumentParser(description="Verdetti sui criteri del foglio A4 e figure della campagna.")
    parser.add_argument("dati", nargs="+", type=Path, help="cartelle (es. dati/finale) o CSV del ponte")
    parser.add_argument("--uscita", type=Path, help="dove scrivere criteri.md e figure/ (default: la prima cartella)")
    parser.add_argument("--tutte", action="store_true", help="anche una figura per ogni prova")
    a = parser.parse_args(argomenti)
    leggibili = []
    for p in trova(a.dati):
        try:
            f4.apri(p.percorso)
            leggibili.append(p)
        except (OSError, KeyError, ValueError) as errore:
            print(f"{p.percorso}: non leggibile ({errore}), saltato", file=sys.stderr)
    if not leggibili:
        parser.error("nessun CSV leggibile")
    uscita = a.uscita or (a.dati[0] if a.dati[0].is_dir() else a.dati[0].parent)
    md = rapporto(leggibili, uscita, a.tutte)
    print(md.read_text(encoding="utf-8"))
    print(f"scritto: {md} e {uscita / 'figure'}/")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
