/**
 * English 10 Reviewer and Exam: 50 items across the course units (myths and
 * legends, reading for information, evaluating arguments, persuasive
 * essays, research reports, literary criticism, speeches, formal and
 * informal language).
 */
import type { QuizItem } from "../grade10-quiz";
import { item } from "./common";

export const ENGLISH10_EXAM: QuizItem[] = [
  // Myths and legends
  item(
    "What is a myth?",
    [
      "A true account of a person's life",
      "A traditional story that explains nature or beliefs, often with gods",
      "A news article about recent events",
      "A funny short poem",
    ],
    1,
    "Myths are traditional stories that explain the world, often through gods and heroes.",
  ),
  item(
    "In Greek mythology, who is the king of the gods?",
    ["Apollo", "Hermes", "Zeus", "Poseidon"],
    2,
    "Zeus rules Mount Olympus.",
  ),
  item(
    "Prometheus was punished for giving humans…",
    ["gold", "fire", "music", "wings"],
    1,
    "Prometheus stole fire from the gods for humankind.",
  ),
  item(
    "How is a legend different from a myth?",
    [
      "A legend is always funny",
      "A legend is often based on a real person or place, with exaggeration",
      "A legend has no characters",
      "A legend is always written in verse",
    ],
    1,
    "Legends are tied to real people or places but are exaggerated.",
  ),
  item(
    "In the myth of Icarus, what lesson is taught?",
    [
      "Always fly high",
      "Overconfidence and ignoring advice lead to downfall",
      "Wax is stronger than feathers",
      "The sun is cold",
    ],
    1,
    "Icarus ignored his father's warning, flew too close to the sun and fell.",
  ),
  item(
    "A hero's flaw that leads to their downfall is called…",
    ["a motif", "a tragic flaw (hamartia)", "a foil", "a symbol"],
    1,
    "The tragic flaw is the weakness that brings the hero down.",
  ),

  // Reading for information
  item(
    "What is the main idea of a paragraph?",
    [
      "Its longest sentence",
      "The most important point the writer wants to make",
      "The last word",
      "A detail that supports the topic",
    ],
    1,
    "The main idea is the central point; details support it.",
  ),
  item(
    "Which text feature helps a reader find the meaning of key words in a textbook?",
    ["Glossary", "Title page", "Copyright", "Dedication"],
    0,
    "A glossary lists important terms and their meanings.",
  ),
  item(
    "Skimming a text means reading…",
    [
      "every word slowly",
      "quickly to get the general idea",
      "only the last page",
      "aloud to a partner",
    ],
    1,
    "Skimming is a fast read for the gist.",
  ),
  item(
    "Scanning is best used to…",
    [
      "find a specific fact, like a date or name",
      "enjoy a poem",
      "write a summary",
      "check spelling",
    ],
    0,
    "Scanning looks quickly for particular information.",
  ),
  item(
    "Which is a FACT?",
    [
      "Manila is the most beautiful city.",
      "Manila is the capital of the Philippines.",
      "Everyone loves Manila.",
      "Manila has the best food.",
    ],
    1,
    "A fact can be checked and proven true.",
  ),
  item(
    "A pie graph is best for showing…",
    [
      "change over many years",
      "parts of a whole",
      "a step-by-step process",
      "a map of a place",
    ],
    1,
    "Pie graphs show how a whole is divided into parts.",
  ),

  // Evaluating arguments
  item(
    "A claim in an argument is…",
    ["a joke", "the writer's main position", "a list of sources", "the title"],
    1,
    "The claim is the statement the writer argues for.",
  ),
  item(
    '"Everyone is buying this phone, so you should too." This is an example of…',
    ["bandwagon", "testimonial", "plain folks", "card stacking"],
    0,
    "Bandwagon pressures people to follow the crowd.",
  ),
  item(
    "An argument that attacks the person instead of the idea is called…",
    ["ad hominem", "hasty generalization", "red herring", "slippery slope"],
    0,
    "Ad hominem attacks the speaker, not the argument.",
  ),
  item(
    '"I met two rude tourists, so all tourists are rude." This is a…',
    ["valid conclusion", "hasty generalization", "statistic", "counterclaim"],
    1,
    "It draws a big conclusion from too little evidence.",
  ),
  item(
    "Which is the strongest evidence for a claim?",
    [
      "A rumor online",
      "A personal guess",
      "Data from a reliable study",
      "A friend's opinion",
    ],
    2,
    "Reliable data and studies are strong evidence.",
  ),
  item(
    "A counterclaim is…",
    [
      "the same as the claim",
      "an opposing view the writer answers",
      "the conclusion",
      "a quotation",
    ],
    1,
    "A counterclaim presents the other side, which the writer then rebuts.",
  ),

  // Persuasive essay
  item(
    "The thesis statement of a persuasive essay is usually found in the…",
    ["introduction", "middle of the body", "bibliography", "title only"],
    0,
    "The thesis appears in the introduction and states the position.",
  ),
  item(
    "Which transition introduces an opposing point?",
    ["Furthermore", "In addition", "On the other hand", "For example"],
    2,
    '"On the other hand" signals a contrast.',
  ),
  item(
    "Appealing to the reader's feelings is called…",
    ["logos", "ethos", "pathos", "kairos"],
    2,
    "Pathos is an emotional appeal.",
  ),
  item(
    "Using facts and logical reasoning to persuade is called…",
    ["logos", "pathos", "ethos", "hyperbole"],
    0,
    "Logos is an appeal to logic.",
  ),
  item(
    "A strong conclusion in a persuasive essay should…",
    [
      "introduce a brand-new topic",
      "restate the position and give a call to action",
      "list all sources",
      "end with a question about something else",
    ],
    1,
    "Restate the stand and urge the reader to act or agree.",
  ),

  // Research report
  item(
    "What is plagiarism?",
    [
      "Citing sources properly",
      "Using someone else's words or ideas without credit",
      "Paraphrasing with a citation",
      "Writing your own ideas",
    ],
    1,
    "Plagiarism is presenting others' work as your own.",
  ),
  item(
    "Restating a source's idea in your own words is called…",
    ["quoting", "paraphrasing", "copying", "listing"],
    1,
    "Paraphrasing keeps the meaning but uses your own words (still cite it).",
  ),
  item(
    "Which is the most reliable source for a research report?",
    [
      "An anonymous social media post",
      "A peer-reviewed journal article",
      "A random blog with no author",
      "A meme",
    ],
    1,
    "Peer-reviewed articles are checked by experts.",
  ),
  item(
    "The list of sources at the end of a research paper is called the…",
    ["preface", "reference list or bibliography", "abstract", "appendix"],
    1,
    "The reference list shows every source used.",
  ),
  item(
    "A research question should be…",
    [
      "very broad and vague",
      "focused and researchable",
      "answerable with yes or no only",
      "about your opinion only",
    ],
    1,
    "Good research questions are focused and can be investigated.",
  ),
  item(
    "In APA style, an in-text citation usually shows the author's last name and…",
    [
      "the page count",
      "the year of publication",
      "the publisher's city",
      "the title",
    ],
    1,
    "APA in-text citations use author and year, e.g. (Santos, 2024).",
  ),

  // Literary criticism
  item(
    "Which approach looks at a text through the author's life and times?",
    ["Formalist", "Biographical/historical", "Reader-response", "Feminist"],
    1,
    "The biographical/historical approach links the work to its author and era.",
  ),
  item(
    "The formalist approach focuses on…",
    [
      "the reader's feelings",
      "the text itself: structure, language and form",
      "the author's income",
      "social class only",
    ],
    1,
    "Formalism studies the text's own elements.",
  ),
  item(
    "Which approach examines how women are portrayed in a text?",
    ["Marxist", "Feminist", "Archetypal", "Moralist"],
    1,
    "Feminist criticism looks at gender and the roles of women.",
  ),
  item(
    "An archetype is…",
    [
      "a typing mistake",
      "a recurring symbol, character or pattern found in many stories",
      "the setting of one story",
      "a rhyme scheme",
    ],
    1,
    "Archetypes like the hero or the mentor appear across cultures.",
  ),
  item(
    "The Marxist approach focuses on…",
    [
      "power and social class",
      "rhyme and meter",
      "the author's childhood",
      "colors in the text",
    ],
    0,
    "Marxist criticism examines class struggle and power.",
  ),
  item(
    "Reader-response criticism focuses on…",
    [
      "the reader's own experience and interpretation",
      "only the author's intention",
      "grammar errors",
      "the book's price",
    ],
    0,
    "Meaning comes from the reader's interaction with the text.",
  ),

  // Speech writing and delivery
  item(
    "A speech given with little or no preparation is…",
    ["manuscript", "memorized", "impromptu", "extemporaneous"],
    2,
    "An impromptu speech is delivered on the spot.",
  ),
  item(
    "A speech delivered from brief notes after preparation is…",
    ["impromptu", "extemporaneous", "manuscript", "memorized"],
    1,
    "Extemporaneous speeches are prepared but delivered from notes.",
  ),
  item(
    "Which helps a speaker connect with the audience?",
    [
      "Avoiding eye contact",
      "Reading in a monotone",
      "Making eye contact and using gestures",
      "Speaking as fast as possible",
    ],
    2,
    "Eye contact and natural gestures build connection.",
  ),
  item(
    "The opening of a speech should…",
    [
      "grab the audience's attention",
      "list all references",
      "apologize for being nervous",
      "end the speech",
    ],
    0,
    "A strong opening hooks the audience.",
  ),
  item(
    "Which describes good vocal delivery?",
    [
      "Same volume and pace throughout",
      "Varied pitch, clear pronunciation and pauses",
      "Shouting the whole time",
      "Whispering key points",
    ],
    1,
    "Variety, clarity and pauses keep listeners engaged.",
  ),
  item(
    "Knowing who your listeners are before writing a speech is called…",
    ["audience analysis", "plagiarism", "summarizing", "skimming"],
    0,
    "Audience analysis shapes content and language.",
  ),

  // Formal and informal language
  item(
    "Which sentence is formal?",
    [
      "Gonna call you later.",
      "We regret to inform you that the event is cancelled.",
      "That's super cool, bro!",
      "Wanna grab some food?",
    ],
    1,
    "Formal language avoids slang and contractions.",
  ),
  item(
    "Which is best for a letter to a school principal?",
    ["Hey there!", "Dear Ma'am/Sir,", "Yo!", "Sup?"],
    1,
    "A formal salutation suits a letter to an official.",
  ),
  item(
    "Informal language is most appropriate in…",
    [
      "a job application",
      "a research paper",
      "a chat with a close friend",
      "a court document",
    ],
    2,
    "Casual talk with friends allows informal language.",
  ),
  item(
    'Which word is the formal version of "get" in "get information"?',
    ["grab", "obtain", "snag", "fetch up"],
    1,
    '"Obtain" is the formal choice.',
  ),
  item(
    "Which uses the passive voice?",
    [
      "The students wrote the report.",
      "The report was written by the students.",
      "The students are writing.",
      "Write the report.",
    ],
    1,
    "Passive voice: the receiver (report) is the subject.",
  ),
  item(
    "Choose the correct sentence.",
    [
      "Neither of the students are absent.",
      "Neither of the students is absent.",
      "Neither of the student is absent.",
      "Neither of the students be absent.",
    ],
    1,
    '"Neither" is singular, so it takes "is".',
  ),
  item(
    "Which is a complex sentence?",
    [
      "I studied.",
      "I studied, and I passed.",
      "Because I studied, I passed the exam.",
      "Study!",
    ],
    2,
    'It has an independent clause and a dependent clause ("Because I studied").',
  ),
  item(
    "Which sentence uses a conditional correctly?",
    [
      "If it will rain, we stay home.",
      "If it rains, we will stay home.",
      "If it rained, we will stay home.",
      "If it rain, we stays home.",
    ],
    1,
    "First conditional: if + present, will + base verb.",
  ),
  item(
    "Which sentence is written in reported (indirect) speech?",
    [
      'She said, "I am tired."',
      "She said that she was tired.",
      '"I am tired," she said.',
      'She says, "Tired!"',
    ],
    1,
    "Reported speech drops the quotation marks and usually shifts the tense.",
  ),
];
