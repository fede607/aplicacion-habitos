/**
 * Biblioteca de ejercicios por grupo muscular: los 3 mejores de cada músculo según el vídeo
 * «Top 3 Exercises For Every Muscle» (Dr. Mike Israetel con Jesse James West), con la técnica
 * explicada en nuestras palabras. Es una guía para consultar y para anotar series: NO cambia
 * el plan automático (ese sigue saliendo de `library.ts`).
 */

export type CatalogExercise = {
  name: string;
  equipment: string;
  /** Claves de técnica, en orden de importancia. */
  tips: string[];
  advanced?: boolean;
};

export type MuscleGroup = {
  id: string;
  name: string;
  emoji: string;
  /** false = el vídeo no lo trata: se usan los ejercicios que ya tenía la app. */
  fromVideo: boolean;
  note?: string;
  exercises: CatalogExercise[];
};

export const CATALOG_SOURCE = {
  title: "Top 3 Exercises For Every Muscle",
  authors: "Dr. Mike Israetel y Jesse James West",
  url: "https://www.youtube.com/watch?v=CUY0YJPeZpw",
};

export const EXERCISE_CATALOG: MuscleGroup[] = [
  {
    id: "pecho",
    name: "Pecho",
    emoji: "🫁",
    fromVideo: true,
    note: "El press de banca con barra también es de los mejores; no sale aquí porque ya lo conoce todo el mundo.",
    exercises: [
      {
        name: "Press inclinado bajo con mancuernas",
        equipment: "Mancuernas y banco",
        tips: [
          "Banco poco inclinado (unos 15-30º): trabaja el pecho entero, de arriba abajo.",
          "Baja hasta que la parte interior de las mancuernas llegue a la altura de los bíceps.",
          "Aguanta 1 s abajo en cada repetición y empuja arriba y hacia dentro.",
        ],
      },
      {
        name: "Aperturas con mancuernas en banco plano",
        equipment: "Mancuernas y banco",
        tips: [
          "Codos algo flexionados y pecho alto todo el rato.",
          "Baja lento hasta notar un estiramiento fuerte en el pecho, pero sin perder fuerza: ese es tu tope.",
          "Sube como si abrazaras un árbol.",
        ],
      },
      {
        name: "Flexiones en déficit",
        equipment: "Peso corporal (manos sobre mancuernas o discos)",
        tips: [
          "Apoya las manos en mancuernas o discos para poder bajar más que el suelo.",
          "Culo un poco arriba: carga más la parte alta del pecho.",
          "Baja muy hondo con los codos algo abiertos, pausa abajo y sube sólo 2/3 para cansarlo antes.",
        ],
      },
    ],
  },
  {
    id: "espalda",
    name: "Espalda",
    emoji: "🔙",
    fromVideo: true,
    exercises: [
      {
        name: "Pullover en polea con brazos rectos",
        equipment: "Polea alta",
        tips: [
          "Inclínate hacia delante con el pecho alto hasta quedar casi paralelo al suelo.",
          "Arriba deja que los brazos suban del todo: es donde más se estira el dorsal.",
          "Lleva la barra hacia los muslos sin doblar los codos y vuelve lento.",
        ],
      },
      {
        name: "Dominadas",
        equipment: "Barra de dominadas",
        tips: [
          "Abajo cuelga del todo: el estiramiento completo es clave para crecer.",
          "No hay un agarre perfecto: neutro, supino, ancho o medio valen; ve variando.",
          "Si aún no llegas, usa goma elástica o máquina asistida.",
        ],
      },
      {
        name: "Remo con barra en déficit",
        equipment: "Barra",
        advanced: true,
        tips: [
          "Inclínate como en un peso muerto rumano: culo atrás, espalda plana y pecho apuntando al frente.",
          "Toca el suelo con la barra en cada repetición (sube los discos si no llegas con la espalda recta).",
          "Tira hacia el ombligo. Con poco peso ya cansa mucho: prioriza el estiramiento.",
        ],
      },
    ],
  },
  {
    id: "hombros",
    name: "Hombros",
    emoji: "🏔️",
    fromVideo: true,
    note: "Si entrenas bien el hombro, los trapecios ya trabajan: no hacen falta encogimientos aparte.",
    exercises: [
      {
        name: "Elevaciones laterales sentado",
        equipment: "Mancuernas",
        tips: [
          "Sube hasta justo por encima de la horizontal y para un instante arriba.",
          "Baja lento notando que el esfuerzo lo hace el hombro, sin rebotes.",
        ],
      },
      {
        name: "Elevaciones laterales de recorrido completo",
        equipment: "Mancuernas",
        tips: [
          "No pares en la horizontal: sigue hasta unos 45º por encima del hombro.",
          "Controla la bajada en todo el recorrido.",
          "Gira las muñecas como si vaciaras un vaso al subir.",
        ],
      },
      {
        name: "Face pull en polea",
        equipment: "Polea a la altura de la cadera",
        tips: [
          "Empieza con los brazos estirados para notar el estiramiento.",
          "Lleva los codos arriba y atrás, por detrás de las orejas.",
          "Aguanta 1 s arriba apretando y suelta despacio.",
        ],
      },
    ],
  },
  {
    id: "biceps",
    name: "Bíceps",
    emoji: "💪",
    fromVideo: true,
    exercises: [
      {
        name: "Curl tumbado con mancuernas (brazos hacia atrás)",
        equipment: "Mancuernas y banco declinado o plano",
        tips: [
          "Túmbate con los brazos colgando hacia los talones, pegados al banco: estiramiento máximo.",
          "Pausa abajo y sube sin separar los brazos del cuerpo.",
          "Pecho arriba durante todo el movimiento.",
        ],
      },
      {
        name: "Curl inclinado con mancuernas",
        equipment: "Mancuernas y banco inclinado",
        tips: [
          "Coge la mancuerna por el extremo interior y sube con los meñiques hacia arriba.",
          "Mantén ese giro de muñeca todo el recorrido.",
        ],
      },
      {
        name: "Curl en polea alta (tipo Superman)",
        equipment: "Dos poleas altas",
        tips: [
          "Poleas a la altura de los hombros o más, brazos en cruz.",
          "Dobla los codos llevando las manos hacia la cabeza sin bajar los brazos.",
        ],
      },
    ],
  },
  {
    id: "triceps",
    name: "Tríceps",
    emoji: "🔱",
    fromVideo: true,
    exercises: [
      {
        name: "Extensión de tríceps sobre la cabeza sentado",
        equipment: "Mancuerna o polea",
        tips: [
          "Codos hacia delante y hacia dentro todo el rato: es lo más difícil y lo más importante.",
          "Baja todo lo que puedas detrás de la cabeza, pausa sin rebotar y sube del todo.",
        ],
      },
      {
        name: "Press francés con barra Z",
        equipment: "Barra Z y banco",
        tips: [
          "Tumbado, baja la barra por detrás de la cabeza para estirar más el tríceps.",
          "Sube controlando; el peso no se suelta en ningún momento.",
        ],
      },
      {
        name: "Fondos en máquina (o paralelas)",
        equipment: "Máquina de fondos o paralelas",
        tips: [
          "Pecho vertical y codos viajando hacia atrás al bajar.",
          "Baja hasta que los pulgares casi toquen los hombros.",
          "Agarre estrecho = más tríceps. Usa asistencia si hace falta.",
        ],
      },
    ],
  },
  {
    id: "cuadriceps",
    name: "Cuádriceps",
    emoji: "🦵",
    fromVideo: true,
    exercises: [
      {
        name: "Sentadilla con barra alta y talones elevados",
        equipment: "Barra y discos bajo los talones",
        tips: [
          "Talones sobre discos (o zapatillas de halterofilia) para que las rodillas vayan más adelante.",
          "Pecho lo más vertical posible y barra alta en la espalda.",
          "Baja hasta abajo, pausa y sube sólo 2/3 para mantener la tensión en el cuádriceps.",
        ],
      },
      {
        name: "Sentadilla hack (o prensa)",
        equipment: "Máquina hack o prensa",
        tips: [
          "Pies bajos en la plataforma y puntas un poco hacia fuera.",
          "Empuja con los talones. La prensa y la sentadilla con cinturón valen igual.",
        ],
      },
      {
        name: "Nordic inverso",
        equipment: "Peso corporal",
        advanced: true,
        tips: [
          "De rodillas, torso recto como una tabla de las rodillas a la cabeza.",
          "Échate hacia atrás despacio controlando y vuelve a subir.",
          "Si cuesta, que alguien te ayude sólo en la subida.",
        ],
      },
    ],
  },
  {
    id: "gluteos",
    name: "Glúteos",
    emoji: "🍑",
    fromVideo: true,
    exercises: [
      {
        name: "Zancada en Smith con pie delantero elevado",
        equipment: "Máquina Smith y un disco o step",
        tips: [
          "Pie de delante sobre un disco o step para bajar más y estirar el glúteo.",
          "Lleva la cadera bien atrás y baja suave; la pierna de atrás sólo acompaña.",
          "Con buena técnica sobra peso: no hace falta cargar mucho.",
        ],
      },
      {
        name: "Hip thrust (máquina, barra o mancuerna)",
        equipment: "Máquina, barra o mancuerna",
        tips: [
          "Arriba sube la cadera del todo y aguanta 1 s apretando en cada repetición.",
          "Baja despacio; nada de rebotes cortos con mucho peso.",
        ],
      },
      {
        name: "Sentadilla llevando la cadera atrás (pies abiertos)",
        equipment: "Barra o mancuerna",
        tips: [
          "Pies algo más abiertos que los hombros y puntas bastante hacia fuera.",
          "Lleva el culo atrás todo el rato: las rodillas no pasan de las puntas.",
          "Baja hondo, pausa y sube.",
        ],
      },
    ],
  },
  {
    id: "isquios",
    name: "Isquiotibiales",
    emoji: "🦿",
    fromVideo: true,
    note: "Con un ejercicio de cadera (peso muerto) y uno de curl a la semana ya vas sobrado.",
    exercises: [
      {
        name: "Peso muerto con piernas rígidas",
        equipment: "Barra o mancuernas",
        tips: [
          "Rodillas casi estiradas, sin bloquearlas del todo.",
          "Culo atrás y arriba, pecho alto y espalda neutra; baja hasta donde llegue tu estiramiento.",
          "Mejor ligero y lento con buen estiramiento que pesado y corto.",
        ],
      },
      {
        name: "Curl femoral sentado",
        equipment: "Máquina",
        tips: [
          "Inclina el tronco hacia delante para estirar más los isquios.",
          "Controla la vuelta. Vale igual que el tumbado: alterna cuando te aburras de uno.",
        ],
      },
      {
        name: "Curl femoral tumbado",
        equipment: "Máquina",
        tips: ["Controla la bajada y no rebotes abajo.", "Cadera pegada al banco todo el tiempo."],
      },
    ],
  },
  {
    id: "gemelos",
    name: "Gemelos",
    emoji: "🦶",
    fromVideo: false,
    note: "El vídeo no los explica: estos son los que ya usa tu plan.",
    exercises: [
      {
        name: "Elevación de talones de pie",
        equipment: "Peso corporal, mancuerna o máquina",
        tips: ["Pausa 1 s arriba.", "Baja lento hasta estirar del todo el gemelo."],
      },
      {
        name: "Elevación de talones sentado (rango cómodo)",
        equipment: "Máquina o mancuerna sobre las rodillas",
        tips: ["Peso sobre las rodillas, sube y baja lento."],
      },
    ],
  },
  {
    id: "abdomen",
    name: "Abdomen",
    emoji: "🧱",
    fromVideo: false,
    note: "El vídeo no lo explica: estos son los que ya usa tu plan.",
    exercises: [
      { name: "Rueda abdominal", equipment: "Rueda", advanced: true, tips: ["Costillas abajo: que la lumbar no se hunda."] },
      { name: "Plancha frontal", equipment: "Peso corporal", tips: ["Sobre antebrazos, aprieta glúteo y abdomen."] },
      { name: "Dead bug", equipment: "Peso corporal", tips: ["Lumbar pegada al suelo todo el tiempo; suelta el aire al estirar."] },
      { name: "Pallof press en polea", equipment: "Polea", tips: ["Resiste el giro: el tronco no se mueve."] },
    ],
  },
];

/** Todos los nombres de la biblioteca (para autocompletar al anotar series). */
export function catalogExerciseNames(): string[] {
  return EXERCISE_CATALOG.flatMap((g) => g.exercises.map((e) => e.name));
}
