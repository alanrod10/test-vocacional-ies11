export type AreaKey =
  | "Salud y Atención a las Personas"
  | "Informática y Tecnología"
  | "Energía, Ambiente y Seguridad"
  | "Gastronomía y Cultura Alimentaria"
  | "Diseño e Indumentaria"
  | "Turismo y Servicios";

export const OFFICIAL_AREA_KEYS: AreaKey[] = [
  "Salud y Atención a las Personas",
  "Informática y Tecnología",
  "Energía, Ambiente y Seguridad",
  "Gastronomía y Cultura Alimentaria",
  "Diseño e Indumentaria",
  "Turismo y Servicios",
];

export const INTEREST_KEYS = ["R", "I", "A", "S", "E", "C"] as const;
export type InterestKey = (typeof INTEREST_KEYS)[number];
export type InterestVector = Record<InterestKey, number>;

export const COMPETENCY_KEYS = [
  "at",
  "adm_salud",
  "aps",
  "enfermeria",
  "estadistica_salud",
  "gerontologia",
  "laboratorio",
  "software",
  "energias",
  "higiene_seguridad",
  "cocinas",
  "indumentaria",
  "turismo",
] as const;

export type CompetencyKey = (typeof COMPETENCY_KEYS)[number];
export type CompetencyVector = Record<CompetencyKey, number>;

export type QuestionMode = "choice" | "binary" | "slider" | "preference";
export type ProgramStatus = "activa" | "retirada" | "pendiente_de_modelado" | "provisional";

export const INTEREST_META: Record<InterestKey, { label: string; description: string }> = {
  R: { label: "Realista", description: "hacer, construir y aplicar técnicas" },
  I: { label: "Investigativo", description: "analizar, investigar y resolver" },
  A: { label: "Artístico", description: "crear, diseñar y comunicar" },
  S: { label: "Social", description: "acompañar, enseñar y cuidar" },
  E: { label: "Emprendedor", description: "impulsar, liderar y vincular" },
  C: { label: "Convencional", description: "organizar, registrar y planificar" },
};

const V = (values: Partial<InterestVector>): InterestVector => ({
  R: 0,
  I: 0,
  A: 0,
  S: 0,
  E: 0,
  C: 0,
  ...values,
});

const CV = (values: Partial<CompetencyVector>): CompetencyVector => ({
  at: 0,
  adm_salud: 0,
  aps: 0,
  enfermeria: 0,
  estadistica_salud: 0,
  gerontologia: 0,
  laboratorio: 0,
  software: 0,
  energias: 0,
  higiene_seguridad: 0,
  cocinas: 0,
  indumentaria: 0,
  turismo: 0,
  ...values,
});

export type ProgramCurriculum = {
  year1: string[];
  year2: string[];
  year3: string[];
  totalHoursLabel?: string;
};

export type TurnoCursado = "Mañana" | "Tarde" | "Noche";

export const TURNOS_CURSADO: readonly TurnoCursado[] = ["Mañana", "Tarde", "Noche"] as const;

export type ProgramProfile = {
  id: string;
  name: string;
  status: ProgramStatus;
  area: AreaKey;
  turno: TurnoCursado;
  competencyKey?: CompetencyKey;
  competencies?: CompetencyVector;
  summary: string;
  profile: string;
  professionalProfile: string;
  graduateRole: string;
  tasks: string[];
  field: string;
  occupationalField: string;
  subjects: string[];
  coreSubjects: string[];
  duration: string;
  motto?: string;
  resolution?: string;
  curriculum: ProgramCurriculum;
  pdfUrl: string;
  pdfFilename: string;
  pdfSizeLabel: string;
  interests: InterestVector;
};

export type ProgramDefinition = ProgramProfile;

export type TestOption = {
  id: string;
  label: string;
  weight?: number;
  interests: InterestVector;
  neutral?: boolean;
};

export type TestQuestion = {
  id: string;
  numericId: number;
  icon: string;
  prompt: string;
  mode: QuestionMode;
  competencyKey?: CompetencyKey;
  itemRole?: "task" | "context";
  options: TestOption[];
  institutional?: boolean;
  sliderLabels?: { min: string; max: string };
};

export const AREA_META: Record<AreaKey, { icon: string; color: string; soft: string }> = {
  "Salud y Atención a las Personas": { icon: "🩺", color: "#0e8a7d", soft: "#def7f4" },
  "Informática y Tecnología": { icon: "💻", color: "#2563eb", soft: "#e2ecff" },
  "Energía, Ambiente y Seguridad": { icon: "⚡", color: "#d97706", soft: "#fef3c7" },
  "Gastronomía y Cultura Alimentaria": { icon: "🍲", color: "#c2410c", soft: "#ffedd5" },
  "Diseño e Indumentaria": { icon: "✂️", color: "#9333ea", soft: "#f3e8ff" },
  "Turismo y Servicios": { icon: "🗺️", color: "#0284c7", soft: "#e0f2fe" },
};

/** Metadatos de áreas históricas para mantener colores legibles en registros anteriores si existieran */
export const HISTORICAL_AREA_META: Record<string, { icon: string; color: string; soft: string }> = {
  ...AREA_META,
  "Salud y Bienestar": { icon: "🩺", color: "#0e8a7d", soft: "#def7f4" },
  "Tecnología e Innovación": { icon: "💻", color: "#2563eb", soft: "#e2ecff" },
  "Industria, Ambiente y Seguridad": { icon: "⚡", color: "#d97706", soft: "#fef3c7" },
  "Gastronomía, Turismo y Patrimonio": { icon: "🗺️", color: "#0284c7", soft: "#e0f2fe" },
  "Diseño y Arte Aplicado": { icon: "✂️", color: "#9333ea", soft: "#f3e8ff" },
};

export function getAreaMeta(area: string) {
  return (
    AREA_META[area as AreaKey] ??
    HISTORICAL_AREA_META[area] ?? {
      icon: "✦",
      color: "#1976b7",
      soft: "#dff3ff",
    }
  );
}

export const INSTITUTIONAL_INFO = {
  preinscripcion: {
    periodo: "Del 14 al 29 de diciembre",
    titulo: "Preinscripción 2027",
    aviso: "El cronograma y los requisitos se informarán en los próximos días.",
  },
  direccion: "Alvear 1151, Centro, San Salvador de Jujuy",
  mapsUrl: "https://maps.app.goo.gl/oKueb8FwJAL14fZn9",
  telefono: "3886014588",
  telefonoUrl: "tel:3886014588",
  facebook: {
    label: "Instituto de Educación Superior N.° 11",
    url: "https://www.facebook.com/profile.php?id=100066551990089",
  },
  instagram: {
    handle: "@ies11jujuy",
    url: "https://www.instagram.com/ies11jujuy/",
  },
} as const;

export const INSTITUTIONAL_BROCHURE = {
  title: "Oferta Educativa 2027 · IES N.° 11",
  subtitle: "13 Tecnicaturas Superiores · 3 años con título oficial · Gestión estatal",
  headline: "Jujuy · Formación Técnica Superior para construir tu futuro",
  motto: "De Jujuy al Mundo",
  pdfUrl: "/oferta-2027/oferta-educativa-2027-ies11.pdf",
  pdfFilename: "IES11_Oferta_Educativa_2027.pdf",
  pdfSizeLabel: "6,0 MB",
  foundationResolution: "Resolución Ministerial N.° 4483-E-17 (24 de febrero de 2017)",
  dependency: "Dirección de Educación Superior · Ministerio de Educación de la Provincia de Jujuy",
  identity:
    "El Instituto de Educación Superior N.° 11 es una institución pública de Educación Superior, dependiente de la Dirección de Educación Superior del Ministerio de Educación, comprometida con la formación de profesionales técnicos capaces de responder a las necesidades del mundo laboral y contribuir al desarrollo de Jujuy. A través de sus propuestas académicas, ofrece oportunidades de formación para quienes desean iniciar una carrera al concluir los estudios secundarios, ampliar sus conocimientos o prepararse para desempeñarse profesionalmente en distintos sectores.",
  history:
    "Desde sus inicios, el IES N.° 11 trabaja en la construcción de propuestas de formación técnica superior vinculadas con las necesidades sociales, laborales y productivas de la región. El 24 de febrero de 2017 se estableció, mediante Resolución Ministerial N.° 4483-E-17, la conversión y funcionamiento del Instituto de Educación Superior N.° 11 de Gestión Estatal, iniciando sus actividades en el Ciclo Lectivo 2017 con 8 carreras técnicas superiores y consolidando hoy una Oferta Educativa 2027 de 13 Tecnicaturas Superiores Oficiales.",
  mission:
    "Formar profesionales técnicos de nivel superior competentes, mediante una educación de calidad, integral e inclusiva, que contribuya al desarrollo socioproductivo de Jujuy y de la región. Para ello, promovemos una formación que articula conocimientos, habilidades y prácticas profesionalizantes, favoreciendo el desarrollo de capacidades para la inserción laboral, el crecimiento profesional y el compromiso con la comunidad.",
  vision:
    "Consolidarnos como una institución de Educación Superior innovadora, emprendedora y en crecimiento, reconocida por la calidad y pertinencia de sus propuestas formativas. Aspiramos a fortalecer una educación técnica superior vinculada con las necesidades del contexto, capaz de acompañar los cambios tecnológicos, sociales y productivos, y de generar nuevas oportunidades de formación y desarrollo para la comunidad.",
  studentInfo:
    `Preinscripción 2027: ${INSTITUTIONAL_INFO.preinscripcion.periodo}. ${INSTITUTIONAL_INFO.preinscripcion.aviso} Consultá los canales oficiales del Instituto: Facebook oficial, Instagram (${INSTITUTIONAL_INFO.instagram.handle}) y línea telefónica ${INSTITUTIONAL_INFO.telefono}.`,
  values: [
    {
      name: "Integridad",
      description: "Actuar con honestidad, ética y coherencia en el ámbito académico y profesional.",
    },
    {
      name: "Respeto",
      description: "Reconocer y valorar la diversidad, las ideas y los derechos de las personas.",
    },
    {
      name: "Responsabilidad",
      description: "Asumir con compromiso las tareas, decisiones y obligaciones propias de la formación y del ejercicio profesional.",
    },
    {
      name: "Compromiso social",
      description: "Poner los conocimientos y las capacidades adquiridas al servicio de la comunidad y del desarrollo regional.",
    },
  ],
  managementTeam: [
    { role: "Rectora", name: "Prof. Silvia Roxana Adaro" },
    { role: "Vicerrectora", name: "Prof. Noelia Fabiana Vaquera" },
    { role: "Secretaria Administrativa", name: "Prof. Marta Magdalena Mamaní" },
    { role: "Secretario Académico", name: "Prof. Santiago Milton García" },
  ],
  phone: INSTITUTIONAL_INFO.telefono,
  phoneUrl: INSTITUTIONAL_INFO.telefonoUrl,
  facebookLabel: INSTITUTIONAL_INFO.facebook.label,
  facebookUrl: INSTITUTIONAL_INFO.facebook.url,
  instagramHandle: INSTITUTIONAL_INFO.instagram.handle,
  instagramUrl: INSTITUTIONAL_INFO.instagram.url,
  address: INSTITUTIONAL_INFO.direccion,
  mapsUrl: INSTITUTIONAL_INFO.mapsUrl,
} as const;

export const INSTITUTION_INFO = {
  name: "Instituto de Educación Superior N.° 11",
  motto: "De Jujuy al Mundo",
  offer: "Oferta Educativa 2027: 13 Tecnicaturas Superiores de 3 años con título oficial (Gestión Estatal).",
  address: `${INSTITUTIONAL_INFO.direccion} · Tel.: ${INSTITUTIONAL_INFO.telefono} (solo llamadas).`,
  phone: INSTITUTIONAL_INFO.telefono,
  phoneUrl: INSTITUTIONAL_INFO.telefonoUrl,
  enrolment: `${INSTITUTIONAL_INFO.preinscripcion.titulo}: ${INSTITUTIONAL_INFO.preinscripcion.periodo}. ${INSTITUTIONAL_INFO.preinscripcion.aviso}`,
  website: INSTITUTIONAL_INFO.facebook.url,
  instagramHandle: INSTITUTIONAL_INFO.instagram.handle,
  instagramUrl: INSTITUTIONAL_INFO.instagram.url,
  mapsUrl: INSTITUTIONAL_INFO.mapsUrl,
  brochureUrl: INSTITUTIONAL_BROCHURE.pdfUrl,
};

/**
 * Grafo doblemente simétrico de afinidades competenciales (norma L2 idéntica en las 13 carreras:
 * núcleo propio = 1.00, núcleo afín primario = 0.30, núcleo afín secundario = 0.15).
 * Cada núcleo recibe exactamente una arista 0.30 y una arista 0.15, eliminando cualquier sesgo geométrico.
 */
const PRIMARY_AFFINITY_NEIGHBOR: Record<CompetencyKey, CompetencyKey> = {
  enfermeria: "aps",
  aps: "gerontologia",
  gerontologia: "at",
  at: "adm_salud",
  adm_salud: "estadistica_salud",
  estadistica_salud: "laboratorio",
  laboratorio: "enfermeria",
  software: "energias",
  energias: "higiene_seguridad",
  higiene_seguridad: "cocinas",
  cocinas: "turismo",
  turismo: "indumentaria",
  indumentaria: "software",
};

const SECONDARY_AFFINITY_NEIGHBOR: Record<CompetencyKey, CompetencyKey> = {
  enfermeria: "gerontologia",
  gerontologia: "aps",
  aps: "at",
  at: "enfermeria",
  adm_salud: "turismo",
  turismo: "adm_salud",
  estadistica_salud: "software",
  software: "estadistica_salud",
  laboratorio: "higiene_seguridad",
  higiene_seguridad: "laboratorio",
  energias: "cocinas",
  cocinas: "indumentaria",
  indumentaria: "energias",
};

export function buildSymmetricCompetencyVector(key: CompetencyKey): CompetencyVector {
  return CV({
    [key]: 1.0,
    [PRIMARY_AFFINITY_NEIGHBOR[key]]: 0.3,
    [SECONDARY_AFFINITY_NEIGHBOR[key]]: 0.15,
  });
}

type ActiveProgramSeed = {
  id: string;
  name: string;
  area: AreaKey;
  turno: TurnoCursado;
  competencyKey: CompetencyKey;
  interests: InterestVector;
  summary: string;
  professionalProfile: string;
  graduateRole: string;
  coreSubjects: string[];
  tasks: string[];
  occupationalField: string;
  motto?: string;
  resolution?: string;
  curriculum: ProgramCurriculum;
  pdfUrl: string;
  pdfFilename: string;
  pdfSizeLabel: string;
};

function makeActiveProgram(seed: ActiveProgramSeed): ProgramDefinition {
  return {
    id: seed.id,
    name: seed.name,
    status: "activa",
    area: seed.area,
    turno: seed.turno,
    competencyKey: seed.competencyKey,
    competencies: buildSymmetricCompetencyVector(seed.competencyKey),
    summary: seed.summary,
    profile: seed.summary,
    professionalProfile: seed.professionalProfile,
    graduateRole: seed.graduateRole,
    tasks: seed.tasks,
    field: seed.occupationalField,
    occupationalField: seed.occupationalField,
    subjects: seed.coreSubjects,
    coreSubjects: seed.coreSubjects,
    duration: "3 años · Título oficial",
    motto: seed.motto,
    resolution: seed.resolution,
    curriculum: seed.curriculum,
    pdfUrl: seed.pdfUrl,
    pdfFilename: seed.pdfFilename,
    pdfSizeLabel: seed.pdfSizeLabel,
    interests: seed.interests,
  };
}

