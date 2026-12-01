/**
 * Catalogue des matières du programme théorique CPL(A).
 *
 * Sources : recueils de QCM du dossier `server/data/questions-txt/`.
 * Chaque fichier correspond à une matière ; chaque section `#  ...` du
 * fichier correspond à un chapitre (`Topic`).
 *
 * Les valeurs `questionCount` / `durationMinutes` servent de valeurs par
 * défaut pour une épreuve mono-matière. Elles sont modifiables en base
 * (et surchargées épreuve par épreuve dans `ExamPaperSubject`).
 */

export interface SubjectSeed {
  /** Code officiel de la matière */
  code: string;
  name: string;
  /** Fichier source dans server/data/questions-txt/ */
  file: string;
  /** Nombre de questions pour une épreuve mono-matière */
  questionCount: number;
  /** Durée allouée (minutes) */
  durationMinutes: number;
  /** Seuil de réussite en % (norme CPL : 75) */
  passThreshold: number;
  displayOrder: number;
  /** Couleur d'accent pour l'interface (facultatif) */
  description: string;
}

export const SUBJECTS: SubjectSeed[] = [
  {
    code: "DRA",
    name: "Droit aérien et réglementation",
    file: "DRA PCCA.txt",
    questionCount: 24,
    durationMinutes: 45,
    passThreshold: 75,
    displayOrder: 1,
    description: "OACI, conventions, licences, règles de l'air, ATS, AIS, aérodromes, SAR, sûreté.",
  },
  {
    code: "CGA",
    name: "Connaissances générales de l'aéronef",
    file: "CGA.txt",
    questionCount: 24,
    durationMinutes: 50,
    passThreshold: 75,
    displayOrder: 2,
    description: "Structure, systèmes, hydraulique, conditionnement d'air, carburant, électricité, moteurs.",
  },
  {
    code: "PSV",
    name: "Performances, masse et centrage, préparation du vol",
    file: "PSV     PERFO   MMZ.txt",
    questionCount: 30,
    durationMinutes: 75,
    passThreshold: 75,
    displayOrder: 3,
    description: "Masse et centrage, performances décollage/montée/atterrissage, plan de vol et carburant.",
  },
  {
    code: "NAV",
    name: "Navigation générale",
    file: "NAV.txt",
    questionCount: 20,
    durationMinutes: 45,
    passThreshold: 75,
    displayOrder: 4,
    description: "Terre et unités, compas magnétique, cartes et projections, navigation à l'estime.",
  },
  {
    code: "MTO",
    name: "Météorologie",
    file: "MTO.txt",
    questionCount: 30,
    durationMinutes: 60,
    passThreshold: 75,
    displayOrder: 5,
    description: "Atmosphère, vent, nuages, phénomènes dangereux, fronts, messages METAR/TAF/SIGMET.",
  },
  {
    code: "OPS",
    name: "Procédures opérationnelles",
    file: "OPS.txt",
    questionCount: 24,
    durationMinutes: 50,
    passThreshold: 75,
    displayOrder: 6,
    description: "Exploitation technique, JAR-OPS, ETOPS et navigation océanique, procédures spéciales.",
  },
  {
    code: "PVA",
    name: "Principes du vol — avion",
    file: "PVA.txt",
    questionCount: 30,
    durationMinutes: 60,
    passThreshold: 75,
    displayOrder: 7,
    description: "Aérodynamique, décrochage et vrille, mécanique du vol, stabilité, commandes, compressibilité.",
  },
  {
    code: "IDB",
    name: "Instruments de bord et systèmes",
    file: "IDB.txt",
    questionCount: 24,
    durationMinutes: 50,
    passThreshold: 75,
    displayOrder: 8,
    description: "Anémobarométrie, gyroscopes, INS/FMS, pilote automatique, alarmes, instruments moteur.",
  },
  {
    code: "RDO",
    name: "Radionavigation",
    file: "RDO.txt",
    questionCount: 20,
    durationMinutes: 40,
    passThreshold: 75,
    displayOrder: 9,
    description: "Ondes et antennes, VDF, NDB/ADF, VOR, DME, ILS, radar, RNAV, GNSS.",
  },
  {
    code: "FA",
    name: "Facteurs humains / performance humaine",
    file: "FA.txt",
    questionCount: 12,
    durationMinutes: 25,
    passThreshold: 75,
    displayOrder: 10,
    description: "Physiologie, organes des sens et illusions, psychologie cognitive, stress et fatigue, équipage.",
  },
];
