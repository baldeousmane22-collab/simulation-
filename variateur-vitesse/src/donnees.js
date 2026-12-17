// Textes pédagogiques du variateur de vitesse (modifiables par le formateur)
export const PIECES = [
  { n: 1, id: 'reseau', nom: 'Câble d\'alimentation réseau', mat: '3 × 400 V + PE, 50 Hz', role: 'Amène le courant alternatif du réseau (fréquence fixe 50 Hz) aux bornes L1, L2, L3 du variateur, après le sectionneur et les fusibles.' },
  { n: 2, id: 'caisson', nom: 'Variateur de vitesse (corps)', mat: 'Boîtier IP20/IP55, 7,5 kW – 400 V', role: 'Transforme le 400 V / 50 Hz fixe du réseau en une tension et une fréquence réglables (0 à 60 Hz) pour le moteur.' },
  { n: 3, id: 'clavier', nom: 'Afficheur et clavier', mat: 'Terminal de dialogue', role: 'Affiche la fréquence, la vitesse, le courant et les codes de défaut. Sert à régler les paramètres (rampes, données moteur…).' },
  { n: 4, id: 'bornesL', nom: 'Bornes d\'entrée L1 L2 L3', mat: 'Bornier de puissance', role: 'Raccordement du réseau. Ne jamais y brancher le moteur : on détruirait l\'onduleur.' },
  { n: 5, id: 'pont', nom: 'Redresseur (pont de 6 diodes)', mat: 'Module semi-conducteur', role: 'Transforme le courant alternatif triphasé en courant continu : environ 1,35 × 400 ≈ 540 V.' },
  { n: 6, id: 'condos', nom: 'Bus continu (condensateurs)', mat: 'Condensateurs électrolytiques', role: 'Lissent et stockent l\'énergie à ≈ 540 V. DANGER : ils restent chargés plusieurs minutes après la coupure.' },
  { n: 7, id: 'igbt', nom: 'Onduleur (6 transistors IGBT)', mat: 'Module IGBT sur radiateur', role: 'Découpe la tension continue en impulsions (MLI, plusieurs kHz). La largeur des impulsions recrée une tension sinusoïdale de fréquence réglable.' },
  { n: 8, id: 'carte', nom: 'Carte de commande', mat: 'Microprocesseur + borniers de commande', role: 'Calcule la loi U/f, les rampes, les protections. Reçoit les ordres Marche/Arrêt et la consigne (potentiomètre, 4-20 mA, réseau).' },
  { n: 9, id: 'radiateur', nom: 'Radiateur', mat: 'Aluminium à ailettes', role: 'Évacue la chaleur perdue par les diodes et les IGBT (2 à 3 % de la puissance).' },
  { n: 10, id: 'ventVar', nom: 'Ventilateur du variateur', mat: 'Ventilateur 24 V', role: 'Force l\'air dans le radiateur. Encrassé ou bloqué : défaut de surchauffe (OHF).' },
  { n: 11, id: 'resistance', nom: 'Résistance de freinage (option)', mat: 'Résistance à ailettes 60 Ω', role: 'Brûle l\'énergie renvoyée par le moteur quand on freine une forte inertie. Sans elle, le bus continu monte : défaut surtension (ObF).' },
  { n: 12, id: 'cableMot', nom: 'Câble moteur blindé U V W', mat: '4 × 4 mm² + blindage', role: 'Relie le variateur au moteur. Blindage raccordé à la terre aux deux bouts (CEM).' },
  { n: 13, id: 'boite', nom: 'Boîte à bornes du moteur', mat: 'Alliage, 6 bornes + PE', role: 'Couplage triangle (Δ) pour 400 V. Les barrettes relient U1-W2, V1-U2, W1-V2.' },
  { n: 14, id: 'carcasse', nom: 'Carcasse à ailettes', mat: 'Fonte grise peinte', role: 'Porte le stator et évacue la chaleur par les ailettes. À basse vitesse, le ventilateur souffle moins : attention à l\'échauffement.' },
  { n: 15, id: 'stator', nom: 'Stator (tôles + encoches)', mat: 'Tôles d\'acier au silicium', role: 'Circuit magnétique fixe. Alimenté en triphasé, il crée le champ tournant à la vitesse de synchronisme ns = 60·f / p.' },
  { n: 16, id: 'bobinage', nom: 'Bobinage statorique', mat: 'Fil de cuivre émaillé, classe F', role: 'Trois enroulements U, V, W décalés de 120°. Leur isolant doit supporter les impulsions rapides de l\'onduleur.' },
  { n: 17, id: 'rotor', nom: 'Rotor à cage d\'écureuil', mat: 'Tôles + barres et anneaux en aluminium', role: 'Entraîné par le champ tournant, il tourne un peu moins vite que lui : c\'est le glissement (≈ 3 %).' },
  { n: 18, id: 'arbre', nom: 'Arbre et roulements', mat: 'Acier C45 / roulements 6308-2Z', role: 'Transmettent le couple à la charge. Les roulements guident le rotor dans les flasques.' },
  { n: 19, id: 'ventMot', nom: 'Ventilateur et capot du moteur', mat: 'Polyamide / tôle', role: 'Calé sur l\'arbre : son débit diminue avec la vitesse. En dessous de ≈ 25 Hz à couple nominal, prévoir une ventilation forcée.' },
  { n: 20, id: 'accoupl', nom: 'Accouplement élastique', mat: 'Moyeux acier + croisillon élastomère', role: 'Transmet le couple et absorbe les petits défauts d\'alignement et les à-coups.' },
  { n: 21, id: 'charge', nom: 'Machine entraînée', mat: 'Ventilateur centrifuge ou tambour de convoyeur', role: 'Ventilateur : couple ∝ vitesse² (grosse économie d\'énergie à vitesse réduite). Convoyeur : couple constant.' },
  { n: 22, id: 'sectionneur', nom: 'Interrupteur-sectionneur à fusibles Q1', mat: '3 pôles, fusibles rapides, poignée cadenassable', role: 'Coupe et isole le variateur du réseau. Cadenassé en position O pour la consignation. Attention : après ouverture, le bus continu reste chargé plusieurs minutes.' },
  { n: 23, id: 'commande', nom: 'Boîte à boutons locale', mat: 'Marche AV (vert), Marche AR (noir), Arrêt (rouge), potentiomètre, arrêt d\'urgence', role: 'Commande de proximité, reliée aux borniers de commande du variateur. L\'arrêt d\'urgence coupe la marche (STO) : le moteur s\'arrête en roue libre. Touchez les boutons en 3D.' },
  { n: 24, id: 'armoire', nom: 'Armoire électrique', mat: 'Tôle d\'acier RAL 7035, IP54, plaque de montage galvanisée', role: 'Protège le matériel. Ventilée par une grille avec filtre (à nettoyer). On ne l\'ouvre qu\'après consignation.' },
];