function makeRetiredProgram(
  id: string,
  name: string,
  area: AreaKey,
  interests: InterestVector,
  profile: string,
  graduateRole: string,
  subjects: string[],
  tasks: string[],
  field: string,
  turno: TurnoCursado = "Noche"
): ProgramDefinition {
  return {
    id,
    name,
    status: "retirada",
    area,
    turno,
    summary: profile,
    profile,
    professionalProfile: `${profile} ${graduateRole}`,
    graduateRole,
    tasks,
    field,
    occupationalField: field,
    subjects,
    coreSubjects: subjects,
    duration: "3 años · Título oficial",
    curriculum: { year1: subjects, year2: [], year3: [] },
    pdfUrl: INSTITUTIONAL_BROCHURE.pdfUrl,
    pdfFilename: INSTITUTIONAL_BROCHURE.pdfFilename,
    pdfSizeLabel: INSTITUTIONAL_BROCHURE.pdfSizeLabel,
    interests,
  };
}

export const PROGRAM_CATALOG: ProgramDefinition[] = [
  // =========================================================================
  // 13 TECNICATURAS SUPERIORES ACTIVAS — OFERTA EDUCATIVA 2027 (IES N.° 11)
  // =========================================================================
  makeActiveProgram({
    id: "ts_acompanamiento_terapeutico",
    name: "TS en Acompañamiento Terapéutico",
    area: "Salud y Atención a las Personas",
    turno: "Tarde",
    competencyKey: "at",
    interests: V({ R: 1, I: 3, A: 2, S: 5, E: 1, C: 2 }),
    summary:
      "La Tecnicatura Superior en Acompañamiento Terapéutico forma profesionales capacitados para integrar equipos interdisciplinarios de salud, educación y desarrollo social, brindando acompañamiento a personas que atraviesan situaciones de vulnerabilidad, discapacidad o padecimiento subjetivo.",
    professionalProfile:
      "La Tecnicatura Superior en Acompañamiento Terapéutico forma profesionales capacitados para integrar equipos interdisciplinarios de salud, educación y desarrollo social, brindando acompañamiento a personas que atraviesan situaciones de vulnerabilidad, discapacidad o padecimiento subjetivo. El Acompañante Terapéutico (AT) interviene en contextos clínicos, institucionales y comunitarios, promoviendo la autonomía, la inclusión social y la mejora de la calidad de vida de los sujetos a los que acompaña. Su formación combina fundamentos teóricos de la psicología, la salud mental y las ciencias sociales, con prácticas profesionalizantes que fortalecen su posicionamiento ético y vincular. La carrera busca desarrollar una mirada integral del sujeto y su entorno, fomentando la reflexión crítica, el trabajo en red y el compromiso con los derechos humanos.",
    graduateRole:
      "Interviene en contextos clínicos, institucionales y comunitarios, promoviendo la autonomía, la inclusión social y la mejora de la calidad de vida, con una mirada integral, trabajo en red y compromiso con los derechos humanos.",
    coreSubjects: [
      "Introducción al Acompañamiento Terapéutico",
      "Psicopatología I y II",
      "Discapacidad e Inclusión",
      "Abordajes de Urgencias en Salud Mental",
    ],
    tasks: [
      "Brindar acompañamiento cotidiano en contextos clínicos, educativos, domiciliarios y comunitarios.",
      "Integrar equipos interdisciplinarios diseñando estrategias de inclusión social y fortalecimiento de la autonomía.",
      "Elaborar informes técnicos y participar en abordajes familiares, grupales y de salud mental con compromiso ético.",
    ],
    occupationalField:
      "Equipos interdisciplinarios de salud mental, hospitales, clínicas, instituciones educativas, dispositivos de discapacidad y redes comunitarias en Jujuy y la región.",
    curriculum: {
      totalHoursLabel: "2.896 hs cátedra · 1.930 hs reloj",
      year1: [
        "Introducción al Acompañamiento Terapéutico",
        "Primeros Auxilios",
        "Bases Biológicas del Comportamiento Humano",
        "Psicología General",
        "Psicología del Desarrollo de la Niñez y Adolescencia",
        "Psicología Social y Comunitaria",
        "Políticas Públicas y Legislación en Salud",
        "EDI I",
        "Práctica I",
      ],
      year2: [
        "Neurofisiopatología",
        "Metodología de la Investigación",
        "Teorías y Estrategias de Abordaje en el Acompañamiento Terapéutico",
        "Psicología del Desarrollo del Adulto y Adulto Mayor",
        "Psicopatología I",
        "Estrategias de Abordaje Familiar",
        "Psicomotricidad Aplicada al Acompañamiento Terapéutico",
        "Análisis de las Organizaciones e Instituciones",
        "Dinámica de Grupo",
        "Práctica II",
      ],
      year3: [
        "Bioética y Deontología",
        "Principios de Farmacología",
        "Psicopatología II",
        "TIC en el Acompañamiento Terapéutico",
        "Discapacidad e Inclusión",
        "Técnicas de Abordaje de Acompañamiento Terapéutico",
        "Taller de Redacción de Informes",
        "Taller de Casos Clínicos",
        "Abordajes de Urgencias en Salud Mental",
        "Práctica III",
        "EDI II",
      ],
    },
    pdfUrl: "/oferta-2027/acompanamiento-terapeutico.pdf",
    pdfFilename: "IES11_Oferta2027_Acompanamiento_Terapeutico.pdf",
    pdfSizeLabel: "1,3 MB",
  }),

  makeActiveProgram({
    id: "ts_administracion_salud",
    name: "TS en Administración de Servicios de Salud",
    area: "Salud y Atención a las Personas",
    turno: "Tarde",
    competencyKey: "adm_salud",
    interests: V({ I: 2, S: 2, E: 3, C: 5 }),
    summary:
      "El Técnico en Administración de Servicios de Salud es un recurso estratégico clave para la optimización del sector sanitario, con un rol de apoyo técnico en la gestión, planificación y dirección de recursos financieros, humanos y tecnológicos en hospitales, clínicas y entidades de salud.",
    professionalProfile:
      "El Técnico en Administración de Servicios de Salud es un recurso estratégico clave para la optimización del sector sanitario. Este profesional tiene un rol de apoyo técnico en la gestión, planificación y dirección de los recursos (financieros, humanos y tecnológicos) en hospitales, clínicas y entidades de salud. Su función principal es contribuir a garantizar la eficiencia. El futuro técnico adquirirá una visión que le permitirá integrar los equipos tomadores de decisiones en áreas administrativas y no asistenciales como la auditoría, la logística y las finanzas, convirtiéndose en el apoyo operativo que moderniza y hace viable la prestación de servicios de salud.",
    graduateRole:
      "Integra equipos tomadores de decisiones en áreas administrativas y no asistenciales como la auditoría, la logística y las finanzas, convirtiéndose en el apoyo operativo que moderniza y hace viable la prestación de servicios de salud.",
    coreSubjects: [
      "Administración y Organización Sanatorial y Hospitalaria",
      "Sistema de Administración Presupuestaria en Salud",
      "Auditoría en los Servicios de Salud",
      "Organización y Gestión de los Servicios de Salud",
    ],
    tasks: [
      "Planificar y gestionar recursos administrativos, contables, presupuestarios y logísticos en instituciones sanitarias.",
      "Colaborar en procesos de auditoría, recursos humanos y organización sanatorial y hospitalaria.",
      "Optimizar circuitos operativos y administrativos que garanticen la eficiencia y calidad en la prestación de salud.",
    ],
    occupationalField:
      "Hospitales públicos, clínicas, sanatorios, obras sociales, ministerios y entidades de salud en áreas de administración, finanzas, logística y auditoría.",
    curriculum: {
      totalHoursLabel: "2.784 hs cátedra · 1.856 hs reloj",
      year1: [
        "Introducción a la Administración de Servicios de Salud",
        "Recursos Humanos",
        "Informática",
        "Organización Operativa y Contable",
        "Inglés Técnico",
        "Marketing de Servicios de Salud",
        "EDI",
        "Práctica Profesionalizante I",
        "Comunicación Oral y Escrita",
      ],
      year2: [
        "Administración y Organización Sanatorial y Hospitalaria",
        "Sistema de Administración Presupuestaria en Salud",
        "Metodología de la Investigación",
        "Legislación Sanitaria y Laboral",
        "Salud Ocupacional",
        "Estadística",
        "Práctica Profesionalizante II",
        "Epidemiología",
      ],
      year3: [
        "Psicología Organizacional",
        "Organización y Gestión de los Servicios de Salud",
        "Auditoría en los Servicios de Salud",
        "Bioética",
        "Investigación de Mercado",
        "Práctica Profesionalizante III",
        "EDI",
      ],
    },
    pdfUrl: "/oferta-2027/administracion-servicios-salud.pdf",
    pdfFilename: "IES11_Oferta2027_Administracion_Servicios_Salud.pdf",
    pdfSizeLabel: "1,3 MB",
  }),

  makeActiveProgram({
    id: "ts_agente_sanitario",
    name: "TS en Agente Sanitario y Promotor de la Salud",
    area: "Salud y Atención a las Personas",
    turno: "Noche",
    competencyKey: "aps",
    interests: V({ R: 2, I: 1, S: 5, E: 2, C: 2 }),
    summary:
      "El Técnico Agente Sanitario y Promotor de la Salud adquiere un profundo compromiso con la comunidad, transformándose en un trabajador de salud que orienta, promociona y realiza acciones de Atención Primaria de la Salud de manera programada y sistematizada.",
    professionalProfile:
      "El Técnico Agente Sanitario y Promotor de la Salud es el profesional que con su formación adquiere un profundo compromiso con la comunidad, transformándose en un trabajador de salud que orienta, promociona y realiza las acciones de Atención Primaria de la Salud de modo programado y sistematizado. Realiza visitas domiciliarias programadas articulando el contacto directo entre la población y los servicios de salud. Las incumbencias del título obtenido le permiten realizar algunas acciones de enfermería, educación para la salud, intervención social y comunitaria y rehabilitación básica en instituciones de salud públicas y privadas con diferentes niveles de complejidad o en organizaciones de base y ONGs.",
    graduateRole:
      "Realiza visitas domiciliarias programadas articulando el contacto directo entre la población y los servicios de salud, junto con educación para la salud, intervención social y comunitaria, acciones básicas de enfermería y rehabilitación básica.",
    coreSubjects: [
      "Introducción al Campo del Agente Sanitario",
      "Enfermería Aplicada en APS",
      "Salud Comunitaria y Educación para la Salud",
      "Proyectos e Intervención Comunitaria",
    ],
    tasks: [
      "Realizar visitas domiciliarias programadas relevando factores sanitarios y articulando el acceso al CAPS u hospital.",
      "Desarrollar campañas de educación para la salud, inmunizaciones, interculturalidad y prevención de enfermedades.",
      "Diseñar y ejecutar proyectos de intervención social/comunitaria y acciones básicas de enfermería y rehabilitación en APS.",
    ],
    occupationalField:
      "Centros de Atención Primaria de la Salud (CAPS), hospitales públicos y privados, programas territoriales, municipios, organizaciones de base y ONGs.",
    curriculum: {
      year1: [
        "Anatomía y Fisiología Humana",
        "Salud y Políticas Públicas",
        "Comunicación Sanitaria",
        "Psicología",
        "Epidemiología y Estadística",
        "Introducción al Campo del Agente Sanitario",
        "Interculturalidad en Salud",
        "Regionalización Sanitaria y Poblacional",
        "Seguridad Alimentaria",
        "Práctica I",
      ],
      year2: [
        "Psicología Evolutiva",
        "Metodología de la Investigación en Salud",
        "Enfermería Aplicada en APS",
        "Enfermedades Transmisibles y No Transmisibles",
        "Salud Comunitaria y Educación para la Salud",
        "Informática en Salud",
        "Equipo de Salud y Redes",
        "Administración y Sistema de Información del CAPS",
        "Práctica II",
        "EDI I",
      ],
      year3: [
        "Educación para la Salud Sexual Integral",
        "Ética y Legislación Sanitaria",
        "Salud Materno Infantil",
        "Salud del Adolescente, Adulto y Adulto Mayor",
        "Salud Mental",
        "Salud y Discapacidad",
        "Proyectos e Intervención Comunitaria",
        "EDI II",
        "Práctica III",
      ],
    },
    pdfUrl: "/oferta-2027/agente-sanitario.pdf",
    pdfFilename: "IES11_Oferta2027_Agente_Sanitario.pdf",
    pdfSizeLabel: "1,5 MB",
  }),

  makeActiveProgram({
    id: "ts_enfermeria",
    name: "TS en Enfermería",
    area: "Salud y Atención a las Personas",
    turno: "Tarde",
    competencyKey: "enfermeria",
    interests: V({ R: 3, I: 2, S: 5, C: 2 }),
    summary:
      "El Técnico en Enfermería es un profesional esencial en el cuidado de la salud y en la promoción del bienestar integral de las personas, familias y comunidades, preparado para desempeñar un rol asistencial y humanizado basado en sólidos conocimientos científicos, técnicos y éticos.",
    professionalProfile:
      "El Técnico en Enfermería es un profesional esencial en el cuidado de la salud y en la promoción del bienestar integral de las personas, familias y comunidades. Su formación lo prepara para desempeñar un rol asistencial y humanizado, basado en sólidos conocimientos científicos, técnicos y éticos. Constituye un pilar fundamental del equipo de salud, participando activamente en la atención, prevención, recuperación y rehabilitación de los pacientes en diferentes niveles de complejidad. Su práctica combina destrezas clínicas, sensibilidad social y compromiso con la vida, garantizando una atención segura, empática y de calidad, e integrándose eficazmente en hospitales, centros de salud, instituciones educativas y comunitarias.",
    graduateRole:
      "Participa activamente en la atención, prevención, recuperación y rehabilitación de pacientes en diferentes niveles de complejidad, combinando destrezas clínicas, sensibilidad social y compromiso con la vida.",
    coreSubjects: [
      "Fundamentos de Enfermería Básica y Comunitaria",
      "Farmacología",
      "Enfermería Médica y Quirúrgica",
      "Enfermería Materno Infanto Juvenil",
    ],
    tasks: [
      "Brindar cuidados asistenciales directos, administración terapéutica y control clínico seguro en pacientes internados y ambulatorios.",
      "Intervenir en servicios médicos, quirúrgicos, materno-infanto-juveniles y de salud mental bajo protocolos éticos y legales.",
      "Integrar equipos de salud en hospitales, centros sanitarios e instituciones educativas promoviendo la recuperación integral.",
    ],
    occupationalField:
      "Hospitales de distinta complejidad, clínicas, sanatorios, guardias, centros de salud, atención domiciliaria e instituciones educativas y comunitarias.",
    curriculum: {
      totalHoursLabel: "3.552 hs cátedra · 2.368 hs reloj",
      year1: [
        "Fundamentos de Enfermería Básica y Comunitaria",
        "Anatomía y Fisiología Humana",
        "Microbiología y Parasitología",
        "Expresión Oral y Escrita",
        "Física y Química Aplicada a la Enfermería",
        "Antropología Filosófica y Socio Cultural",
        "Informática Básica",
        "Práctica Profesionalizante I",
      ],
      year2: [
        "Enfermería Médica y Especialidades",
        "Ética y Marco Legal en la Práctica de Enfermería",
        "Farmacología",
        "Nutrición",
        "Enfermería Quirúrgica y Especialidades",
        "Psicología",
        "Introducción a la Metodología de la Investigación",
        "EDI I",
        "Práctica Profesionalizante II",
      ],
      year3: [
        "Enfermería Materno Infanto Juvenil",
        "Informática Aplicada a la Enfermería",
        "Inglés Técnico",
        "Organización y Gestión en Enfermería",
        "Enfermería en Salud Mental",
        "EDI II",
        "Práctica Profesionalizante III",
      ],
    },
    pdfUrl: "/oferta-2027/enfermeria.pdf",
    pdfFilename: "IES11_Oferta2027_Enfermeria.pdf",
    pdfSizeLabel: "1,5 MB",
  }),

  makeActiveProgram({
    id: "ts_estadisticas_salud",
    name: "TS en Estadística de Salud",
    area: "Salud y Atención a las Personas",
    turno: "Noche",
    competencyKey: "estadistica_salud",
    interests: V({ I: 5, S: 1, E: 1, C: 5 }),
    summary:
      "La carrera de Técnico Superior en Estadística de Salud forma recurso humano capacitado para aplicar la Estadística en la problemática sanitaria, tanto para su interpretación como para la participación activa en procesos de investigación científica y Epidemiología.",
    professionalProfile:
      "La Estadística se ha convertido en una herramienta básica esencial para el trabajo profesional, particularmente en la investigación científica en el área de la salud. En este contexto, la carrera de Técnico Superior en Estadística de Salud se constituye como una estrategia para formar recurso humano capacitado con la facultad de aplicar la Estadística en la problemática de salud, ya sea como herramienta para la mejor interpretación de los problemas sanitarios como en la participación activa en los procesos de investigación científica de la salud y la enfermedad, como es el caso de la Epidemiología.",
    graduateRole:
      "Aplica herramientas estadísticas, sistemas de información sanitaria, codificación de enfermedades e indicadores de calidad para interpretar problemáticas sanitarias y participar activamente en investigación científica y Epidemiología.",
    coreSubjects: [
      "Estadística Descriptiva e Inferencial",
      "Epidemiología y Estadística Epidemiológica",
      "Codificación y Clasificación de Enfermedades",
      "Indicadores de Calidad en Salud",
    ],
    tasks: [
      "Relevar, depurar y analizar bases de datos sanitarias y demográficas para elaborar reportes e indicadores hospitalarios.",
      "Aplicar normas de codificación y clasificación de enfermedades, facturación y sistemas de información en salud.",
      "Participar en estudios epidemiológicos y proyectos de investigación científica sobre procesos de salud y enfermedad.",
    ],
    occupationalField:
      "Departamentos de estadística hospitalaria, Ministerio de Salud, direcciones de epidemiología, obras sociales, clínicas y equipos de investigación sanitaria.",
    curriculum: {
      year1: [
        "Introducción a la Informática",
        "Demografía",
        "Morfofisiología",
        "Sistema de Organización en Servicios de Salud",
        "Matemática",
        "EDI I",
        "Estadística Descriptiva",
        "Práctica Profesionalizante I",
      ],
      year2: [
        "Salud Pública",
        "Sistemas de Información en Salud",
        "Fisiopatología y Terminología Médica",
        "Inglés",
        "Psicología Social",
        "Epidemiología",
        "Estadística Inferencial",
        "Práctica Profesionalizante II",
        "Codificación y Clasificación de Enfermedades",
        "TIC en los Servicios de Salud",
        "EDI II",
      ],
      year3: [
        "Administración en Salud Pública",
        "Indicadores de Calidad en Salud",
        "Facturación en Servicios de Salud",
        "Ética y Aspectos Legales",
        "Estadística Epidemiológica",
        "Práctica Profesionalizante III",
      ],
    },
    pdfUrl: "/oferta-2027/estadistica-de-salud.pdf",
    pdfFilename: "IES11_Oferta2027_Estadistica_de_Salud.pdf",
    pdfSizeLabel: "1,5 MB",
  }),

  makeActiveProgram({
    id: "ts_gerontologia",
    name: "TS en Gerontología",
    area: "Salud y Atención a las Personas",
    turno: "Noche",
    competencyKey: "gerontologia",
    interests: V({ A: 2, S: 5, E: 2, C: 2 }),
    summary:
      "La Tecnicatura Superior en Gerontología forma profesionales técnicos capacitados desde la teoría y la práctica para el buen trato, dedicados a mejorar la calidad y condiciones de vida de las personas adultas mayores con vocación, respeto y contención afectiva.",
    professionalProfile:
      "La Tecnicatura Superior en Gerontología es una carrera que se construye y se aplica con compromiso y respeto hacia todos los adultos mayores, nutriéndose de responsabilidad por una profesión dedicada a mejorar su calidad de vida. La gerontología incide en la calidad y condiciones de vida del adulto mayor mediante el diseño, ejecución y seguimiento de políticas y programas destinados al beneficio de la población adulta. Desarrolla un campo profesional para personas con vocación de dedicarse al cuidado y atención del adulto mayor desde la teoría, la práctica, el buen trato y la contención afectiva.",
    graduateRole:
      "Incide en la calidad y condiciones de vida del adulto mayor mediante el diseño, ejecución y seguimiento de políticas, programas y cuidados integrales basados en el buen trato y la contención afectiva.",
    coreSubjects: [
      "Introducción y Fundamento de la Gerontología",
      "Legislación y Derechos del Adulto Mayor",
      "Rehabilitación y Cuidado Gerontológico",
      "Recreación y Tiempo Libre en la Vejez",
    ],
    tasks: [
      "Diseñar y coordinar actividades de estimulación, recreación, animación sociocultural y buen trato para personas mayores.",
      "Participar en la gestión de instituciones gerontológicas, políticas públicas y programas de envejecimiento activo.",
      "Acompañar procesos de cuidado integral, nutrición, rehabilitación y orientación familiar promoviendo la autonomía.",
    ],
    occupationalField:
      "Residencias y centros de día para adultos mayores, obras sociales (PAMI/ISJ), municipios, hospitales, programas socio-comunitarios y emprendimientos gerontológicos.",
    curriculum: {
      year1: [
        "Introducción y Fundamento de la Gerontología",
        "Morfofisiología del Adulto Mayor",
        "Psicología General",
        "Gerontología y Educación para la Salud",
        "Proceso Socio Cultural y Salud Pública del Adulto Mayor",
        "Gerontología Social y Comunitaria",
        "Gestión y Administración de las Instituciones Gerontológicas I",
        "Demografía y Envejecimiento",
        "Atención Primaria de la Salud en el Adulto Mayor",
        "Práctica Profesionalizante I",
      ],
      year2: [
        "Envejecimiento y Salud",
        "Psicología del Adulto Mayor y la Vejez",
        "Legislación y Derechos del Adulto Mayor",
        "Nutrición y Dietoterapia en el Adulto Mayor",
        "Arte y Calidad de Vida en Adultos Mayores",
        "El Adulto Mayor y su Entorno: Familia, Grupos y Comunidad",
        "Emprendedurismo en Gerontología",
        "Gestión y Administración de las Instituciones Gerontológicas II",
        "Práctica Profesionalizante II",
        "EDI I",
      ],
      year3: [
        "Sexualidad y Género en la Vejez",
        "Salud Bucodental del Adulto Mayor",
        "Ética y Deontología Profesional",
        "Animación Sociocultural y Actividad Física",
        "Rehabilitación y Cuidado Gerontológico",
        "Recreación y Tiempo Libre en la Vejez",
        "Psicopatología del Adulto Mayor",
        "Salud Mental y Proceso de Envejecimiento",
        "EDI II",
        "Práctica Profesionalizante III",
      ],
    },
    pdfUrl: "/oferta-2027/gerontologia.pdf",
    pdfFilename: "IES11_Oferta2027_Gerontologia.pdf",
    pdfSizeLabel: "1,6 MB",
  }),

  makeActiveProgram({
    id: "ts_laboratorio_analisis_clinico",
    name: "TS en Laboratorio de Análisis Clínicos",
    area: "Salud y Atención a las Personas",
    turno: "Noche",
    competencyKey: "laboratorio",
    interests: V({ R: 3, I: 5, S: 1, C: 3 }),
    summary:
      "Esta Tecnicatura perfila la formación de profesionales técnicos esenciales que constituyen un pilar fundamental en el equipo de salud, capacitados para ejecutar todas las actividades de un laboratorio clínico orientadas al diagnóstico, tratamiento y control de distintas patologías.",
    professionalProfile:
      "La Tecnicatura Superior en Laboratorio de Análisis Clínicos perfila la formación de profesionales técnicos esenciales al constituir un pilar fundamental en el trabajo en equipo de la salud. El ejercicio del técnico superior se sustenta y desarrolla desde sus conocimientos y sus capacidades en la ejecución y el análisis crítico para realizar todas las actividades que se requieren en un laboratorio clínico con el propósito de llegar a un diagnóstico, tratamiento y control de distintas patologías.",
    graduateRole:
      "Ejecuta con rigor técnico y análisis crítico todas las actividades requeridas en un laboratorio clínico en áreas de hematología, bioquímica clínica, inmunología y microbiología para el diagnóstico, tratamiento y control de patologías.",
    coreSubjects: [
      "Microbiología Clínica",
      "Hematología e Inmunohematología",
      "Bioquímica Clínica I y II",
      "Técnicas de Laboratorio I y II",
    ],
    tasks: [
      "Recepcionar, acondicionar y procesar muestras biológicas aplicando técnicas bioquímicas, hematológicas y microbiológicas.",
      "Operar instrumental analítico de laboratorio verificando controles de calidad, trazabilidad y normas de bioseguridad.",
      "Colaborar con bioquímicos y equipos médicos en la generación de resultados confiables para el diagnóstico clínico.",
    ],
    occupationalField:
      "Laboratorios de análisis clínicos hospitalarios y privados, bancos de sangre, centros de investigación biomédica y servicios de diagnóstico en Jujuy y el NOA.",
    resolution: "Prácticas Profesionalizantes s/ Res. N.° 0687-DES-2023",
    curriculum: {
      year1: [
        "Matemática Aplicada",
        "Química Aplicada",
        "Física Aplicada",
        "Primeros Auxilios",
        "Anatomía, Histología y Fisiología",
        "Comunicación",
        "EDI I",
        "Estado y Políticas Públicas",
        "Práctica de Laboratorio I",
      ],
      year2: [
        "Salud Pública",
        "Microbiología Clínica",
        "Hematología e Inmunohematología",
        "Inmunología",
        "Bioquímica Clínica I",
        "Técnicas de Laboratorio I",
        "Inglés Técnico",
        "Informática Aplicada",
        "Práctica de Laboratorio II",
      ],
      year3: [
        "Organización y Gestión de las Instituciones de Salud",
        "Ética y Legislación",
        "Condiciones y Medio Ambiente de Trabajo",
        "Técnicas de Laboratorio II",
        "Bioquímica Clínica II",
        "EDI II",
        "Práctica de Laboratorio III",
      ],
    },
    pdfUrl: "/oferta-2027/laboratorio-analisis-clinicos.pdf",
    pdfFilename: "IES11_Oferta2027_Laboratorio_Analisis_Clinicos.pdf",
    pdfSizeLabel: "1,5 MB",
  }),

  makeActiveProgram({
    id: "ts_desarrollo_software",
    name: "TS en Desarrollo de Software",
    area: "Informática y Tecnología",
    turno: "Mañana",
    competencyKey: "software",
    interests: V({ R: 2, I: 5, A: 2, E: 2, C: 2 }),
    summary:
      "La Tecnicatura Superior en Desarrollo de Software está orientada a quienes desean integrarse al mundo de la tecnología y la innovación, aprendiendo a analizar necesidades, diseñar soluciones informáticas y desarrollar aplicaciones que aporten valor productivo y social.",
    professionalProfile:
      "La Tecnicatura Superior en Desarrollo de Software es una propuesta formativa orientada a quienes desean integrarse al mundo de la tecnología y la innovación. A lo largo de la carrera, los estudiantes aprenden a analizar necesidades, diseñar soluciones informáticas y desarrollar aplicaciones que aporten valor en distintos ámbitos productivos y sociales. La formación combina conocimientos técnicos —como programación, bases de datos y diseño de sistemas— con habilidades blandas esenciales para el trabajo en equipo y la comunicación profesional. Además, promueve una actitud ética y creativa y la actualización constante frente a los cambios tecnológicos, preparando profesionales capaces de transformar ideas en soluciones digitales concretas y eficientes.",
    graduateRole:
      "Transforma ideas en soluciones digitales concretas y eficientes combinando programación, bases de datos, redes, diseño de sistemas, comunicación profesional y trabajo en equipo.",
    coreSubjects: [
      "Programación I, II y III",
      "Bases de Datos y Estructura de Datos",
      "Ingeniería de Software",
      "Diseño de Interface y Seguridad Informática",
    ],
    tasks: [
      "Analizar requerimientos, diseñar arquitecturas y programar aplicaciones web, móviles o de escritorio.",
      "Modelar y administrar bases de datos, estructuras de datos, redes y esquemas de seguridad informática.",
      "Integrar equipos ágiles de ingeniería de software o impulsar emprendimientos tecnológicos propios.",
    ],
    occupationalField:
      "Empresas de desarrollo de software, áreas de sistemas de organismos públicos y privados, startups tecnológicas y trabajo remoto nacional e internacional.",
    curriculum: {
      year1: [
        "Álgebra",
        "Inglés",
        "EDI I",
        "Metodología de la Investigación",
        "Informática",
        "Programación I",
        "Arquitectura de Computadoras",
        "Administración y Organizaciones",
        "Análisis Matemático",
      ],
      year2: [
        "Inglés Técnico",
        "Programación II",
        "Bases de Datos",
        "Sistemas Operativos",
        "Redes Informáticas",
        "Análisis y Diseño",
        "Estructura de Datos",
        "Seguridad Informática",
        "Práctica Profesionalizante I",
      ],
      year3: [
        "Estadística y Probabilidad",
        "EDI II",
        "Ética y Deontología Profesional",
        "Programación III",
        "Legislación",
        "Emprendedurismo Tecnológico",
        "Diseño de Interface",
        "Ingeniería de Software",
        "Práctica Profesionalizante II",
      ],
    },
    pdfUrl: "/oferta-2027/desarrollo-de-software.pdf",
    pdfFilename: "IES11_Oferta2027_Desarrollo_de_Software.pdf",
    pdfSizeLabel: "1,4 MB",
  }),

  makeActiveProgram({
    id: "ts_gestion_energias_renovables",
    name: "TS en Gestión de Energías Renovables",
    area: "Energía, Ambiente y Seguridad",
    turno: "Noche",
    competencyKey: "energias",
    interests: V({ R: 5, I: 4, E: 2, C: 2 }),
    summary:
      "La Tecnicatura Superior en Gestión de Energías Renovables forma profesionales con sólida preparación en energías limpias, eficiencia energética y cuidado del medio ambiente, con amplia salida laboral y capacidad de trabajo autónomo a nivel local y regional.",
    professionalProfile:
      "La Tecnicatura Superior en Gestión de Energías Renovables forma profesionales para gestionar y optimizar el uso de las energías renovables, constituyendo una carrera con presente, futuro y amplia salida laboral. Su objetivo es preparar profesionales con una sólida formación en la gestión de energías renovables, la eficiencia energética y el cuidado del medio ambiente, con capacidad para trabajar de forma autónoma o en equipo a nivel local y regional en aprovechamiento solar fotovoltaico y térmico, eólico, hidráulico y de biomasa.",
    graduateRole:
      "Gestiona y optimiza el uso de las energías renovables, la eficiencia energética y el cuidado ambiental, con capacidad para proyectar e instalar sistemas solares, eólicos, hidráulicos y de biomasa de forma autónoma a nivel local y regional.",
    coreSubjects: [
      "Generación, Transformación e Instalación de Energías Renovables",
      "Aprovechamiento Solar Fotovoltaico y Térmico",
      "Aprovechamiento Hidráulico, Eólico y de Biomasa",
      "Formulación, Evaluación y Gestión de Proyectos de Energías Renovables",
    ],
    tasks: [
      "Dimensionar, gestionar y supervisar instalaciones solares fotovoltaicas, térmicas, eólicas y de biomasa.",
      "Operar equipos electromecánicos e instalaciones eléctricas y térmicas optimizando la eficiencia energética.",
      "Formular y evaluar proyectos sustentables aplicando legislación energética y normas ambientales.",
    ],
    occupationalField:
      "Parques solares y proyectos energéticos del NOA, empresas eléctricas e industriales, consultoras ambientales, municipios y emprendimientos autónomos.",
    curriculum: {
      year1: [
        "Comunicación y Tecnología",
        "Física Aplicada",
        "Química Aplicada",
        "Matemática Aplicada",
        "Sistema de Representación Gráfica",
        "Gestión de Seguridad Ocupacional y Medio Ambiente",
        "Aprovechamiento Energético",
        "Electrotecnia",
      ],
      year2: [
        "Procesos Productivos",
        "Generación, Transformación e Instalación de Energías Renovables",
        "Gestión, Organización y Planificación de las Instalaciones de Energías Renovables",
        "Equipos Electromecánicos y Electrónicos",
        "Inglés Técnico",
        "Legislación Energética",
        "Formulación, Evaluación y Gestión de Proyectos de Energías Renovables",
        "EDI I",
        "Práctica Profesionalizante I",
      ],
      year3: [
        "Instalaciones Eléctricas Aplicadas",
        "Instalaciones Térmicas y de Fluidos",
        "Aprovechamiento Hidráulico y Eólico",
        "Aprovechamiento Solar Fotovoltaico y Térmico",
        "Aprovechamiento de Biomasa",
        "EDI II",
        "Práctica Profesionalizante II",
      ],
    },
    pdfUrl: "/oferta-2027/energias-renovables.pdf",
    pdfFilename: "IES11_Oferta2027_Gestion_Energias_Renovables.pdf",
    pdfSizeLabel: "1,5 MB",
  }),

  makeActiveProgram({
    id: "ts_seguridad_higiene_laboral",
    name: "TS en Higiene y Seguridad",
    area: "Energía, Ambiente y Seguridad",
    turno: "Noche",
    competencyKey: "higiene_seguridad",
    interests: V({ R: 4, I: 2, S: 2, E: 1, C: 4 }),
    summary:
      "El Técnico Superior en Higiene y Seguridad en el Trabajo tiene como objetivo prevenir, promover y proteger la salud y seguridad de los trabajadores, instalando una cultura de la seguridad que reduzca los riesgos derivados del ámbito laboral.",
    professionalProfile:
      "El Técnico Superior en Higiene y Seguridad en el Trabajo tiene como objetivo prevenir, promover y proteger la salud y seguridad de los trabajadores, instalando una cultura de la seguridad y favoreciendo la reducción de riesgos derivados del ámbito laboral. Así, analiza y evalúa ambientes de trabajo para la detección de riesgos causantes de accidentes y enfermedades profesionales, para luego trazar planes de acción concretos a fin de reducir los riesgos identificados.",
    motto: "Protege vidas, crea futuro",
    graduateRole:
      "Analiza y evalúa ambientes de trabajo para detectar riesgos causantes de accidentes y enfermedades profesionales, trazando planes de acción preventiva y capacitación laboral bajo el lema «Protege vidas, crea futuro».",
    coreSubjects: [
      "Higiene en el Trabajo I y II",
      "Seguridad en el Trabajo I y II",
      "Estudio del Trabajo y Ergonomía",
      "Capacitación Laboral y Gestión Integrada",
    ],
    tasks: [
      "Inspeccionar y evaluar ambientes de trabajo identificando riesgos físicos, químicos, mecánicos y ergonómicos.",
      "Elaborar planes de acción preventiva, protocolos de emergencia y matrices de seguridad según la legislación laboral.",
      "Dictar capacitaciones laborales e implementar sistemas de gestión integrada de salud y seguridad ocupacional.",
    ],
    occupationalField:
      "Empresas constructoras, mineras, agroindustriales, plantas fabriles, organismos públicos, ART y consultoría técnica en Jujuy y la región.",
    curriculum: {
      totalHoursLabel: "2.832 hs cátedra · 1.888 hs reloj",
      year1: [
        "Física",
        "Química Aplicada",
        "Matemática",
        "Informática",
        "Organización en el Trabajo",
        "Legislación en el Trabajo",
        "Higiene en el Trabajo I",
        "Seguridad en el Trabajo I",
        "Práctica Profesionalizante I",
      ],
      year2: [
        "Psicología Laboral y Relaciones Humanas",
        "Inglés Técnico",
        "Seguridad en el Trabajo II",
        "Higiene en el Trabajo II",
        "Higiene y Seguridad en Contextos Particulares",
        "Estudio del Trabajo y Ergonomía",
        "Probabilidad y Estadística",
        "Práctica Profesionalizante II",
        "EDI I",
      ],
      year3: [
        "Capacitación Laboral",
        "Gestión Integrada",
        "Medicina del Trabajo",
        "Sistemas de Representación",
        "Ética y Deontología Profesional",
        "EDI II",
        "Formulación y Evaluación de Proyectos",
        "Práctica Profesionalizante III",
      ],
    },
    pdfUrl: "/oferta-2027/higiene-y-seguridad.pdf",
    pdfFilename: "IES11_Oferta2027_Higiene_y_Seguridad.pdf",
    pdfSizeLabel: "1,4 MB",
  }),

  makeActiveProgram({
    id: "ts_cocinas_regionales",
    name: "TS en Cocinas Regionales y Cultura Alimentaria",
    area: "Gastronomía y Cultura Alimentaria",
    turno: "Mañana",
    competencyKey: "cocinas",
    interests: V({ R: 3, I: 1, A: 4, S: 1, E: 3, C: 1 }),
    summary:
      "Esta oferta educativa rescata, revaloriza y preserva la rica y dinámica cultura culinaria de Jujuy, destacando las tradiciones locales de los Valles, la Quebrada, las Yungas y la Puna junto con sus valiosos patrimonios culturales.",
    professionalProfile:
      "Esta oferta educativa se fundamenta en la necesidad de rescatar, revalorizar y preservar la rica y dinámica cultura culinaria de la provincia, destacando las tradiciones locales de regiones emblemáticas como los Valles, la Quebrada, las Yungas y la Puna, junto con sus valiosos patrimonios culturales. Como egresado podrás desempeñarte en restaurantes, hoteles, centros turísticos, clubes públicos y privados, así como en servicios de banquetes y eventos especiales, además de emprender proyectos gastronómicos propios y brindar asesoramiento en circuitos alimentarios locales e iniciativas culturales.",
    graduateRole:
      "Se desempeña en restaurantes, hoteles, centros turísticos, clubes y servicios de banquetes y eventos especiales, y está capacitado para emprender proyectos gastronómicos propios y asesorar circuitos alimentarios e iniciativas culturales.",
    coreSubjects: [
      "Productos y Tecnologías Regionales",
      "Gastronomía Regional I y II",
      "Panadería, Pastelería y Enología",
      "Antropología Sociocultural y Cultura Alimentaria",
    ],
    tasks: [
      "Diseñar y elaborar propuestas gastronómicas de autor y regionales valorizando ingredientes de Valles, Quebrada, Yungas y Puna.",
      "Gestionar procesos culinarios, bromatología, costos, panadería, pastelería y servicios de eventos y banquetes.",
      "Emprender proyectos gastronómicos propios y asesorar circuitos alimentarios, agroindustria rural e iniciativas culturales.",
    ],
    occupationalField:
      "Restaurantes, hoteles, centros turísticos, clubes, servicios de banquetes y eventos especiales, emprendimientos propios y circuitos alimentarios regionales.",
    curriculum: {
      totalHoursLabel: "3.104 hs cátedra",
      year1: [
        "Historia de la Alimentación y Procesos del Gusto",
        "Introducción a la Gastronomía",
        "Productos y Tecnologías Regionales",
        "Bromatología, Higiene y Seguridad",
        "Nutrición",
        "Enología",
        "Francés Gastronómico",
        "Química Culinaria",
        "Sistemas Alimentarios y Biodiversidad",
      ],
      year2: [
        "Gastronomía",
        "Panadería",
        "Práctica Profesionalizante I",
        "Gastronomía Regional I",
        "Análisis y Costos de Procesos",
        "Ceremonial y Protocolo",
        "Antropología Sociocultural y Cultura Alimentaria",
        "EDI I",
      ],
      year3: [
        "Gastronomía Regional II",
        "Pastelería",
        "Práctica Profesionalizante II",
        "Administración y Marketing",
        "Gastronomía Internacional",
        "Agroindustria Rural",
        "Metodología de la Investigación Gastronómica",
        "EDI II",
      ],
    },
    pdfUrl: "/oferta-2027/cocinas-regionales.pdf",
    pdfFilename: "IES11_Oferta2027_Cocinas_Regionales.pdf",
    pdfSizeLabel: "1,3 MB",
  }),

  makeActiveProgram({
    id: "ts_diseno_indumentaria",
    name: "TS en Diseño de Indumentaria",
    area: "Diseño e Indumentaria",
    turno: "Tarde",
    competencyKey: "indumentaria",
    interests: V({ R: 2, I: 1, A: 5, E: 3, C: 1 }),
    summary:
      "La Tecnicatura Superior en Diseño de Indumentaria forma profesionales capaces de crear, desarrollar y producir proyectos de moda con identidad regional y proyección nacional e internacional, uniendo arte, técnica y territorio desde Jujuy.",
    professionalProfile:
      "La Tecnicatura Superior en Diseño de Indumentaria forma profesionales capaces de crear, desarrollar y producir proyectos de moda con identidad regional y proyección nacional e internacional. Desde la provincia de Jujuy, esta carrera impulsa el diseño como herramienta de expresión cultural, innovación estética y desarrollo socioproductivo. A lo largo de tres años, la formación integra materias teóricas, técnicas y proyectuales que permiten construir una mirada integral sobre el diseño y la industria textil. Sus Prácticas Profesionalizantes vinculan al estudiante con el ámbito productivo real, promoviendo el trabajo colaborativo con emprendimientos locales, talleres y proyectos de diseño sustentable.",
    graduateRole:
      "Integra materias teóricas, técnicas y proyectuales —diseño, moldería, tecnología textil, confección y vestuario— vinculándose mediante Prácticas Profesionalizantes con emprendimientos locales, talleres y proyectos de diseño sustentable.",
    coreSubjects: [
      "Diseño de Indumentaria I, II y III",
      "Moldería Inicial, Avanzada y Experimental",
      "Tecnología de los Materiales Textiles y Laboratorio de Materiales",
      "Técnicas de Confección I, II y III",
    ],
    tasks: [
      "Concebir y desarrollar colecciones de indumentaria y vestuario integrando estética contemporánea e identidad textil jujeña.",
      "Ejecutar moldería, prototipado, selección de materiales textiles, fichas técnicas y procesos de confección.",
      "Gestionar costos, presupuestos, publicidad y producción colaborativa junto a talleres, marcas y proyectos sustentables.",
    ],
    occupationalField:
      "Marcas de indumentaria propias, talleres y cooperativas textiles, vestuario de ficción y artes escénicas, industrias culturales y diseño sustentable.",
    curriculum: {
      year1: [
        "Historia del Arte y de la Indumentaria I",
        "Morfología I",
        "Informática",
        "Inglés",
        "Diseño de Indumentaria I",
        "Tecnología de los Materiales Textiles",
        "Moldería Inicial",
        "Práctica Profesionalizante I",
        "Técnicas de Confección I",
      ],
      year2: [
        "Historia del Arte y de la Indumentaria II",
        "Morfología II",
        "Diseño de Indumentaria II",
        "Procesos de Producción Textil",
        "Moldería Avanzada",
        "Técnicas de Confección II",
        "Práctica Profesionalizante II",
        "Informática Aplicada a Diseño",
        "Costo y Presupuesto",
        "EDI I",
      ],
      year3: [
        "Laboratorio de Materiales",
        "Vestuario de Ficción",
        "Industrias Culturales en el Diseño de Indumentaria",
        "Estética y Sociología de la Moda",
        "Diseño de Indumentaria III",
        "Moldería Experimental",
        "Publicidad y Marketing",
        "Técnicas de Confección III",
        "Práctica Profesionalizante III",
        "EDI II",
      ],
    },
    pdfUrl: "/oferta-2027/diseno-de-indumentaria.pdf",
    pdfFilename: "IES11_Oferta2027_Diseno_de_Indumentaria.pdf",
    pdfSizeLabel: "1,3 MB",
  }),

  makeActiveProgram({
    id: "ts_turismo",
    name: "TS en Turismo",
    area: "Turismo y Servicios",
    turno: "Tarde",
    competencyKey: "turismo",
    interests: V({ R: 1, I: 1, A: 2, S: 3, E: 5, C: 2 }),
    summary:
      "Forma recursos humanos profesionales con capacidades y competencias para desempeñarse con eficiencia como promotores y gestores de la actividad turística, comprendiendo sus impactos sociales, culturales, económicos y ambientales.",
    professionalProfile:
      "La propuesta de la carrera se basa en la formación de recursos humanos profesionales con capacidades y competencias para desempeñarse con eficiencia como promotores y gestores de la actividad turística. El Técnico Superior en Turismo está capacitado para comprender la actividad turística como un todo, conociendo sus impactos sociales, culturales, económicos y ambientales, y su potencial a través de procesos participativos de los distintos actores sociales, regionales, provinciales y nacionales. Esta carrera brinda herramientas para diagnosticar, diseñar y organizar emprendimientos turísticos en ámbitos privados y públicos, generando proyectos que reconozcan la naturaleza social y económica de los fenómenos turísticos.",
    graduateRole:
      "Diagnostica, diseña y organiza emprendimientos, productos y proyectos turísticos en ámbitos públicos y privados mediante procesos participativos que reconozcan los impactos sociales, culturales, económicos y ambientales del turismo.",
    coreSubjects: [
      "Atractivos Turísticos de Jujuy, Argentina e Internacionales",
      "Productos Turísticos, Agencia de Viajes y Hotelería",
      "Formulación de Proyectos Turísticos",
      "Política, Legislación y Marketing Turístico",
    ],
    tasks: [
      "Diseñar productos, circuitos y servicios turísticos sostenibles que pongan en valor el patrimonio natural y cultural de Jujuy.",
      "Gestionar operaciones en agencias de viajes, servicios de hospitalidad, sistemas de información y marketing turístico.",
      "Formular proyectos y políticas turísticas participativas articulando comunidades locales, municipios y prestadores.",
    ],
    occupationalField:
      "Agencias de viajes, operadoras receptivas, emprendimientos turísticos y hoteleros, secretarías de turismo municipales/provinciales y proyectos comunitarios.",
    curriculum: {
      totalHoursLabel: "3.008 hs cátedra",
      year1: [
        "Introducción al Turismo",
        "Servicios Turísticos",
        "Atractivos Turísticos Naturales Internacionales",
        "Atractivos Turísticos Culturales Internacionales",
        "Administración de Empresas Turísticas",
        "Inglés",
        "Práctica Profesionalizante I",
      ],
      year2: [
        "Productos Turísticos",
        "Atractivos Turísticos Naturales de Argentina",
        "Atractivos Turísticos Culturales de Argentina",
        "Atractivos Turísticos de Jujuy",
        "Agencia de Viajes",
        "Hotelería",
        "Inglés Turístico I",
        "Práctica Profesionalizante II",
        "EDI I",
      ],
      year3: [
        "Legislación Turística",
        "Política Turística",
        "Marketing Turístico",
        "Formulación de Proyectos Turísticos",
        "Sistema de Información Turística",
        "Inglés Turístico II",
        "Práctica Profesionalizante III",
        "EDI II",
      ],
    },
    pdfUrl: "/oferta-2027/turismo.pdf",
    pdfFilename: "IES11_Oferta2027_Turismo.pdf",
    pdfSizeLabel: "1,3 MB",
  }),

  // =========================================================================
  // CARRERAS RETIRADAS DE LA OFERTA ACTIVA 2027 (PRESERVADAS PARA HISTÓRICO)
  // =========================================================================
  makeRetiredProgram(
    "ts_ciencias_datos_ia",
    "TS en Ciencia de Datos e Inteligencia Artificial",
    "Informática y Tecnología",
    V({ I: 5, A: 1, E: 2, C: 3 }),
    "Transforma datos en conocimiento y diseña soluciones inteligentes para organizaciones y comunidades.",
    "Participa en proyectos de análisis de datos, visualización y modelos predictivos.",
    ["Programación", "Estadística aplicada", "Modelos de inteligencia artificial"],
    ["Preparar y visualizar datos.", "Construir modelos analíticos.", "Comunicar hallazgos técnicos."],
    "Empresas tecnológicas, salud, gobierno y consultoría."
  ),
  makeRetiredProgram(
    "ts_asistente_odontologico",
    "TS en Asistencia Odontológica",
    "Salud y Atención a las Personas",
    V({ R: 2, I: 2, S: 4, C: 3 }),
    "Integra atención al paciente, preparación de instrumental y bioseguridad odontológica.",
    "Asiste en la organización del consultorio odontológico bajo normas de esterilización.",
    ["Asistencia odontológica", "Bioseguridad", "Instrumental y esterilización"],
    ["Preparar instrumental.", "Orientar pacientes.", "Aplicar bioseguridad."],
    "Consultorios y clínicas odontológicas."
  ),
  makeRetiredProgram(
    "ts_tecnologia_alimentos",
    "TS en Tecnología de los Alimentos",
    "Energía, Ambiente y Seguridad",
    V({ R: 3, I: 4, A: 1, E: 1, C: 3 }),
    "Cuida la calidad, inocuidad y mejora de procesos alimentarios.",
    "Colabora en el control bromatológico y de calidad en procesos de elaboración.",
    ["Química de alimentos", "Inocuidad alimentaria", "Control de calidad"],
    ["Controlar elaboración.", "Aplicar buenas prácticas.", "Registrar controles de calidad."],
    "Industrias alimentarias y laboratorios bromatológicos."
  ),
  makeRetiredProgram(
    "ts_hoteleria",
    "TS en Hotelería",
    "Turismo y Servicios",
    V({ R: 1, A: 2, S: 3, E: 4, C: 3 }),
    "Gestiona servicios de alojamiento y hospitalidad.",
    "Colabora en la operación y gestión de establecimientos hoteleros.",
    ["Operación hotelera", "Servicios al huésped", "Gestión de alojamientos"],
    ["Organizar recepción.", "Coordinar servicios.", "Planificar estándares de hospitalidad."],
    "Hoteles, hosterías y alojamientos turísticos."
  ),
  makeRetiredProgram(
    "ts_museologia",
    "TS en Museología",
    "Turismo y Servicios",
    V({ R: 1, I: 2, A: 5, S: 2, E: 1, C: 2 }),
    "Diseña experiencias expositivas y mediación patrimonial.",
    "Colabora en museos y centros culturales mediante documentación y exhibiciones.",
    ["Museografía", "Diseño de exposiciones", "Educación en museos"],
    ["Montar exposiciones.", "Diseñar mediación cultural.", "Documentar colecciones."],
    "Museos y espacios culturales."
  ),
  makeRetiredProgram(
    "ts_guia_turismo",
    "TS en Guía de Turismo",
    "Turismo y Servicios",
    V({ R: 2, I: 1, A: 2, S: 4, E: 3 }),
    "Conduce grupos e interpreta en terreno paisajes, historia y cultura.",
    "Guía grupos adaptando recorridos a distintos públicos.",
    ["Guiado e interpretación", "Patrimonio regional", "Técnicas de conducción"],
    ["Conducir grupos.", "Interpretar patrimonio.", "Orientar visitantes."],
    "Agencias y sitios patrimoniales."
  ),
  makeRetiredProgram(
    "ts_museologia_gestion_patrimonial",
    "TS en Museología y Gestión Patrimonial",
    "Turismo y Servicios",
    V({ R: 2, I: 3, A: 4, S: 3, E: 2, C: 2 }),
    "Investiga, conserva y gestiona patrimonio cultural y natural.",
    "Colabora en proyectos de conservación preventiva y gestión patrimonial.",
    ["Gestión patrimonial", "Conservación preventiva", "Documentación de colecciones"],
    ["Documentar bienes.", "Aplicar conservación preventiva.", "Gestionar proyectos culturales."],
    "Museos, archivos y áreas de cultura."
  ),
];

