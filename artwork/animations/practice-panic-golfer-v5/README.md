# Practice Panic! · Golfer V5.1

Le document **Practice Panic - Golfer V5 - Editable Layers** contient un seul artboard, **Golfer V5**, avec quatre images au même niveau de la hiérarchie. Les quatre PNG du dossier `animation ` sont référencés directement, avec leur transparence et leurs raccords d’origine.

| Fichier dans le dossier | Calque Rive | Origine |
| --- | --- | --- |
| `torso.png` | Buste et tête | Bassin |
| `arm_left_driver.png` | Bras gauche + driver | Épaule gauche |
| `arm_right.png` | Bras droit | Épaule droite |
| `lower_body.png` | Bas du corps | Entre les appuis |

## Manipuler les images dans Rive Desktop

1. Ouvrir le fichier depuis **Birdie Breakout → Personal Files** et passer en mode **Design**.
2. Dans **Hierarchy**, ouvrir **Golfer V5** et sélectionner le calque voulu. Le cadenas ouvert confirme que le calque est déverrouillé. L’icône en forme d’œil change sa visibilité.
3. Pour déplacer l’image, la faire glisser sur le canevas ou modifier **Position X/Y** dans **Node**. Pour la faire pivoter, tirer l’anneau autour du repère bleu ou modifier **Rotation** dans le même panneau.
4. Pour lire la frappe complète, passer en mode **Animate**, sélectionner **HIT_SOFT**, remettre la tête de lecture à zéro et cliquer sur **Play**. La lecture se termine à l’image 104 (1,73 s). **HIT_RESTORED** conserve les clés et les interpolations de la V5 pour la comparaison.
5. Pour régler un bras séparément, sélectionner **ARM_TEST** pour le gauche ou **ARM_TEST_RIGHT** pour le droit. La rotation monte de 45° à l’image 30, puis revient à la pose de départ à l’image 60.

Dans **HIT_SOFT**, les trois calques du haut du corps sont modifiables directement dans la timeline. Les deux rotations d’épaule progressent ensemble. Les clés de position des bras compensent l’écart entre les deux pivots pour maintenir la prise sur le grip. Le buste pivote légèrement autour du bassin et le calque des jambes reste fixe.

Dans **HIT_SOFT**, quatre sommets du haut de la manche droite gardent le raccord à sa position de référence sur le polo. La correction reste neutre jusqu’au passage par la pose d’adresse, à l’image 33. Elle suit ensuite la rotation et la position du bras jusqu’au retour à la pose de départ, à l’image 104. Les mains et le driver suivent la transformation rigide de leur image. Pour modifier l’ampleur du geste, ajuster les deux pistes **Rotation** et leurs clés de position ensemble. Pour régler le raccord, modifier les pistes **X** et **Y** de ces quatre sommets.

L’absence volontaire de State Machine peut faire apparaître un avertissement dans **Problems**. La lecture des deux timelines se fait à la demande dans l’éditeur.

## V9 · Mascotte vivante

Dans Rive Desktop, ouvrir **Animate** puis **Mascotte · démonstration** et lancer
la lecture. Le corps respire, le regard et le clignement continuent sur des
couches indépendantes et la frappe commence vers 12 s. Les sons du jeu sont
gérés séparément.

- **IDLE_LIFE** déplace légèrement le groupe Haut du corps. Les jambes restent
  ancrées. **HIT_FINAL** conserve toutes les clés et interpolations de
  HIT_SOFT. L’ordre visuel place les deux bras devant la ceinture.
- **BLINK** anime la descente des textures de paupières. **LOOK** déplace les
  iris dans deux ouvertures distinctes. Les calques du visage héritent du
  pivot du buste.
- **ARM_TEST**, **ARM_TEST_RIGHT** et **HIT_RESTORED** restent disponibles.
  La révision précédente de HIT_SOFT se trouve dans l’historique Rive
  et dans l’archive de sauvegarde remise avec la V9.
- Les PNG sous face/ proviennent des trois masters fournis dans artwork/practice
  et du buste original, conservés séparément. Le build du jeu lit les
  transformations et les PNG de ce projet avec PixiJS. Le script
  prepare_practice_animation.py de l’application régénère ces données après
  une édition locale validée.
