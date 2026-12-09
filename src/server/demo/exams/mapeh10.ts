/**
 * MAPEH 10 Reviewer and Exam: 50 items, about a quarter each for Music
 * (20th-century, Afro-Latin American, popular and contemporary Philippine
 * music), Arts (modern art, technology- and media-based art, festivals and
 * theater), Physical Education (fitness, recreation, officiating, dance) and
 * Health (consumer, community and environmental health, drugs, careers).
 */
import type { QuizItem } from "../grade10-quiz";
import { item } from "./common";

export const MAPEH10_EXAM: QuizItem[] = [
  // Music
  item(
    "Which 20th-century style uses short repeated patterns that change slowly?",
    ["Impressionism", "Minimalism", "Baroque", "Romanticism"],
    1,
    "Minimalist music, like that of Philip Glass, repeats short patterns.",
  ),
  item(
    "Claude Debussy is best known for which musical style?",
    ["Impressionism", "Expressionism", "Classical", "Serialism"],
    0,
    "Debussy's music paints moods and colors: Impressionism.",
  ),
  item(
    "Music that has no tonal center, avoiding a home key, is called…",
    ["tonal", "atonal", "pentatonic", "modal"],
    1,
    "Atonal music, as in Schoenberg's works, has no key center.",
  ),
  item(
    'Which composer wrote "The Rite of Spring"?',
    [
      "Igor Stravinsky",
      "Ludwig van Beethoven",
      "Johann Sebastian Bach",
      "Wolfgang Amadeus Mozart",
    ],
    0,
    'Stravinsky\'s "The Rite of Spring" (1913) shocked audiences with its rhythms.',
  ),
  item(
    "Electronic music is produced using…",
    [
      "only wooden instruments",
      "electronic devices like synthesizers and computers",
      "voices only",
      "drums only",
    ],
    1,
    "Electronic music uses synthesizers, computers and recorded sound.",
  ),
  item(
    "Which dance music style came from Cuba and features the clave rhythm?",
    ["Tango", "Salsa", "Waltz", "Polka"],
    1,
    "Salsa grew from Cuban son and uses the clave rhythm.",
  ),
  item(
    "The tango originated in which country?",
    ["Brazil", "Argentina", "Mexico", "Spain"],
    1,
    "The tango began in Buenos Aires, Argentina.",
  ),
  item(
    "Bossa nova, a gentle blend of samba and jazz, comes from…",
    ["Brazil", "Jamaica", "Cuba", "Peru"],
    0,
    "Bossa nova developed in Brazil in the late 1950s.",
  ),
  item(
    "Reggae music, known for its offbeat rhythm, comes from…",
    ["Jamaica", "Argentina", "Philippines", "Japan"],
    0,
    "Reggae comes from Jamaica; Bob Marley made it famous.",
  ),
  item(
    "OPM stands for…",
    [
      "Original Pilipino Music",
      "Old Popular Melodies",
      "Orchestral Philippine Music",
      "Opera Pilipino Musical",
    ],
    0,
    "Original Pilipino Music: popular songs made by Filipino artists.",
  ),
  item(
    'Which Filipino composer wrote the music of the kundiman "Mutya ng Pasig"?',
    ["Nicanor Abelardo", "Ryan Cayabyab", "Lucio San Pedro", "Antonio Molina"],
    0,
    'Nicanor Abelardo composed "Mutya ng Pasig" (lyrics by Deogracias Rosario).',
  ),
  item(
    "Which form of Philippine theater is sung throughout, like a musical play in Filipino?",
    ["Sarswela", "Senakulo", "Moro-moro", "Duplo"],
    0,
    "The sarswela (zarzuela) mixes songs, spoken lines and dance.",
  ),
  item(
    "A song's tempo refers to its…",
    ["loudness", "speed", "pitch", "tone color"],
    1,
    "Tempo is how fast or slow the music goes.",
  ),

  // Arts
  item(
    "Which modern art movement uses geometric shapes and shows objects from many angles at once?",
    ["Cubism", "Impressionism", "Realism", "Baroque"],
    0,
    "Cubism, led by Picasso and Braque, breaks objects into shapes.",
  ),
  item(
    "Which art movement explores dreams and the unconscious mind?",
    ["Surrealism", "Pop Art", "Cubism", "Realism"],
    0,
    "Surrealists like Salvador Dalí painted dreamlike scenes.",
  ),
  item(
    "Pop Art, like Andy Warhol's soup cans, takes its images from…",
    [
      "ancient myths",
      "popular culture and mass media",
      "religious paintings",
      "nature only",
    ],
    1,
    "Pop Art uses ads, comics and everyday products.",
  ),
  item(
    'Who painted "Guernica," a protest against the horrors of war?',
    ["Vincent van Gogh", "Pablo Picasso", "Claude Monet", "Fernando Amorsolo"],
    1,
    'Picasso painted "Guernica" in 1937.',
  ),
  item(
    "Art created with computers and software, such as digital painting, is called…",
    ["digital art", "fresco", "mosaic", "batik"],
    0,
    "Digital art uses technology as its medium.",
  ),
  item(
    "Which is an example of media-based art?",
    [
      "Weaving a banig",
      "A short film or animation",
      "Carving wood",
      "Clay pottery",
    ],
    1,
    "Film, animation and photography are media-based arts.",
  ),
  item(
    "Photography that changes images with software is called…",
    [
      "photo manipulation/editing",
      "silk screen",
      "charcoal drawing",
      "embroidery",
    ],
    0,
    "Photo editing changes images digitally.",
  ),
  item(
    "Which Philippine festival in Cebu honors the Santo Niño with street dancing?",
    ["Panagbenga", "Sinulog", "Kadayawan", "Pahiyas"],
    1,
    "Sinulog in Cebu City honors the Santo Niño.",
  ),
  item(
    "The Panagbenga Festival of Baguio is known as the…",
    [
      "Festival of Flowers",
      "Harvest Festival",
      "Kite Festival",
      "Mask Festival",
    ],
    0,
    'Panagbenga means "season of blooming."',
  ),
  item(
    "The MassKara Festival, known for smiling masks, is held in…",
    ["Davao City", "Bacolod City", "Iloilo City", "Vigan City"],
    1,
    "MassKara is Bacolod's festival of smiling masks.",
  ),
  item(
    "Which is a theatrical form re-enacting the Passion of Christ during Holy Week?",
    ["Senakulo", "Sarswela", "Bodabil", "Balagtasan"],
    0,
    "The senakulo depicts the life, suffering and death of Christ.",
  ),
  item(
    "In theater, the area where actors perform is the…",
    ["lobby", "stage", "box office", "backstage only"],
    1,
    "The stage is where the performance happens.",
  ),
  item(
    "The person who leads the actors and the whole production of a play is the…",
    ["playwright", "director", "audience", "usher"],
    1,
    "The director guides the actors and the production.",
  ),

  // Physical Education
  item(
    "Which fitness component is the ability of the heart and lungs to supply oxygen during long activity?",
    ["Flexibility", "Cardiovascular endurance", "Agility", "Reaction time"],
    1,
    "Cardiovascular endurance lets you keep going in activities like running.",
  ),
  item(
    "The FITT principle stands for…",
    [
      "Frequency, Intensity, Time, Type",
      "Fun, Interest, Teamwork, Training",
      "Food, Intake, Training, Time",
      "Fast, Intense, Tough, Tired",
    ],
    0,
    "FITT guides how often, how hard, how long and what kind of exercise.",
  ),
  item(
    "Which activity mainly develops flexibility?",
    ["Sprinting", "Stretching and yoga", "Weightlifting", "Push-ups"],
    1,
    "Stretching improves the range of motion of joints.",
  ),
  item(
    "What should you do before vigorous exercise to prevent injury?",
    ["Eat a big meal", "Warm up", "Sleep", "Skip water"],
    1,
    "A warm-up prepares the muscles and heart for activity.",
  ),
  item(
    "A sports official who enforces the rules during a basketball game is the…",
    ["coach", "referee", "captain", "scorer"],
    1,
    "The referee enforces the rules on the court.",
  ),
  item(
    "In volleyball, what is the maximum number of touches a team may make before sending the ball over?",
    ["2", "3", "4", "5"],
    1,
    "A team may touch the ball up to three times.",
  ),
  item(
    "Which quality is most important for a sports official?",
    [
      "Bias toward one team",
      "Fairness and good judgment",
      "Loud singing",
      "Playing for a team",
    ],
    1,
    "Officials must be fair, consistent and decisive.",
  ),
  item(
    "Active recreation is best described as…",
    [
      "watching TV all day",
      "physical activities done for enjoyment in free time, like hiking and biking",
      "sleeping",
      "doing homework",
    ],
    1,
    "Active recreation involves movement and is done for fun.",
  ),
  item(
    'The "cha-cha" is an example of which type of dance?',
    ["Folk dance", "Latin American social dance", "Ballet", "Tribal dance"],
    1,
    "The cha-cha is a Latin ballroom (social) dance.",
  ),
  item(
    "Which is a Philippine folk dance using bamboo poles?",
    ["Tinikling", "Waltz", "Tango", "Salsa"],
    0,
    "Dancers step between clapping bamboo poles in the tinikling.",
  ),
  item(
    "Body Mass Index (BMI) is computed as…",
    [
      "height ÷ weight",
      "weight (kg) ÷ height (m)²",
      "weight × height",
      "age ÷ weight",
    ],
    1,
    "BMI = weight in kilograms divided by height in meters squared.",
  ),
  item(
    "Drinking water during exercise helps prevent…",
    ["dehydration", "flexibility", "strength", "balance"],
    0,
    "Water replaces fluid lost through sweat.",
  ),

  // Health
  item(
    "A wise consumer of health products should…",
    [
      "believe every advertisement",
      "check labels, expiry dates and FDA registration",
      "buy the most expensive",
      "follow social media trends",
    ],
    1,
    "Reading labels and checking FDA approval protects your health.",
  ),
  item(
    "Health fraud or quackery means…",
    [
      "selling unproven or fake health products and cures",
      "visiting a licensed doctor",
      "eating vegetables",
      "exercising daily",
    ],
    0,
    "Quackery promotes false health claims for profit.",
  ),
  item(
    "Which government agency approves food and drug products in the Philippines?",
    ["DepEd", "Food and Drug Administration (FDA)", "DPWH", "COMELEC"],
    1,
    "The FDA regulates food, drugs and cosmetics.",
  ),
  item(
    "Which is a gateway drug that young people often try first?",
    ["Vitamin C", "Cigarettes and alcohol", "Paracetamol", "Iron supplements"],
    1,
    "Tobacco and alcohol are often the first substances misused.",
  ),
  item(
    "Republic Act 9165 is the…",
    [
      "Comprehensive Dangerous Drugs Act",
      "Clean Air Act",
      "Magna Carta of Women",
      "Solid Waste Act",
    ],
    0,
    "RA 9165 is the Comprehensive Dangerous Drugs Act of 2002.",
  ),
  item(
    "Which is a sign of drug dependence?",
    [
      "Better sleep",
      "Needing more of the drug to feel the same effect",
      "Improved grades",
      "More energy for sports",
    ],
    1,
    "Tolerance, needing more for the same effect, signals dependence.",
  ),
  item(
    "Community health programs such as vaccination drives aim to…",
    [
      "spread disease",
      "prevent disease and protect the public",
      "close hospitals",
      "raise prices",
    ],
    1,
    "Immunization prevents the spread of disease in the community.",
  ),
  item(
    "Which is a proper way to manage household waste?",
    [
      "Burning plastics",
      "Segregating biodegradable and non-biodegradable waste",
      "Throwing it in rivers",
      "Leaving it on the street",
    ],
    1,
    "Segregation is required by RA 9003 and helps recycling.",
  ),
  item(
    "Which health career involves caring for patients and giving medicines under a doctor's orders?",
    ["Nurse", "Architect", "Pilot", "Accountant"],
    0,
    "Nurses care for patients and give treatment.",
  ),
  item(
    "A health professional who examines eyes and prescribes eyeglasses is an…",
    ["optometrist", "dentist", "pharmacist", "dietitian"],
    0,
    "Optometrists test vision and prescribe lenses.",
  ),
  item(
    "Which practice reduces the spread of dengue in a community?",
    [
      "Keeping stagnant water in containers",
      "Searching and destroying mosquito breeding sites",
      "Opening windows at dusk",
      "Throwing old tires in yards",
    ],
    1,
    "Removing standing water stops mosquitoes from breeding.",
  ),
  item(
    "Global health issues like pandemics are best handled through…",
    [
      "cooperation among countries and health organizations",
      "ignoring news",
      "panic buying",
      "hiding symptoms",
    ],
    0,
    "Pandemics need cooperation, as with the World Health Organization.",
  ),
];
