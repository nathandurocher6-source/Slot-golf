# Practice Panic! · Golfer HIT V4

Dans Rive Desktop, ouvrir le plan de travail **Golfer - HIT V4**, passer en mode **Animate** et choisir l’une des deux timelines.

| Timeline | Durée | Calques animés |
| --- | --- | --- |
| `ARM_ROTATION_TEST` | 120 images à 60 i/s | Les deux pivots d’épaule. Le buste et le bas du corps restent fixes. |
| `HIT` | 108 images à 60 i/s | Les deux pivots d’épaule et le pivot du bassin. Les chaussures restent ancrées. |

Les rotations et les translations X/Y se règlent directement sous **Right shoulder pivot** et **Left shoulder pivot**. Le driver forme une seule image avec le bras gauche. Les quatre images originales sont référencées dans le dossier `animation ` de l’application, dont le nom contient un espace final. Les masques de raccord sont éditables dans le fichier Rive.

La machine **V4 preview** joue `HIT` au clic. Les propriétés booléennes `hit` et `armRotationTest` permettent aussi de déclencher les timelines. Pour prévisualiser le fichier local, lancer `rive .` depuis ce dossier.

## Synchronisation PixiJS

Le contact est à l’image 32 de `HIT`, soit 533⅓ ms. Le repère **Driver face contact reference** correspond au pixel du club qui rencontre la balle à cette image. **Tee · ball centre reference** conserve la position de la station V7.4.

La vidéo de frappe associe le rendu natif Rive à la balle et au tee rendus dans PixiJS. Le montage déclenche `flightPose` et `teeExtension` à partir de `BALL_IMPACT`. La descente dure 310 ms, suivie de 500 ms à vide et de 330 ms pour la remontée. Le runtime de jeu est indépendant du prototype.
