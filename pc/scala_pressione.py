"""Comando → pressione, gioco e tenuta a circuito chiuso, in una prova sola (storie A4 e A5, 5 dicembre).

Prima: circuito chiuso con il servo all'estremo basso (stantuffo tirato fuori, dentro la pressione della stanza).
Poi il programma, da solo:
  1. gradini di --passo gradi da --da ad --a (andata), poi di nuovo giù (ritorno) e su (andata bis): a ogni gradino
     aspetta --attesa secondi e fa la media della pressione dell'ultimo secondo;
  2. resta fermo ad --a per --tenuta secondi e misura quanta sovrapressione resta (A4: almeno il 70 % dopo 10 minuti).
Stampa la tabella, la pendenza (Pa per grado, da passare a pc/chiusura.py --pa-grado e a K,G), il gioco (differenza
andata–ritorno) e la tenuta; scrive tutto anche in dati/<giorno>/<giorno>_scala_NN.txt.

Usa i programmi che girano già: scrive gli angoli nel file dei comandi (pc/registra_seriale.py o pc/bridge.py) e
legge la pressione dalle righe T del loro registro. Si ferma se la scheda va in SAFE o se il registro si ferma.

Uso:  .venv/bin/python pc/scala_pressione.py [--da 26 --a 156 --passo 10 --attesa 4 --tenuta 600]
"""
from __future__ import annotations

import argparse
import sys
import time
from pathlib import Path
from typing import NamedTuple

sys.path.insert(0, str(Path(__file__).resolve().parent))
from comanda import manda  # noqa: E402
from protocollo import analizza  # noqa: E402

CODA_BYTE = 60_000          # circa 5 s di registro: basta per l'ultimo secondo di letture
FINESTRA_MS = 1000          # media della pressione sull'ultimo secondo del gradino
REGISTRO_FERMO_S = 3.0
TENUTA_MINIMA = 0.70        # A4 e 1.6: dopo 10 minuti resta almeno il 70 % della sovrapressione
CAMPIONE_TENUTA_S = 30


class Lettura(NamedTuple):
    t_ms: int
    p_pa: int
    stato: str


def letture_t(testo: str) -> list[Lettura]:
    """Le righe T valide di un pezzo di registro («HH:MM:SS.mmm $T,…*CC»), nell'ordine."""
    uscita = []
    for riga in testo.splitlines():
        parti = riga.split(" ", 1)
        if len(parti) != 2:
            continue
        analizzata = analizza(parti[1])
        if analizzata is None or analizzata[0] != "T" or len(analizzata[1]) < 5:
            continue
        campi = analizzata[1]
        try:
            uscita.append(Lettura(int(campi[1]), int(campi[2]), campi[4]))
        except ValueError:
            continue
    return uscita


def media_ultimo_secondo(letture: list[Lettura], finestra_ms: int = FINESTRA_MS) -> float | None:
    """Pressione media delle letture dell'ultima finestra (orologio della scheda); None senza letture buone."""
    if not letture:
        return None
    fine = letture[-1].t_ms
    buone = [l.p_pa for l in letture if l.t_ms > fine - finestra_ms and l.p_pa > 0]
    return sum(buone) / len(buone) if buone else None


def pendenza(punti: list[tuple[int, float]]) -> float:
    """Pa per grado della retta ai minimi quadrati attraverso (angolo, pressione)."""
    n = len(punti)
    if n < 2:
        raise ValueError("servono almeno due gradini")
    mx = sum(a for a, _ in punti) / n
    my = sum(p for _, p in punti) / n
    sxx = sum((a - mx) ** 2 for a, _ in punti)
    if sxx == 0:
        raise ValueError("gli angoli sono tutti uguali")
    return sum((a - mx) * (p - my) for a, p in punti) / sxx


def gioco_pa(andata: dict[int, float], ritorno: dict[int, float]) -> float:
    """Differenza media andata − ritorno sugli angoli in comune, esclusi i due estremi (dove si inverte)."""
    comuni = sorted(set(andata) & set(ritorno))[1:-1]
    if not comuni:
        raise ValueError("nessun angolo in comune fra andata e ritorno")
    return sum(andata[a] - ritorno[a] for a in comuni) / len(comuni)


def tenuta(stanza_pa: float, inizio_pa: float, fine_pa: float) -> float:
    """Frazione della sovrapressione rimasta (1 = nessuna perdita)."""
    sovra = inizio_pa - stanza_pa
    if sovra <= 0:
        raise ValueError("nessuna sovrapressione all'inizio della tenuta")
    return (fine_pa - stanza_pa) / sovra


def gradini(da: int, a: int, passo: int) -> list[int]:
    """Da «da» ad «a» compresi, a passi di «passo» (l'ultimo gradino è sempre «a»)."""
    verso = 1 if a >= da else -1
    uscita = list(range(da, a, verso * passo))
    return uscita + [a]