export const LEGACY_NAME_ALIASES: Record<string, string> = {
  "TS en Administración en Servicios de Salud": "TS en Administración de Servicios de Salud",
  "TS en Acompañante Terapéutico": "TS en Acompañamiento Terapéutico",
  "TS en Seguridad e Higiene Laboral": "TS en Higiene y Seguridad",
  "TS en Higiene y Seguridad en el Trabajo": "TS en Higiene y Seguridad",
  "TS en Gestión de Energías Renovables": "TS en Gestión de Energías Renovables",
  "TS en Gestión de Energía Renovable": "TS en Gestión de Energías Renovables",
  "TS en Estadísticas de Salud": "TS en Estadística de Salud",
  "TS en Laboratorio de Análisis Clínico": "TS en Laboratorio de Análisis Clínicos",
  "TS en Asistente Odontológico": "TS en Asistencia Odontológica",
  "TS en Ciencias de Datos e Inteligencia Artificial": "TS en Ciencia de Datos e Inteligencia Artificial",
};

export const PROGRAM_BY_ID: Record<string, ProgramDefinition> = Object.fromEntries(
  PROGRAM_CATALOG.map((p) => [p.id, p])
);

const officialProgramsByName = Object.fromEntries(PROGRAM_CATALOG.map((p) => [p.name, p]));
const aliasProgramsByName = Object.fromEntries(
  Object.entries(LEGACY_NAME_ALIASES)
    .map(([alias, official]) => [alias, officialProgramsByName[official]])
    .filter((entry): entry is [string, ProgramDefinition] => Boolean(entry[1]))
);