export const PLAQUE_HTML = `
<h3>Plaque du moteur</h3>
<table>
<tr><th>Sur la plaque</th><th>Valeur</th><th>Signification</th></tr>
<tr><td>3 ~ Mot.</td><td>IE3 – 132M</td><td>Moteur asynchrone triphasé, rendement premium, hauteur d'axe 132 mm.</td></tr>
<tr><td>P<sub>N</sub></td><td>7,5 kW</td><td>Puissance <b>mécanique</b> sur l'arbre.</td></tr>
<tr><td>U</td><td>400 V Δ / 690 V Y</td><td>Sur un réseau (ou variateur) 400 V : couplage <b>triangle</b>.</td></tr>
<tr><td>I<sub>N</sub></td><td>15,2 A Δ / 8,8 A Y</td><td>Courant nominal : à recopier dans le variateur (protection thermique).</td></tr>
<tr><td>f</td><td>50 Hz</td><td>Fréquence nominale (fréquence de base du variateur).</td></tr>
<tr><td>n<sub>N</sub></td><td>1455 tr/min</td><td>Vitesse nominale. ns = 1500 → 4 pôles (p = 2), glissement 3 %.</td></tr>
<tr><td>cos φ</td><td>0,84</td><td>Facteur de puissance.</td></tr>
<tr><td>IP 55 – Cl. F</td><td>—</td><td>Protégé contre poussières et jets d'eau ; isolant 155 °C.</td></tr>
</table>
<h3>Paramètres à régler dans le variateur</h3>
<table>
<tr><th>Paramètre</th><th>Valeur</th><th>Remarque</th></tr>
<tr><td>Fréquence de base</td><td>50 Hz</td><td>Fréquence de la plaque moteur.</td></tr>
<tr><td>Tension nominale moteur</td><td>400 V</td><td>Selon le couplage.</td></tr>
<tr><td>Courant nominal moteur</td><td>15,2 A</td><td>Sert à la protection thermique (I²t).</td></tr>
<tr><td>Vitesse nominale</td><td>1455 tr/min</td><td>Sert à la compensation de glissement.</td></tr>
<tr><td>Cos φ</td><td>0,84</td><td>—</td></tr>
<tr><td>Accélération</td><td>3 à 10 s</td><td>Temps pour aller de 0 à 50 Hz.</td></tr>
<tr><td>Décélération</td><td>3 à 10 s</td><td>Trop court sur forte inertie : surtension bus.</td></tr>
<tr><td>Petite / grande vitesse</td><td>10 / 50 Hz</td><td>Limites de la consigne.</td></tr>
<tr><td>Commande</td><td>2 fils / 3 fils</td><td>Marche, Arrêt, sens par les borniers.</td></tr>
</table>
<p class="note">Les codes de défaut affichés (ObF, OLF, OCF, PHF, OHF) sont ceux d'une gamme répandue ; d'autres marques utilisent d'autres codes : voir la notice du variateur.</p>`;

