# Session de Conception : Jeux Incrémentaux & *L'Architecte du Code*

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

### 1. La Progression Narrative et Visuelle (Les 4 Ères du Code)
Le jeu évolue visuellement en fonction du total de Commits gagnés au fil des Refactorings, reflétant l'histoire de l'informatique :

* **Ère 1 : Le Terminal Brut (Années 70)** — Écran noir, police verte monospace, aucun bouton graphique. Tout se fait au clavier ou en cliquant sur des lignes de texte.
* **Ère 2 : L'IDE Classique (Années 2000)** — Apparition de la coloration syntaxique, des onglets, d'une console de débogage et de barres de progression.
* **Ère 3 : Le Cloud & Big Data (Aujourd'hui)** — Interface moderne en mode sombre, graphiques en temps réel, gestion de serveurs multiples en parallèle.
* **Ère 4 : L'Informatique Quantique (Futur)** — Interface abstraite et géométrique où les variables existent dans plusieurs états simultanés (superposition de gains).

### 2. Les Mécaniques de Gameplay (Les Briques de Code)
* **L'Instruction de Base (Le Clic) :** Au départ, le joueur clique sur une fonction `run()` qui exécute `money += 1`.
* **Les Variables (Les Multiplicateurs) :** Le joueur débloque des variables qu'il peut assigner. Exemple : acheter `let x = 2` et l'insérer dans l'équation pour obtenir `money += 1 * x`.
* **Les Boucles `for` et `while` (L'Automatisation) :** Remplacent les "auto-clickers". Une boucle `while(true)` exécute le code automatiquement toutes les $T$ secondes. Les améliorations réduisent le `sleep(T)` (temps de pause entre deux exécutions).
* **Les Conditions `if / else` (Les Événements Critiques) :** Permettent d'ajouter de l'aléatoire rentable. Exemple : `if (Math.random() < 0.1) { gain *= 10; }` (10 % de chance de multiplier par 10 le gain **de ce cycle** ; l'argent déjà accumulé n'est jamais multiplié).
* **Les Fonctions et l'Import de Librairies (Les Synergies) :** À mi-chemin, le joueur peut compresser tout son script dans une fonction `earnMoney()`, puis l'appeler plusieurs fois à l'intérieur d'une autre boucle.
* **La RAM (Les Lignes de Code) :** Chaque nouvelle instruction occupe des *slots* de RAM, une seule fois, quel que soit son niveau. La RAM limite donc le **nombre d'instructions** dans le script, pas leurs niveaux : chaque nouvelle ligne est un choix.
* **Les Bugs et le Débogage (Le Risque / Récompense) :** Plus le script occupe de RAM, plus le risque de générer des *Memory Leaks* (fuites de mémoire) ou des *Syntax Errors* augmente. Ces bugs ralentissent le script jusqu'à ce que le joueur clique dessus pour les "patcher", ce qui octroie un bonus temporaire d'overclocking.

### 3. Le Système de Prestige : Le "Refactoring"
* **Ce qui est réinitialisé :** L'argent, les instructions du script et leurs niveaux (sauf la part conservée par *Héritage de Code*), la RAM occupée.
* **La monnaie de prestige :** Les **Commits Git**, calculés à partir de l'argent généré pendant la partie en cours (voir formules, Partie 4 §6).
* **Double rôle des Commits :** Les Commits **non dépensés** augmentent les gains de +20 % x (Commits)^0,65 (100 Commits = +400 %). Dépenser des Commits dans l'arbre Git réduit donc ce bonus passif : c'est un arbitrage volontaire.
* **Releases et changement d'ère :** Aucune ère ne change d'elle-même. Le **total de Commits gagnés** (jamais réduit par les dépenses) débloque la **release** de l'ère en cours, nommée d'après l'ère qu'elle termine : `v1.0.0` termine l'Ère 1, `v2.0.0` l'Ère 2, `v3.0.0` l'Ère 3. Le joueur la livre (`git tag v1.0.0 && deploy --prod`) avec l'argent de la partie en cours ; rien n'est réinitialisé, et l'ère suivante s'ouvre avec ses instructions et sa RAM.
* **Fin du jeu, la Singularité :** En Ère 4, la dernière release est `git tag v4.0.0 && ai.rewrite(self)` : l'IA réécrit son propre code. Un écran de fin affiche les statistiques de la partie, puis le jeu continue sans limite.
* **Version du jeu (cosmétique) :** Le jeu affiche sa propre version `vMAJEUR.MINEUR.PATCH`. MAJEUR = releases livrées (l'Ère 1 se joue en `v0.x.y`) ; MINEUR = Refactorings depuis la dernière release (remis à 0 à chaque release et à la Singularité) ; PATCH = bugs patchés pendant la partie en cours, à la main ou par le Garbage Collector (remis à 0 à chaque Refactoring). Chaque partie ne revient à 0 que quand la partie au-dessus augmente : la version ne recule jamais. Elle ne modifie aucun chiffre du jeu ; elle s'affiche dans la barre d'état, sur le bouton de Refactoring (`git tag v0.4.0`) et dans la console.
* **Les améliorations permanentes (L'Arbre de Compétences Git, détail en Partie 4 §5) :**
  * **Compilation JIT :** Augmente la vitesse d'exécution globale de +25 % par niveau (additif).
  * **Garbage Collector (Ramasse-miettes) :** Patche automatiquement les bugs et en récupère une partie de la récompense.
  * **Héritage de Code :** Conserve une partie des niveaux d'instructions après un Refactoring.
  * **Déploiement Cloud :** Génère des revenus hors-ligne jusqu'à 8 h, calculés sur le gain moyen de la dernière session.
  * **Extension Mémoire :** Ajoute des slots de RAM.
  * **Optimisation Git :** Multiplie les Commits gagnés au Refactoring.

> Le parallélisme (`multiThread()`) est une **instruction de code** de l'Ère 3 (réinitialisée au Refactoring), pas une compétence de prestige.

### 4. Exemple d'écran de jeu (Milieu de partie, Ère 2)
```javascript
// SCRIPT PRINCIPAL - Vitesse: 12.5 cycles/sec | RAM: 10/12 MB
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

---

## Partie 3 : Artboard UI/UX (Design Visuel)

L'artboard actuel présente l'évolution visuelle sur 3 écrans côte à côte :
1. **ERA 1: 1970s TERMINAL** — Moniteur CRT rétro, fond noir, texte vert phosphorescent (`money = money + 1`, `run()`, `while(true)`), indicateurs `MONEY`, `SPEED`, `RAM: 4 KB`.
2. **ERA 2: 2000s DARK IDE** — Fenêtre d'éditeur moderne sombre avec onglets (`main.js`, `config.json`, `utils.js`), numéros de lignes, coloration syntaxique, boutons d'amélioration à droite (`UPGRADE baseGain`, `OVERCLOCK wait()`, `REFACTOR FOR COMMITS`) et console intégrée en bas.
3. **ERA 3+4: QUANTUM & CLOUD** — Interface futuriste bleu nuit/néon avec visualisation de réseau de neurones, graphiques de performance en temps réel, fonctions avancées (`superposition.compute()`, `async multiThread()`, `garbageCollector.auto()`, `JIT_compile()`) et indicateurs `RAM: 1.2 TB`.

> **À faire :** l'écran 3 fusionne les Ères 3 et 4. Il faut le scinder en deux : un écran **Ère 3 Cloud** (dashboards, serveurs, graphiques temps réel, `multiThread()`, `spawnWorkers()`) et un écran **Ère 4 Quantique** (géométrie abstraite, néons violets, `superposition()`, `entangle()`, compteur de Qubits).

---

## Partie 4 : Data & Éléments de Jeu (`gameData`)

### 1. Ressources et Monnaies (`currencies`)

| ID | Nom | Ère de déblocage | Rôle et comportement |
| :--- | :--- | :--- | :--- |
| `money` | **Dollars ($)** | Ère 1 | Monnaie principale générée à chaque exécution de la boucle. |
| `ram` | **RAM (Slots)** | Ère 1 | Nombre de slots d'instructions. Chaque instruction occupe ses slots une seule fois. En interne, un entier ; à l'écran, affiché avec l'unité de l'ère (KB → MB → GB → TB). |
| `commits` | **Commits Git** | Ère 1 (au 1er Refactoring) | Monnaie de prestige. +20 % x (Commits **non dépensés**)^0,65 ; dépensée dans l'arbre Git. Le total gagné (`lifetimeCommits`) débloque les releases. |
| `qubits` | **Qubits** | Ère 4 | Produits par `entangle()`, dépensés dans `qubitGate()` pour superposer les cycles (gains multipliés). |

### 2. Les Briques de Code / Améliorations (`upgrades`)

16 instructions, 4 par ère. Le coût du niveau suivant est $C_{\text{base}} \times \text{mult}^{\text{niveau actuel}}$.

| ID | Instruction affichée | Effet par niveau | Coût de base | Mult. de coût | RAM | Niv. max | Ère |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `manual_run` | `run()` | +1 $ par clic manuel (instruction de départ, non améliorable) | Gratuit | — | 1 | — | 1 |
| `var_x` | `let x = [niv]` | +1 au gain de base par cycle, x1,75 tous les 25 niveaux | 10 $ | x1,18 | 1 | ∞ | 1 |
| `while_loop` | `while(true)` | Débloque l'exécution automatique (1 cycle/s) | 25 $ | Unique | 1 | 1 | 1 |
| `sleep_time` | `sleep([ms])` | Délai entre deux cycles x0,95 (−5 %) | 25 $ | x1,35 | 1 | 100 | 1 |
| `var_mult` | `let mult = [niv]` | Gain x(1 + 0,25 x niv) | 5 000 $ | x4,00 | 2 | 250 | 2 |
| `if_crit` | `if (rand < [%])` | +2 % de chance de gain critique | 30 000 $ | x4,00 | 4 | 50 | 2 |
| `func_compress` | `function earn()` | +1 appel de la boucle par cycle (niv 1 = 2 appels) | 1 M$ | x15,00 | 4 | 15 | 2 |
| `try_catch` | `try { ... } catch` | Fréquence des bugs −4 % | 500 000 $ | x1,50 | 2 | 20 | 2 |
| `multi_thread` | `multiThread([niv])` | +1 thread exécutant le script en parallèle (max 16) | 10 M$ | x20,00 | 6 | 15 | 3 |
| `cloud_workers` | `spawnWorkers([niv])` | +2 % de la production totale, en revenu passif | 500 M$ | x2,00 | 4 | ∞ | 3 |
| `cache_layer` | `cache()` | Multiplicateur critique +2 (x10 → x12 → …) | 100 M$ | x4,00 | 3 | 25 | 3 |
| `load_balancer` | `loadBalancer()` | +10 % de rendement pour chaque thread | 2 Md$ | x3,50 | 5 | 50 | 3 |
| `quantum_sup` | `superposition()` | +2 % de chance qu'un cycle rapporte x1 000 | 10 Md$ | x15,00 | 8 | 25 | 4 |
| `ai_optimizer` | `aiOptimizer()` | Achète automatiquement l'instruction la moins chère toutes les 10 s | 250 Md$ | Unique | 6 | 1 | 4 |
| `entangle` | `entangle()` | Produit +1 Qubit/s | 1 000 Md$ | x2,00 | 6 | ∞ | 4 |
| `qubit_gate` | `qubitGate([niv])` | +1 état superposé : chaque cycle est compté (1 + niv) fois (max 16) | 100 Qubits | x4,00 | 4 | 15 | 4 |

**RAM totale requise par ère (cumulée) :** Ère 1 = 4, Ère 2 = 16, Ère 3 = 34, Ère 4 = 58 slots.

### 3. Les Ères Visuelles (`eras`)

| ID | Nom de l'Ère | Ouverte par (Commits gagnés, prix de la release) | RAM de base | Palette & Style UI | Mécanique exclusive |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `era_1` | **1970s Terminal** | Début du jeu | 4 (4 KB) | Fond `#0a140a`, texte `#33ff33`, police monospace, effet CRT. | Saisie manuelle, RAM juste suffisante pour les 4 instructions de l'ère. |
| `era_2` | **2000s Dark IDE** | `v1.0.0` : 10 Commits, 25 k$ | 12 (12 MB) | Fond `#1e1e1e`, coloration syntaxique, onglets de fichiers. | Onglets multiples (`main.js`, `utils.js`) et apparition des Bugs. |
| `era_3` | **Cloud & Big Data** | `v2.0.0` : 100 Commits, 25 M$ | 26 (26 GB) | Fond `#0f172a`, accents cyan, dashboards et graphiques temps réel. | Threads parallèles, serveurs cloud, attaques DDoS. |
| `era_4` | **Quantique** | `v3.0.0` : 1 000 Commits, 25 Md$ | 44 (44 TB) | Fond `#0b0420`, néons violet/magenta, géométrie abstraite. | Qubits, superposition et intrication. |

La RAM de base de chaque ère (Ères 2 à 4) est volontairement inférieure à la RAM requise. Le joueur choisit quelles instructions installer, ou investit dans *Extension Mémoire* (+2 slots/niv) pour tout faire tenir. Il faut 2 niveaux d'extension en Ère 2, 4 en Ère 3 et 7 en Ère 4.

### 4. Événements Aléatoires & Bugs (`anomalies`)

**Fréquence :** à partir de l'Ère 2, probabilité par seconde $= \dfrac{\text{RAM occupée}}{1000} \times (1 - 0{,}04 \times \text{niv}_{\text{try\_catch}})$. Avec 16 slots, environ 1 anomalie/minute ; avec 58 slots, environ 1 toutes les 17 s.

| ID | Ère | Nom dans la console | Effet négatif (si ignoré) | Récompense (si patché au clic) |
| :--- | :--- | :--- | :--- | :--- |
| `mem_leak` | 2+ | `WARN: Memory Leak` | Réduit la vitesse d'exécution de −30 % pendant 20 s. | **Overclocking :** Vitesse x2 pendant 15 s. |
| `syntax_err` | 2+ | `ERR: Uncaught Exception` | Bloque les gains critiques jusqu'à résolution. | **Hotfix Bonus :** Gain instantané de 30 s de production. |
| `ddos_attack` | 3+ | `ALERT: Traffic Spike` | Occupe 50 % des slots RAM libres pendant 30 s (impossible d'ajouter une instruction). | **Data Mining :** +1 Commit Git gratuit. |

### 5. Arbre de Prestige (`git_skill_tree` - 6 Compétences)

Le coût est en Commits : $C_{\text{base}} \times \text{mult}^{\text{niveau actuel}}$.

| ID | Nom | Effet par niveau | Coût de base | Mult. | Niv. max |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `jit_compiler` | **Compilation JIT** | Vitesse x(1 + 0,25 x niv), additif | 5 | x1,15 | 250 |
| `auto_patcher` | **Garbage Collector** | Patche les bugs automatiquement après 3 s, avec 50 % de la récompense | 15 | Unique | 1 |
| `code_legacy` | **Héritage de Code** | Conserve 10 % des niveaux d'instructions après un Refactoring | 50 | x2,00 | 5 (50 %) |
| `offline_calc` | **Déploiement Cloud** | Revenus hors-ligne jusqu'à 8 h, au gain moyen de la dernière session | 100 | Unique | 1 |
| `ram_expansion` | **Extension Mémoire** | +2 slots de RAM | 10 | x2,00 | 10 |
| `commit_boost` | **Optimisation Git** | +20 % de Commits gagnés au Refactoring | 25 | x1,50 | 50 |

### 6. Formules Mathématiques & Structure JSON

Notation : $n_{\text{id}}$ = niveau de l'amélioration `id`. Le palier (*milestone*) donne x1,75 tous les 25 niveaux sur `var_x` uniquement.

1. **Coût d'amélioration ($C$) :**
   $$C = C_{\text{base}} \times \text{mult}^{\,n}$$
2. **Vitesse de la boucle principale ($V$, en cycles par seconde) :**
   $$V = \frac{1 + 0{,}25\, n_{\text{jit}}}{T_{\text{base}} \times 0{,}95^{\,n_{\text{sleep}}}}, \quad T_{\text{base}} = 1\text{ s}$$
   Au-delà de ~60 cycles/s, le moteur calcule les cycles par lots à chaque frame : aucun minuteur réel n'est nécessaire.
3. **Gain d'un appel ($G$) :**
   $$G = \underbrace{n_x \cdot 1{,}75^{\lfloor n_x/25 \rfloor}}_{\text{base}} \times \underbrace{(1 + 0{,}25\, n_{\text{mult}})}_{\text{multiplicateur}} \times \underbrace{(1 + 0{,}2 \cdot \text{commits non dépensés}^{\,0{,}65})}_{\text{prestige}}$$
   puis, à chaque cycle : critique avec probabilité $p = 0{,}02\, n_{\text{crit}}$ → x$(10 + 2\, n_{\text{cache}})$ ; superposition avec probabilité $q = 0{,}02\, n_{\text{qsup}}$ → x1 000.
4. **Production par seconde (espérance, utilisée aussi pour le calcul hors-ligne) :**
   $$\$/s = G \cdot \big(1 + p\,(9 + 2 n_{\text{cache}})\big)\big(1 + 999\,q\big) \times (1 + n_{\text{func}}) \times V \times (1 + n_{\text{threads}})(1 + 0{,}1\, n_{\text{lb}}) \times (1 + n_{\text{qgate}}) \times (1 + 0{,}02\, n_{\text{workers}})$$
5. **Gain de Commits au Refactoring ($P$), sur l'argent généré pendant la partie en cours :**
   $$P = \left\lfloor \sqrt[3]{\frac{\text{Argent de la partie}}{400}} \times (1 + 0{,}2\, n_{\text{boost}}) \right\rfloor$$
   Repères sans boost : 10 Commits = 400 k$, 100 Commits = 400 M$, 1 000 Commits = 400 Md$ en une partie. Chaque ère demande 10 fois plus de Commits, donc 1 000 fois plus d'argent.

```json
{
  "playerState": {
    "money": 0,
    "runMoneyEarned": 0,
    "commits": 0,
    "lifetimeCommits": 0,
    "refactorCount": 0,
    "qubits": 0,
    "currentEra": "era_1",
    "ramUsed": 1,
    "ramMax": 4
  },
  "eras": {
    "era_1": { "unlockLifetimeCommits": 0,    "releaseCost": 0,      "baseRam": 4,  "ramUnit": "KB" },
    "era_2": { "unlockLifetimeCommits": 10,   "releaseCost": 2.5e4,  "baseRam": 12, "ramUnit": "MB" },
    "era_3": { "unlockLifetimeCommits": 100,  "releaseCost": 2.5e7,  "baseRam": 26, "ramUnit": "GB" },
    "era_4": { "unlockLifetimeCommits": 1000, "releaseCost": 2.5e10, "baseRam": 44, "ramUnit": "TB" }
  },
  "upgrades": {
    "manual_run":    { "era": 1, "level": 1, "baseCost": 0,      "costMult": null, "ramCost": 1, "maxLevel": 1 },
    "var_x":         { "era": 1, "level": 1, "baseCost": 10,     "costMult": 1.18, "ramCost": 1, "maxLevel": null },
    "while_loop":    { "era": 1, "level": 0, "baseCost": 25,     "costMult": null, "ramCost": 1, "maxLevel": 1 },
    "sleep_time":    { "era": 1, "level": 0, "baseCost": 25,     "costMult": 1.35, "ramCost": 1, "maxLevel": 100 },
    "var_mult":      { "era": 2, "level": 0, "baseCost": 5e3,    "costMult": 4.00, "ramCost": 2, "maxLevel": 250 },
    "if_crit":       { "era": 2, "level": 0, "baseCost": 3e4,    "costMult": 4.00, "ramCost": 4, "maxLevel": 50 },
    "func_compress": { "era": 2, "level": 0, "baseCost": 1e6,    "costMult": 15.0, "ramCost": 4, "maxLevel": 15 },
    "try_catch":     { "era": 2, "level": 0, "baseCost": 5e5,    "costMult": 1.50, "ramCost": 2, "maxLevel": 20 },
    "multi_thread":  { "era": 3, "level": 0, "baseCost": 1e7,    "costMult": 20.0, "ramCost": 6, "maxLevel": 15 },
    "cloud_workers": { "era": 3, "level": 0, "baseCost": 5e8,    "costMult": 2.00, "ramCost": 4, "maxLevel": null },
    "cache_layer":   { "era": 3, "level": 0, "baseCost": 1e8,    "costMult": 4.00, "ramCost": 3, "maxLevel": 25 },
    "load_balancer": { "era": 3, "level": 0, "baseCost": 2e9,    "costMult": 3.50, "ramCost": 5, "maxLevel": 50 },
    "quantum_sup":   { "era": 4, "level": 0, "baseCost": 1e10,   "costMult": 15.0, "ramCost": 8, "maxLevel": 25 },
    "ai_optimizer":  { "era": 4, "level": 0, "baseCost": 2.5e11, "costMult": null, "ramCost": 6, "maxLevel": 1 },
    "entangle":      { "era": 4, "level": 0, "baseCost": 1e12,   "costMult": 2.00, "ramCost": 6, "maxLevel": null },
    "qubit_gate":    { "era": 4, "level": 0, "baseCost": 100,    "costMult": 4.00, "ramCost": 4, "maxLevel": 15, "currency": "qubits" }
  },
  "gitSkills": {
    "jit_compiler":  { "level": 0, "baseCost": 5,   "costMult": 1.15, "maxLevel": 250 },
    "auto_patcher":  { "level": 0, "baseCost": 15,  "costMult": null, "maxLevel": 1 },
    "code_legacy":   { "level": 0, "baseCost": 50,  "costMult": 2.00, "maxLevel": 5 },
    "offline_calc":  { "level": 0, "baseCost": 100, "costMult": null, "maxLevel": 1 },
    "ram_expansion": { "level": 0, "baseCost": 10,  "costMult": 2.00, "maxLevel": 10 },
    "commit_boost":  { "level": 0, "baseCost": 25,  "costMult": 1.50, "maxLevel": 50 }
  },
  "formulas": {
    "upgradeCost":  "baseCost * Math.pow(costMult, level)",
    "milestone":    "Math.pow(1.75, Math.floor(level / 25))",
    "cyclesPerSec": "(1 + 0.25 * jit) / Math.pow(0.95, sleep)",
    "gainPerCall":  "x * milestone(x) * (1 + 0.25 * mult) * (1 + 0.2 * Math.pow(commits, 0.65))",
    "critChance":   "0.02 * if_crit",
    "critMult":     "10 + 2 * cache_layer",
    "quantumChance":"0.02 * quantum_sup",
    "quantumMult":  "1000",
    "callsPerCycle":"1 + func_compress",
    "threadFactor": "(1 + multi_thread) * (1 + 0.1 * load_balancer)",
    "superposition":"1 + qubit_gate",
    "cloudFactor":  "1 + 0.02 * cloud_workers",
    "ramMax":       "eras[currentEra].baseRam + 2 * ram_expansion",
    "bugChancePerSec": "ramUsed / 1000 * (1 - 0.04 * try_catch)",
    "prestigeGain": "Math.floor(Math.cbrt(runMoneyEarned / 400) * (1 + 0.2 * commit_boost))",
    "singularityCost": "1e18"
  }
}
```

---

## Partie 5 : Équilibrage des Améliorations et Niveaux (Durée estimée : 2 à 4 h)

### 1. Répartition des 22 Améliorations
* **16 Instructions de Code (Script)**, *réinitialisées à chaque Refactoring* :
  * **4 en Ère 1 (Terminal) :** `run()` (gratuite), `var_x`, `while_loop` (achat unique), `sleep_time`.
  * **4 en Ère 2 (Dark IDE) :** `var_mult`, `if_crit`, `func_compress`, `try_catch`.
  * **4 en Ère 3 (Cloud) :** `multi_thread`, `cloud_workers`, `cache_layer`, `load_balancer`.
  * **4 en Ère 4 (Quantique) :** `quantum_sup`, `ai_optimizer`, `entangle`, `qubit_gate`.
* **6 Compétences Git (Arbre de Prestige)**, *permanentes* : `jit_compiler`, `auto_patcher`, `code_legacy`, `offline_calc`, `ram_expansion`, `commit_boost`.

### 2. Plafonds de Niveaux (*Caps*) par Type

| Type d'amélioration | Exemples | Niveau Max | Raison d'équilibrage |
| :--- | :--- | :--- | :--- |
| **Achats uniques** | `while_loop`, `ai_optimizer`, `auto_patcher`, `offline_calc` | **1** | Débloque une fonctionnalité binaire (actif/inactif). |
| **Probabilités (%)** | `if_crit` (50), `quantum_sup` (25), `try_catch` (20) | **20 à 50** | Plafonné à 100 % de critiques, 50 % de superposition et −80 % de bugs. |
| **Parallélisme** | `func_compress`, `multi_thread`, `qubit_gate` | **15** | 16 appels / threads / états au maximum, pour la lisibilité de l'interface. |
| **Réduction de délai** | `sleep_time` | **100** | Passe de 1 000 ms à ≈ 6 ms par cycle (avant JIT). |
| **Multiplicateurs** | `var_mult`, `jit_compiler` (250), `load_balancer`, `commit_boost` (50), `cache_layer` (25) | **25 à 250** | Croissance exponentielle maîtrisée sur les 4 ères. |
| **Prestige structurant** | `code_legacy` (5), `ram_expansion` (10) | **5 à 10** | `code_legacy` plafonné à 50 % pour que le Refactoring garde un vrai coût. |
| **Gains linéaires** | `var_x`, `cloud_workers`, `entangle` | **Infini (∞)** | Sert de puits à monnaie (*money sink*) en fin de partie. |

### 3. Résumé Chiffré
* **Nombre total de niveaux achetables (hors infinis) :** **884 niveaux** cumulés (4 uniques + 100 + 250 + 50 + 3 x 15 + 20 + 25 + 50 + 25 + 250 + 50 + 5 + 10). Les plafonds de 250 (`var_mult`, `jit_compiler`) sont théoriques : leurs coûts exponentiels les rendent inatteignables en 2 à 4 h.
* **Paliers de maîtrise (*Milestones*) :** Tous les **25 niveaux** de `var_x`, un **bonus x1,75** automatique est accordé sur cette ligne de code. Les paliers x2 sur `var_mult` et `sleep_time` ont été retirés : ils faisaient croître le revenu plus vite que les coûts.
* **Validé par simulation** (`npm run sim`, 6 profils de bots) : un joueur actif livre `v1.0.0` en ~13 min, `v2.0.0` en ~1 h, `v3.0.0` en ~2 h 15 et atteint la Singularité en ~2 h 30 ; un joueur occasionnel l'atteint en ~3 h 45, un joueur inactif ouvre l'Ère 4 en ~5 h 20.

---

## Annexe : Journal des Décisions (v2)

| Sujet | Décision |
| :--- | :--- |
| Nombre d'ères | 4 ères (Terminal, Dark IDE, Cloud, Quantique). L'artboard reste à scinder. |
| Seuils d'ères | 10 / 100 / 1 000 Commits **gagnés au total** débloquent les releases `v1.0.0` / `v2.0.0` / `v3.0.0` (25 k$ / 25 M$ / 25 Md$) ; l'ère ne change qu'à la livraison. |
| Commits | +20 % x (Commits **non dépensés**)^0,65 : dépenser dans l'arbre Git est un arbitrage. |
| `quantum_sup` | Le x1 000 fixe remplace le carré (X²), qui faisait exploser l'économie. |
| Héritage de Code | Renommé `code_legacy` (ex-`starting_ram`), plafonné à 5 niveaux (50 %). |
| JIT | +25 %/niveau, additif. |
| Multi-threading | Instruction de code de l'Ère 3 ; « Open Source » est fusionné dans `offline_calc`. |
| RAM | Slots abstraits, coût payé une fois par instruction ; unité affichée selon l'ère. |
| Nouvelles instructions | `cache_layer`, `load_balancer` (Ère 3) ; `entangle`, `qubit_gate` (Ère 4). |
| Formule de coût | $C_{\text{base}} \times \text{mult}^n$ avec le multiplicateur propre à chaque amélioration. |
| Exemple de critique | `gain *= 10` sur le cycle, au lieu de `money *= 5` sur le solde total. |
| Équilibrage (v3) | Mesuré au simulateur : paliers x1,75 sur `var_x` seul, `sleep_time` x0,95, bonus de Commits +20 % x Commits^0,65, Refactoring en racine cubique (diviseur 400), coûts de l'Ère 2 et multiplicateurs relevés. |
| Fin du jeu | La Singularité (`git tag v4.0.0 && ai.rewrite(self)`, 1e18 $ en une partie d'Ère 4), écran de fin, puis jeu sans fin. |
| Version du jeu | `vMAJEUR.MINEUR.PATCH`, cosmétique : releases livrées, Refactorings depuis la dernière release, bugs patchés dans la partie en cours. Ne recule jamais. |
