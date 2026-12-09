/**
 * Science 10 Reviewer and Exam: 50 items, 5 per course unit (plate
 * tectonics, electromagnetic spectrum, mirrors and lenses, biomolecules,
 * electricity and magnetism, body systems, heredity, biodiversity and
 * evolution, gas laws, chemical reactions).
 */
import type { QuizItem } from "../grade10-quiz";
import { item } from "./common";

export const SCIENCE10_EXAM: QuizItem[] = [
  // Plate tectonics
  item(
    "What do you call the boundary where two plates move away from each other?",
    ["Convergent", "Divergent", "Transform", "Subduction"],
    1,
    "At divergent boundaries plates pull apart, as at mid-ocean ridges.",
  ),
  item(
    "Which feature forms when an oceanic plate sinks beneath a continental plate?",
    [
      "Rift valley",
      "Mid-ocean ridge",
      "Trench and volcanic arc",
      "Fault-block plateau",
    ],
    2,
    "Subduction forms a deep trench and a chain of volcanoes.",
  ),
  item(
    "The San Andreas Fault is an example of which type of boundary?",
    ["Divergent", "Convergent", "Transform", "Hotspot"],
    2,
    "At a transform boundary plates slide past each other.",
  ),
  item(
    "What is believed to drive the movement of the plates?",
    [
      "Ocean tides",
      "Convection currents in the mantle",
      "Earth's magnetic field",
      "Wind on the surface",
    ],
    1,
    "Heat-driven convection currents in the mantle move the plates.",
  ),
  item(
    "Why does the Philippines have many earthquakes and volcanoes?",
    [
      "It is near the equator",
      "It lies along the Pacific Ring of Fire",
      "It has many rivers",
      "It is made of coral islands",
    ],
    1,
    "The Philippines sits on active plate boundaries along the Ring of Fire.",
  ),

  // Electromagnetic spectrum
  item(
    "Which electromagnetic wave has the longest wavelength?",
    ["Gamma rays", "X-rays", "Visible light", "Radio waves"],
    3,
    "Radio waves have the longest wavelengths and lowest frequencies.",
  ),
  item(
    "Which EM wave is used in remote controls and thermal cameras?",
    ["Ultraviolet", "Infrared", "Microwaves", "Gamma rays"],
    1,
    "Infrared is heat radiation; remotes and thermal cameras use it.",
  ),
  item(
    "All electromagnetic waves travel in a vacuum at the same…",
    ["frequency", "wavelength", "speed", "energy"],
    2,
    "All EM waves travel at the speed of light, about 3 × 10⁸ m/s.",
  ),
  item(
    "Which EM wave causes sunburn and helps the skin make vitamin D?",
    ["Ultraviolet", "Infrared", "Radio", "Microwave"],
    0,
    "UV rays burn skin and trigger vitamin D production.",
  ),
  item(
    "As frequency increases across the spectrum, wavelength…",
    ["increases", "decreases", "stays the same", "becomes zero"],
    1,
    "Speed = frequency × wavelength, so higher frequency means shorter wavelength.",
  ),

  // Light: mirrors and lenses
  item(
    "What kind of image does a plane mirror form?",
    [
      "Real and inverted",
      "Virtual and upright, same size",
      "Real and enlarged",
      "Virtual and smaller",
    ],
    1,
    "Plane mirrors form upright, virtual images the same size as the object.",
  ),
  item(
    "Which mirror is used as a car side mirror to show a wider view?",
    ["Plane", "Concave", "Convex", "Parabolic"],
    2,
    "Convex mirrors spread the view and make images smaller and upright.",
  ),
  item(
    "A converging lens is also called a…",
    ["concave lens", "convex lens", "plane lens", "diverging lens"],
    1,
    "A convex lens brings light rays together (converges them).",
  ),
  item(
    "Light bends when it passes from air into water. This is called…",
    ["reflection", "refraction", "diffraction", "dispersion"],
    1,
    "Refraction is the bending of light as it changes medium.",
  ),
  item(
    "Which mirror is used in flashlights to send light out in a strong beam?",
    ["Plane", "Concave", "Convex", "Two-way"],
    1,
    "A bulb at the focus of a concave mirror makes parallel beams.",
  ),

  // Biomolecules and cellular energy
  item(
    "Which biomolecule is the body's main source of quick energy?",
    ["Proteins", "Lipids", "Carbohydrates", "Nucleic acids"],
    2,
    "Carbohydrates such as glucose are broken down first for energy.",
  ),
  item(
    "Amino acids are the building blocks of…",
    ["carbohydrates", "lipids", "proteins", "nucleic acids"],
    2,
    "Proteins are chains of amino acids.",
  ),
  item(
    "Which biomolecule carries genetic information?",
    ["Starch", "DNA", "Cellulose", "Cholesterol"],
    1,
    "DNA is a nucleic acid that stores genetic information.",
  ),
  item(
    "Enzymes speed up chemical reactions in the body. Enzymes are mostly…",
    ["proteins", "lipids", "sugars", "minerals"],
    0,
    "Most enzymes are proteins that act as biological catalysts.",
  ),
  item(
    "Which molecule is the energy currency of the cell?",
    ["DNA", "ATP", "Glucose", "Water"],
    1,
    "ATP stores and delivers the energy cells use.",
  ),

  // Electricity and magnetism
  item(
    "What is produced around a wire carrying an electric current?",
    ["A sound wave", "A magnetic field", "Light", "Static charge only"],
    1,
    "Moving charges create a magnetic field (Oersted's discovery).",
  ),
  item(
    "Which device changes mechanical energy into electrical energy?",
    ["Electric motor", "Generator", "Transformer", "Battery"],
    1,
    "A generator turns motion into electricity by electromagnetic induction.",
  ),
  item(
    "Which device changes electrical energy into mechanical energy?",
    ["Electric motor", "Generator", "Solar panel", "Microphone"],
    0,
    "A motor uses electricity and magnets to make motion.",
  ),
  item(
    "How can you make an electromagnet stronger?",
    [
      "Use fewer coils",
      "Remove the iron core",
      "Increase the current",
      "Use plastic wire",
    ],
    2,
    "More current, more coils or an iron core make a stronger electromagnet.",
  ),
  item(
    "Generating a current by moving a magnet in a coil is called…",
    ["conduction", "electromagnetic induction", "insulation", "resistance"],
    1,
    "Faraday's electromagnetic induction makes current from a changing magnetic field.",
  ),

  // Reproductive, endocrine and nervous systems
  item(
    "Which gland is called the master gland?",
    ["Thyroid", "Adrenal", "Pituitary", "Pancreas"],
    2,
    "The pituitary gland controls many other glands.",
  ),
  item(
    "Which hormone lowers blood sugar?",
    ["Glucagon", "Insulin", "Adrenaline", "Estrogen"],
    1,
    "Insulin from the pancreas lets cells take in glucose.",
  ),
  item(
    "Which part of the nervous system carries messages away from the cell body?",
    ["Dendrite", "Axon", "Synapse", "Nucleus"],
    1,
    "The axon carries impulses away from the cell body.",
  ),
  item(
    "Where does fertilization usually take place in the female reproductive system?",
    ["Uterus", "Ovary", "Fallopian tube", "Cervix"],
    2,
    "The egg and sperm usually meet in the fallopian (uterine) tube.",
  ),
  item(
    "Which part of the brain controls balance and coordination?",
    ["Cerebrum", "Cerebellum", "Medulla", "Hypothalamus"],
    1,
    "The cerebellum coordinates movement and balance.",
  ),

  // Heredity
  item(
    "In pea plants, tall (T) is dominant over short (t). What is the phenotype of Tt?",
    ["Short", "Tall", "Medium", "Cannot tell"],
    1,
    "With a dominant allele T present, the plant is tall.",
  ),
  item(
    "Two Tt plants are crossed. What fraction of the offspring is expected to be short?",
    ["0", "1/4", "1/2", "3/4"],
    1,
    "The cross gives TT : Tt : tt = 1 : 2 : 1, so 1/4 are short (tt).",
  ),
  item(
    "Red (RR) and white (WW) flowers produce pink (RW) offspring. This is…",
    [
      "complete dominance",
      "incomplete dominance",
      "codominance",
      "sex-linked inheritance",
    ],
    1,
    "A blend (pink) shows incomplete dominance.",
  ),
  item(
    "Color blindness is more common in males because the gene is carried on the…",
    ["Y chromosome", "X chromosome", "chromosome 21", "mitochondria"],
    1,
    "It is X-linked; males have only one X, so one allele shows.",
  ),
  item(
    "The physical expression of a trait is called the…",
    ["genotype", "phenotype", "allele", "gene pool"],
    1,
    "Phenotype is how the trait looks; genotype is the gene pair.",
  ),

  // Biodiversity and evolution
  item(
    "Who proposed the theory of evolution by natural selection?",
    ["Gregor Mendel", "Charles Darwin", "Isaac Newton", "Louis Pasteur"],
    1,
    "Charles Darwin proposed natural selection.",
  ),
  item(
    "Structures with the same origin but different functions, like a bat's wing and a human arm, are…",
    ["analogous", "homologous", "vestigial", "fossil"],
    1,
    "Homologous structures show common ancestry.",
  ),
  item(
    "What is the main idea of natural selection?",
    [
      "All organisms survive equally",
      "Organisms with helpful traits survive and reproduce more",
      "Organisms change because they want to",
      "Traits gained in life are always inherited",
    ],
    1,
    "Helpful variations are passed on more often.",
  ),
  item(
    "Which is the best evidence of how species changed over a very long time?",
    ["Weather records", "The fossil record", "Population census", "Soil color"],
    1,
    "Fossils show organisms from different times.",
  ),
  item(
    "Why is high biodiversity important to an ecosystem?",
    [
      "It makes the ecosystem more stable",
      "It lowers food supply",
      "It stops all evolution",
      "It removes decomposers",
    ],
    0,
    "More species make an ecosystem more stable and resilient.",
  ),

  // Gas laws
  item(
    "At constant temperature, if the volume of a gas decreases, its pressure…",
    ["decreases", "increases", "stays the same", "becomes zero"],
    1,
    "Boyle's Law: pressure and volume are inversely related.",
  ),
  item(
    "A balloon left in a hot car expands. Which gas law explains this?",
    ["Boyle's Law", "Charles's Law", "Avogadro's Law", "Dalton's Law"],
    1,
    "Charles's Law: volume increases as temperature increases.",
  ),
  item(
    "A gas has V = 4 L at P = 2 atm. At constant temperature, what is V at P = 4 atm?",
    ["1 L", "2 L", "8 L", "16 L"],
    1,
    "P₁V₁ = P₂V₂: 2 × 4 = 4 × V₂, so V₂ = 2 L.",
  ),
  item(
    "In gas law problems, temperature must be expressed in…",
    ["Celsius", "Fahrenheit", "Kelvin", "Rankine"],
    2,
    "Gas laws use absolute temperature in Kelvin.",
  ),
  item(
    "According to the kinetic molecular theory, gas particles…",
    [
      "are tightly packed",
      "move randomly and quickly",
      "do not move",
      "attract each other strongly",
    ],
    1,
    "Gas particles move fast and randomly, with lots of space between them.",
  ),

  // Chemical reactions
  item(
    "Which is evidence that a chemical reaction has happened?",
    [
      "Ice melts",
      "Sugar dissolves",
      "A gas forms and bubbles appear",
      "Paper is cut",
    ],
    2,
    "Gas production is a sign of a new substance forming.",
  ),
  item(
    "Balance the equation: H₂ + O₂ → H₂O. Which coefficients are correct?",
    ["1, 1, 1", "2, 1, 2", "1, 2, 2", "2, 2, 1"],
    1,
    "2H₂ + O₂ → 2H₂O has 4 H and 2 O on each side.",
  ),
  item(
    "A + B → AB is what type of reaction?",
    [
      "Decomposition",
      "Combination (synthesis)",
      "Single replacement",
      "Double replacement",
    ],
    1,
    "Two substances combine into one product.",
  ),
  item(
    "The Law of Conservation of Mass states that in a chemical reaction mass is…",
    ["created", "destroyed", "neither created nor destroyed", "always doubled"],
    2,
    "Total mass of reactants equals total mass of products.",
  ),
  item(
    "Which factor usually makes a reaction go faster?",
    [
      "Lower temperature",
      "Larger pieces of reactant",
      "Adding a catalyst",
      "Less concentrated solution",
    ],
    2,
    "A catalyst speeds up a reaction without being used up.",
  ),
];