export const SCHEMA_HTML = `
<h3>Schéma de puissance</h3>
<svg viewBox="0 0 400 240" style="width:100%;background:#1b2026;border-radius:8px" font-family="system-ui" font-size="10">
 <g stroke="#9aa4ad" stroke-width="1.4" fill="none">
  <path d="M50 30H360M50 150H360"/>
  <path d="M60 30V150M90 30V150M120 30V150"/>
  <path d="M14 70H60M14 90H90M14 110H120"/>
  <path d="M170 30V84M170 96V150"/>
  <path d="M215 30V45M215 80V100M215 135V150"/>
  <path d="M260 30V150M300 30V150M340 30V150"/>
  <path d="M260 90H275V182M300 90H315V180M340 90H355V182"/>
  <path d="M275 182L302 197M315 180V188M355 182L328 197"/>
 </g>
 <g fill="#9aa4ad"><circle cx="60" cy="70" r="2.5"/><circle cx="90" cy="90" r="2.5"/><circle cx="120" cy="110" r="2.5"/><circle cx="260" cy="90" r="2.5"/><circle cx="300" cy="90" r="2.5"/><circle cx="340" cy="90" r="2.5"/></g>
 <g fill="#f0a330"><path d="M53 55H67L60 45Z M83 55H97L90 45Z M113 55H127L120 45Z M53 133H67L60 123Z M83 133H97L90 123Z M113 133H127L120 123Z"/></g>
 <g stroke="#f0a330" stroke-width="2"><path d="M53 45H67M83 45H97M113 45H127M53 123H67M83 123H97M113 123H127"/></g>
 <g stroke="#e8ecef" stroke-width="3"><path d="M158 84H182M158 96H182"/></g>
 <rect x="208" y="45" width="14" height="35" fill="none" stroke="#e5484d" stroke-width="1.6"/>
 <rect x="207" y="100" width="16" height="35" rx="2" fill="#7a2a2d" stroke="#e5484d"/>
 <g fill="#2f6fd0" stroke="#9aa4ad"><rect x="252" y="45" width="16" height="30" rx="2"/><rect x="292" y="45" width="16" height="30" rx="2"/><rect x="332" y="45" width="16" height="30" rx="2"/><rect x="252" y="105" width="16" height="30" rx="2"/><rect x="292" y="105" width="16" height="30" rx="2"/><rect x="332" y="105" width="16" height="30" rx="2"/></g>
 <circle cx="315" cy="212" r="24" fill="#262b31" stroke="#9aa4ad" stroke-width="1.5"/>
 <g fill="#e8ecef"><text x="306" y="210">M</text><text x="304" y="223">3 ~</text>
 <text x="2" y="67">L1</text><text x="2" y="87">L2</text><text x="2" y="107">L3</text>
 <text x="279" y="170">U</text><text x="319" y="170">V</text><text x="359" y="170">W</text>
 <text x="362" y="33">+</text><text x="362" y="153">−</text></g>
 <text x="48" y="18" fill="#f0a330">① Redresseur</text>
 <text x="138" y="18" fill="#e8ecef">② Bus continu</text>
 <text x="146" y="172" fill="#9aa4ad">≈ 540 V</text>
 <text x="196" y="172" fill="#e5484d">Hacheur</text><text x="192" y="184" fill="#e5484d">+ résistance</text>
 <text x="262" y="18" fill="#6aa0f0">③ Onduleur 6 IGBT</text>
 <text x="2" y="140" fill="#9aa4ad">Réseau</text><text x="2" y="152" fill="#9aa4ad">3×400 V 50 Hz</text>
</svg>
<p>① Le <b>redresseur</b> (6 diodes) transforme le triphasé en continu.<br>② Le <b>bus continu</b> (condensateurs) stocke l'énergie à ≈ 540 V (= 1,35 × 400 V).<br>③ L'<b>onduleur</b> (6 IGBT) découpe ce continu en impulsions de largeur variable (MLI) : le moteur « voit » une tension sinusoïdale dont on choisit la fréquence et l'amplitude.<br>Le <b>hacheur de freinage</b> (option) envoie l'énergie de freinage dans une résistance quand la tension du bus monte trop.</p>
<h3>Raccordement</h3>
<ul>
<li>Réseau sur <b>L1 L2 L3</b> (+ PE), après sectionneur et fusibles rapides (ou disjoncteur).</li>
<li>Moteur sur <b>U V W</b> (+ PE) par câble blindé, blindage à la terre aux deux extrémités.</li>
<li>Pas de contacteur entre variateur et moteur, ou alors jamais manœuvré en marche.</li>
<li>Pas de condensateurs de compensation sur la sortie.</li>
<li>Pour inverser le sens : ordre « marche arrière » au variateur (il inverse lui-même l'ordre des phases).</li>
</ul>`;

