"""Anteprima del supporto del telefono dalle geometrie esportate da esporta-telefono.cjs (6 dicembre 2026).

Uso:  MPLCONFIGDIR=/private/tmp/palombaro-matplotlib .venv/bin/python hardware/supporto-telefono/anteprima-telefono.py
Scrive anteprima-montato.png: vista d'insieme a 0°, e di fianco a 0° e a +20° (fotocamera verso l'alto).
"""
import json
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
from mpl_toolkits.mplot3d.art3d import Poly3DCollection

CARTELLA = Path(__file__).resolve().parent
SFONDO = "#f4f2ec"


def disegna(ax, scena, elevazione, azimut, titolo):
    facce, colori = [], []
    for pezzo in scena:
        facce.extend(np.asarray(p) for p in pezzo["poligoni"])
        colori.extend([pezzo["colore"]] * len(pezzo["poligoni"]))
    superficie = Poly3DCollection(facce, facecolors=colori, linewidths=0, shade=True,
                                  lightsource=matplotlib.colors.LightSource(azdeg=315, altdeg=45))
    ax.add_collection3d(superficie)
    vertici = np.concatenate(facce)
    basso, alto = vertici.min(axis=0) - 5, vertici.max(axis=0) + 5
    ax.set(xlim=(basso[0], alto[0]), ylim=(basso[1], alto[1]), zlim=(0, alto[2]))
    ax.set_box_aspect(alto - np.array([basso[0], basso[1], 0]), zoom=1.25)
    ax.view_init(elev=elevazione, azim=azimut)
    ax.set_facecolor(SFONDO)
    ax.set_title(titolo, fontsize=12, pad=0)
    ax.set_xlabel("x [mm]")
    ax.set_ylabel("y [mm]")
    ax.set_zlabel("z [mm]")


def main():
    scene = {g: json.loads((CARTELLA / "da-stampare" / f"scena-{g}.json").read_text()) for g in (0, 20)}
    fig = plt.figure(figsize=(18, 7), facecolor=SFONDO, dpi=130)
    disegna(fig.add_subplot(131, projection="3d"), scene[0], 22, -58,
            "Montato a 0°: lente a 15 cm, in orizzontale")
    disegna(fig.add_subplot(132, projection="3d"), scene[0], 0, 0, "Di fianco, 0°")
    disegna(fig.add_subplot(133, projection="3d"), scene[20], 0, 0, "Di fianco, +20°: fotocamera verso l'alto (scatti di 5°)")
    fig.text(0.5, 0.015, "Blu: base con l'orecchia dello snodo · arancio: culla · viola: manopola · "
             "grigio scuro: iPhone con cover (riferimento) · rosso: lente · la bottiglia sta verso −y",
             ha="center", fontsize=11)
    fig.subplots_adjust(left=0, right=1, top=0.95, bottom=0.1, wspace=0)
    fig.savefig(CARTELLA / "anteprima-montato.png", facecolor=SFONDO)


if __name__ == "__main__":
    main()