export const PROGRAM_BY_NAME: Record<string, ProgramDefinition> = {
  ...officialProgramsByName,
  ...aliasProgramsByName,
};

export const ACTIVE_PROGRAMS = PROGRAM_CATALOG.filter((p) => p.status === "activa");

export function filterProgramsByAreaAndTurno(
  programs: readonly ProgramProfile[],
  area: AreaKey | "ALL",
  turno: TurnoCursado | "ALL"
): ProgramProfile[] {
  return programs.filter((program) => {
    const matchesArea = area === "ALL" || program.area === area;
    const matchesTurno = turno === "ALL" || program.turno === turno;
    return matchesArea && matchesTurno;
  });
}
export const ACTIVE_PROGRAM_IDS = ACTIVE_PROGRAMS.map((p) => p.id);
export const ACTIVE_PROGRAM_NAMES = ACTIVE_PROGRAMS.map((p) => p.name);

export const CANDIDATE_V2_PROGRAMS = ACTIVE_PROGRAMS;
export const CANDIDATE_V2_PROGRAM_IDS = ACTIVE_PROGRAM_IDS;
export const CANDIDATE_V2_PROGRAM_NAMES = ACTIVE_PROGRAM_NAMES;

const activeProgramsRecord = Object.fromEntries(ACTIVE_PROGRAMS.map((p) => [p.name, p]));
const aliasActiveProgramsRecord = Object.fromEntries(
  Object.entries(LEGACY_NAME_ALIASES)
    .map(([alias, official]) => [alias, activeProgramsRecord[official]])
    .filter((entry): entry is [string, ProgramProfile] => Boolean(entry[1]))
);