export const COURS_HTML = `
<h3>1. Pourquoi un variateur ?</h3>
<p>Un moteur asynchrone branché directement sur le réseau tourne à vitesse presque fixe : <b>n ≈ ns = 60 × f / p</b> (f = 50 Hz, p = nombre de paires de pôles). Pour 4 pôles : ns = 60 × 50 / 2 = <b>1500 tr/min</b>.<br>Le variateur change la <b>fréquence f</b> : il change donc la vitesse. Avantages :</p>
<ul><li>démarrage progressif, sans pointe de courant (1 à 1,5 × I<sub>N</sub> au lieu de 6 à 8 × I<sub>N</sub>) ;</li>
<li>vitesse réglable selon le besoin (débit, cadence) ;</li>
<li>économie d'énergie sur pompes et ventilateurs : à 80 % de la vitesse, la puissance tombe à ≈ 51 % (P ∝ n³) ;</li>
<li>protections intégrées du moteur et de la machine.</li></ul>
<h3>2. Le glissement</h3>
<p>Le rotor tourne un peu moins vite que le champ : <b>g = (ns − n) / ns</b>. Ici : (1500 − 1455) / 1500 = 3 %. Le glissement augmente avec le couple demandé. Sans glissement, il n'y aurait pas de courant induit dans la cage, donc pas de couple.</p>
<h3>3. La loi U/f</h3>
<p>Pour garder le même flux magnétique (donc le même couple disponible), le variateur garde <b>U/f constant</b> : 400 V / 50 Hz = 8 V/Hz. À 25 Hz, il donne ≈ 200 V. Aux très basses fréquences, il ajoute un peu de tension (« boost ») pour compenser la résistance du bobinage.<br>Au-dessus de 50 Hz, la tension ne peut plus monter (400 V maxi) : le flux baisse, le couple maximal aussi : c'est la <b>zone de défluxage</b> (puissance constante).</p>
<h3>4. Les rampes</h3>
<p>L'<b>accélération</b> et la <b>décélération</b> sont réglées en secondes (de 0 à 50 Hz). Une rampe trop courte demande trop de couple : le variateur limite le courant (≈ 1,5 × I<sub>N</sub>) et allonge la rampe, ou se met en défaut.</p>
<h3>5. Le freinage</h3>
<p>Quand la fréquence diminue plus vite que la machine ne ralentit, le rotor dépasse le champ : le moteur devient <b>générateur</b>. L'énergie revient dans le bus continu, dont la tension monte. Solutions : allonger la décélération, activer l'adaptation automatique de rampe, ou ajouter une <b>résistance de freinage</b>.</p>
<h3>6. Sécurité</h3>
<ul><li>Consignation : sectionneur ouvert, cadenassé, <b>attendre 10 à 15 min</b> (décharge des condensateurs).</li>
<li>Vérifier au multimètre que la tension du bus continu (bornes PA/+ et PC/−) est &lt; 50 V avant de toucher.</li>
<li>Le voyant <b>CHARGE</b> de la carte reste allumé tant que le bus est chargé : utile, mais on ne s'y fie jamais seul, on mesure.</li>
<li>L'<b>arrêt d'urgence</b> coupe la marche (STO), il ne met pas le variateur hors tension : pour intervenir, il faut ouvrir et cadenasser Q1.</li>
<li>« Variateur à l'arrêt » ne veut pas dire « hors tension » : les bornes U V W restent dangereuses.</li>
<li>Ne jamais faire d'essai d'isolement (mégohmmètre) avec le variateur branché : débrancher le câble moteur.</li></ul>
<h3>7. Mise en service, pas à pas</h3>
<ol><li>Vérifier le couplage du moteur (Δ pour 400 V) et le câblage L1 L2 L3 / U V W / PE.</li>
<li>Mettre sous tension, régler les données de la plaque moteur (U, I, f, n, cos φ).</li>
<li>Lancer l'auto-réglage (mesure du moteur à l'arrêt) si le variateur le propose.</li>
<li>Régler rampes, petite et grande vitesse, mode de commande.</li>
<li>Essai à basse vitesse : contrôler le <b>sens de rotation</b>, puis monter en vitesse en surveillant courant et échauffement.</li></ol>`;

