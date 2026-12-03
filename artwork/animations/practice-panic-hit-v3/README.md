# Practice Panic! | HIT V3

`HIT V3 - Motion study` est une étude de mouvement en Rive. Les traits colorés matérialisent les articulations et le PNG à l’adresse sert de repère. `Practice Panic! - HIT V2` est le plan de travail illustré de comparaison.

## Editer le swing

La timeline native `HIT_FULL_SWING` est à 60 i/s et dure 138 images. Le bassin amorce la transition. Le torse accompagne ensuite les deux chaînes épaule–coude, contraintes par IK vers deux repères du même contrôle de grip. Le driver utilise une découpe du PNG original et tourne en bloc avec ce contrôle.

| Image | Temps indicatif | Pose |
| --- | --- | --- |
| 0 | 0 ms | Adresse |
| 12 | 200 ms | Début du recul |
| 39 | 650 ms | Armement maximal |
| 48 | 800 ms | Descente |
| 57 | 950 ms | Contact et événement `BALL_IMPACT` |
| 78 | 1300 ms | Accompagnement |
| 96 | 1600 ms | Stabilisation |
| 138 | 2300 ms | Retour à l’adresse |

Le calage utilise le repère V2 et un décalage d’artboard de +450 px en X et +340 px en Y. Le point de contact illustré est à environ (1447, 1682) dans l’artboard avant mise à l’échelle. Le montage de validation sépare le rendu Rive de la balle et du tee PixiJS. Le déclenchement part de l’événement observé dans la capture native, et la pause à vide reprend les 500 ms du jeu.

## Illustrations requises pour habiller les extrêmes

Le bras éloigné fourni contient une zone de manche et de gant déjà masquée dans la pose d’adresse. Au-dessus de l’épaule, cette découpe laisse visibles des bords ouverts. Le buste disponible contient déjà la manche au premier plan. La fin de swing du dossier `artwork/stake studio engine` incorpore le shaft derrière le cou et s’arrête aux cuisses.

Pour couvrir les zones exposées, il faudrait deux poses RGBA au cadrage du PNG d’adresse, ou les éléments suivants au même repère. Buste tourné avec dos, omoplates et dessous du col peints. Bras éloigné complet avec manche et avant-bras. Avant-bras et main gantée et main nue sur le grip pour chaque pose. Un haut de pantalon et une ceinture complets à la jonction du buste et des jambes. Le driver isolé et l’adresse d’origine existent déjà.
