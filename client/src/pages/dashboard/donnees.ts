/**
 * Données de démonstration du tableau de bord.
 *
 * ⚠️ À TERME, TOUT CECI DISPARAÎT : chaque bloc sera branché sur l'API.
 * Les écarts assumés sont marqués « DEMO ».
 *
 * Ce qui est réel aujourd'hui :
 *   · le prénom de l'utilisateur connecté ;
 *   · les matières (code, nom, nombre de questions) viennent de /api/papers.
 *
 * Ce qui est inventé : la progression par matière, les épreuves planifiées,
 * l'objectif de la semaine, les statistiques de révision. La base ne stocke
 * pas encore ces informations.
 */

/** Une matière telle qu'affichée en dossier. */
export interface Matiere {
  code: string;
  /** Libellé court sous le nom, ex. « Navigation ». */
  label: string;
  /** Nom complet, affiché sur la façade du dossier. */
  nom: string;
  /** Nombre de fiches / questions. */
  fiches: number;
  statut: "Solide" | "En cours" | "À revoir";
  /** DEMO — prochaine échéance planifiée. */
  echeance: string;
}

/** DEMO — état déclaré « solide / en cours / à revoir ». */
export const STATUTS = ["Toutes", "En cours", "À revoir", "Solides"] as const;
export type Filtre = (typeof STATUTS)[number];

/** DEMO — progression globale, en %. */
export const PREPARATION = 65;
export const PREPARATION_DELTA = 6;

/** DEMO — révision de la semaine. */
export const REVISION_SEMAINE = "3 h 40";
export const REVISION_DELTA = 2;

/** DEMO — moyenne sur 20 et objectif. */
export const MOYENNE = 14.3;
export const OBJECTIF = 15;

/** DEMO — date du dernier passage. */
export const DERNIERE_SESSION = "12 oct. 2026";

/** DEMO — prochaine épreuve planifiée. */
export const PROCHAINE = {
  code: "NAV",
  intitule: "épreuve blanche",
  quand: "Aujourd'hui, 14:00",
  questions: 20,
  minutes: 40,
  dans: "2 h 15",
} as const;

/** DEMO — objectif de la semaine. */
export const OBJECTIFS = [
  "Terminer l'épreuve blanche NAV",
  "Réviser 2 chapitres de MTO",
  "Relire les fiches Facteur humain",
];
export const OBJECTIFS_FAITS = 1;

/**
 * DEMO — métadonnées d'affichage par code de matière.
 * Sert à enrichir ce que renvoie /api/papers (qui ne donne que code + nom).
 */
export const DETAILS: Record<
  string,
  { label: string; statut: Matiere["statut"]; echeance: string }
> = {
  NAV: { label: "Navigation", statut: "Solide", echeance: "Aujourd'hui · 14:00" },
  IDB: { label: "Instruments de bord", statut: "En cours", echeance: "Demain · 09:30" },
  FHF: { label: "Facteur humain", statut: "Solide", echeance: "Jeu. 16 · 10:00" },
  RDO: { label: "Radionavigation", statut: "À revoir", echeance: "Ven. 17 · 14:00" },
  OPS: { label: "Opérations aériennes", statut: "En cours", echeance: "Sam. 18 · 08:00" },
  PSV: { label: "Masse, performances & planification", statut: "En cours", echeance: "Lun. 20 · 15:30" },
  DRA: { label: "Droit aérien & procédures", statut: "À revoir", echeance: "Mar. 21 · 11:00" },
  COM: { label: "Communications", statut: "Solide", echeance: "Mer. 22 · 09:00" },
  PVA: { label: "Procédures de vol", statut: "En cours", echeance: "Mer. 22 · 16:00" },
  CGA: { label: "Connaissances générales des aéronefs", statut: "À revoir", echeance: "Jeu. 23 · 10:30" },
  MTO: { label: "Météorologie", statut: "En cours", echeance: "Ven. 24 · 13:30" },
};