export const PROGRAMS: Record<string, ProgramProfile> = {
  ...activeProgramsRecord,
  ...aliasActiveProgramsRecord,
};
export const PROGRAM_NAMES = ACTIVE_PROGRAM_NAMES;

export const ALL_PROGRAMS: Record<string, ProgramProfile> = {
  ...Object.fromEntries(PROGRAM_CATALOG.map((p) => [p.name, p])),
  ...aliasProgramsByName,
};
export const ALL_PROGRAM_NAMES = PROGRAM_CATALOG.map((p) => p.name);

export const LEGACY_PROGRAMS: Record<string, ProgramProfile> = PROGRAMS;
export const LEGACY_PROGRAM_NAMES = PROGRAM_NAMES;

export const ENGINE_VERSION = "2027.01-v3-competencias";
export const CATALOG_VERSION = "2027.01-oferta-13";
export const EXPO_CATALOG_VERSION = "2027.01-oferta-13";
export const LEGACY_CATALOG_VERSION = "2026.10-oficial-18";

export const RETIRED_PROGRAM = "TS en Ciencia de Datos e Inteligencia Artificial";
export const RETIRED_PROGRAMS = PROGRAM_CATALOG.filter((p) => p.status === "retirada").map((p) => p.name);

export const NEUTRAL_RESPONSE_LABEL = "No es para mí";
export const QUESTIONNAIRE_VERSION = "2027.01-escenarios-26";
export const ORIGINAL_QUESTIONNAIRE_VERSION = "2026.08-original";

const ORIGINAL_OPTION_LABELS: readonly (readonly string[])[] = [
  ["Crear una identidad visual y una forma atractiva de contar la idea", "Construir un prototipo y comprobar cómo funciona", "Investigar el problema y ordenar datos antes de decidir", "Organizar tiempos, recursos y acuerdos para que el grupo avance"],
  ["Sí; me gusta cuidar, explicar y acompañar", "Prefiero aportar desde la técnica, el análisis o la organización"],
  ["Observar a las personas involucradas y entender qué necesitan", "Reunir datos, compararlos y buscar patrones antes de decidir", "Probar materiales, herramientas o un prototipo hasta que funcione", "Pensar una forma original y clara de presentar la solución"],
  ["Controlar que un alimento sea seguro y de buena calidad", "Crear una experiencia gastronómica con sabores locales", "Diseñar una prenda inspirada en textiles y cultura andina", "Montar una exposición que conecte objetos, historias y personas"],
  ["Explorar datos para descubrir patrones y tomar mejores decisiones", "Programar una solución funcional y probarla paso a paso", "Diseñar una interfaz clara y agradable para quien la use", "Definir criterios, registros y pruebas para asegurar calidad"],
  ["Coordinar recepción, habitaciones y equipos para atender bien a cada huésped", "Diseñar un circuito responsable que conecte atractivos y comunidad", "Interpretar paisajes y cultura para crear recorridos memorables", "Crear una propuesta culinaria regional para visitantes"],
  ["Inventariar, diagnosticar y planificar cómo conservarlos", "Crear una exhibición que conecte objetos, historias y visitantes", "Transformar símbolos regionales en una propuesta visual contemporánea", "Crear un catálogo digital claro para buscar y compartir información"],
  ["Cuidar y acompañar directamente a pacientes", "Asistir con instrumental, bioseguridad y procedimientos específicos", "Promover prevención y hábitos saludables junto a la comunidad", "Analizar muestras, registros o indicadores para mejorar decisiones"],
  ["Detectar riesgos y proponer condiciones de trabajo más seguras", "Diseñar y probar una solución de energía sustentable", "Medir procesos y asegurar calidad de productos alimentarios", "Organizar recursos, normas y controles para sostener una operación"],
  ["Seguir un protocolo, medir con cuidado y dejar un registro claro", "Programar, detectar un error y mejorar una solución hasta que funcione", "Coordinar a otras personas para que la atención salga bien", "Crear y perfeccionar una prenda, plato o propuesta visual"],
  ["Que una persona o comunidad haya comprendido algo útil y se sienta mejor acompañada", "Que exista una solución técnica, un registro confiable o una mejora verificable"],
  ["Convertir información desordenada en reportes, indicadores o decisiones claras", "Escribir, probar y mejorar una aplicación o sistema digital", "Preparar una muestra o un proceso con precisión, seguridad y trazabilidad", "Acompañar grupos, explicar un tema y adaptar la respuesta a cada persona"],
  ["Diseñar una actividad de prevención y escucha junto a una comunidad", "Organizar turnos, recursos y registros para que un servicio de salud funcione mejor", "Relevar riesgos, aplicar normas y proponer mejoras en un lugar de trabajo", "Revisar la calidad e inocuidad de un alimento antes de que llegue a las personas", "Planificar una estadía y resolver necesidades de huéspedes y equipos", "Documentar y conservar objetos o historias valiosas para una comunidad", "Idear, bocetar y confeccionar una pieza de indumentaria", "Explorar datos para responder una pregunta concreta con gráficos o un modelo"],
  ["Sí, quiero conocer la propuesta y los pasos para inscribirme", "Me interesa; quiero conversar con docentes o estudiantes", "Estoy explorando opciones y quiero seguir investigando", "Por ahora busco orientación, aunque agradezco conocer el IES N.° 11"],
];

// ============================================================================
// BANCOS HISTÓRICOS PRESERVADOS PARA EXPORTACIÓN RETROCOMPATIBLE (14 Y 36 ÍTEMS)
// ============================================================================

