/**
 * Filipino 10 Reviewer and Exam: 50 aytem mula sa mga yunit ng kurso
 * (mitolohiya, parabula at sanaysay, epiko at nobela, anekdota at tula,
 * dula at maikling kuwento, panitikan ng Africa at Persia, El
 * Filibusterismo) at gramatika.
 */
import type { QuizItem } from "../grade10-quiz";
import { item } from "./common";

export const FILIPINO10_EXAM: QuizItem[] = [
  // Mitolohiya ng Mediterranean
  item(
    "Ano ang mitolohiya?",
    [
      "Isang tunay na talambuhay",
      "Kalipunan ng mga kuwento tungkol sa mga diyos at diyosa na nagpapaliwanag ng kalikasan at paniniwala",
      "Isang balita sa pahayagan",
      "Isang uri ng tula na may sukat at tugma",
    ],
    1,
    "Ang mitolohiya ay mga kuwento ng mga diyos at bayani na nagpapaliwanag ng daigdig.",
  ),
  item(
    "Sa mitolohiyang Romano, sino ang katumbas ni Zeus ng mga Griyego?",
    ["Mars", "Jupiter", "Neptune", "Apollo"],
    1,
    "Si Jupiter ang hari ng mga diyos ng mga Romano.",
  ),
  item(
    'Sa "Cupid at Psyche," ano ang ipinagbabawal kay Psyche?',
    [
      "Ang lumabas ng palasyo",
      "Ang tingnan ang mukha ng kaniyang asawa",
      "Ang kumain ng ambrosia",
      "Ang makipag-usap sa mga diyos",
    ],
    1,
    "Hindi niya dapat makita ang mukha ni Cupid, ngunit sinuway niya ito.",
  ),
  item(
    "Sino ang diyosa ng kagandahan at pag-ibig sa mitolohiyang Griyego?",
    ["Athena", "Hera", "Aphrodite", "Artemis"],
    2,
    "Si Aphrodite (Venus sa Romano) ang diyosa ng pag-ibig.",
  ),
  item(
    "Ano ang karaniwang layunin ng mitolohiya?",
    [
      "Magbenta ng produkto",
      "Ipaliwanag ang pinagmulan ng daigdig at mga likas na pangyayari",
      "Magbigay ng direksiyon sa daan",
      "Magturo ng matematika",
    ],
    1,
    "Ipinaliliwanag ng mito ang pinagmulan at mga pangyayari sa kalikasan.",
  ),

  // Parabula at sanaysay
  item(
    "Ano ang parabula?",
    [
      "Kuwentong nagtuturo ng aral na moral o espirituwal, kadalasang mula sa Bibliya",
      "Tulang may labindalawang pantig",
      "Talumpati sa harap ng madla",
      "Kuwento ng mga hayop na nagsasalita lamang",
    ],
    0,
    "Ang parabula ay maikling kuwentong may aral, kadalasang hango sa Banal na Kasulatan.",
  ),
  item(
    'Sa "Parabula ng Alibughang Anak," ano ang ipinakita ng ama?',
    [
      "Galit at paghihiganti",
      "Pagpapatawad at walang kondisyong pagmamahal",
      "Pagkainggit sa anak",
      "Pagtalikod sa pamilya",
    ],
    1,
    "Tinanggap at pinatawad ng ama ang anak na nagbalik.",
  ),
  item(
    "Ang sanaysay ay akdang tuluyan na naglalahad ng…",
    [
      "kuro-kuro o pananaw ng may-akda tungkol sa isang paksa",
      "mga diyalogo ng tauhan lamang",
      "sukat at tugma",
      "listahan ng mga pangalan",
    ],
    0,
    "Ipinahahayag ng sanaysay ang pananaw ng sumulat.",
  ),
  item(
    "Anong uri ng sanaysay ang may seryosong paksa at maingat na pananaliksik?",
    ["Impormal (palagayan)", "Pormal", "Patula", "Pabula"],
    1,
    "Ang pormal na sanaysay ay seryoso at maingat ang paglalahad.",
  ),
  item(
    "Ang bahagi ng sanaysay na nagsasaad ng pangunahing kaisipan sa simula ay ang…",
    ["wakas", "panimula", "katawan", "pamagat lamang"],
    1,
    "Sa panimula inilalahad ang paksa at pangunahing kaisipan.",
  ),

  // Epiko at nobela
  item(
    "Ano ang epiko?",
    [
      "Mahabang tulang pasalaysay tungkol sa kabayanihan at kababalaghan",
      "Maikling biro",
      "Liham pangangalakal",
      "Talaarawan",
    ],
    0,
    "Ang epiko ay mahabang salaysay ng kabayanihan ng isang bayani.",
  ),
  item(
    'Sino ang sumulat ng "Iliad" at "Odyssey"?',
    ["Virgil", "Homer", "Dante", "Sophocles"],
    1,
    "Si Homer ang itinuturing na may-akda ng dalawang epikong Griyego.",
  ),
  item(
    'Ang "Biag ni Lam-ang" ay epiko ng mga…',
    ["Bisaya", "Ilokano", "Bikolano", "Tagalog"],
    1,
    'Ang "Biag ni Lam-ang" ay epikong Ilokano.',
  ),
  item(
    "Ano ang nobela?",
    [
      "Mahabang akdang tuluyan na may maraming kabanata at tauhan",
      "Tulang may apat na taludtod",
      "Maikling dula",
      "Salawikain",
    ],
    0,
    "Ang nobela ay mahabang kuwentong nahahati sa mga kabanata.",
  ),
  item(
    'Ang "Ang Kuba ng Notre Dame" ay nobelang isinulat ni…',
    ["Victor Hugo", "Leo Tolstoy", "Jose Rizal", "Charles Dickens"],
    0,
    "Isinulat ito ni Victor Hugo ng Pransiya.",
  ),

  // Anekdota at tula
  item(
    "Ano ang anekdota?",
    [
      "Maikling salaysay ng isang kawili-wili o nakatutuwang pangyayari sa buhay ng isang tao",
      "Mahabang nobela",
      "Ulat ng panahon",
      "Listahan ng bilihin",
    ],
    0,
    "Ang anekdota ay maikling kuwento ng tunay na pangyayari na may aral o katatawanan.",
  ),
  item(
    "Ang tulang walang sukat at tugma ay tinatawag na…",
    ["tradisyonal na tula", "malayang taludturan", "soneto", "haiku"],
    1,
    "Ang malayang taludturan ay hindi sumusunod sa sukat at tugma.",
  ),
  item(
    "Ang pagkakapareho ng tunog sa dulo ng mga taludtod ay tinatawag na…",
    ["sukat", "tugma", "saknong", "talinghaga"],
    1,
    "Ang tugma ay pagkakapareho ng tunog sa hulihan ng taludtod.",
  ),
  item(
    "Ilang taludtod mayroon ang soneto?",
    ["Apat", "Walo", "Labing-apat", "Dalawampu"],
    2,
    "Ang soneto ay may labing-apat na taludtod.",
  ),
  item(
    '"Ang buwan ay isang lampara sa langit." Anong tayutay ito?',
    [
      "Pagtutulad (simile)",
      "Pagwawangis (metapora)",
      "Pagmamalabis",
      "Pag-uulit",
    ],
    1,
    'Direktang inihahambing nang walang "tulad ng": pagwawangis.',
  ),

  // Dula at maikling kuwento
  item(
    'Sino ang sumulat ng "Romeo at Juliet"?',
    ["William Shakespeare", "Homer", "Victor Hugo", "Jose Rizal"],
    0,
    "Ito ay trahedya ni William Shakespeare.",
  ),
  item(
    "Ang dula na nagtatapos sa kasawian o kamatayan ng pangunahing tauhan ay…",
    ["komedya", "trahedya", "parsa", "melodrama"],
    1,
    "Ang trahedya ay malungkot ang wakas.",
  ),
  item(
    "Ano ang tawag sa pinakamataas na bahagi ng kapanabikan sa isang kuwento?",
    ["Panimula", "Kasukdulan", "Kakalasan", "Wakas"],
    1,
    "Ang kasukdulan ang rurok ng tunggalian.",
  ),
  item(
    "Ang tunggaliang tao laban sa sarili ay tumutukoy sa…",
    [
      "paglaban sa kalikasan",
      "pakikipaglaban sa sariling damdamin o isip",
      "away ng dalawang bansa",
      "paglaban sa hayop",
    ],
    1,
    "Ito ay panloob na tunggalian sa damdamin o pasya ng tauhan.",
  ),
  item(
    'Ang "Ang Kuwintas" ay maikling kuwento ni…',
    ["Guy de Maupassant", "Edgar Allan Poe", "Anton Chekhov", "Mark Twain"],
    0,
    "Isinulat ito ng Pranses na si Guy de Maupassant.",
  ),
  item(
    'Ano ang aral ng "Ang Kuwintas"?',
    [
      "Mabuti ang magpanggap",
      "Ang labis na paghahangad sa luho ay maaaring magdulot ng paghihirap",
      "Huwag kailanman manghiram",
      "Laging bumili ng alahas",
    ],
    1,
    "Nagtiis si Mathilde ng sampung taon dahil sa luho at pagpapanggap.",
  ),

  // Panitikan ng Africa at Persia
  item(
    'Ang "Isang Libo\'t Isang Gabi" ay kilalang panitikan ng…',
    ["Hapon", "Persia/Arabia", "Gresya", "Espanya"],
    1,
    "Ito ay kalipunan ng mga kuwentong Arabe at Persiyano.",
  ),
  item(
    'Sino ang nagkukuwento gabi-gabi upang iligtas ang sariling buhay sa "Isang Libo\'t Isang Gabi"?',
    ["Aladdin", "Scheherazade", "Sinbad", "Ali Baba"],
    1,
    "Si Scheherazade ang nagkuwento sa sultan gabi-gabi.",
  ),
  item(
    'Ang "Nelson Mandela: Bayani ng Africa" ay halimbawa ng…',
    [
      "talumpati o akdang naglalahad ng buhay at paninindigan",
      "pabula",
      "epiko ng Gresya",
      "soneto",
    ],
    0,
    "Inilalahad nito ang buhay at pakikibaka ni Mandela.",
  ),
  item(
    "Ano ang pangunahing ipinaglaban ni Nelson Mandela?",
    [
      "Pananakop ng ibang bansa",
      "Pagwawakas ng apartheid at pagkakapantay-pantay ng lahi",
      "Pagbuo ng hukbong pandagat",
      "Pagbabawal ng edukasyon",
    ],
    1,
    "Nilabanan niya ang apartheid sa Timog Africa.",
  ),
  item(
    "Ang pabula ay kuwentong ang mga tauhan ay…",
    [
      "mga diyos",
      "mga hayop na kumikilos at nagsasalita na parang tao",
      "mga hari lamang",
      "mga bagay sa kalawakan",
    ],
    1,
    "Sa pabula, hayop ang mga tauhan at may aral sa wakas.",
  ),

  // El Filibusterismo: kaligiran
  item(
    'Kanino inihandog ni Rizal ang "El Filibusterismo"?',
    [
      "Sa kaniyang ina",
      "Sa tatlong paring martir: GOMBURZA",
      "Kay Leonor Rivera",
      "Sa mga Kastila",
    ],
    1,
    "Inihandog ito sa GOMBURZA na binitay noong 1872.",
  ),
  item(
    'Saan unang inilimbag ang "El Filibusterismo" noong 1891?',
    ["Maynila", "Ghent, Belgium", "Madrid, Espanya", "Hong Kong"],
    1,
    "Inilimbag ito sa Ghent, Belgium.",
  ),
  item(
    'Sino ang tumulong sa pagpapalimbag ng "El Filibusterismo" nang maubusan ng pera si Rizal?',
    [
      "Marcelo H. del Pilar",
      "Valentin Ventura",
      "Graciano Lopez Jaena",
      "Ferdinand Blumentritt",
    ],
    1,
    "Si Valentin Ventura ang nagpahiram ng pera para matapos ang paglilimbag.",
  ),
  item(
    'Ang "El Filibusterismo" ay karugtong ng…',
    ["Florante at Laura", "Noli Me Tangere", "Ibong Adarna", "Mi Ultimo Adios"],
    1,
    "Ito ang ikalawang nobela ni Rizal, kasunod ng Noli Me Tangere.",
  ),
  item(
    'Ano ang ibig sabihin ng "filibustero" noong panahon ni Rizal?',
    [
      "Isang mangangalakal",
      "Isang taong itinuturing na kaaway ng pamahalaan at simbahan",
      "Isang pari",
      "Isang guro",
    ],
    1,
    "Ang filibustero ay tinuring na rebelde o kalaban ng pamahalaan at simbahan.",
  ),

  // El Filibusterismo: tauhan at aral
  item(
    'Sino si Simoun sa "El Filibusterismo"?',
    [
      "Isang paring Kastila",
      "Ang nagbalatkayong si Crisostomo Ibarra",
      "Isang estudyante",
      "Ang kapitan heneral",
    ],
    1,
    "Si Simoun ay si Ibarra na nagbalik para maghiganti.",
  ),
  item(
    "Ano ang pangunahing layunin ni Simoun?",
    [
      "Magpakasal",
      "Maghasik ng gulo at maghiganti upang ibagsak ang pamahalaan",
      "Magtayo ng paaralan",
      "Maging pari",
    ],
    1,
    "Nais niyang pabilisin ang kasamaan ng pamahalaan upang magkaroon ng himagsikan.",
  ),
  item(
    "Ano ang ipinaglaban ng mga mag-aaral na pinangunahan ni Makaraig?",
    [
      "Ang pagtatayo ng Akademya ng Wikang Kastila",
      "Ang pagpapatalsik sa kapitan heneral",
      "Ang pagbubukas ng minahan",
      "Ang pagtatayo ng simbahan",
    ],
    0,
    "Nais nilang magtayo ng akademya upang matuto ng wikang Kastila.",
  ),
  item(
    "Sino ang kasintahan ni Isagani?",
    ["Juli", "Paulita Gomez", "Maria Clara", "Hermana Bali"],
    1,
    "Si Paulita Gomez ang kasintahan ni Isagani.",
  ),
  item(
    "Ano ang sinisimbolo ng lampara ni Simoun?",
    [
      "Pag-ibig",
      "Ang balak na pagsabog at paghihimagsik",
      "Kaalaman",
      "Kayamanan",
    ],
    1,
    "Ang lampara ay may pampasabog na gagamitin sa piging.",
  ),
  item(
    "Sino ang nagligtas sa mga tao sa piging nang kunin at itapon ang lampara?",
    ["Basilio", "Isagani", "Padre Florentino", "Kabesang Tales"],
    1,
    "Itinapon ni Isagani ang lampara sa ilog para iligtas si Paulita at ang iba.",
  ),
  item(
    "Kanino nangumpisal si Simoun bago siya mamatay?",
    ["Padre Damaso", "Padre Florentino", "Padre Camorra", "Padre Salvi"],
    1,
    "Kay Padre Florentino ipinagtapat ni Simoun ang lahat.",
  ),
  item(
    'Ano ang pangunahing aral ng "El Filibusterismo"?',
    [
      "Ang paghihiganti ang tanging daan",
      "Ang tunay na pagbabago ay nagmumula sa edukasyon at mabuting kalooban, hindi sa paghihiganti",
      "Dapat sumunod sa lahat ng utos",
      "Mas mabuti ang kayamanan kaysa dangal",
    ],
    1,
    "Ayon kay Padre Florentino, ang kalayaan ay dapat makamit sa kabutihan at karunungan.",
  ),

  // Gramatika at retorika
  item(
    "Alin ang pang-ugnay na nagpapakita ng sanhi?",
    ["ngunit", "dahil", "at", "o"],
    1,
    '"Dahil" ay nagsasaad ng sanhi o dahilan.',
  ),
  item(
    'Sa pangungusap na "Tumakbo nang mabilis ang bata," ano ang pang-abay?',
    ["Tumakbo", "nang mabilis", "ang", "bata"],
    1,
    '"Nang mabilis" ay naglalarawan kung paano tumakbo.',
  ),
  item(
    'Anong pokus ng pandiwa ang "Ang libro ay binasa ni Ana"?',
    [
      "Pokus sa tagaganap",
      "Pokus sa layon",
      "Pokus sa ganapan",
      "Pokus sa sanhi",
    ],
    1,
    "Ang paksa (libro) ang layon ng kilos.",
  ),
  item(
    "Alin ang halimbawa ng pagmamalabis (hyperbole)?",
    [
      "Siya ay masipag.",
      "Bumaha ng luha sa kaniyang pag-alis.",
      "Ang langit ay bughaw.",
      "Kumain kami ng hapunan.",
    ],
    1,
    'Labis na pinalaki ang paglalarawan sa "bumaha ng luha".',
  ),
  item(
    'Ano ang wastong gamit ng "nang"?',
    [
      "Pumunta ang bata ng paaralan.",
      "Kumain siya nang mabilis.",
      "Bumili siya nang tinapay.",
      "Ang aklat nang guro.",
    ],
    1,
    '"Nang" ay ginagamit bago ang pang-abay na pamaraan: "nang mabilis".',
  ),
  item(
    "Alin ang pangungusap na nasa aspektong kontemplatibo (gagawin pa lamang)?",
    [
      "Kumain na ako.",
      "Kumakain ako.",
      "Kakain ako mamaya.",
      "Kumain ako kahapon.",
    ],
    2,
    '"Kakain" ay kilos na hindi pa nagaganap: kontemplatibo.',
  ),
];