export const PANNES = [
  { code: 'ObF', nom: 'Surtension du bus continu', sympt: 'Défaut pendant le ralentissement ou l\'arrêt.', cause: 'Décélération trop courte avec une forte inertie (ventilateur, volant) : le moteur renvoie de l\'énergie.', sol: 'Allonger la décélération, activer l\'adaptation de rampe, ajouter une résistance de freinage. Vérifier la tension réseau.' },
  { code: 'OCF', nom: 'Surintensité', sympt: 'Défaut immédiat au démarrage ou en marche.', cause: 'Court-circuit ou défaut d\'isolement du câble ou du moteur, rampe trop courte, moteur bloqué.', sol: 'Débrancher le câble moteur, mesurer l\'isolement du moteur et du câble au mégohmmètre (variateur débranché !), vérifier la mécanique.' },
  { code: 'OLF', nom: 'Surcharge moteur', sympt: 'Défaut après un moment de marche, moteur chaud.', cause: 'Courant supérieur à I<sub>N</sub> trop longtemps : charge trop forte, frottements, roulement, réglage I<sub>N</sub> trop bas.', sol: 'Mesurer le courant, vérifier la charge et la mécanique, contrôler le réglage du courant moteur. Laisser refroidir.' },
  { code: 'PHF', nom: 'Perte d\'une phase réseau', sympt: 'Défaut au démarrage ou en charge.', cause: 'Fusible fondu, contact desserré, câble d\'alimentation coupé.', sol: 'Contrôler les 3 tensions L1-L2, L2-L3, L1-L3, les fusibles et les serrages.' },
  { code: 'USF', nom: 'Sous-tension réseau', sympt: 'Défaut à la coupure du réseau ou sur une baisse de tension.', cause: 'Sectionneur ouvert, coupure ou chute de tension du réseau, fusibles.', sol: 'Contrôler la tension réseau et les fusibles. Le défaut s\'efface seul au retour de la tension.' },
  { code: 'OHF', nom: 'Surchauffe du variateur', sympt: 'Défaut après un long fonctionnement.', cause: 'Ventilateur bloqué, radiateur encrassé, armoire trop chaude ou mal ventilée.', sol: 'Nettoyer le radiateur, changer le ventilateur, ventiler l\'armoire. Laisser refroidir avant de réarmer.' }
];