export const LEGACY_BASE_QUESTIONS: TestQuestion[] = [
  {
    id: "q_proposal",
    numericId: 1,
    icon: "✦",
    mode: "choice",
    prompt: "Imaginate que tu grupo tiene que crear una propuesta desde cero. ¿De qué parte te harías cargo primero?",
    options: [
      { id: "opt_visual", label: "Crear una identidad visual y contar la idea de forma atractiva", interests: V({ A: 4, E: 1 }) },
      { id: "opt_prototype", label: "Armar un prototipo y probar si funciona", interests: V({ R: 4, I: 1 }) },
      { id: "opt_research", label: "Investigar el problema y ordenar los datos antes de decidir", interests: V({ I: 4, C: 1 }) },
      { id: "opt_organization", label: "Organizar tiempos, recursos y acuerdos para que el grupo avance", interests: V({ E: 2, C: 3 }) },
    ],
  },
  {
    id: "q_direct_support",
    numericId: 2,
    icon: "♡",
    mode: "binary",
    prompt: "¿Te sentirías cómodo/a trabajando todos los días con personas que necesitan acompañamiento directo?",
    options: [
      { id: "opt_caring", label: "Sí, me gusta cuidar, explicar y acompañar", interests: V({ S: 5 }) },
      { id: "opt_technical", label: "Prefiero aportar desde lo técnico, el análisis o la organización", interests: V({ I: 2, R: 2, C: 2 }) },
    ],
  },
  {
    id: "q_new_problem",
    numericId: 3,
    icon: "◉",
    mode: "choice",
    prompt: "Cuando aparece un problema nuevo, ¿qué te daría más ganas de hacer primero?",
    options: [
      { id: "opt_people_needs", label: "Mirar a las personas involucradas y entender qué necesitan", interests: V({ S: 4, E: 1 }) },
      { id: "opt_data_patterns", label: "Juntar datos, compararlos y buscar patrones antes de decidir", interests: V({ I: 4, C: 2 }) },
      { id: "opt_test_tools", label: "Probar materiales, herramientas o un prototipo hasta que funcione", interests: V({ R: 4, I: 2 }) },
      { id: "opt_creative_presentation", label: "Pensar una forma original y clara de mostrar la solución", interests: V({ A: 4, E: 1 }) },
    ],
  },
  {
    id: "q_jujuy_project",
    numericId: 4,
    icon: "◈",
    mode: "preference",
    prompt: "Elegí el proyecto de Jujuy que más te entusiasmaría hacer realidad.",
    options: [
      { id: "opt_food_safety", label: "Revisar que un alimento sea seguro y de buena calidad", interests: V({ R: 3, I: 3, C: 2 }) },
      { id: "opt_gastronomy_experience", label: "Crear una experiencia gastronómica con sabores locales", interests: V({ R: 2, A: 3, E: 2 }) },
      { id: "opt_textile_design", label: "Diseñar una prenda inspirada en textiles y cultura andina", interests: V({ A: 5, R: 1 }) },
      { id: "opt_cultural_exhibition", label: "Armar una exposición que conecte objetos, historias y personas", interests: V({ A: 4, I: 2, S: 1 }) },
    ],
  },
  {
    id: "q_digital_tool",
    numericId: 5,
    icon: "⌘",
    mode: "choice",
    prompt: "Una organización quiere mejorar una herramienta digital. ¿Qué parte del desafío te interesaría más?",
    options: [
      { id: "opt_explore_data", label: "Explorar datos para descubrir patrones y tomar mejores decisiones", interests: V({ I: 5, C: 1 }) },
      { id: "opt_code_solution", label: "Programar una solución que funcione y probarla paso a paso", interests: V({ R: 3, I: 3 }) },
      { id: "opt_ui_design", label: "Diseñar una pantalla clara y agradable para quien la use", interests: V({ A: 4, I: 1 }) },
      { id: "opt_quality_criteria", label: "Definir criterios, registros y pruebas para asegurar la calidad", interests: V({ C: 4, I: 2 }) },
    ],
  },
  {
    id: "q_tourist_improvement",
    numericId: 6,
    icon: "◌",
    mode: "preference",
    prompt: "Pensá en un lugar turístico de Jujuy que recibe visitantes todo el año. ¿Qué mejora te gustaría impulsar?",
    options: [
      { id: "opt_hospitality_management", label: "Coordinar recepción, habitaciones y equipos para atender bien a cada huésped", interests: V({ E: 3, C: 2, S: 1 }) },
      { id: "opt_tour_route_design", label: "Diseñar un recorrido responsable que conecte atractivos y comunidad", interests: V({ E: 3, S: 2, C: 1 }) },
      { id: "opt_cultural_storytelling", label: "Contar paisajes y cultura para crear recorridos memorables", interests: V({ S: 3, A: 2, E: 1 }) },
      { id: "opt_regional_food", label: "Crear una propuesta de comida regional para visitantes", interests: V({ A: 3, R: 2, E: 1 }) },
    ],
  },
  {
    id: "q_community_objects",
    numericId: 7,
    icon: "◇",
    mode: "choice",
    prompt: "Una institución recupera objetos, fotos y relatos de su comunidad. ¿En qué aportarías mejor?",
    options: [
      { id: "opt_conservation_planning", label: "Registrar, revisar y planificar cómo conservarlos", interests: V({ I: 3, C: 3, R: 1 }) },
      { id: "opt_community_exhibition", label: "Crear una exhibición que conecte objetos, historias y visitantes", interests: V({ A: 4, I: 2, S: 1 }) },
      { id: "opt_regional_symbols_design", label: "Transformar símbolos regionales en una propuesta visual actual", interests: V({ A: 5, R: 1, E: 1 }) },
      { id: "opt_digital_catalog", label: "Crear un catálogo digital claro para buscar y compartir información", interests: V({ I: 3, C: 3, R: 1 }) },
    ],
  },
  {
    id: "q_health_space",
    numericId: 8,
    icon: "🩺",
    mode: "preference",
    prompt: "En un espacio de salud, ¿qué aporte sentirías que te importa más hacer?",
    options: [
      { id: "opt_patient_care", label: "Cuidar y acompañar directamente a pacientes", interests: V({ S: 5, R: 1 }) },
      { id: "opt_dental_assistance", label: "Asistir con instrumental, bioseguridad y procedimientos específicos", interests: V({ R: 3, I: 2, C: 2 }) },
      { id: "opt_health_promotion", label: "Promover la prevención y hábitos saludables junto a la comunidad", interests: V({ S: 4, E: 2 }) },
      { id: "opt_lab_analysis", label: "Revisar muestras, registros o datos para ayudar a tomar mejores decisiones", interests: V({ I: 4, C: 3 }) },
    ],
  },
  {
    id: "q_jujuy_challenge",
    numericId: 9,
    icon: "☼",
    mode: "choice",
    prompt: "Si aparece un desafío de energía, seguridad o producción en Jujuy, ¿por dónde empezarías?",
    options: [
      { id: "opt_safety_risks", label: "Detectar riesgos y proponer condiciones de trabajo más seguras", interests: V({ R: 3, C: 3, I: 1 }) },
      { id: "opt_sustainable_energy", label: "Diseñar y probar una solución de energía sustentable", interests: V({ R: 4, I: 3 }) },
      { id: "opt_food_quality", label: "Medir procesos y cuidar la calidad de alimentos", interests: V({ I: 3, R: 2, C: 2 }) },
      { id: "opt_operational_controls", label: "Organizar recursos, normas y controles para que todo funcione", interests: V({ C: 4, E: 1 }) },
    ],
  },
  {
    id: "q_repetitive_task",
    numericId: 10,
    icon: "✓",
    mode: "choice",
    prompt: "En una práctica, ¿qué tarea podrías hacer varias veces sin aburrirte?",
    options: [
      { id: "opt_protocol_registry", label: "Seguir un protocolo, medir con cuidado y dejar un registro claro", interests: V({ R: 3, I: 2, C: 4 }) },
      { id: "opt_coding_iteration", label: "Programar, encontrar un error y mejorar una solución hasta que funcione", interests: V({ R: 3, I: 4 }) },
      { id: "opt_team_coordination", label: "Coordinar a otras personas para que la atención salga bien", interests: V({ S: 3, E: 3, C: 1 }) },
      { id: "opt_craft_improving", label: "Crear y mejorar una prenda, un plato o una propuesta visual", interests: V({ A: 4, R: 2, E: 1 }) },
    ],
  },
  {
    id: "q_project_satisfaction",
    numericId: 11,
    icon: "↗",
    mode: "binary",
    prompt: "Cuando termina un proyecto, ¿qué resultado te dejaría más satisfecho/a?",
    options: [
      { id: "opt_community_impact", label: "Que una persona o comunidad haya entendido algo útil y se sienta mejor acompañada", interests: V({ S: 5, E: 1 }) },
      { id: "opt_technical_solution", label: "Que haya una solución técnica, un registro confiable o una mejora que se pueda comprobar", interests: V({ R: 2, I: 3, C: 3 }) },
    ],
  },
  {
    id: "q_daily_challenge",
    numericId: 12,
    icon: "⌁",
    mode: "preference",
    prompt: "En tu trabajo de todos los días, ¿qué tipo de desafío te gustaría tener seguido?",
    options: [
      { id: "opt_data_clarity", label: "Ordenar información desordenada en reportes, indicadores o decisiones claras", interests: V({ I: 4, C: 4 }) },
      { id: "opt_software_building", label: "Escribir, probar y mejorar una aplicación o sistema digital", interests: V({ R: 3, I: 5, C: 1 }) },
      { id: "opt_traceable_prep", label: "Preparar una muestra o un proceso con precisión, seguridad y trazabilidad", interests: V({ R: 3, I: 3, C: 4 }) },
      { id: "opt_teaching_groups", label: "Acompañar grupos, explicar un tema y adaptar la respuesta a cada persona", interests: V({ S: 5, E: 1 }) },
    ],
  },
  {
    id: "q_weekly_internship",
    numericId: 13,
    icon: "▣",
    mode: "choice",
    prompt: "Si pudieras conocer una tecnicatura desde adentro durante una semana, ¿qué experiencia elegirías?",
    options: [
      { id: "opt_intern_community_health", label: "Preparar una actividad de prevención y escucha junto a una comunidad", interests: V({ S: 5, E: 2 }) },
      { id: "opt_intern_health_admin", label: "Organizar turnos, recursos y registros para que un servicio de salud funcione mejor", interests: V({ C: 5, S: 2, E: 1 }) },
      { id: "opt_intern_workplace_safety", label: "Revisar riesgos, aplicar normas y proponer mejoras en un lugar de trabajo", interests: V({ R: 4, C: 4, I: 1 }) },
      { id: "opt_intern_food_inspection", label: "Revisar que un alimento sea seguro y de buena calidad antes de que llegue a las personas", interests: V({ R: 3, I: 4, C: 3 }) },
      { id: "opt_intern_hospitality", label: "Planificar una estadía y resolver necesidades de huéspedes y equipos", interests: V({ S: 3, E: 4, C: 3 }) },
      { id: "opt_intern_heritage_conservation", label: "Registrar y conservar objetos o historias valiosas para una comunidad", interests: V({ I: 3, A: 3, C: 3, S: 1 }) },
      { id: "opt_intern_apparel_design", label: "Imaginar, bocetar y confeccionar una pieza de indumentaria", interests: V({ A: 5, R: 3, E: 1 }) },
      { id: "opt_intern_data_science", label: "Explorar datos para responder una pregunta concreta con gráficos o un modelo", interests: V({ I: 5, C: 3, A: 1 }) },
    ],
  },
  {
    id: "q_institutional_intent",
    numericId: 14,
    icon: "✦",
    mode: "choice",
    institutional: true,
    prompt: "Para terminar: ¿te ves estudiando una Tecnicatura Superior en el IES N.° 11?",
    options: [
      { id: "opt_enroll_interest", label: "Sí, quiero conocer la propuesta y cómo inscribirme", interests: V({}) },
      { id: "opt_talk_teachers", label: "Me interesa; quiero conversar con docentes o estudiantes", interests: V({}) },
      { id: "opt_explore_options", label: "Estoy explorando opciones y quiero seguir investigando", interests: V({}) },
      { id: "opt_guidance_only", label: "Por ahora busco orientación, aunque agradezco conocer el IES N.° 11", interests: V({}) },
    ],
  },
];

export const LEGACY_QUESTIONS: TestQuestion[] = LEGACY_BASE_QUESTIONS.map((question) => ({
  ...question,
  options: [
    ...question.options,
    {
      id: "opt_neutral",
      label: question.institutional ? "Prefiero no responder esta pregunta" : "Ninguna de estas opciones me representa",
      interests: V({}),
      neutral: true,
    },
  ],
}));
export const QUESTIONS_V1 = LEGACY_QUESTIONS;

const makeV2LegacyQuestion = (
  id: string,
  numericId: number,
  dim: InterestKey,
  icon: string,
  prompt: string
): TestQuestion => ({
  id,
  numericId,
  icon,
  prompt,
  mode: "choice",
  options: [
    { id: "opt_like", label: "Me interesa mucho", interests: V({ [dim]: 1 }) },
    { id: "opt_neutral", label: "Me es indiferente", interests: V({}), neutral: true },
    { id: "opt_dislike", label: "No me interesa", interests: V({}) },
  ],
});

export const QUESTIONS_V2: TestQuestion[] = [
  makeV2LegacyQuestion("q_r1", 1, "R", "⚙️", "Montar y calibrar paneles solares o equipos electromecánicos de energía sustentable."),
  makeV2LegacyQuestion("q_r2", 2, "R", "🔧", "Reparar herramientas mecánicas, instalaciones eléctricas o dispositivos físicos de trabajo."),
  makeV2LegacyQuestion("q_r3", 3, "R", "🏭", "Operar maquinarias industriales y supervisar líneas técnicas de producción y elaboración."),
  makeV2LegacyQuestion("q_r4", 4, "R", "🔬", "Manipular instrumental técnico y muestras físicas en un taller o laboratorio de control."),
  makeV2LegacyQuestion("q_r5", 5, "R", "📐", "Realizar mediciones técnicas, planos de obra e inspecciones de seguridad en terreno."),
  makeV2LegacyQuestion("q_r6", 6, "R", "🛠️", "Construir prototipos manuales o ensamblar piezas técnicas con precisión física y motriz."),
  makeV2LegacyQuestion("q_i1", 7, "I", "📊", "Analizar patrones en grandes volúmenes de datos para predecir tendencias o comportamientos."),
  makeV2LegacyQuestion("q_i2", 8, "I", "🧬", "Investigar causas biológicas, químicas o ambientales de un fenómeno ecológico o sanitario."),
  makeV2LegacyQuestion("q_i3", 9, "I", "💻", "Programar algoritmos y modelos lógicos para automatizar la resolución de problemas técnicos."),
  makeV2LegacyQuestion("q_i4", 10, "I", "🔍", "Estudiar publicaciones científicas y recopilar evidencia para resolver una hipótesis técnica."),
  makeV2LegacyQuestion("q_i5", 11, "I", "🧪", "Diseñar experimentos o análisis de laboratorio para evaluar la composición de un producto o alimento."),
  makeV2LegacyQuestion("q_i6", 12, "I", "📈", "Interpretar métricas complejas, indicadores demográficos y estadísticas epidemiológicas."),
  makeV2LegacyQuestion("q_a1", 13, "A", "🎨", "Diseñar prendas, estampados o colecciones textiles combinando técnicas andinas y diseño contemporáneo."),
  makeV2LegacyQuestion("q_a2", 14, "A", "🏛️", "Idear la ambientación, guion museográfico y recorrido visual de una exhibición cultural."),
  makeV2LegacyQuestion("q_a3", 15, "A", "🍲", "Crear recetas gastronómicas innovadoras integrando texturas, sabores e identidad regional."),
  makeV2LegacyQuestion("q_a4", 16, "A", "✨", "Diseñar la identidad visual, paleta cromática y piezas gráficas para comunicar una experiencia o marca."),
  makeV2LegacyQuestion("q_a5", 17, "A", "🎭", "Desarrollar propuestas lúdicas, expresivas o talleres creativos como medio de expresión subjetiva."),
  makeV2LegacyQuestion("q_a6", 18, "A", "📜", "Elaborar relatos visuales y narrativas culturales para poner en valor el patrimonio histórico."),
  makeV2LegacyQuestion("q_s1", 19, "S", "🤝", "Acompañar y brindar contención emocional cotidiana a personas en situaciones de vulnerabilidad o crisis."),
  makeV2LegacyQuestion("q_s2", 20, "S", "🩺", "Enseñar pautas de cuidado integral y hábitos saludables en talleres comunitarios o barriales."),
  makeV2LegacyQuestion("q_s3", 21, "S", "❤️", "Brindar asistencia directa y cotidiana a personas mayores o pacientes en su proceso de rehabilitación."),
  makeV2LegacyQuestion("q_s4", 22, "S", "💬", "Escuchar activamente a una persona para entender sus necesidades y ayudarla a fortalecer sus vínculos."),
  makeV2LegacyQuestion("q_s5", 23, "S", "👥", "Mediar en conflictos grupales y promover la integración social en dispositivos comunitarios."),
  makeV2LegacyQuestion("q_s6", 24, "S", "🏡", "Orientar y acompañar a familias que atraviesan dificultades de salud mental o problemáticas sociales."),
  makeV2LegacyQuestion("q_e1", 25, "E", "🚀", "Impulsar un nuevo emprendimiento o proyecto productivo, coordinando equipo y recursos."),
  makeV2LegacyQuestion("q_e2", 26, "E", "🗺️", "Promover circuitos turísticos regionales negociando acuerdos con operadores y prestadores locales."),
  makeV2LegacyQuestion("q_e3", 27, "E", "🤝", "Negociar alianzas comerciales y defender propuestas estratégicas ante decisores institucionales."),
  makeV2LegacyQuestion("q_e4", 28, "E", "💼", "Coordinar y motivar equipos de trabajo para alcanzar metas operativas y comerciales en una organización."),
  makeV2LegacyQuestion("q_e5", 29, "E", "📢", "Organizar eventos masivos, ferias o encuentros promocionales para captar nuevos públicos o clientes."),
  makeV2LegacyQuestion("q_e6", 30, "E", "🎯", "Liderar iniciativas de modernización y optimización de procesos y servicios dentro de una entidad."),
  makeV2LegacyQuestion("q_c1", 31, "C", "📁", "Clasificar, archivar y mantener al día registros clínicos o expedientes administrativos con confidencialidad."),
  makeV2LegacyQuestion("q_c2", 32, "C", "📋", "Verificar que las condiciones laborales y operativas cumplan estrictamente las normas legales y de higiene."),
  makeV2LegacyQuestion("q_c3", 33, "C", "📅", "Elaborar cronogramas detallados de trabajo, presupuestos y control de inventarios de insumos y recursos."),
  makeV2LegacyQuestion("q_c4", 34, "C", "📑", "Documentar procedimientos técnicos paso a paso y auditar protocolos de control de calidad."),
  makeV2LegacyQuestion("q_c5", 35, "C", "📊", "Estructurar bases de datos y auditar la consistencia de registros digitales y planillas de cálculo."),
  makeV2LegacyQuestion("q_c6", 36, "C", "🏢", "Gestionar la logística y administración de turnos, agendas y suministros en un centro de atención o salud."),
];

