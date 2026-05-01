import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

interface QSeed {
  prompt: string;
  a: { text: string; emoji?: string };
  b: { text: string; emoji?: string };
}

interface QuestionnaireSeed {
  slug: string;
  title: string;
  category: string;
  emoji: string;
  description: string;
  questions: QSeed[];
}

const QUESTIONNAIRES: QuestionnaireSeed[] = [
  {
    slug: 'food-basics',
    title: 'Bouffe : tes bases',
    category: 'Nourriture',
    emoji: '🍕',
    description: "Les questions essentielles pour cerner ton profil culinaire.",
    questions: [
      { prompt: 'Au resto, tu choisis :', a: { text: 'Pizza', emoji: '🍕' }, b: { text: 'Burger', emoji: '🍔' } },
      { prompt: 'Petit-déj idéal :', a: { text: 'Sucré', emoji: '🥐' }, b: { text: 'Salé', emoji: '🥓' } },
      { prompt: 'Plat préféré :', a: { text: 'Italien', emoji: '🍝' }, b: { text: 'Asiatique', emoji: '🍜' } },
      { prompt: 'Café ou thé :', a: { text: 'Café', emoji: '☕' }, b: { text: 'Thé', emoji: '🍵' } },
      { prompt: 'Dessert :', a: { text: 'Chocolat', emoji: '🍫' }, b: { text: 'Fruits', emoji: '🍓' } },
      { prompt: 'Alcool de soirée :', a: { text: 'Bière', emoji: '🍺' }, b: { text: 'Vin', emoji: '🍷' } },
      { prompt: 'Cuisine maison ou livraison :', a: { text: 'Maison', emoji: '👨‍🍳' }, b: { text: 'Livraison', emoji: '🛵' } },
    ],
  },
  {
    slug: 'sport-mood',
    title: 'Sport : ton mood',
    category: 'Sport',
    emoji: '⚽',
    description: "Comment tu vis le sport.",
    questions: [
      { prompt: 'Tu préfères :', a: { text: 'Sport en équipe', emoji: '⚽' }, b: { text: 'Sport solo', emoji: '🏃' } },
      { prompt: 'Plutôt :', a: { text: 'Outdoor', emoji: '🏔️' }, b: { text: 'Salle', emoji: '🏋️' } },
      { prompt: 'Cardio ou muscu :', a: { text: 'Cardio', emoji: '🏃' }, b: { text: 'Muscu', emoji: '💪' } },
      { prompt: 'Tu préfères :', a: { text: 'Foot', emoji: '⚽' }, b: { text: 'Basket', emoji: '🏀' } },
      { prompt: 'Vacances actives :', a: { text: 'Ski', emoji: '⛷️' }, b: { text: 'Surf', emoji: '🏄' } },
      { prompt: 'Tu te lèves tôt pour :', a: { text: 'Courir', emoji: '🏃' }, b: { text: 'Dormir', emoji: '😴' } },
    ],
  },
  {
    slug: 'cars-style',
    title: 'Voitures : ton style',
    category: 'Voiture',
    emoji: '🚗',
    description: "Quel conducteur tu es vraiment.",
    questions: [
      { prompt: 'Tu choisis :', a: { text: 'Sportive', emoji: '🏎️' }, b: { text: 'SUV', emoji: '🚙' } },
      { prompt: 'Énergie :', a: { text: 'Électrique', emoji: '🔌' }, b: { text: 'Thermique', emoji: '⛽' } },
      { prompt: 'Boîte :', a: { text: 'Manuelle', emoji: '🕹️' }, b: { text: 'Automatique', emoji: '⚙️' } },
      { prompt: 'Couleur :', a: { text: 'Sombre', emoji: '⚫' }, b: { text: 'Claire', emoji: '⚪' } },
      { prompt: 'Conduite :', a: { text: 'Sportive', emoji: '🏁' }, b: { text: 'Tranquille', emoji: '🌿' } },
      { prompt: 'Road trip :', a: { text: 'Cabriolet', emoji: '🚗' }, b: { text: 'Van', emoji: '🚐' } },
    ],
  },
  {
    slug: 'travel-vibes',
    title: 'Voyages : tes vibes',
    category: 'Voyage',
    emoji: '✈️',
    description: "Ton ADN voyageur.",
    questions: [
      { prompt: 'Destination idéale :', a: { text: 'Plage', emoji: '🏖️' }, b: { text: 'Montagne', emoji: '🏔️' } },
      { prompt: 'Voyage :', a: { text: 'Organisé', emoji: '🗺️' }, b: { text: 'À l\'aventure', emoji: '🎒' } },
      { prompt: 'Plutôt :', a: { text: 'Ville', emoji: '🏙️' }, b: { text: 'Campagne', emoji: '🌾' } },
      { prompt: 'Logement :', a: { text: 'Hôtel', emoji: '🏨' }, b: { text: 'Airbnb', emoji: '🏡' } },
      { prompt: 'En vacances :', a: { text: 'Repos', emoji: '🛌' }, b: { text: 'Activités', emoji: '🚵' } },
      { prompt: 'Continent rêvé :', a: { text: 'Asie', emoji: '🗾' }, b: { text: 'Amérique', emoji: '🗽' } },
      { prompt: 'Voyage :', a: { text: 'Solo', emoji: '🧍' }, b: { text: 'En groupe', emoji: '👯' } },
    ],
  },
  {
    slug: 'music-taste',
    title: 'Musique : tes goûts',
    category: 'Musique',
    emoji: '🎵',
    description: "Ce qui passe en boucle dans tes oreilles.",
    questions: [
      { prompt: 'Tu écoutes plutôt :', a: { text: 'Rap', emoji: '🎤' }, b: { text: 'Rock', emoji: '🎸' } },
      { prompt: 'Préférence :', a: { text: 'Pop', emoji: '✨' }, b: { text: 'Électro', emoji: '🎧' } },
      { prompt: 'Concert :', a: { text: 'Festival', emoji: '🎪' }, b: { text: 'Salle intime', emoji: '🎙️' } },
      { prompt: 'Soirée :', a: { text: 'Club', emoji: '💃' }, b: { text: 'Bar', emoji: '🍻' } },
      { prompt: 'Tu préfères :', a: { text: 'Vinyle', emoji: '💿' }, b: { text: 'Streaming', emoji: '📱' } },
      { prompt: 'Style :', a: { text: 'Classique', emoji: '🎻' }, b: { text: 'Moderne', emoji: '🎚️' } },
    ],
  },
  {
    slug: 'cinema-screens',
    title: 'Cinéma & séries',
    category: 'Cinéma',
    emoji: '🎬',
    description: "Tes habitudes devant un écran.",
    questions: [
      { prompt: 'Tu regardes plutôt :', a: { text: 'Films', emoji: '🎬' }, b: { text: 'Séries', emoji: '📺' } },
      { prompt: 'Genre préféré :', a: { text: 'Action', emoji: '💥' }, b: { text: 'Comédie', emoji: '😂' } },
      { prompt: 'Tu kiffes :', a: { text: 'Marvel', emoji: '🦸' }, b: { text: 'DC', emoji: '🦇' } },
      { prompt: 'Soir film :', a: { text: 'Cinéma', emoji: '🎟️' }, b: { text: 'Canapé', emoji: '🛋️' } },
      { prompt: 'Univers :', a: { text: 'Star Wars', emoji: '⚔️' }, b: { text: 'Harry Potter', emoji: '🪄' } },
      { prompt: 'Tu préfères :', a: { text: 'VO', emoji: '🌍' }, b: { text: 'VF', emoji: '🇫🇷' } },
    ],
  },
  {
    slug: 'lifestyle-habits',
    title: 'Style de vie',
    category: 'Lifestyle',
    emoji: '🌱',
    description: "Comment tu vis au quotidien.",
    questions: [
      { prompt: 'Plutôt :', a: { text: 'Lève-tôt', emoji: '🌅' }, b: { text: 'Couche-tard', emoji: '🌙' } },
      { prompt: 'Tu préfères :', a: { text: 'Café avec amis', emoji: '👫' }, b: { text: 'Soirée chez toi', emoji: '🏡' } },
      { prompt: 'Argent :', a: { text: 'Économe', emoji: '🏦' }, b: { text: 'Dépensier', emoji: '💸' } },
      { prompt: 'Vie :', a: { text: 'Routine', emoji: '🔄' }, b: { text: 'Spontané', emoji: '🎲' } },
      { prompt: 'Réseau :', a: { text: 'Très actif', emoji: '📱' }, b: { text: 'Discret', emoji: '🔇' } },
      { prompt: 'Travail :', a: { text: 'Bureau', emoji: '🏢' }, b: { text: 'Télétravail', emoji: '💻' } },
      { prompt: 'Tu préfères :', a: { text: 'Hiver', emoji: '❄️' }, b: { text: 'Été', emoji: '☀️' } },
    ],
  },
  {
    slug: 'animals',
    title: 'Animaux',
    category: 'Animaux',
    emoji: '🐾',
    description: "Team poils, plumes ou écailles ?",
    questions: [
      { prompt: 'Team :', a: { text: 'Chien', emoji: '🐶' }, b: { text: 'Chat', emoji: '🐱' } },
      { prompt: 'Tu préfères :', a: { text: 'Petit chien', emoji: '🐕' }, b: { text: 'Grand chien', emoji: '🐕‍🦺' } },
      { prompt: 'À la maison :', a: { text: 'Animal', emoji: '🐾' }, b: { text: 'Pas d\'animal', emoji: '🚫' } },
      { prompt: 'Préférence :', a: { text: 'Animaux sauvages', emoji: '🦁' }, b: { text: 'Animaux marins', emoji: '🐬' } },
      { prompt: 'Zoo ou aquarium :', a: { text: 'Zoo', emoji: '🦒' }, b: { text: 'Aquarium', emoji: '🐠' } },
    ],
  },
  {
    slug: 'hobbies',
    title: 'Loisirs',
    category: 'Loisirs',
    emoji: '🎮',
    description: "Ce qui t'occupe vraiment quand t'as du temps libre.",
    questions: [
      { prompt: 'Tu préfères :', a: { text: 'Lire', emoji: '📚' }, b: { text: 'Jeux vidéo', emoji: '🎮' } },
      { prompt: 'Tu choisis :', a: { text: 'Concert', emoji: '🎤' }, b: { text: 'Musée', emoji: '🖼️' } },
      { prompt: 'Cuisine ou jardinage :', a: { text: 'Cuisine', emoji: '🍳' }, b: { text: 'Jardinage', emoji: '🌱' } },
      { prompt: 'Activité :', a: { text: 'Créative', emoji: '🎨' }, b: { text: 'Sportive', emoji: '🏃' } },
      { prompt: 'Soirée jeux :', a: { text: 'Société', emoji: '🎲' }, b: { text: 'Vidéo', emoji: '🎮' } },
      { prompt: 'Tu préfères :', a: { text: 'Photo', emoji: '📷' }, b: { text: 'Vidéo', emoji: '🎥' } },
    ],
  },
  {
    slug: 'personality-core',
    title: 'Personnalité : le cœur',
    category: 'Personnalité',
    emoji: '🧠',
    description: "Pour cerner qui tu es, vraiment.",
    questions: [
      { prompt: 'Tu es plutôt :', a: { text: 'Introverti', emoji: '🤫' }, b: { text: 'Extraverti', emoji: '🎉' } },
      { prompt: 'Décision :', a: { text: 'Logique', emoji: '🧮' }, b: { text: 'Émotion', emoji: '❤️' } },
      { prompt: 'Tu préfères :', a: { text: 'Planifier', emoji: '📅' }, b: { text: 'Improviser', emoji: '🎲' } },
      { prompt: 'En groupe :', a: { text: 'Leader', emoji: '👑' }, b: { text: 'Suiveur', emoji: '🤝' } },
      { prompt: 'Conflit :', a: { text: 'Affronter', emoji: '⚔️' }, b: { text: 'Éviter', emoji: '🕊️' } },
      { prompt: 'Tu donnes :', a: { text: 'Beaucoup d\'avance', emoji: '⏰' }, b: { text: 'Au dernier moment', emoji: '⏳' } },
      { prompt: 'Idéal :', a: { text: 'Stabilité', emoji: '🏠' }, b: { text: 'Aventure', emoji: '🌍' } },
      { prompt: 'Tu écoutes plus :', a: { text: 'Tête', emoji: '🧠' }, b: { text: 'Cœur', emoji: '💖' } },
    ],
  },
];

async function main() {
  console.log('[seed] starting...');

  for (const q of QUESTIONNAIRES) {
    const existing = await prisma.questionnaire.findUnique({ where: { slug: q.slug } });

    if (existing) {
      console.log(`[seed] skip existing questionnaire: ${q.slug}`);
      continue;
    }

    await prisma.questionnaire.create({
      data: {
        slug: q.slug,
        title: q.title,
        category: q.category,
        emoji: q.emoji,
        description: q.description,
        order: QUESTIONNAIRES.indexOf(q),
        questions: {
          create: q.questions.map((qu, i) => ({
            order: i,
            prompt: qu.prompt,
            optionAText: qu.a.text,
            optionAEmoji: qu.a.emoji,
            optionBText: qu.b.text,
            optionBEmoji: qu.b.emoji,
          })),
        },
      },
    });

    console.log(`[seed] created ${q.slug} (${q.questions.length} questions)`);
  }

  const count = await prisma.questionnaire.count();
  console.log(`[seed] done. Total questionnaires: ${count}`);
}

main()
  .catch((e) => {
    console.error('[seed] error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
