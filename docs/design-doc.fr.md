# Session de Conception : Jeux Incrémentaux & *L'Architecte du Code*

> **Document historique.** C'est le document de conception d'origine : ses chiffres (45 améliorations, ~10 h) ne sont
> plus tenus à jour. En cas de désaccord, le code (`src/core/data/`) fait foi, puis [GAME.md](../GAME.md).

---

## Partie 1 : Exploration de 5 Concepts de Jeux Incrémentaux

### 1. L'Alchimiste Temporel (Fantasy / Gestion de boucles)
* **Le concept :** Vous êtes coincé dans une boucle temporelle de 60 secondes. Vous devez brasser des potions pour gagner de l'or, acheter des ingrédients et automatiser vos alambics avant que le temps ne s'écoule.
* **La mécanique clé :** La gestion de la vitesse d'exécution. Au début, une potion prend 10 secondes à faire. Vos améliorations réduisent les temps de fabrication à quelques millisecondes, permettant de lancer des réactions en chaîne avant la fin du chrono.
* **Le Prestige (La Faille) :** À la fin des 60 secondes, tout est réinitialisé, mais vous convertissez l'or accumulé en *Sable d'Éternité* pour ralentir l'horloge globale (passant à 65, 70, 120 secondes) et débloquer de nouvelles recettes.

### 2. Bureaucracy Simulator (Satire / Humour)
* **Le concept :** Vous commencez en tant que stagiaire qui tamponne des feuilles à la main dans un sous-sol. Votre objectif est de bâtir une mégacorporation tentaculaire qui génère des milliards de formulaires par seconde.
* **La mécanique clé :** La friction administrative. Plus vous produisez de documents, plus vous générez de « Retard » (un malus qui ralentit la production). Vous devez recruter des managers, des départements juridiques et des IA pour absorber ce retard et le convertir en « Synergie ».
* **Le Prestige (La Restructuration) :** Vous déclarez faillite, licenciez tout le monde et touchez un *Parachute Doré*. Ce bonus permanent débloque des lobbyistes qui modifient les règles mathématiques du jeu (ex. : transformer les malus en multiplicateurs).

### 3. Terrarium Cosmique (Chill / Visuel / Évolution)
* **Le concept :** Vous cultivez un écosystème miniature dans un bocal en verre posé sur un bureau, en commençant par une simple goutte d'eau et une bactérie.
* **La mécanique clé :** L'équilibre des ressources (Oxygène, Carbone, Lumière). Contrairement aux clickers classiques où il faut tout maximiser, ici, produire trop d'oxygène tue certaines espèces. Il faut ajuster finement le nombre de plantes, d'insectes et de champignons pour maintenir une croissance exponentielle stable.
* **Le Prestige (La Sporulation) :** Lorsque le bocal est saturé de vie, vous récoltez les spores pour ensemencer un nouveau bocal plus grand (aquarium, serre, puis biodôme spatial) avec des mutations génétiques.

### 4. Le Forgeron de Dieux (Action-Idle / Craft)
* **Le concept :** Vous gérez une forge au cœur d'un volcan. Des héros passent devant votre échoppe pour acheter des armes et partir combattre des monstres en arrière-plan.
* **La mécanique clé :** L'interaction active/passive. Cliquer permet de marteler le métal en rythme pour augmenter la qualité de l'arme (Commune à Mythique). Plus l'arme est puissante, plus le héros va loin dans le donjon et rapporte des minerais rares que vos automates fondent ensuite seuls.
* **Le Prestige (La Trempe Céleste) :** Vous fondez votre propre enclume pour en forger une nouvelle dans un alliage supérieur, débloquant des enchantements automatiques et des héros légendaires.

### 5. L'Architecte du Code (Méta / Minimaliste)
* **Le concept :** L'interface du jeu ressemble à un éditeur de code brut. Vous commencez avec une seule ligne : `argent = argent + 1`.
* **La mécanique clé :** La programmation visuelle par blocs. Au lieu d'acheter des "usines", vous achetez des variables, des boucles `for`, des conditions `if` et des fonctions pour optimiser votre propre script de génération de revenus.
* **Le Prestige (Le Refactoring) :** Vous réécrivez votre code source de zéro. Le jeu devient plus propre, l'interface se modernise (passant du terminal noir et blanc à une interface futuriste) et votre vitesse d'exécution est multipliée.

#### Conseils de Game Design :
* **La règle des 30 secondes :** Le joueur doit débloquer sa première automatisation dans les 30 à 45 premières secondes pour comprendre la boucle de jeu.
* **Le "Juice" (ressenti) :** Même avec des graphismes simples, des chiffres qui grossissent à l'impact, de légers tremblements d'écran et des sons satisfaisants rendent la progression addictive.

---

## Partie 2 : Développement Approfondi de l'Idée 5 (*L'Architecte du Code*)

### 1. La Progression Narrative et Visuelle (Les 10 Ères du Code)
Le jeu évolue visuellement au fil des releases, reflétant l'histoire de l'informatique, puis la dépassant. Le total de Commits gagnés débloque chaque release ; la livrer ouvre l'ère suivante :

* **Ère 1 : Le Terminal Brut (Années 70)** — Écran noir, police verte monospace, aucun bouton graphique. Tout se fait au clavier ou en cliquant sur des lignes de texte.
* **Ère 2 : Le Micro 8-bit (Années 80)** — Écran bleu, lignes numérotées, `GOTO` et `GOSUB`, curseur clignotant. Première vraie décision : acheter tout de suite ou laisser l'élan monter.
* **Ère 3 : Le Web 1.0 (Années 90)** — Pages grises, liens bleus, texte défilant et compteur de visites. Les Visiteurs deviennent une deuxième jauge.
* **Ère 4 : L'IDE Classique (Années 2000)** — Apparition de la coloration syntaxique, des onglets, d'une console de débogage et de barres de progression.
* **Ère 5 : L'Open Source (Début des années 2010)** — Premier thème clair, carte de contributions, étoiles. Les dépendances rapportent gros mais fragilisent le script.
* **Ère 6 : Le Cloud & Big Data (Fin des années 2010)** — Interface moderne en mode sombre, graphiques en temps réel, gestion de serveurs multiples en parallèle.
* **Ère 7 : L'IA Générative (Années 2020, aujourd'hui)** — Réseau de neurones, accents émeraude et ambre, texte qui s'écrit mot à mot. Le joueur entraîne des modèles, et l'optimiseur IA achète à sa place.
* **Ère 8 : L'Informatique Quantique (Années 2040)** — Interface abstraite et géométrique où les variables existent dans plusieurs états simultanés (superposition de gains).
* **Ère 9 : Le Code Organique (Années 2070)** — Le code quitte le silicium : stocké dans l'ADN, il se copie et mute tout seul. Le clic manuel redevient puissant grâce au lien neuronal.
* **Ère 10 : La Singularité (Au-delà)** — Le script tourne sur des étoiles, simule des univers, puis découvre qu'il est le code du jeu. Le joueur réécrit les constantes, jusqu'à la dernière release, `git tag v10.0.0 && print("Hello, World")`.