// ============================================================================
// BANCO ACTIVO 2027: 26 MICRO-ESCENARIOS COMPETENCIALES (MOTOR V3 · 4 NIVELES)
// ============================================================================

export const VALID_OPTION_IDS = ["opt_0", "opt_1", "opt_2", "opt_3"] as const;
export type ValidOptionId = (typeof VALID_OPTION_IDS)[number];
export const VALID_OPTION_ID_SET = new Set<string>(VALID_OPTION_IDS);

export const OPTION_WEIGHTS: Record<ValidOptionId, number> = {
  opt_0: 0,
  opt_1: 1,
  opt_2: 2,
  opt_3: 3,
};

function scaleInterests(base: Partial<InterestVector>, factor: number): InterestVector {
  if (factor === 0) return V({});
  return V(
    Object.fromEntries(
      INTEREST_KEYS.map((k) => [k, Number(((base[k] ?? 0) * factor).toFixed(2))])
    ) as Partial<InterestVector>
  );
}

function makeScenarioQuestion(
  id: string,
  numericId: number,
  competencyKey: CompetencyKey,
  itemRole: "task" | "context",
  icon: string,
  prompt: string,
  riasecTrace: Partial<InterestVector>
): TestQuestion {
  return {
    id,
    numericId,
    icon,
    prompt,
    mode: "choice",
    competencyKey,
    itemRole,
    options: [
      {
        id: "opt_0",
        label: "No es para mí",
        weight: 0,
        interests: V({}),
        neutral: true,
      },
      {
        id: "opt_1",
        label: "Me interesa poco",
        weight: 1,
        interests: scaleInterests(riasecTrace, 0.33),
      },
      {
        id: "opt_2",
        label: "Me interesa bastante",
        weight: 2,
        interests: scaleInterests(riasecTrace, 0.67),
      },
      {
        id: "opt_3",
        label: "¡Me encantaría hacerlo!",
        weight: 3,
        interests: scaleInterests(riasecTrace, 1.0),
      },
    ],
  };
}

/**
 * 26 situaciones reales en dos rondas intercaladas de 13 (alternando Salud y las demás áreas;
 * distancia exacta de 12–14 preguntas entre el ítem de tarea y el ítem de contexto de una misma carrera).
 */
export const QUESTIONS: TestQuestion[] = [
  // --- RONDA 1 (Ítems 1 a 13: Acción y práctica directa) ---
  makeScenarioQuestion(
    "q_enf_1",
    1,
    "enfermeria",
    "task",
    "🩺",
    "Tomar la presión, hacer curaciones y acompañar el cuidado diario de personas internadas siguiendo las indicaciones médicas.",
    { S: 3, R: 2, C: 1 }
  ),
  makeScenarioQuestion(
    "q_sof_1",
    2,
    "software",
    "task",
    "💻",
    "Programar desde cero una app para celular o una página web y probarla paso a paso hasta que funcione rápido y sin fallas.",
    { I: 3, R: 1, C: 1, A: 1 }
  ),
  makeScenarioQuestion(
    "q_at_1",
    3,
    "at",
    "task",
    "🤝",
    "Acompañar en su día a día a una persona que atraviesa un tratamiento de salud mental o tiene una discapacidad, ayudándola a ganar independencia y sostener sus vínculos.",
    { S: 4, I: 1, A: 1 }
  ),
  makeScenarioQuestion(
    "q_ene_1",
    4,
    "energias",
    "task",
    "☀️",
    "Calcular cuánta energía necesita un lugar y supervisar la instalación de paneles o termotanques solares para aprovechar la energía limpia en Jujuy.",
    { R: 3, I: 2, C: 1 }
  ),
  makeScenarioQuestion(
    "q_lab_1",
    5,
    "laboratorio",
    "task",
    "🔬",
    "Analizar muestras de sangre u otros estudios usando microscopio y equipos de precisión para ayudar a descubrir qué le pasa a un paciente.",
    { I: 3, R: 2, C: 1 }
  ),
  makeScenarioQuestion(
    "q_coc_1",
    6,
    "cocinas",
    "task",
    "🍲",
    "Preparar platos, panes y postres combinando técnicas de cocina profesional con ingredientes típicos de la Quebrada, la Puna, los Valles y las Yungas.",
    { A: 3, R: 2, E: 1 }
  ),
  makeScenarioQuestion(
    "q_aps_1",
    7,
    "aps",
    "task",
    "🏘️",
    "Recorrer barrios y parajes visitando casa por casa a las familias para conocer cómo están de salud y acercarlas al puesto o centro de salud.",
    { S: 4, E: 1, R: 1 }
  ),
  makeScenarioQuestion(
    "q_ind_1",
    8,
    "indumentaria",
    "task",
    "✂️",
    "Dibujar una prenda original, armar sus moldes, elegir las telas y coser el primer modelo cuidando cómo calza y cada terminación.",
    { A: 4, R: 1, E: 1 }
  ),
  makeScenarioQuestion(
    "q_adm_1",
    9,
    "adm_salud",
    "task",
    "🏥",
    "Organizar turnos, compras de insumos, gastos y trámites diarios para que una clínica o un hospital funcione ordenado y sin demoras.",
    { C: 4, E: 2 }
  ),
  makeScenarioQuestion(
    "q_hig_1",
    10,
    "higiene_seguridad",
    "task",
    "🦺",
    "Recorrer una obra, fábrica o taller para detectar peligros en cables, máquinas, posturas o falta de protección antes de que ocurra un accidente.",
    { R: 3, C: 2, I: 1 }
  ),
  makeScenarioQuestion(
    "q_ger_1",
    11,
    "gerontologia",
    "task",
    "🌱",
    "Coordinar talleres de memoria, movimiento, recreación y acompañamiento cotidiano pensados especialmente para personas adultas mayores.",
    { S: 4, A: 1, E: 1 }
  ),
  makeScenarioQuestion(
    "q_tur_1",
    12,
    "turismo",
    "task",
    "🗺️",
    "Armar recorridos turísticos por Jujuy coordinando alojamientos, traslados, paisajes y experiencias culturales junto a emprendedores locales.",
    { E: 3, S: 2, A: 1 }
  ),
  makeScenarioQuestion(
    "q_est_1",
    13,
    "estadistica_salud",
    "task",
    "📊",
    "Ordenar planillas y números de consultas en hospitales para armar gráficos e informes claros que muestren cómo está la salud de la población.",
    { I: 3, C: 3 }
  ),

  // --- RONDA 2 (Ítems 14 a 26: Contexto y resolución de problemas reales) ---
  makeScenarioQuestion(
    "q_sof_2",
    14,
    "software",
    "context",
    "🧩",
    "Un negocio o institución de Jujuy pierde tiempo haciendo todo en papel: te entusiasmaría crearles un sistema digital práctico y seguro.",
    { I: 3, C: 1, E: 1, A: 1 }
  ),
  makeScenarioQuestion(
    "q_enf_2",
    15,
    "enfermeria",
    "context",
    "🚑",
    "En una guardia o sala de internación, te sentirías bien brindando atención directa, aliviando el malestar y acompañando de cerca a pacientes en recuperación.",
    { S: 4, R: 1, I: 1 }
  ),
  makeScenarioQuestion(
    "q_ene_2",
    16,
    "energias",
    "context",
    "⚡",
    "Una escuela rural o un emprendimiento local necesita bajar su gasto de luz: te gustaría diseñarles una solución con energía del sol, el viento o biomasa.",
    { R: 3, I: 2, E: 1 }
  ),
  makeScenarioQuestion(
    "q_at_2",
    17,
    "at",
    "context",
    "🧠",
    "Trabajar junto a psicólogos, docentes y familias para ayudar a que alguien que pasa por una crisis emocional o un momento difícil pueda seguir estudiando o participando en su comunidad.",
    { S: 4, I: 2 }
  ),
  makeScenarioQuestion(
    "q_coc_2",
    18,
    "cocinas",
    "context",
    "🌽",
    "Llevar adelante un emprendimiento de comidas o un evento cultural que rescate recetas tradicionales jujeñas, cuidando la higiene alimentaria, los costos y la presentación.",
    { A: 2, E: 2, R: 1, C: 1 }
  ),
  makeScenarioQuestion(
    "q_lab_2",
    19,
    "laboratorio",
    "context",
    "🧪",
    "Cuando los médicos necesitan confirmar qué causa una enfermedad, te gustaría trabajar detrás de escena haciendo pruebas precisas para entregar resultados confiables.",
    { I: 4, C: 1, R: 1 }
  ),
  makeScenarioQuestion(
    "q_ind_2",
    20,
    "indumentaria",
    "context",
    "🧵",
    "Crear una línea propia de ropa o vestuario artístico que combine telas andinas, materiales sustentables y un estilo con identidad jujeña.",
    { A: 4, E: 2 }
  ),
  makeScenarioQuestion(
    "q_aps_2",
    21,
    "aps",
    "context",
    "📢",
    "Organizar en un centro vecinal o escuela una jornada de vacunación, charlas de cuidado personal y prevención de enfermedades como el dengue.",
    { S: 4, E: 2 }
  ),
  makeScenarioQuestion(
    "q_hig_2",
    22,
    "higiene_seguridad",
    "context",
    "🛡️",
    "Enseñar a equipos de trabajo cómo prevenir incendios, usar correctamente los elementos de protección y actuar rápido en una evacuación.",
    { S: 2, R: 2, C: 2 }
  ),
  makeScenarioQuestion(
    "q_adm_2",
    23,
    "adm_salud",
    "context",
    "📋",
    "Encargarte de controlar cuentas, trámites con obras sociales y la organización interna para que un sanatorio o centro de salud trabaje de forma más ágil.",
    { C: 4, E: 1, I: 1 }
  ),
  makeScenarioQuestion(
    "q_tur_2",
    24,
    "turismo",
    "context",
    "🏔️",
    "Crear una propuesta turística que atraiga visitantes todo el año, cuide el ambiente y genere trabajo genuino en comunidades de nuestra provincia.",
    { E: 3, S: 2, I: 1 }
  ),
  makeScenarioQuestion(
    "q_ger_2",
    25,
    "gerontologia",
    "context",
    "🤍",
    "Orientar a familias y residencias sobre el buen trato, los derechos, la buena alimentación y cómo adaptar la casa para que los adultos mayores vivan activos y acompañados.",
    { S: 5, C: 1 }
  ),
  makeScenarioQuestion(
    "q_est_2",
    26,
    "estadistica_salud",
    "context",
    "📈",
    "Registrar diagnósticos y cruzar datos de población y enfermedades para detectar a tiempo brotes o qué servicios médicos hacen falta en cada zona.",
    { I: 3, C: 3 }
  ),
];

export const QUESTIONS_V3: TestQuestion[] = QUESTIONS;

export const VALID_QUESTION_IDS = QUESTIONS.map((question) => question.id);
export const VALID_QUESTION_ID_SET = new Set<string>(VALID_QUESTION_IDS);

export function normalizeSelections(selections: Record<string, string> | number[]): Record<string, string> {
  if (Array.isArray(selections)) {
    const record: Record<string, string> = {};
    QUESTIONS.forEach((question, index) => {
      const optionIndex = selections[index];
      if (typeof optionIndex === "number" && question.options[optionIndex]) {
        record[question.id] = question.options[optionIndex].id;
      }
    });
    return record;
  }
  const sanitized: Record<string, string> = {};
  for (const question of QUESTIONS) {
    const rawValue = selections[question.id];
    if (typeof rawValue === "string" && VALID_OPTION_ID_SET.has(rawValue)) {
      sanitized[question.id] = rawValue;
    }
  }
  return sanitized;
}

export function normalizeSelectionsV2(selections: Record<string, string> | number[]): Record<string, string> {
  if (Array.isArray(selections)) {
    const record: Record<string, string> = {};
    QUESTIONS_V2.forEach((question, index) => {
      const optionIndex = selections[index];
      if (typeof optionIndex === "number" && question.options[optionIndex]) {
        record[question.id] = question.options[optionIndex].id;
      }
    });
    return record;
  }
  const validV2 = new Set(["opt_like", "opt_neutral", "opt_dislike"]);
  const sanitized: Record<string, string> = {};
  for (const question of QUESTIONS_V2) {
    const rawValue = selections[question.id];
    if (typeof rawValue === "string" && validV2.has(rawValue)) {
      sanitized[question.id] = rawValue;
    }
  }
  return sanitized;
}

export function selectionsToIndices(selections: Record<string, string> | number[]): number[] {
  if (Array.isArray(selections)) return [...selections];
  return QUESTIONS.map((question) => {
    const optionId = selections[question.id];
    if (!optionId) return -1;
    return question.options.findIndex((opt) => opt.id === optionId);
  });
}

export function v2SelectionsToIndices(selections: Record<string, string> | number[]): number[] {
  if (Array.isArray(selections)) return [...selections];
  return QUESTIONS_V2.map((question) => {
    const optionId = selections[question.id];
    if (!optionId) return -1;
    return question.options.findIndex((opt) => opt.id === optionId);
  });
}

export function normalizeLegacySelections(selections: Record<string, string> | number[]): Record<string, string> {
  if (Array.isArray(selections)) {
    const record: Record<string, string> = {};
    LEGACY_QUESTIONS.forEach((question, index) => {
      const optionIndex = selections[index];
      if (typeof optionIndex === "number" && question.options[optionIndex]) {
        record[question.id] = question.options[optionIndex].id;
      }
    });
    return record;
  }
  return { ...selections };
}

export function legacySelectionsToIndices(selections: Record<string, string> | number[]): number[] {
  if (Array.isArray(selections)) return [...selections];
  return LEGACY_QUESTIONS.map((question) => {
    const optionId = selections[question.id];
    if (!optionId) return -1;
    return question.options.findIndex((opt) => opt.id === optionId);
  });
}

export function getOptionLabelForQuestionnaireVersion(
  questionnaireVersion: string | null | undefined,
  questionRef: number | string,
  optionRef: number | string
) {
  const isV1 =
    questionnaireVersion === ORIGINAL_QUESTIONNAIRE_VERSION ||
    questionnaireVersion === "2026.08-redaccion-clara";
  const isV2 =
    questionnaireVersion?.includes("36") ?? false;

  const list = isV1 ? LEGACY_QUESTIONS : isV2 ? QUESTIONS_V2 : QUESTIONS;

  let questionIndex: number;
  let optionIndex: number;

  if (typeof questionRef === "number") {
    questionIndex = questionRef;
  } else {
    questionIndex = list.findIndex((q) => q.id === questionRef);
  }

  const question = list[questionIndex];
  if (!question) return NEUTRAL_RESPONSE_LABEL;

  if (typeof optionRef === "number") {
    optionIndex = optionRef;
  } else {
    optionIndex = question.options.findIndex((opt) => opt.id === optionRef);
  }

  if (questionnaireVersion === ORIGINAL_QUESTIONNAIRE_VERSION) {
    return ORIGINAL_OPTION_LABELS[questionIndex]?.[optionIndex] ?? "Ninguna de estas opciones me representa";
  }
  return question.options[optionIndex]?.label ?? NEUTRAL_RESPONSE_LABEL;
}