class Banco:
    def __init__(self, cartella: Path):
        self.cartella = cartella
        giorno = cartella.name
        candidati = [cartella / f"{giorno}_seriale.log", cartella / f"{giorno}_bridge.log"]
        esistenti = [c for c in candidati if c.exists()]
        if not esistenti:
            raise SystemExit(f"nessun registro in {cartella}: il registratore o il ponte sono accesi?")
        self.registro = max(esistenti, key=lambda c: c.stat().st_mtime)

    def coda(self) -> list[Lettura]:
        with open(self.registro, "rb") as f:
            f.seek(0, 2)
            f.seek(max(0, f.tell() - CODA_BYTE))
            return letture_t(f.read().decode("utf-8", errors="replace"))

    def controlla(self) -> list[Lettura]:
        if time.time() - self.registro.stat().st_mtime > REGISTRO_FERMO_S:
            raise RuntimeError("il registro è fermo: scheda staccata o registratore spento")
        letture = self.coda()
        if not letture:
            raise RuntimeError("nessuna riga T nel registro")
        if letture[-1].stato == "S":
            raise RuntimeError("la scheda è in SAFE: «Esci da SAFE» nella dashboard e rilanciare")
        return letture

    def pressione(self) -> float:
        media = media_ultimo_secondo(self.controlla())
        if media is None:
            raise RuntimeError("il sensore non dà letture")
        return media

    def angolo(self, gradi: int) -> None:
        manda([str(gradi)], self.cartella)


def misura_gradini(banco: Banco, angoli: list[int], attesa: float, nome: str, scrivi) -> dict[int, float]:
    uscita = {}
    for a in angoli:
        banco.angolo(a)
        time.sleep(attesa)
        uscita[a] = banco.pressione()
        scrivi(f"{nome:8s} {a:4d}°  {uscita[a] / 1000:8.3f} kPa")
    return uscita


def file_uscita(cartella: Path) -> Path:
    for n in range(1, 100):
        f = cartella / f"{cartella.name}_scala_{n:02d}.txt"
        if not f.exists():
            return f
    raise SystemExit("troppi file di uscita")


def main() -> None:
    parser = argparse.ArgumentParser(description="Comando → pressione, gioco e tenuta (A4, A5)")
    parser.add_argument("--cartella", type=Path,
                        default=Path(__file__).resolve().parent.parent / "dati" / time.strftime("%Y-%m-%d"))
    parser.add_argument("--da", type=int, default=26)
    parser.add_argument("--a", type=int, default=156)
    parser.add_argument("--passo", type=int, default=10)
    parser.add_argument("--attesa", type=float, default=4.0, help="secondi per gradino")
    parser.add_argument("--tenuta", type=float, default=600.0, help="secondi fermi all'estremo alto (0: niente tenuta)")
    arg = parser.parse_args()

    banco = Banco(arg.cartella)
    uscita = file_uscita(arg.cartella)

    def scrivi(testo: str) -> None:
        print(testo, flush=True)
        with open(uscita, "a", encoding="utf-8") as f:
            f.write(testo + "\n")

    scrivi(f"# scala di pressione {time.strftime('%Y-%m-%d %H:%M:%S')}  registro {banco.registro.name}")
    try:
        banco.angolo(arg.da)
        time.sleep(arg.attesa)
        stanza = banco.pressione()
        scrivi(f"# partenza a {arg.da}°: {stanza / 1000:.3f} kPa (circuito chiuso qui: pressione della stanza)")
        su = gradini(arg.da, arg.a, arg.passo)
        andata = misura_gradini(banco, su, arg.attesa, "andata", scrivi)
        ritorno = misura_gradini(banco, list(reversed(su)), arg.attesa, "ritorno", scrivi)
        andata2 = misura_gradini(banco, su, arg.attesa, "andata2", scrivi)

        pa_grado = pendenza(list(andata.items()) + list(andata2.items()))
        scrivi(f"# pendenza {pa_grado:.1f} Pa/grado  (pc/chiusura.py --pa-grado {pa_grado:.1f}; K,G,{pa_grado:.1f})")
        scrivi(f"# escursione {arg.da}→{arg.a}: {(andata2[arg.a] - andata2[arg.da]) / 1000:.3f} kPa")
        gp = gioco_pa(andata, ritorno)
        scrivi(f"# gioco andata − ritorno: {gp:.0f} Pa  ≈ {gp / pa_grado:.1f}°")

        if arg.tenuta > 0:
            inizio = banco.pressione()
            scrivi(f"# tenuta a {arg.a}° per {arg.tenuta:.0f} s, da {inizio / 1000:.3f} kPa")
            partenza = time.time()
            fine = inizio
            while time.time() - partenza < arg.tenuta:
                time.sleep(min(CAMPIONE_TENUTA_S, arg.tenuta - (time.time() - partenza)))
                fine = banco.pressione()
                scrivi(f"tenuta   {time.time() - partenza:5.0f} s  {fine / 1000:8.3f} kPa  "
                       f"resta {tenuta(stanza, inizio, fine):.1%}")
            resto = tenuta(stanza, inizio, fine)
            esito = "OK" if resto >= TENUTA_MINIMA else "NON SUPERATA"
            scrivi(f"# tenuta: resta il {resto:.1%} della sovrapressione dopo {arg.tenuta:.0f} s → {esito} "
                   f"(minimo {TENUTA_MINIMA:.0%})")
    except (RuntimeError, ValueError) as errore:
        scrivi(f"# FERMATA: {errore}")
        sys.exit(1)
    finally:
        banco.angolo(arg.da)
        scrivi(f"# servo riportato a {arg.da}° (pressione di nuovo vicino alla stanza)")


if __name__ == "__main__":
    main()