### 2. Les Mécaniques de Gameplay (Les Briques de Code)
* **L'Instruction de Base (Le Clic) :** Au départ, le joueur clique sur une fonction `run()` qui exécute `money += 1`.
* **Les Variables (Les Multiplicateurs) :** Le joueur débloque des variables qu'il peut assigner. Exemple : acheter `let x = 2` et l'insérer dans l'équation pour obtenir `money += 1 * x`.
* **Les Boucles `for` et `while` (L'Automatisation) :** Remplacent les "auto-clickers". Une boucle `while(true)` exécute le code automatiquement toutes les $T$ secondes. Les améliorations réduisent le `sleep(T)` (temps de pause entre deux exécutions).
* **Les Sauts `GOTO` (L'Élan) :** En Ère 2, `GOTO` donne un bonus qui grandit tant que la boucle tourne sans interruption (+0,5 % par seconde, plafonné) ; chaque achat le remet à zéro. Acheter tout de suite ou laisser l'élan monter : c'est le premier vrai choix du joueur.
* **Les Visiteurs (La Deuxième Jauge) :** En Ère 3, les pages `<html>` attirent des Visiteurs. Le compteur de visites multiplie les gains, et les formulaires CGI transforment une partie des visiteurs en clics automatiques.
* **Les Conditions `if / else` (Les Événements Critiques) :** Permettent d'ajouter de l'aléatoire rentable. Exemple : `if (Math.random() < 0.1) { gain *= 10; }` (10 % de chance de multiplier par 10 le gain **de ce cycle** ; l'argent déjà accumulé n'est jamais multiplié).
* **Les Fonctions et l'Import de Librairies (Les Synergies) :** À mi-chemin, le joueur peut compresser tout son script dans une fonction `earnMoney()`, puis l'appeler plusieurs fois à l'intérieur d'une autre boucle.
* **Les Dépendances `import` (Le Pari) :** En Ère 5, chaque niveau d'`import` multiplie les gains, mais rend les bugs plus fréquents. Une dépendance cassée annule ce bonus jusqu'à ce que le joueur la patche.
* **La Réplication (Le Code Vivant) :** En Ère 9, le script se copie lui-même : ses instructions gagnent des niveaux toutes seules, au hasard, sans jamais dépasser leur maximum.
* **La RAM (Les Lignes de Code) :** Chaque nouvelle instruction occupe des *slots* de RAM, une seule fois, quel que soit son niveau. La RAM limite donc le **nombre d'instructions** dans le script, pas leurs niveaux : chaque nouvelle ligne est un choix.
* **Les Bugs et le Débogage (Le Risque / Récompense) :** Plus le script occupe de RAM, plus le risque de générer des *Memory Leaks* (fuites de mémoire) ou des *Syntax Errors* augmente. Ces bugs ralentissent le script jusqu'à ce que le joueur clique dessus pour les "patcher", ce qui octroie un bonus temporaire d'overclocking. En Ère 9, les mutations peuvent aussi être bénéfiques : au patch, le joueur garde ou annule le changement.

#### Le langage du code
Dans les Paramètres, le joueur choisit le langage dans lequel son script est affiché. Chaque ère apporte deux langages de son époque (le premier est son langage natif). Les langages des ères déjà atteintes restent disponibles. Par défaut, « Auto » suit le langage natif de l'ère en cours. Le choix est purement esthétique : il ne change aucun chiffre. Les signatures de la Partie 4 §2 restent le pseudo-code de référence ; le jeu les affiche dans le langage choisi.

### 3. Le Système de Prestige : Le "Refactoring"
* **Ce qui est réinitialisé :** L'argent, les instructions du script et leurs niveaux (sauf la part conservée par *Héritage de Code*), la RAM occupée, et les monnaies secondaires (Visiteurs, Étoiles, Qubits).
* **La monnaie de prestige :** Les **Commits Git**, calculés à partir de l'argent généré pendant la partie en cours (voir formules, Partie 4 §6).
* **Double rôle des Commits :** Les Commits **non dépensés** augmentent les gains de +20 % x (Commits)^0,56 (100 Commits = +264 %). Les Commits dépensés comptent encore pour moitié (bonus calculé sur non dépensés + 0,5 x dépensés) : dépenser dans l'arbre Git réduit donc ce bonus passif, puisqu'un Commit dépensé n'y compte plus que pour moitié : c'est un arbitrage volontaire.
* **Releases et changement d'ère :** Aucune ère ne change d'elle-même. Le **total de Commits gagnés** (jamais réduit par les dépenses) débloque la **release** de l'ère en cours, nommée d'après l'ère qu'elle termine : `v1.0.0` termine l'Ère 1, `v2.0.0` l'Ère 2, et ainsi de suite jusqu'à `v9.0.0`, qui ouvre l'Ère 10. Le joueur la livre (`git tag v1.0.0 && deploy --prod`) avec l'argent de la partie en cours ; rien n'est réinitialisé, et l'ère suivante s'ouvre avec ses instructions et sa RAM. Le prix d'une release vaut **25 x seuil³ $**, arrondi, jusqu'à `v5.0.0` (85 Md$) ; à partir de `v6.0.0`, la règle est abandonnée (elle croissait plus vite que le revenu) et les prix sont réglés au simulateur : de 700 $ pour `v1.0.0` à 6 x 10¹⁹ $ pour `v9.0.0` (détail en Partie 4 §3).
* **Fin du jeu, la Singularité :** En Ère 10, la dernière release est `git tag v10.0.0 && print("Hello, World")` (10²⁸ $) : le code se réécrit, puis dit bonjour au monde. Elle ne demande aucun seuil de Commits, seulement l'Ère 10 et l'argent. Un écran de fin affiche les statistiques et les crédits, puis le jeu continue sans limite.
* **Le Grand Refactoring (New Game+ optionnel) :** Après la fin, un bouton propose de tout recommencer à l'Ère 1 (`money = money + 1`), quand le joueur le veut ; il n'est jamais imposé. Tout est réinitialisé, y compris les Commits, `lifetimeCommits` et l'arbre Git. Ce qui reste : **Commits gagnés x2 par Grand Refactoring accompli**, et une ligne de signature en haut du script de l'Ère 1 (`// v11.0.0 — Hello, World`, dans le marqueur de commentaire du langage choisi).
* **Version du jeu (cosmétique) :** Le jeu affiche sa propre version `vMAJEUR.MINEUR.PATCH`. MAJEUR = releases livrées (l'Ère 1 se joue en `v0.x.y`, la Singularité est `v10.0.0`) ; MINEUR = Refactorings depuis la dernière release (remis à 0 à chaque release et à la Singularité) ; PATCH = bugs patchés pendant la partie en cours, à la main ou par le Garbage Collector (remis à 0 à chaque Refactoring). Chaque partie ne revient à 0 que quand la partie au-dessus augmente : la version ne recule jamais. Chaque Grand Refactoring ajoute 11 au MAJEUR (`11 x ngPlus + (ère − 1)`) : le premier marque `v11.0.0`. Elle ne modifie aucun chiffre du jeu ; elle s'affiche dans la barre d'état, sur le bouton de Refactoring (`git tag v0.4.0`) et dans la console.
* **Les améliorations permanentes (L'Arbre de Compétences Git, détail en Partie 4 §5) :**
  * **Compilation JIT :** Augmente la vitesse d'exécution globale de +25 % par niveau (additif).
  * **Garbage Collector (Ramasse-miettes) :** Patche automatiquement les bugs et en récupère une partie de la récompense.
  * **Héritage de Code :** Conserve une partie des niveaux d'instructions après un Refactoring.
  * **Déploiement Cloud :** Génère des revenus hors-ligne jusqu'à 8 h, au quart (25 %) du gain moyen de la dernière session.
  * **Extension Mémoire :** Ajoute des slots de RAM.
  * **Optimisation Git :** Multiplie les Commits gagnés au Refactoring.

> Le parallélisme (`multiThread()`) est une **instruction de code** de l'Ère 6 (réinitialisée au Refactoring), pas une compétence de prestige.

### 4. Exemple d'écran de jeu (Milieu de partie, Ère 4)
```javascript
// SCRIPT PRINCIPAL - Vitesse: 12.5 cycles/sec | RAM: 26/30 MB
import { AutoPatcher } from 'core-utils';

let baseGain = 150;       // [Améliorer : 4 200 $]
let multiplier = 4.5;     // [Améliorer : 12 800 $]
let critChance = 0.15;    // [Améliorer : 50 000 $]

while (isRunning) {
    let current = baseGain * multiplier;
    
    if (random() < critChance) {
        current *= 10;    // CRITIQUE !
    }
    
    money += current;     // Total : 1 450 230 $
    wait(80ms);           // [Overclocker : 95 000 $]
}
```

### 5. La Narration et les Astuces

L'histoire complète, réplique par réplique en anglais et en français, est dans [docs/lore.md](lore.md).

* **Deux voix.** Le **script** s'éveille ère après ère et se parle à lui-même dans la console (`ok.`, puis `READY.`, puis « quelqu'un me lit »...). Un **développeur précédent**, `prev`, écrit les commits d'une nouvelle carte **git log** (onglet Git), au format `[TAG] scope: résumé` d'un vrai dépôt ; un commit sur trois est un conseil qui tombe juste.
* **Le retournement.** À la Singularité, le script dit son unique phrase au joueur (`Hello, World. I know who someone is now.`) et le log corrige son auteur : `prev` était **le joueur, à la partie précédente**. Le Grand Refactoring ajoute de nouveaux commits signés `you (v10.0.0)`. Le script qui s'éveille et `prev` qui est le joueur restent deux mystères distincts ; l'Ère 9 suggère sans dire.
* **Écrans de release.** Chaque release cite les deux répliques qui ouvrent l'ère : celle du script, puis celle de `prev`.
* **Astuces de blocage.** Une seule ligne `// hint:` épinglée en haut de la console, seulement quand le joueur est bloqué assez longtemps (pas de clic, rien à acheter avant le premier Refactoring, RAM pleine, release payée mais Commits manquants, élan GOTO toujours remis à zéro...). Une astuce vue ou dépassée ne revient jamais ; un réglage les coupe.
* **Sauvegarde.** Les répliques débloquées et les astuces vues sont sauvegardées et survivent au Grand Refactoring.


---

## Partie 3 : Artboard UI/UX (Design Visuel)

L'artboard actuel présente l'évolution visuelle sur 3 écrans côte à côte :
1. **ERA 1: 1970s TERMINAL** — Moniteur CRT rétro, fond noir, texte vert phosphorescent (`money = money + 1`, `run()`, `while(true)`), indicateurs `MONEY`, `SPEED`, `RAM: 4 KB`.
2. **ERA 4: 2000s DARK IDE** — Fenêtre d'éditeur moderne sombre avec onglets (`main.js`, `config.json`, `utils.js`), numéros de lignes, coloration syntaxique, boutons d'amélioration à droite (`UPGRADE baseGain`, `OVERCLOCK wait()`, `REFACTOR FOR COMMITS`) et console intégrée en bas.
3. **ERA 6+8: CLOUD & QUANTUM** — Interface futuriste bleu nuit/néon avec visualisation de réseau de neurones, graphiques de performance en temps réel, fonctions avancées (`superposition.compute()`, `async multiThread()`, `garbageCollector.auto()`, `JIT_compile()`) et indicateurs `RAM: 1.2 TB`.

> **À faire :** 7 écrans manquent.
> * L'écran 3 se scinde en trois : **Ère 6 Cloud** (dashboards, serveurs, graphiques temps réel, `multiThread()`, `spawnWorkers()`), **Ère 7 IA** (fond `#0d1117`, le réseau de neurones de l'écran 3, texte qui s'écrit mot à mot) et **Ère 8 Quantique** (géométrie abstraite, néons violets, `superposition()`, `entangle()`, `grover()`, compteur de Qubits).
> * **ERA 2: 1980s 8-BIT** — Écran bleu, `READY.`, numéros de lignes, indicateurs bleu clair `MONEY / SPEED / RAM: 8 KB`.
> * **ERA 3: 1990s WEB 1.0** — Page grise, `<marquee>`, compteur de visites en pied de page, boutons biseautés.
> * **ERA 5: 2010s OPEN SOURCE** — Page blanche, carte de contributions, compteur ★, liste des PR fusionnées.
> * **ERA 9: 2070s ORGANIC CODE** — Sarcelle sombre, hélice d'ADN à la place des numéros de ligne, cellules qui pulsent.
> * **ERA 10: THE SINGULARITY** — Champ d'étoiles, sphère de Dyson, l'éditeur affiche le JSON `gameData`, accents or.

---

## Partie 4 : Data & Éléments de Jeu (`gameData`)

### 1. Ressources et Monnaies (`currencies`)

| ID | Nom | Ère de déblocage | Rôle et comportement |
| :--- | :--- | :--- | :--- |
| `money` | **Dollars ($)** | Ère 1 | Monnaie principale générée à chaque exécution de la boucle. |
| `ram` | **RAM (Slots)** | Ère 1 | Nombre de slots d'instructions. Chaque instruction occupe ses slots une seule fois. En interne, un entier ; à l'écran, affiché avec l'unité de l'ère (KB → MB → GB → TB → PB → EB → YB). |
| `commits` | **Commits Git** | Ère 1 (au 1er Refactoring) | Monnaie de prestige. +20 % x (Commits non dépensés + 0,5 x dépensés)^0,56 ; dépensée dans l'arbre Git. Le total gagné (`lifetimeCommits`) débloque les releases. |
| `visitors` | **Visiteurs** | Ère 3 | Produits par `html_page`, augmentent les gains via `hit_counter`, transformés en clics par `cgi_form`. Remis à zéro au Refactoring. |
| `stars` | **Étoiles (★)** | Ère 5 | Produites par `publish_pkg`, dépensées dans `pull_request`. Remises à zéro au Refactoring. |
| `qubits` | **Qubits** | Ère 8 | Produits par `entangle()`, dépensés dans `qubitGate()` pour superposer les cycles (gains multipliés) et dans `grover()`. Remis à zéro au Refactoring. |

### 2. Les Briques de Code / Améliorations (`upgrades`)

39 instructions, 4 par ère (3 en Ère 10). Le coût du niveau suivant est $C_{\text{base}} \times \text{mult}^{\text{niveau actuel}} \times (1 - 0{,}02\, n_{\text{ci}})$, où `ci_pipeline` (Ère 5) réduit le coût de toutes les instructions.

| ID | Instruction affichée | Effet par niveau | Coût de base | Mult. de coût | RAM | Niv. max | Ère |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `manual_run` | `run()` | +1 $ par clic manuel (instruction de départ, non améliorable) | Gratuit | — | 1 | — | 1 |
| `var_x` | `let x = [niv]` | +1 au gain de base par cycle, x1,75 tous les 25 niveaux | 10 $ | x1,18 | 1 | ∞ | 1 |
| `while_loop` | `while(true)` | Débloque l'exécution automatique (1 cycle/s) | 25 $ | Unique | 1 | 1 | 1 |
| `sleep_time` | `sleep([ms])` | Délai entre deux cycles x0,95 (−5 %) | 25 $ | x1,35 | 1 | 100 | 1 |
| `goto_loop` | `GOTO 10` | +0,5 % de gain par seconde sans achat, plafonné à +10 % x niv. Remis à 0 à chaque achat | 50 $ | x1,35 | 1 | 25 | 2 |
| `gosub` | `GOSUB 100` | Chaque clic manuel sur `run()` déclenche aussi [niv] cycles automatiques | 80 $ | x1,30 | 2 | 25 | 2 |
| `peek_poke` | `POKE [addr],[val]` | +5 % x niv de gain pour chaque slot de RAM **libre** | 150 $ | x1,40 | 2 | 20 | 2 |
| `data_read` | `READ DATA` | Table précalculée : vitesse +10 % | 120 $ | x1,28 | 1 | 50 | 2 |
| `html_page` | `<html>` | +[niv] visiteurs/s | 500 $ | x1,20 | 1 | ∞ | 3 |
| `marquee` | `<marquee>` | Production de visiteurs x(1 + 0,5 x niv) | 2 000 $ | x1,40 | 2 | 25 | 3 |
| `hit_counter` | `counter.cgi` | Gain x(1 + 0,1 x niv x log10(visiteurs)) | 5 000 $ | x1,50 | 2 | 20 | 3 |
| `cgi_form` | `cgi-bin/form.pl` | 1 % x niv des visiteurs/s deviennent des clics `run()` automatiques (qui déclenchent aussi `gosub`) | 10 000 $ | x1,60 | 3 | 15 | 3 |
| `var_mult` | `let mult = [niv]` | Gain x(1 + 0,25 x niv) | 5 000 $ | x4,00 | 2 | 250 | 4 |
| `if_crit` | `if (rand < [%])` | +2 % de chance de gain critique | 30 000 $ | x4,00 | 4 | 50 | 4 |
| `func_compress` | `function earn()` | +1 appel de la boucle par cycle (niv 1 = 2 appels) | 1 M$ | x15,00 | 4 | 15 | 4 |
| `try_catch` | `try { ... } catch` | Fréquence des bugs −4 % | 500 000 $ | x1,50 | 2 | 20 | 4 |
| `import_lib` | `import [pkg]` | Gain x1,15 (multiplicatif), mais fréquence des bugs +3 % | 1 M$ | x1,80 | 4 | 20 | 5 |
| `publish_pkg` | `publish()` | +[niv] ★/s | 2 M$ | x1,30 | 2 | ∞ | 5 |
| `pull_request` | `merge(PR #[niv])` | Gain x1,10 (multiplicatif) | 50 ★ | x1,50 | 3 | 50 | 5 |
| `ci_pipeline` | `pipeline.yml` | Coût de **toutes** les instructions −2 % (−40 % au max) | 5 M$ | x1,70 | 3 | 20 | 5 |
| `multi_thread` | `multiThread([niv])` | +1 thread exécutant le script en parallèle (max 16) | 100 M$ | x20,00 | 6 | 15 | 6 |
| `cloud_workers` | `spawnWorkers([niv])` | +2 % de la production totale, en revenu passif | 5 Md$ | x2,00 | 4 | ∞ | 6 |
| `cache_layer` | `cache()` | Multiplicateur critique +2 (x10 → x12 → …) | 1 Md$ | x4,00 | 3 | 25 | 6 |
| `load_balancer` | `loadBalancer()` | +10 % de rendement pour chaque thread | 20 Md$ | x3,50 | 5 | 50 | 6 |
| `gpu_cluster` | `gpuCluster([niv])` | Vitesse x(1 + 0,1 x niv) | 10 Md$ | x1,50 | 6 | 50 | 7 |
| `neural_net` | `train([niv])` | Gain x(1 + 0,5 x niv) | 30 Md$ | x1,30 | 6 | ∞ | 7 |
| `ai_optimizer` | `aiOptimizer()` | Achète automatiquement l'instruction la moins chère toutes les 10 s | 250 Md$ | Unique | 6 | 1 | 7 |
| `fine_tune` | `fineTune([niv])` | Période de l'optimiseur IA x0,85 (10 s → ~0,9 s au niv 15) | 1 000 Md$ | x2,50 | 4 | 15 | 7 |
| `quantum_sup` | `superposition()` | +2 % de chance qu'un cycle rapporte x1 000 | 1 000 Md$ | x15,00 | 8 | 25 | 8 |
| `entangle` | `entangle()` | Produit +1 Qubit/s | 100 000 Md$ | x2,00 | 6 | ∞ | 8 |
| `qubit_gate` | `qubitGate([niv])` | +1 état superposé : chaque cycle est compté (1 + niv) fois (max 16) | 100 Qubits | x4,00 | 4 | 15 | 8 |
| `grover` | `grover([niv])` | Multiplicateur de superposition +500 (x1 000 → x1 500 → …) | 1 000 Qubits | x3,00 | 6 | 20 | 8 |
| `dna_store` | `encode(ATCG)` | +2 slots de RAM (la seule instruction qui ajoute de la RAM) | 10¹⁷ $ | x3,00 | 1 | 10 | 9 |
| `replicate` | `replicate()` | Toutes les 10 s, chaque instruction améliorable gagne +1 niveau avec une probabilité de 2 % x niv (sans dépasser son max) | 5 x 10¹⁷ $ | x2,20 | 6 | 25 | 9 |
| `natural_select` | `select()` | 10 % x niv de chance qu'une mutation négative devienne positive | 2 x 10¹⁷ $ | x1,80 | 4 | 10 | 9 |
| `neural_link` | `neuralLink()` | Un clic manuel vaut 1 % x niv de la production par seconde | 3 x 10¹⁷ $ | x1,50 | 5 | 50 | 9 |
| `dyson_sphere` | `dysonSphere()` | Vitesse x(1 + niv) | 10²¹ $ | x2,50 | 12 | 25 | 10 |
| `simulate` | `simulate(universe)` | Chaque niveau lance un univers imbriqué : gain x2 (profondeur de récursion affichée) | 5 x 10²¹ $ | x4,00 | 10 | 15 | 10 |
| `rewrite_const` | `edit(gameData)` | Chaque niveau réécrit **une constante choisie par le joueur** (liste en §6) | 10²² $ | x5,00 | 10 | 10 | 10 |

**RAM totale requise par ère (cumulée) :** Ère 1 = 4, Ère 2 = 10, Ère 3 = 18, Ère 4 = 30, Ère 5 = 42, Ère 6 = 60, Ère 7 = 82, Ère 8 = 106, Ère 9 = 122, Ère 10 = 154 slots.

### 3. Les Ères Visuelles (`eras`)

| ID | Nom de l'Ère | Ouverte par (Commits gagnés, prix de la release) | RAM de base | Palette & Style UI | Mécanique exclusive | Langages (natif en premier) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `era_1` | **1970s Terminal** | Début du jeu | 4 (4 KB) | Fond `#0a140a`, texte `#33ff33`, police monospace, effet CRT. | Saisie manuelle, RAM juste suffisante pour les 4 instructions de l'ère. Aucun bug : ils apparaissent à l'Ère 2. | C (natif), Fortran |
| `era_2` | **1980s Micro 8-bit** | `v1.0.0` : 3 Commits, 700 $ | 8 (8 KB) | Fond `#2b2bb8`, texte `#a5a5ff`, police pixel, lignes numérotées (en BASIC). | Élan `GOTO` (bonus de continuité remis à zéro à chaque achat), premiers bugs. | BASIC (natif), Assembly |
| `era_3` | **1990s Web 1.0** | `v2.0.0` : 10 Commits, 25 k$ | 14 (14 MB) | Fond `#c0c0c0`, boutons biseautés, police serif, liens bleus soulignés, `<marquee>`. | Visiteurs et compteur de visites, erreurs 404. | JavaScript (natif), Perl |
| `era_4` | **2000s Dark IDE** | `v3.0.0` : 50 Commits, 3 M$ | 24 (24 MB) | Fond `#1e1e1e`, coloration syntaxique, onglets de fichiers. | Onglets multiples (leurs noms suivent le langage : `Main.java`, `Utils.java` en Java), fuites mémoire. | Java (natif), C# |
| `era_5` | **2010s Open Source** | `v4.0.0` : 250 Commits, 400 M$ | 34 (34 GB) | Fond `#ffffff`, texte `#24292f`, carte de contributions verte, icônes ★. | Dépendances, Étoiles, réduction des coûts par l'intégration continue. | Python (natif), Ruby |
| `era_6` | **Cloud & Big Data** | `v5.0.0` : 1 500 Commits, 85 Md$ | 50 (50 GB) | Fond `#0f172a`, accents cyan, dashboards et graphiques temps réel. | Threads parallèles, serveurs cloud, attaques DDoS. | Go (natif), Scala |
| `era_7` | **IA Générative** | `v6.0.0` : 10 000 Commits, 2 500 Md$ | 68 (68 TB) | Fond `#0d1117`, accents émeraude et ambre, réseau de neurones, texte qui s'écrit mot à mot. | Entraînement de modèles, calcul GPU, optimiseur IA, hallucinations. | Prompt (natif, langage naturel), Rust |
| `era_8` | **Quantique** | `v7.0.0` : 75 000 Commits, 10¹⁵ $ | 88 (88 PB) | Fond `#0b0420`, néons violet/magenta, géométrie abstraite. | Qubits, superposition, intrication et algorithme de Grover. | QASM (natif), Q# |
| `era_9` | **Code Organique** | `v8.0.0` : 600 000 Commits, 2 x 10¹⁷ $ | 102 (102 EB) | Fond `#04120e`, lumière vert-bleu (`#3dffb0`, `#00c2ff`), formes organiques, hélice d'ADN. | Auto-réplication, mutations, lien neuronal. | Helix (natif, fictif), Synapse (fictif) |
| `era_10` | **La Singularité** | `v9.0.0` : 5 000 000 Commits, 6 x 10¹⁹ $ | 128 (128 YB) | Fond `#000005` étoilé, accents or `#ffd36b`, sphère de Dyson, l'éditeur affiche `gameData`. | Réécriture des constantes, fin du jeu (jeu libre ensuite), New Game+ optionnel. | TypeScript (natif), Lisp |

**Prix des releases :** 25 x seuil³ $, arrondi, jusqu'à `v5.0.0`. À partir de `v6.0.0`, cette règle croissait de 200 à 600 fois par ère, plus vite que le revenu : les prix sont donc réglés au simulateur. Chaque prix dépasse les coûts de l'ère qu'il termine. La dernière release, `git tag v10.0.0 && print("Hello, World")`, coûte 10²⁸ $ et ne demande que l'Ère 10 (voir Partie 2 §3).

La RAM de base de chaque ère (Ères 2 à 10) est volontairement inférieure à la RAM requise. Le joueur choisit quelles instructions installer, ou investit dans *Extension Mémoire* (+2 slots/niv) pour tout faire tenir. Il faut 1 niveau d'extension en Ère 2, 2 en Ère 3, 3 en Ère 4, 4 en Ère 5, 5 en Ère 6, 7 en Ère 7, 9 en Ère 8, 10 en Ère 9 (moins avec `dna_store`) et 13 en Ère 10.

### 4. Événements Aléatoires & Bugs (`anomalies`)

**Fréquence :** à partir de l'Ère 2, probabilité par seconde $= \min\left(\dfrac{\text{RAM occupée}}{1000} \times (1 - 0{,}04 \times \text{niv}_{\text{try\_catch}}) \times (1 + 0{,}03 \times \text{niv}_{\text{import\_lib}}),\ \dfrac{1}{15}\right)$. Avec 30 slots, environ 1 anomalie toutes les 33 s ; au-delà de 67 slots, plafonnée à 1 toutes les 15 s.

| ID | Ère | Nom dans la console | Effet négatif (si ignoré) | Récompense (si patché au clic) |
| :--- | :--- | :--- | :--- | :--- |
| `syntax_err` | 2+ | `?SYNTAX ERROR` (Ères 2–3), `ERR: Uncaught Exception` (Ère 4+) | Bloque les gains critiques jusqu'à résolution. | **Hotfix Bonus :** Gain instantané de 30 s de production. |
| `not_found` | 3+ | `404 Not Found` | Une instruction au hasard cesse de fonctionner jusqu'à ce qu'on clique dessus. | **Favori :** Production de visiteurs x3 pendant 20 s. |
| `mem_leak` | 4+ | `WARN: Memory Leak` | Réduit la vitesse d'exécution de −30 % pendant 20 s. | **Overclocking :** Vitesse x2 pendant 15 s. |
| `dep_break` | 5+ (si `import_lib` ≥ 1) | `ERR! Dependency not found` | `import_lib` perd son bonus jusqu'au patch. | **Fork d'urgence :** +50 ★. |
| `ddos_attack` | 6+ | `ALERT: Traffic Spike` | Occupe 50 % des slots RAM libres pendant 30 s (impossible d'ajouter une instruction). | **Data Mining :** +1 Commit Git gratuit. |
| `hallucination` | 7+ | `WARN: Model Hallucination` | Gain par cycle x0,5 pendant 25 s. | **Données d'entraînement :** Gain x3 pendant 20 s. |
| `mutation` | 9+ | `MUTATION: Unstable sequence` | Une instruction au hasard gagne ou perd 10 % de ses niveaux (50/50, mieux avec `natural_select`). | Au patch, le joueur **choisit** : garder le changement (s'il est positif) ou l'annuler (s'il est négatif). |
| `paradox` | 10 | `PARADOX: Recursive self-reference` | L'interface se dérègle (texte en miroir, compteurs à l'envers) et la production s'arrête 10 s. | **Boucle causale :** +1 % de Commits au prochain Refactoring (cumulable). |

### 5. Arbre de Prestige (`git_skill_tree` - 6 Compétences)

Le coût est en Commits : $C_{\text{base}} \times \text{mult}^{\text{niveau actuel}}$.

| ID | Nom | Effet par niveau | Coût de base | Mult. | Niv. max |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `jit_compiler` | **Compilation JIT** | Vitesse x(1 + 0,25 x niv), additif | 5 | x1,15 | 250 |
| `auto_patcher` | **Garbage Collector** | Patche les bugs automatiquement après 3 s, avec 50 % de la récompense | 15 | Unique | 1 |
| `code_legacy` | **Héritage de Code** | Conserve 10 % des niveaux d'instructions après un Refactoring | 50 | x2,00 | 5 (50 %) |
| `offline_calc` | **Déploiement Cloud** | Revenus hors-ligne jusqu'à 8 h, à 25 % du gain moyen de la dernière session | 100 | Unique | 1 |
| `ram_expansion` | **Extension Mémoire** | +2 slots de RAM | 10 | x1,60 | 15 |
| `commit_boost` | **Optimisation Git** | +5 % de Commits gagnés au Refactoring | 25 | x1,50 | 50 |

Les 13 niveaux d'*Extension Mémoire* de l'Ère 10 coûtent environ 7 500 Commits ; les 3 niveaux de l'Ère 4, environ 52.

### 6. Formules Mathématiques & Structure JSON

Notation : $n_{\text{id}}$ = niveau de l'amélioration `id`. Le palier (*milestone*) donne x1,75 tous les 25 niveaux sur `var_x` uniquement.

1. **Coût d'amélioration ($C$) :**
   $$C = C_{\text{base}} \times \text{mult}^{\,n} \times (1 - 0{,}02\, n_{\text{ci}})$$
2. **Vitesse de la boucle principale ($V$, en cycles par seconde) :**
   $$V = \frac{(1 + 0{,}25\, n_{\text{jit}})(1 + 0{,}1\, n_{\text{data}})(1 + 0{,}1\, n_{\text{gpu}})(1 + n_{\text{dyson}})}{T_{\text{base}} \times 0{,}95^{\,n_{\text{sleep}}}}, \quad T_{\text{base}} = 1\text{ s}$$
   Au-delà de ~60 cycles/s, le moteur calcule les cycles par lots à chaque frame : aucun minuteur réel n'est nécessaire.
3. **Gain d'un appel ($G$) :**
   $$G = \underbrace{n_x \cdot 1{,}75^{\lfloor n_x/25 \rfloor}}_{\text{base}} \times \underbrace{(1 + 0{,}25\, n_{\text{mult}})}_{\text{multiplicateur}} \times \underbrace{(1 + 0{,}2 \cdot (\text{non dépensés} + 0{,}5 \cdot \text{dépensés})^{\,0{,}56})}_{\text{prestige}} \times E$$
   où $E$ regroupe les facteurs des ères :
   $$E = \text{élan} \times \text{poke} \times \text{hit} \times 1{,}15^{\,n_{\text{import}}} \times 1{,}10^{\,n_{\text{pr}}} \times (1 + 0{,}5\, n_{\text{train}}) \times 2^{\,n_{\text{sim}}}$$
   (x0,5 pendant une hallucination, x3 pendant *Données d'entraînement*). Puis, à chaque cycle : critique avec probabilité $p = 0{,}02\, n_{\text{crit}}$ → x$(10 + 2\, n_{\text{cache}})$ ; superposition avec probabilité $q = 0{,}02\, n_{\text{qsup}}$ → x$(1\,000 + 500\, n_{\text{grover}})$.
4. **Production par seconde (espérance, utilisée aussi pour le calcul hors-ligne) :**
   $$\$/s = G \cdot \big(1 + p\,(9 + 2 n_{\text{cache}})\big)\big(1 + (999 + 500\, n_{\text{grover}})\,q\big) \times (1 + n_{\text{func}}) \times V \times (1 + n_{\text{threads}})(1 + 0{,}1\, n_{\text{lb}}) \times (1 + n_{\text{qgate}}) \times (1 + 0{,}02\, n_{\text{workers}})$$
5. **Gain de Commits au Refactoring ($P$), sur l'argent généré pendant la partie en cours :**
   $$P = \left\lfloor \sqrt[3]{\frac{\text{Argent de la partie}}{400}} \times (1 + 0{,}2\, n_{\text{boost}}) \times (1 + 0{,}01 \times \text{paradoxes patchés}) \times 2^{\,\text{ngPlus}} \right\rfloor$$
   Chaque Commit en plus coûte de plus en plus : $P$ Commits en une partie demandent $400 \times P^3$ $, donc 10 fois plus de Commits = 1 000 fois plus d'argent. Repères sans boost :

   | Commits (seuils d'ère) | Argent en une partie |
   | :--- | :--- |
   | 3 | 10 800 $ |
   | 10 | 400 000 $ |
   | 50 | 50 M$ |
   | 250 | 6,25 Md$ |
   | 1 500 | 1,35 x 10¹² $ |
   | 10 000 | 4 x 10¹⁴ $ |
   | 75 000 | 1,7 x 10¹⁷ $ |
   | 600 000 | 8,6 x 10¹⁹ $ |
   | 5 000 000 | 5 x 10²² $ |

   Les seuils comptent les Commits gagnés au total, sur plusieurs parties : ces montants sont des bornes hautes.
6. **Mécaniques des ères :**
   * Élan (`goto_loop`) : $\text{élan} = 1 + \min(0{,}005 \times t_{\text{sansAchat}},\ 0{,}10\, n_{\text{goto}})$, où $t_{\text{sansAchat}}$ = secondes depuis le dernier achat.
   * RAM libre (`peek_poke`) : $\text{poke} = 1 + 0{,}05\, n_{\text{poke}} \times (\text{ramMax} - \text{ramUsed})$.
   * Visiteurs : $\text{visiteurs/s} = n_{\text{html}} \times (1 + 0{,}5\, n_{\text{marquee}})$ (x3 pendant *Favori*) ; $\text{hit} = 1 + 0{,}1\, n_{\text{hit}} \times \log_{10}(\max(\text{visiteurs}, 1))$ ; clics automatiques/s $= 0{,}01\, n_{\text{cgi}} \times \text{visiteurs/s}$.
   * Clic manuel : $+1$ \$ + $n_{\text{gosub}}$ cycles + $0{,}01\, n_{\text{neural}} \times \$/s$.
   * Optimiseur IA : une période de $10\text{ s} \times 0{,}85^{\,n_{\text{fine}}}$.
   * RAM : $\text{ramMax} = \text{baseRam} + 2\, n_{\text{ram\_expansion}} + 2\, n_{\text{dna}}$.
   * Réplication : toutes les 10 s, pour chaque instruction qui n'est pas à son max, $P(+1\text{ niveau}) = 0{,}02\, n_{\text{replicate}}$.
   * Mutation : $P(\text{positive}) = 0{,}5 + 0{,}5 \times 0{,}1\, n_{\text{select}}$.
   * Release : $\text{prix} = 25 \times \text{seuil}^3$ $, arrondi, jusqu'à `v5.0.0` ; réglé au simulateur ensuite (valeurs en §3).
7. **Constantes que `rewrite_const` peut réécrire** (une par niveau, 10 choix au plus par partie) :

   | Constante | Valeur par défaut | Après réécriture |
   | :--- | :--- | :--- |
   | Paliers | tous les 25 niveaux (x1,75 sur `var_x`) | tous les 20, puis 15 |
   | Critique de base | x10 | x15 |
   | Coefficient du bonus de Commits | +20 % x Commits^0,56 | +24 % x Commits^0,56 |
   | Délai de base $T_{\text{base}}$ | 1 s | 0,5 s |
   | Plafond des anomalies | 1 toutes les 15 s | 1 toutes les 30 s |

```json
{
  "playerState": {
    "money": 0,
    "runMoneyEarned": 0,
    "commits": 0,
    "lifetimeCommits": 0,
    "refactorCount": 0,
    "visitors": 0,
    "stars": 0,
    "qubits": 0,
    "paradoxesPatched": 0,
    "ngPlus": 0,
    "currentEra": "era_1",
    "ramUsed": 1,
    "ramMax": 4
  },
  "eras": {
    "era_1":  { "unlockLifetimeCommits": 0,       "releaseCost": 0,      "baseRam": 4,   "ramUnit": "KB", "languages": ["c", "fortran"] },
    "era_2":  { "unlockLifetimeCommits": 3,       "releaseCost": 700,    "baseRam": 8,   "ramUnit": "KB", "languages": ["basic", "asm"] },
    "era_3":  { "unlockLifetimeCommits": 10,      "releaseCost": 2.5e4,  "baseRam": 14,  "ramUnit": "MB", "languages": ["javascript", "perl"] },
    "era_4":  { "unlockLifetimeCommits": 50,      "releaseCost": 3e6,    "baseRam": 24,  "ramUnit": "MB", "languages": ["java", "csharp"] },
    "era_5":  { "unlockLifetimeCommits": 250,     "releaseCost": 4e8,    "baseRam": 34,  "ramUnit": "GB", "languages": ["python", "ruby"] },
    "era_6":  { "unlockLifetimeCommits": 1500,    "releaseCost": 8.5e10, "baseRam": 50,  "ramUnit": "GB", "languages": ["go", "scala"] },
    "era_7":  { "unlockLifetimeCommits": 10000,   "releaseCost": 2.5e12, "baseRam": 68,  "ramUnit": "TB", "languages": ["prompt", "rust"] },
    "era_8":  { "unlockLifetimeCommits": 75000,   "releaseCost": 1e15,   "baseRam": 88,  "ramUnit": "PB", "languages": ["qasm", "qsharp"] },
    "era_9":  { "unlockLifetimeCommits": 600000,  "releaseCost": 2e17,   "baseRam": 102, "ramUnit": "EB", "languages": ["helix", "synapse"] },
    "era_10": { "unlockLifetimeCommits": 5000000, "releaseCost": 6e19,   "baseRam": 128, "ramUnit": "YB", "languages": ["typescript", "lisp"] }
  },
  "upgrades": {
    "manual_run":     { "era": 1,  "level": 1, "baseCost": 0,      "costMult": null, "ramCost": 1,  "maxLevel": 1 },
    "var_x":          { "era": 1,  "level": 1, "baseCost": 10,     "costMult": 1.18, "ramCost": 1,  "maxLevel": null },
    "while_loop":     { "era": 1,  "level": 0, "baseCost": 25,     "costMult": null, "ramCost": 1,  "maxLevel": 1 },
    "sleep_time":     { "era": 1,  "level": 0, "baseCost": 25,     "costMult": 1.35, "ramCost": 1,  "maxLevel": 100 },
    "goto_loop":      { "era": 2,  "level": 0, "baseCost": 50,     "costMult": 1.35, "ramCost": 1,  "maxLevel": 25 },
    "gosub":          { "era": 2,  "level": 0, "baseCost": 80,     "costMult": 1.30, "ramCost": 2,  "maxLevel": 25 },
    "peek_poke":      { "era": 2,  "level": 0, "baseCost": 150,    "costMult": 1.40, "ramCost": 2,  "maxLevel": 20 },
    "data_read":      { "era": 2,  "level": 0, "baseCost": 120,    "costMult": 1.28, "ramCost": 1,  "maxLevel": 50 },
    "html_page":      { "era": 3,  "level": 0, "baseCost": 500,    "costMult": 1.20, "ramCost": 1,  "maxLevel": null },
    "marquee":        { "era": 3,  "level": 0, "baseCost": 2e3,    "costMult": 1.40, "ramCost": 2,  "maxLevel": 25 },
    "hit_counter":    { "era": 3,  "level": 0, "baseCost": 5e3,    "costMult": 1.50, "ramCost": 2,  "maxLevel": 20 },
    "cgi_form":       { "era": 3,  "level": 0, "baseCost": 1e4,    "costMult": 1.60, "ramCost": 3,  "maxLevel": 15 },
    "var_mult":       { "era": 4,  "level": 0, "baseCost": 5e3,    "costMult": 4.00, "ramCost": 2,  "maxLevel": 250 },
    "if_crit":        { "era": 4,  "level": 0, "baseCost": 3e4,    "costMult": 4.00, "ramCost": 4,  "maxLevel": 50 },
    "func_compress":  { "era": 4,  "level": 0, "baseCost": 1e6,    "costMult": 15.0, "ramCost": 4,  "maxLevel": 15 },
    "try_catch":      { "era": 4,  "level": 0, "baseCost": 5e5,    "costMult": 1.50, "ramCost": 2,  "maxLevel": 20 },
    "import_lib":     { "era": 5,  "level": 0, "baseCost": 1e6,    "costMult": 1.80, "ramCost": 4,  "maxLevel": 20 },
    "publish_pkg":    { "era": 5,  "level": 0, "baseCost": 2e6,    "costMult": 1.30, "ramCost": 2,  "maxLevel": null },
    "pull_request":   { "era": 5,  "level": 0, "baseCost": 50,     "costMult": 1.50, "ramCost": 3,  "maxLevel": 50, "currency": "stars" },
    "ci_pipeline":    { "era": 5,  "level": 0, "baseCost": 5e6,    "costMult": 1.70, "ramCost": 3,  "maxLevel": 20 },
    "multi_thread":   { "era": 6,  "level": 0, "baseCost": 1e8,    "costMult": 20.0, "ramCost": 6,  "maxLevel": 15 },
    "cloud_workers":  { "era": 6,  "level": 0, "baseCost": 5e9,    "costMult": 2.00, "ramCost": 4,  "maxLevel": null },
    "cache_layer":    { "era": 6,  "level": 0, "baseCost": 1e9,    "costMult": 4.00, "ramCost": 3,  "maxLevel": 25 },
    "load_balancer":  { "era": 6,  "level": 0, "baseCost": 2e10,   "costMult": 3.50, "ramCost": 5,  "maxLevel": 50 },
    "gpu_cluster":    { "era": 7,  "level": 0, "baseCost": 1e10,   "costMult": 1.50, "ramCost": 6,  "maxLevel": 50 },
    "neural_net":     { "era": 7,  "level": 0, "baseCost": 3e10,   "costMult": 1.30, "ramCost": 6,  "maxLevel": null },
    "ai_optimizer":   { "era": 7,  "level": 0, "baseCost": 2.5e11, "costMult": null, "ramCost": 6,  "maxLevel": 1 },
    "fine_tune":      { "era": 7,  "level": 0, "baseCost": 1e12,   "costMult": 2.50, "ramCost": 4,  "maxLevel": 15 },
    "quantum_sup":    { "era": 8,  "level": 0, "baseCost": 1e12,   "costMult": 15.0, "ramCost": 8,  "maxLevel": 25 },
    "entangle":       { "era": 8,  "level": 0, "baseCost": 1e14,   "costMult": 2.00, "ramCost": 6,  "maxLevel": null },
    "qubit_gate":     { "era": 8,  "level": 0, "baseCost": 100,    "costMult": 4.00, "ramCost": 4,  "maxLevel": 15, "currency": "qubits" },
    "grover":         { "era": 8,  "level": 0, "baseCost": 1000,   "costMult": 3.00, "ramCost": 6,  "maxLevel": 20, "currency": "qubits" },
    "dna_store":      { "era": 9,  "level": 0, "baseCost": 1e17,   "costMult": 3.00, "ramCost": 1,  "maxLevel": 10 },
    "replicate":      { "era": 9,  "level": 0, "baseCost": 5e17,   "costMult": 2.20, "ramCost": 6,  "maxLevel": 25 },
    "natural_select": { "era": 9,  "level": 0, "baseCost": 2e17,   "costMult": 1.80, "ramCost": 4,  "maxLevel": 10 },
    "neural_link":    { "era": 9,  "level": 0, "baseCost": 3e17,   "costMult": 1.50, "ramCost": 5,  "maxLevel": 50 },
    "dyson_sphere":   { "era": 10, "level": 0, "baseCost": 1e21,   "costMult": 2.50, "ramCost": 12, "maxLevel": 25 },
    "simulate":       { "era": 10, "level": 0, "baseCost": 5e21,   "costMult": 4.00, "ramCost": 10, "maxLevel": 15 },
    "rewrite_const":  { "era": 10, "level": 0, "baseCost": 1e22,   "costMult": 5.00, "ramCost": 10, "maxLevel": 10 }
  },
  "gitSkills": {
    "jit_compiler":  { "level": 0, "baseCost": 5,   "costMult": 1.15, "maxLevel": 250 },
    "auto_patcher":  { "level": 0, "baseCost": 15,  "costMult": null, "maxLevel": 1 },
    "code_legacy":   { "level": 0, "baseCost": 50,  "costMult": 2.00, "maxLevel": 5 },
    "offline_calc":  { "level": 0, "baseCost": 100, "costMult": null, "maxLevel": 1 },
    "ram_expansion": { "level": 0, "baseCost": 10,  "costMult": 1.60, "maxLevel": 15 },
    "commit_boost":  { "level": 0, "baseCost": 25,  "costMult": 1.50, "maxLevel": 50 }
  },
  "codeLanguages": {
    "c":          { "name": "C",          "era": "era_1",  "files": ["main.c", "utils.h", "Makefile"],              "comment": "/* */",  "lineNumbers": false, "case": "snake" },
    "fortran":    { "name": "Fortran",    "era": "era_1",  "files": ["MAIN.F", "UTILS.F", "JOB.JCL"],              "comment": "!",      "lineNumbers": false, "case": "upper" },
    "basic":      { "name": "BASIC",      "era": "era_2",  "files": ["PROGRAM.BAS", "DATA.BAS"],                   "comment": "REM",    "lineNumbers": true,  "case": "upper" },
    "asm":        { "name": "Assembly",   "era": "era_2",  "files": ["MAIN.ASM", "MACROS.INC"],                    "comment": ";",      "lineNumbers": false, "case": "upper" },
    "javascript": { "name": "JavaScript", "era": "era_3",  "files": ["index.html", "script.js", "style.css"],      "comment": "//",     "lineNumbers": false, "case": "camel" },
    "perl":       { "name": "Perl",       "era": "era_3",  "files": ["form.pl", "counter.cgi", ".htaccess"],       "comment": "#",      "lineNumbers": false, "case": "snake" },
    "java":       { "name": "Java",       "era": "era_4",  "files": ["Main.java", "Utils.java", "build.xml"],      "comment": "//",     "lineNumbers": false, "case": "camel" },
    "csharp":     { "name": "C#",         "era": "era_4",  "files": ["Program.cs", "Utils.cs", "App.csproj"],      "comment": "//",     "lineNumbers": false, "case": "pascal" },
    "python":     { "name": "Python",     "era": "era_5",  "files": ["main.py", "utils.py", "requirements.txt"],   "comment": "#",      "lineNumbers": false, "case": "snake" },
    "ruby":       { "name": "Ruby",       "era": "era_5",  "files": ["main.rb", "Gemfile", "Rakefile"],            "comment": "#",      "lineNumbers": false, "case": "snake" },
    "go":         { "name": "Go",         "era": "era_6",  "files": ["main.go", "go.mod", "Dockerfile"],           "comment": "//",     "lineNumbers": false, "case": "camel" },
    "scala":      { "name": "Scala",      "era": "era_6",  "files": ["Main.scala", "build.sbt", "spark.conf"],     "comment": "//",     "lineNumbers": false, "case": "camel" },
    "prompt":     { "name": "Prompt",     "era": "era_7",  "files": ["prompt.txt", "context.md", "examples.md"],   "comment": "Note:",  "lineNumbers": false, "case": "words" },
    "rust":       { "name": "Rust",       "era": "era_7",  "files": ["main.rs", "lib.rs", "Cargo.toml"],           "comment": "//",     "lineNumbers": false, "case": "snake" },
    "qasm":       { "name": "QASM",       "era": "era_8",  "files": ["circuit.qasm", "gates.inc"],                 "comment": "//",     "lineNumbers": false, "case": "snake" },
    "qsharp":     { "name": "Q#",         "era": "era_8",  "files": ["Main.qs", "Operations.qs"],                  "comment": "//",     "lineNumbers": false, "case": "pascal" },
    "helix":      { "name": "Helix",      "era": "era_9",  "files": ["genome.dna", "proteins.dna"],                "comment": "~",      "lineNumbers": false, "case": "upper" },
    "synapse":    { "name": "Synapse",    "era": "era_9",  "files": ["mind.syn", "memory.syn"],                    "comment": "…",      "lineNumbers": false, "case": "lower" },
    "typescript": { "name": "TypeScript", "era": "era_10", "files": ["game.ts", "formulas.ts", "gameData.json"],   "comment": "//",     "lineNumbers": false, "case": "camel" },
    "lisp":       { "name": "Lisp",       "era": "era_10", "files": ["universe.lisp", "macros.lisp"],              "comment": ";",      "lineNumbers": false, "case": "kebab" }
  },
  "formulas": {
    "upgradeCost":  "baseCost * Math.pow(costMult, level) * (1 - 0.02 * ci_pipeline)",
    "milestone":    "Math.pow(1.75, Math.floor(level / 25))",
    "cyclesPerSec": "(1 + 0.25 * jit) * (1 + 0.1 * data_read) * (1 + 0.1 * gpu_cluster) * (1 + dyson_sphere) / Math.pow(0.95, sleep)",
    "gainPerCall":  "x * milestone(x) * (1 + 0.25 * mult) * (1 + 0.2 * Math.pow(unspentCommits + 0.5 * spentCommits, 0.56)) * eraGainFactor",
    "eraGainFactor":"momentum * pokeFactor * hitFactor * Math.pow(1.15, import_lib) * Math.pow(1.10, pull_request) * (1 + 0.5 * neural_net) * Math.pow(2, simulate)",
    "momentum":     "1 + Math.min(0.005 * secondsSinceLastPurchase, 0.10 * goto_loop)",
    "pokeFactor":   "1 + 0.05 * peek_poke * (ramMax - ramUsed)",
    "visitorsPerSec": "html_page * (1 + 0.5 * marquee)",
    "hitFactor":    "1 + 0.1 * hit_counter * Math.log10(Math.max(visitors, 1))",
    "autoClicks":   "0.01 * cgi_form * visitorsPerSec",
    "clickValue":   "1 + gosub * gainPerCycle + 0.01 * neural_link * moneyPerSec",
    "critChance":   "0.02 * if_crit",
    "critMult":     "10 + 2 * cache_layer",
    "quantumChance":"0.02 * quantum_sup",
    "quantumMult":  "1000 + 500 * grover",
    "callsPerCycle":"1 + func_compress",
    "threadFactor": "(1 + multi_thread) * (1 + 0.1 * load_balancer)",
    "superposition":"1 + qubit_gate",
    "cloudFactor":  "1 + 0.02 * cloud_workers",
    "aiPeriodSec":  "10 * Math.pow(0.85, fine_tune)",
    "replicateChance": "0.02 * replicate",
    "mutationPositive": "0.5 + 0.5 * 0.1 * natural_select",
    "ramMax":       "eras[currentEra].baseRam + 2 * ram_expansion + 2 * dna_store",
    "bugChancePerSec": "Math.min(ramUsed / 1000 * (1 - 0.04 * try_catch) * (1 + 0.03 * import_lib), 1 / 15)",
    "prestigeGain": "Math.floor(Math.cbrt(runMoneyEarned / 2000) * (1 + 0.05 * commit_boost) * (1 + 0.01 * paradoxesPatched) * Math.pow(2, ngPlus))",
    "releaseCostRule": "25 * Math.pow(unlockLifetimeCommits, 3), rounded, up to v5.0.0; tuned by simulation from v6.0.0",
    "commitBonusSpentShare": 0.5,
    "singularityCost": "1e28"
  }
}
```

---

## Partie 5 : Équilibrage des Améliorations et Niveaux (Durée mesurée : ~10 h pour un joueur actif)

### 1. Répartition des 45 Améliorations
* **39 Instructions de Code (Script)**, *réinitialisées à chaque Refactoring* :
  * **4 en Ère 1 (Terminal) :** `run()` (gratuite), `var_x`, `while_loop` (achat unique), `sleep_time`.
  * **4 en Ère 2 (Micro 8-bit) :** `goto_loop`, `gosub`, `peek_poke`, `data_read`.
  * **4 en Ère 3 (Web 1.0) :** `html_page`, `marquee`, `hit_counter`, `cgi_form`.
  * **4 en Ère 4 (Dark IDE) :** `var_mult`, `if_crit`, `func_compress`, `try_catch`.
  * **4 en Ère 5 (Open Source) :** `import_lib`, `publish_pkg`, `pull_request`, `ci_pipeline`.
  * **4 en Ère 6 (Cloud) :** `multi_thread`, `cloud_workers`, `cache_layer`, `load_balancer`.
  * **4 en Ère 7 (IA) :** `gpu_cluster`, `neural_net`, `ai_optimizer` (achat unique), `fine_tune`.
  * **4 en Ère 8 (Quantique) :** `quantum_sup`, `entangle`, `qubit_gate`, `grover`.
  * **4 en Ère 9 (Code Organique) :** `dna_store`, `replicate`, `natural_select`, `neural_link`.
  * **3 en Ère 10 (Singularité) :** `dyson_sphere`, `simulate`, `rewrite_const`. La fin du jeu est la release `v10.0.0`, pas une instruction.
* **6 Compétences Git (Arbre de Prestige)**, *permanentes* : `jit_compiler`, `auto_patcher`, `code_legacy`, `offline_calc`, `ram_expansion`, `commit_boost`.

### 2. Plafonds de Niveaux (*Caps*) par Type

| Type d'amélioration | Exemples | Niveau Max | Raison d'équilibrage |
| :--- | :--- | :--- | :--- |
| **Achats uniques** | `while_loop`, `ai_optimizer`, `auto_patcher`, `offline_calc` | **1** | Débloque une fonctionnalité binaire (actif/inactif). |
| **Probabilités (%)** | `if_crit` (50), `quantum_sup` (25), `replicate` (25), `try_catch` (20), `natural_select` (10) | **10 à 50** | Plafonné à 100 % de critiques, 50 % de superposition, −80 % de bugs et 100 % de mutations rattrapées. |
| **Parallélisme** | `func_compress`, `multi_thread`, `qubit_gate`, `cgi_form`, `simulate` (15), `gosub` (25) | **15 à 25** | 16 appels / threads / états au maximum, pour la lisibilité de l'interface ; `simulate` limite la profondeur de récursion affichée. |
| **Réduction de délai** | `sleep_time` (100), `data_read` (50), `fine_tune` (15) | **15 à 100** | `sleep_time` passe de 1 000 ms à ≈ 6 ms par cycle (avant JIT) ; `fine_tune` amène l'optimiseur IA à ~0,9 s. |
| **Réduction de coût** | `ci_pipeline` | **20** | Plafonnée à −40 % pour que chaque achat coûte encore quelque chose. |
| **Multiplicateurs** | `var_mult`, `jit_compiler` (250), `load_balancer`, `commit_boost`, `pull_request`, `gpu_cluster`, `neural_link` (50), `cache_layer`, `goto_loop`, `marquee`, `dyson_sphere` (25), `peek_poke`, `hit_counter`, `import_lib`, `grover` (20) | **20 à 250** | Croissance exponentielle maîtrisée sur les 10 ères. |
| **RAM** | `ram_expansion` (15), `dna_store` (10) | **10 à 15** | 13 extensions suffisent pour l'Ère 10 ; `dna_store` en remplace une partie dès l'Ère 9. |
| **Prestige structurant** | `code_legacy` (5), `rewrite_const` (10) | **5 à 10** | `code_legacy` plafonné à 50 % pour que le Refactoring garde un vrai coût ; `rewrite_const` limite les règles réécrites par partie. |
| **Gains linéaires** | `var_x`, `html_page`, `publish_pkg`, `cloud_workers`, `neural_net`, `entangle` | **Infini (∞)** | Sert de puits à monnaie (*money sink*) en fin de partie. |

### 3. Résumé Chiffré
* **Nombre total de niveaux achetables (hors infinis) :** **1 389 niveaux** cumulés (Ère 1 : 101, Ère 2 : 120, Ère 3 : 60, Ère 4 : 335, Ère 5 : 90, Ère 6 : 90, Ère 7 : 66, Ère 8 : 60, Ère 9 : 95, Ère 10 : 50, compétences Git : 322). Les plafonds de 250 (`var_mult`, `jit_compiler`) sont théoriques : leurs coûts exponentiels les rendent inatteignables.
* **Paliers de maîtrise (*Milestones*) :** Tous les **25 niveaux** de `var_x`, un **bonus x1,75** automatique est accordé sur cette ligne de code. Les paliers x2 sur `var_mult` et `sleep_time` ont été retirés : ils faisaient croître le revenu plus vite que les coûts.
* **Mesuré au simulateur** (`npm run sim -- all 30 --eras`, graine 42, joueur actif) : Ères 1 à 10 en 4 min, 2 min, 10 min, 21 min, 1 h 27, 1 h 58, 1 h 43, 1 h 22, 1 h 40 et 1 h 15, soit 10 h 04 jusqu'à la Singularité. Joueur occasionnel : 13 h 53 ; inactif : 18 h 06 ; speedrunner : 8 h 22.

---

## Annexe : Journal des Décisions (v2)

| Sujet | Décision |
| :--- | :--- |
| Nombre d'ères | 10 ères : Terminal, Micro 8-bit, Web 1.0, Dark IDE, Open Source, Cloud, IA Générative, Quantique, Code Organique, Singularité. L'artboard reste à compléter (7 écrans). |
| Renumérotation | Dark IDE : Ère 2 → 4 ; Cloud : Ère 3 → 6 ; Quantique : Ère 4 → 8. `aiOptimizer()` passe en Ère 7 (IA). |
| Seuils d'ères | 3 / 10 / 50 / 250 / 1 500 / 10 000 / 75 000 / 600 000 / 5 000 000 Commits **gagnés au total** débloquent les releases `v1.0.0` à `v9.0.0` ; l'ère ne change qu'à la livraison. |
| Prix des releases | 25 x seuil³ $, arrondi, jusqu'à `v5.0.0` : 700 $ / 25 k$ / 3 M$ / 400 M$ / 85 Md$. Ensuite réglés au simulateur (audit du 2026-12-19) : 2 500 Md$ / 10¹⁵ $ / 2 x 10¹⁷ $ / 6 x 10¹⁹ $. |
| Commits | +20 % x (Commits non dépensés + 0,5 x dépensés)^0,56 : dépenser dans l'arbre Git est un arbitrage (les Commits dépensés comptent pour moitié). |
| `quantum_sup` | Le x1 000 fixe remplace le carré (X²), qui faisait exploser l'économie. `grover` l'augmente de +500 par niveau. |
| Héritage de Code | Renommé `code_legacy` (ex-`starting_ram`), plafonné à 5 niveaux (50 %). |
| JIT | +25 %/niveau, additif. |
| Multi-threading | Instruction de code de l'Ère 6 ; « Open Source » est fusionné dans `offline_calc` (l'Ère 5 Open Source est une autre chose). |
| RAM | Slots abstraits, coût payé une fois par instruction ; unité affichée selon l'ère. |
| Extension Mémoire | `ram_expansion` : max 15 (au lieu de 10), coût x1,60 par niveau (au lieu de x2,00). |
| Anomalies | Dès l'Ère 2 ; fréquence plafonnée à 1 toutes les 15 s. |
| Nouvelles instructions | `cache_layer`, `load_balancer` (Ère 6) ; `entangle`, `qubit_gate` (Ère 8) ; puis 22 instructions pour les nouvelles Ères 2, 3, 5, 7, 9 et 10, et `grover`, qui remplace `aiOptimizer()` en Quantique. |
| Formule de coût | $C_{\text{base}} \times \text{mult}^n$ avec le multiplicateur propre à chaque amélioration, réduit par `ci_pipeline`. |
| Exemple de critique | `gain *= 10` sur le cycle, au lieu de `money *= 5` sur le solde total. |
| Équilibrage (v3) | Mesuré au simulateur : paliers x1,75 sur `var_x` seul, `sleep_time` x0,95, bonus de Commits +20 % x Commits^0,65, Refactoring en racine cubique (diviseur 400), coûts de l'Ère 4 (ex-Ère 2) et multiplicateurs relevés. Les instructions déplacées gardent ces multiplicateurs. |
| Fin du jeu | La Singularité, dernière release : `git tag v10.0.0 && print("Hello, World")`, 10²⁸ $ en Ère 10. Écran de fin, jeu libre, Grand Refactoring optionnel (New Game+, Commits x2). |
| Durée | Mesurée au simulateur, moyenne de 8 parties : 9 h 59 pour un joueur actif (occasionnel 14 h 24, inactif 18 h 23, speedrunner 8 h 29). |
| Audit d'équilibrage (2026-12-19) | Prix des releases réglés au simulateur à partir de `v6.0.0` (2 500 Md$ à 6 x 10¹⁹ $, Singularité 3 x 10²⁴ $) ; diviseur du Refactoring 2 000 ; bonus de Commits en exposant 0,56, Commits dépensés comptés pour moitié ; Optimisation Git +5 % par niveau ; `404 Not Found` épargne aussi `let x` ; coûts de base des instructions relevés ou abaissés selon l'ère. |
| Équilibrage après les 10 profils (2026-12-19) | Déploiement Cloud à 25 % du gain moyen ; premier niveau d'une instruction à 5 % au plus de la release de son ère ; les bots dépensent enfin `edit(gameData)`, ce qui raccourcissait l'Ère 10 : la Singularité passe de 3 x 10²⁴ $ à 10²⁸ $. |
| Version du jeu | `vMAJEUR.MINEUR.PATCH`, cosmétique : releases livrées, Refactorings depuis la dernière release, bugs patchés dans la partie en cours. Ne recule jamais ; le New Game+ ajoute 11 au MAJEUR. |
| Langage du code | Réglage esthétique, deux langages par ère, cumulatifs, « Auto » par défaut (langage natif de l'ère). |
| Narration et astuces | Deux voix (le script dans la console, `prev` dans le git log), révélation à la Singularité : `prev` était le joueur ; astuces seulement en cas de blocage, jamais répétées. Texte complet : `docs/lore.md`. |