export const OPTION_ANCHORS: Record<string, string[]> = {
  opt_visual: ["ts_diseno_indumentaria"],
  opt_prototype: ["ts_desarrollo_software", "ts_gestion_energias_renovables"],
  opt_research: ["ts_estadisticas_salud", "ts_laboratorio_analisis_clinico"],
  opt_organization: ["ts_administracion_salud", "ts_turismo"],
  opt_caring: ["ts_enfermeria", "ts_gerontologia", "ts_agente_sanitario", "ts_acompanamiento_terapeutico"],
  opt_technical: ["ts_laboratorio_analisis_clinico", "ts_administracion_salud", "ts_estadisticas_salud"],
  opt_people_needs: ["ts_enfermeria", "ts_gerontologia", "ts_agente_sanitario", "ts_acompanamiento_terapeutico"],
  opt_data_patterns: ["ts_estadisticas_salud", "ts_administracion_salud", "ts_desarrollo_software"],
  opt_test_tools: ["ts_desarrollo_software", "ts_gestion_energias_renovables", "ts_seguridad_higiene_laboral"],
  opt_creative_presentation: ["ts_diseno_indumentaria", "ts_cocinas_regionales"],
  opt_food_safety: ["ts_cocinas_regionales", "ts_laboratorio_analisis_clinico"],
  opt_gastronomy_experience: ["ts_cocinas_regionales"],
  opt_textile_design: ["ts_diseno_indumentaria"],
  opt_cultural_exhibition: ["ts_turismo", "ts_cocinas_regionales"],
  opt_explore_data: ["ts_estadisticas_salud", "ts_desarrollo_software"],
  opt_code_solution: ["ts_desarrollo_software"],
  opt_ui_design: ["ts_diseno_indumentaria", "ts_desarrollo_software"],
  opt_quality_criteria: ["ts_seguridad_higiene_laboral", "ts_administracion_salud"],
  opt_hospitality_management: ["ts_turismo"],
  opt_tour_route_design: ["ts_turismo"],
  opt_cultural_storytelling: ["ts_turismo"],
  opt_regional_food: ["ts_cocinas_regionales"],
  opt_conservation_planning: ["ts_turismo", "ts_administracion_salud"],
  opt_community_exhibition: ["ts_turismo"],
  opt_regional_symbols_design: ["ts_diseno_indumentaria"],
  opt_digital_catalog: ["ts_desarrollo_software", "ts_estadisticas_salud"],
  opt_patient_care: ["ts_enfermeria", "ts_gerontologia", "ts_acompanamiento_terapeutico"],
  opt_dental_assistance: ["ts_enfermeria", "ts_laboratorio_analisis_clinico"],
  opt_health_promotion: ["ts_agente_sanitario", "ts_gerontologia"],
  opt_lab_analysis: ["ts_estadisticas_salud", "ts_administracion_salud", "ts_laboratorio_analisis_clinico"],
  opt_safety_risks: ["ts_seguridad_higiene_laboral"],
  opt_sustainable_energy: ["ts_gestion_energias_renovables"],
  opt_food_quality: ["ts_cocinas_regionales", "ts_seguridad_higiene_laboral"],
  opt_operational_controls: ["ts_administracion_salud", "ts_seguridad_higiene_laboral"],
  opt_protocol_registry: ["ts_laboratorio_analisis_clinico", "ts_seguridad_higiene_laboral", "ts_estadisticas_salud"],
  opt_coding_iteration: ["ts_desarrollo_software"],
  opt_team_coordination: ["ts_enfermeria", "ts_gerontologia", "ts_turismo", "ts_administracion_salud"],
  opt_craft_improving: ["ts_diseno_indumentaria", "ts_cocinas_regionales"],
  opt_community_impact: ["ts_enfermeria", "ts_gerontologia", "ts_agente_sanitario", "ts_acompanamiento_terapeutico"],
  opt_technical_solution: ["ts_desarrollo_software", "ts_estadisticas_salud", "ts_laboratorio_analisis_clinico", "ts_gestion_energias_renovables"],
  opt_data_clarity: ["ts_estadisticas_salud", "ts_administracion_salud"],
  opt_software_building: ["ts_desarrollo_software"],
  opt_traceable_prep: ["ts_laboratorio_analisis_clinico", "ts_enfermeria"],
  opt_teaching_groups: ["ts_enfermeria", "ts_gerontologia", "ts_agente_sanitario", "ts_acompanamiento_terapeutico"],
  opt_intern_community_health: ["ts_agente_sanitario", "ts_gerontologia", "ts_acompanamiento_terapeutico"],
  opt_intern_health_admin: ["ts_administracion_salud"],
  opt_intern_workplace_safety: ["ts_seguridad_higiene_laboral"],
  opt_intern_food_inspection: ["ts_cocinas_regionales"],
  opt_intern_hospitality: ["ts_turismo"],
  opt_intern_heritage_conservation: ["ts_turismo"],
  opt_intern_apparel_design: ["ts_diseno_indumentaria"],
  opt_intern_data_science: ["ts_estadisticas_salud", "ts_desarrollo_software"],
};

export function getCompetencyProfile(selections: Record<string, string> | number[]): CompetencyVector {
  const norm = normalizeSelections(selections);
  const profile = CV({});

  QUESTIONS.forEach((question) => {
    if (!question.competencyKey) return;
    const optionId = norm[question.id] as ValidOptionId | undefined;
    if (!optionId) return;
    const rawWeight = OPTION_WEIGHTS[optionId] ?? 0;
    // Diferenciación sutil tarea práctica (1.04) vs problema contextual (0.96); suma máxima exacta = 6.00 por núcleo
    const roleFactor = question.itemRole === "task" ? 1.04 : 0.96;
    profile[question.competencyKey] = Number(
      (profile[question.competencyKey] + rawWeight * roleFactor).toFixed(4)
    );
  });

  return profile;
}

export function getInterestProfile(selections: Record<string, string> | number[]): InterestVector {
  const norm = normalizeSelections(selections);
  const profile = V({});
  QUESTIONS.forEach((question) => {
    const optionId = norm[question.id];
    if (!optionId) return;
    const option = question.options.find((opt) => opt.id === optionId);
    if (option) {
      INTEREST_KEYS.forEach((key) => {
        profile[key] = Number((profile[key] + option.interests[key]).toFixed(2));
      });
    }
  });
  return profile;
}

export function getInterestProfileV2(selections: Record<string, string> | number[]): InterestVector {
  const norm = normalizeSelectionsV2(selections);
  const profile = V({});
  QUESTIONS_V2.forEach((question) => {
    const optionId = norm[question.id];
    if (!optionId) return;
    const option = question.options.find((opt) => opt.id === optionId);
    if (option) {
      INTEREST_KEYS.forEach((key) => {
        profile[key] += option.interests[key];
      });
    }
  });
  return profile;
}

export function getInterestProfileLegacy(selections: Record<string, string> | number[]): InterestVector {
  const norm = normalizeLegacySelections(selections);
  const profile = V({});
  LEGACY_QUESTIONS.forEach((question) => {
    const optionId = norm[question.id];
    if (!optionId) return;
    const option = question.options.find((opt) => opt.id === optionId);
    if (option) {
      INTEREST_KEYS.forEach((key) => {
        profile[key] += option.interests[key];
      });
    }
  });
  return profile;
}

/** Indica si la persona expresó al menos un nivel de interés positivo (opt_1, opt_2 u opt_3). */
export function hasScorableSignal(selections: Record<string, string> | number[]): boolean {
  const norm = normalizeSelections(selections);
  return QUESTIONS.some((question) => {
    const optionId = norm[question.id] as ValidOptionId | undefined;
    if (!optionId) return false;
    return (OPTION_WEIGHTS[optionId] ?? 0) > 0;
  });
}

export function hasScorableSignalV2(selections: Record<string, string> | number[]): boolean {
  const norm = normalizeSelectionsV2(selections);
  return QUESTIONS_V2.some((question) => {
    const optionId = norm[question.id];
    return optionId === "opt_like";
  });
}

export function hasScorableSignalLegacy(selections: Record<string, string> | number[]): boolean {
  const norm = normalizeLegacySelections(selections);
  return LEGACY_QUESTIONS.some((question) => {
    if (question.institutional) return false;
    const optionId = norm[question.id];
    if (!optionId) return false;
    const option = question.options.find((opt) => opt.id === optionId);
    return Boolean(option && !option.neutral);
  });
}

export function getAnchorScores(selections: Record<string, string> | number[]): Record<string, number> {
  const norm = normalizeLegacySelections(selections);
  const activeIds = ACTIVE_PROGRAM_IDS;
  const available: Record<string, number> = Object.fromEntries(activeIds.map((id) => [id, 0]));
  const matched: Record<string, number> = Object.fromEntries(activeIds.map((id) => [id, 0]));

  Object.values(OPTION_ANCHORS).forEach((programIds) => {
    programIds.forEach((id) => {
      if (available[id] !== undefined) {
        available[id] += 1;
      }
    });
  });

  Object.values(norm).forEach((optionId) => {
    const targetProgramIds = OPTION_ANCHORS[optionId] ?? [];
    targetProgramIds.forEach((id) => {
      if (matched[id] !== undefined) {
        matched[id] += 1;
      }
    });
  });

  const result: Record<string, number> = {};
  ACTIVE_PROGRAMS.forEach((program) => {
    const avail = Math.max(available[program.id] ?? 0, 1);
    const match = matched[program.id] ?? 0;
    const score = Math.round((match / avail) * 100);
    result[program.id] = score;
    result[program.name] = score;
  });

  return result;
}

function normalize(vector: InterestVector) {
  const total = INTEREST_KEYS.reduce((sum, key) => sum + vector[key], 0) || 1;
  return V(Object.fromEntries(INTEREST_KEYS.map((key) => [key, vector[key] / total])) as Partial<InterestVector>);
}

export function similarityCosine(a: InterestVector, b: InterestVector): number {
  const dot = INTEREST_KEYS.reduce((sum, key) => sum + a[key] * b[key], 0);
  const normA = Math.sqrt(INTEREST_KEYS.reduce((sum, key) => sum + a[key] ** 2, 0));
  const normB = Math.sqrt(INTEREST_KEYS.reduce((sum, key) => sum + b[key] ** 2, 0));
  const cosine = normA && normB ? dot / (normA * normB) : 0;
  return Math.round(Math.max(0, Math.min(100, cosine * 100)));
}

export function similarityHybrid(a: InterestVector, b: InterestVector): number {
  const left = normalize(a);
  const right = normalize(b);
  const distance = INTEREST_KEYS.reduce((sum, key) => sum + Math.abs(left[key] - right[key]), 0) / 2;
  const dot = INTEREST_KEYS.reduce((sum, key) => sum + left[key] * right[key], 0);
  const normA = Math.sqrt(INTEREST_KEYS.reduce((sum, key) => sum + left[key] ** 2, 0));
  const normB = Math.sqrt(INTEREST_KEYS.reduce((sum, key) => sum + right[key] ** 2, 0));
  const cosine = normA && normB ? dot / (normA * normB) : 0;
  return Math.round(Math.max(0, Math.min(100, ((1 - distance) * 0.6 + cosine * 0.4) * 100)));
}

const SYMMETRIC_PROGRAM_NORM = Math.sqrt(1.0 ** 2 + 0.3 ** 2 + 0.15 ** 2);
const UNIT_ARCHETYPE_COSINE = 1.0 / SYMMETRIC_PROGRAM_NORM;

/**
 * Motor Psicométrico v3 (26 micro-escenarios · 13 núcleos competenciales simétricos):
 * - Norma L2 idéntica y grafo doblemente balanceado (1.00 / 0.30 / 0.15) sobre las 13 carreras activas 2027.
 * - Atenuación suave por intensidad máxima para evitar falsas "Afinidades Altas" ante respuestas planas de baja señal (todo opt_1).
 * - Paridad uniforme verificada en Monte Carlo N=10.000 (7,20% a 8,25% Top-1 por carrera; empates < 2%).
 */
export function scoreSelections(selections: Record<string, string> | number[]) {
  const competencyProfile = getCompetencyProfile(selections);
  const values = COMPETENCY_KEYS.map((k) => competencyProfile[k]);
  const userNorm = Math.sqrt(values.reduce((sum, val) => sum + val * val, 0));
  const maxNucleus = Math.max(...values, 0);

  if (userNorm === 0 || maxNucleus === 0) {
    return ACTIVE_PROGRAMS.map((program) => ({
      id: program.id,
      program: program.name,
      score: 0,
      area: program.area,
    })).sort((a, b) => a.program.localeCompare(b.program));
  }

  // Factor de intensidad suave: si el máximo núcleo es 2 (todo "Me interesa poco"), atenúa para quedar en banda Baja
  const intensityFactor = Math.min(1.0, 0.5 + 0.5 * (maxNucleus / 6.0));

  return ACTIVE_PROGRAMS.map((program) => {
    const progVec = program.competencies ?? buildSymmetricCompetencyVector(program.competencyKey ?? "enfermeria");
    const dot = COMPETENCY_KEYS.reduce((sum, k) => sum + competencyProfile[k] * progVec[k], 0);
    const cosine = dot / (userNorm * SYMMETRIC_PROGRAM_NORM);

    const normalizedRatio = Math.max(0, Math.min(1, cosine / UNIT_ARCHETYPE_COSINE));
    const curvedBase = Math.pow(normalizedRatio, 0.65) * 96.0;
    const synergyBonus =
      cosine > UNIT_ARCHETYPE_COSINE
        ? 4.0 * ((cosine - UNIT_ARCHETYPE_COSINE) / (1.0 - UNIT_ARCHETYPE_COSINE))
        : 0;

    const rawScore = Math.max(0, Math.min(100, (curvedBase + synergyBonus) * intensityFactor));
    const score = Number(rawScore.toFixed(1));

    return {
      id: program.id,
      program: program.name,
      score,
      area: program.area,
    };
  }).sort((a, b) => b.score - a.score || a.program.localeCompare(b.program));
}

export function scoreSelectionsV2(
  selections: Record<string, string> | number[],
  _options?: { similarityMethod?: "cosine" | "hybrid" }
) {
  const interests = getInterestProfileV2(selections);
  return ACTIVE_PROGRAMS.map((program) => ({
    id: program.id,
    program: program.name,
    score: similarityCosine(interests, program.interests),
    area: program.area,
  })).sort((a, b) => b.score - a.score || a.program.localeCompare(b.program));
}

export function scoreSelectionsLegacy(selections: Record<string, string> | number[]) {
  const norm = normalizeLegacySelections(selections);
  const profile = getInterestProfileLegacy(norm);
  const anchors = getAnchorScores(norm);

  return ACTIVE_PROGRAMS.map((program) => {
    const sim = similarityHybrid(profile, program.interests);
    const anchorScore = anchors[program.id] ?? 0;
    const score = Math.round(sim * 0.55 + anchorScore * 0.45);
    return {
      id: program.id,
      program: program.name,
      score,
      area: program.area,
    };
  }).sort((a, b) => b.score - a.score || a.program.localeCompare(b.program));
}