export const QUIZ = [
  { q: 'Un moteur 4 pôles alimenté à 50 Hz : vitesse de synchronisme ?', r: ['3000 tr/min', '1500 tr/min', '1000 tr/min', '750 tr/min'], ok: 1, e: 'ns = 60 × f / p = 60 × 50 / 2 = 1500 tr/min.' },
  { q: 'Le même moteur alimenté à 25 Hz par le variateur tourne à environ :', r: ['1500 tr/min', '1455 tr/min', '≈ 730 tr/min', '375 tr/min'], ok: 2, e: 'ns = 60 × 25 / 2 = 750 tr/min, moins le glissement ≈ 730 tr/min.' },
  { q: 'Quel est l\'ordre des étages de puissance du variateur ?', r: ['Onduleur → bus continu → redresseur', 'Redresseur → bus continu → onduleur', 'Transformateur → redresseur → moteur', 'Bus continu → redresseur → onduleur'], ok: 1, e: 'Réseau → redresseur (diodes) → bus continu (condensateurs) → onduleur (IGBT) → moteur.' },
  { q: 'Pourquoi le variateur garde-t-il U/f constant ?', r: ['Pour garder le flux et donc le couple', 'Pour réduire le bruit', 'Pour augmenter le glissement', 'Pour charger les condensateurs'], ok: 0, e: 'Flux ≈ U/f. Flux constant = couple disponible constant de 0 à 50 Hz.' },
  { q: 'Tension du bus continu sur un réseau 400 V ?', r: ['230 V', '400 V', '≈ 540 V', '1000 V'], ok: 2, e: '1,35 × 400 ≈ 540 V continu (jusqu\'à ≈ 565 V à vide).' },
  { q: 'Défaut « surtension bus » à l\'arrêt d\'un gros ventilateur. Que faire ?', r: ['Raccourcir la décélération', 'Allonger la décélération ou ajouter une résistance de freinage', 'Augmenter la fréquence', 'Inverser deux phases'], ok: 1, e: 'Le ventilateur renvoie son énergie cinétique : il faut ralentir plus doucement ou la dissiper dans une résistance.' },
  { q: 'Comment inverser le sens de rotation d\'un moteur sur variateur ?', r: ['Inverser L1 et L2', 'Donner l\'ordre marche arrière au variateur (ou inverser U et V)', 'Changer le couplage', 'Impossible'], ok: 1, e: 'On utilise l\'ordre de sens du variateur. Inverser L1/L2 en entrée ne change rien : le redresseur s\'en moque.' },
  { q: 'Après coupure du variateur, quand peut-on toucher les bornes ?', r: ['Immédiatement', 'Après 10 à 15 min et vérification < 50 V sur le bus', 'Après 10 s', 'Quand l\'afficheur s\'éteint'], ok: 1, e: 'Les condensateurs restent chargés : attendre puis mesurer.' },
  { q: 'Ventilateur à 80 % de sa vitesse : puissance absorbée ≈ ?', r: ['80 %', '64 %', '51 %', '20 %'], ok: 2, e: 'P ∝ n³ : 0,8³ = 0,51. C\'est la grande économie des variateurs.' },
  { q: 'Moteur à 15 Hz, couple nominal, pendant des heures. Risque ?', r: ['Aucun', 'Échauffement : son ventilateur tourne trop lentement', 'Surtension bus', 'Survitesse'], ok: 1, e: 'Le ventilateur est sur l\'arbre : à basse vitesse il refroidit mal. Prévoir une ventilation forcée.' }
];
