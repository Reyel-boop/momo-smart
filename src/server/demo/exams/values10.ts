/**
 * Values Education (EsP) 10 Reviewer and Exam: 50 aytem mula sa mga yunit
 * ng EsP 10: isip at kilos-loob, dignidad, konsensiya at likas na batas
 * moral, kalayaan, makataong kilos, mga salik na nakaaapekto sa pananagutan,
 * mga yugto ng makataong kilos, at paninindigan sa mga isyung moral.
 */
import type { QuizItem } from "../grade10-quiz";
import { item } from "./common";

export const VALUES10_EXAM: QuizItem[] = [
  // Isip at kilos-loob
  item(
    "Ano ang pangunahing gamit ng isip?",
    [
      "Ang kumilos nang walang pag-iisip",
      "Ang umunawa at maghanap ng katotohanan",
      "Ang kumain",
      "Ang matulog",
    ],
    1,
    "Ang isip ay may kakayahang umunawa, mag-isip at hanapin ang katotohanan.",
  ),
  item(
    "Ano ang tunguhin ng kilos-loob?",
    ["Ang masama", "Ang kabutihan", "Ang kayamanan", "Ang katanyagan"],
    1,
    "Ang kilos-loob (will) ay laging naaakit sa mabuti.",
  ),
  item(
    "Ang kilos-loob ay tinatawag ding…",
    ["katawan", "pandama", "will o kalooban", "emosyon"],
    2,
    "Ang kilos-loob ay ang kakayahang pumili at magpasya.",
  ),
  item(
    "Ano ang nagpapaiba sa tao sa hayop ayon sa EsP 10?",
    ["Ang pagkain", "Ang isip at kilos-loob", "Ang paghinga", "Ang paglaki"],
    1,
    "May isip at kilos-loob ang tao kaya nakapagpapasya siya nang may kamalayan.",
  ),
  item(
    "Kapag pinag-aaralan mo nang mabuti ang tama bago kumilos, ginagamit mo ang iyong…",
    ["pandama lamang", "isip", "kalamnan", "takot"],
    1,
    "Ginagamit ng isip ang pag-unawa bago ang pagpapasya.",
  ),
  item(
    "Paano mapauunlad ang isip at kilos-loob?",
    [
      "Sa pagbabasa, pag-aaral at paggawa ng mabuti",
      "Sa pag-iwas sa pag-aaral",
      "Sa pagsunod lamang sa barkada",
      "Sa paglalaro buong araw",
    ],
    0,
    "Napauunlad ang isip sa pag-aaral at ang kilos-loob sa paggawa ng mabuti.",
  ),

  // Dignidad
  item(
    "Ano ang dignidad ng tao?",
    [
      "Ang kaniyang yaman",
      "Ang likas na halaga ng tao bilang tao",
      "Ang kaniyang trabaho",
      "Ang kaniyang itsura",
    ],
    1,
    "Ang dignidad ay likas sa bawat tao anuman ang katayuan.",
  ),
  item(
    "Dahil may dignidad ang bawat tao, nararapat siyang…",
    ["igalang", "maliitin", "pagsamantalahan", "balewalain"],
    0,
    "Ang dignidad ay humihingi ng paggalang sa kapuwa.",
  ),
  item(
    "Alin ang paglabag sa dignidad ng tao?",
    [
      "Pagtulong sa nangangailangan",
      "Pang-aapi at panlalait sa kapuwa",
      "Paggalang sa matatanda",
      "Pakikinig sa kaibigan",
    ],
    1,
    "Ang pang-aapi ay hindi pagkilala sa halaga ng tao.",
  ),
  item(
    "Ang dignidad ng tao ay nakabatay sa…",
    [
      "kaniyang ari-arian",
      "pagiging tao niya, nilikha na may isip at kilos-loob",
      "kaniyang edad",
      "kaniyang lahi",
    ],
    1,
    "Likas ang dignidad dahil siya ay tao.",
  ),
  item(
    "Paano mo maipakikita ang paggalang sa dignidad ng isang kaklaseng may kapansanan?",
    [
      "Tawanan siya",
      "Isali at tratuhin siya nang pantay",
      "Iwasan siya",
      "Gayahin ang kaniyang kilos",
    ],
    1,
    "Pantay na pakikitungo ang pagkilala sa kaniyang dignidad.",
  ),

  // Konsensiya at likas na batas moral
  item(
    "Ano ang konsensiya?",
    [
      "Ang paghuhusga ng isip kung mabuti o masama ang isang kilos",
      "Isang uri ng sakit",
      "Isang batas ng bansa",
      "Isang laro",
    ],
    0,
    "Ang konsensiya ay paghuhusgang moral ng isip.",
  ),
  item(
    "Ano ang unang prinsipyo ng Likas na Batas Moral?",
    [
      "Gawin ang mabuti at iwasan ang masama",
      "Unahin ang sarili",
      "Sundin ang uso",
      "Kumita ng maraming pera",
    ],
    0,
    '"Gawin ang mabuti, iwasan ang masama" ang pangunahing prinsipyo.',
  ),
  item(
    "Ang konsensiyang hindi sigurado kung tama o mali ang isang kilos ay tinatawag na…",
    [
      "tamang konsensiya",
      "nag-aalinlangang konsensiya",
      "maluwag na konsensiya",
      "patay na konsensiya",
    ],
    1,
    "Kapag may pag-aalinlangan, dapat munang alamin ang tama bago kumilos.",
  ),
  item(
    "Paano mahuhubog nang mabuti ang konsensiya?",
    [
      "Sa pagbabalewala sa aral",
      "Sa pag-aaral, pagninilay at pagsangguni sa mabubuting tao",
      "Sa paggaya sa masasamang halimbawa",
      "Sa pag-iwas sa pagdarasal",
    ],
    1,
    "Nahuhubog ang konsensiya sa kaalaman, pagninilay at gabay.",
  ),
  item(
    "Ang Likas na Batas Moral ay…",
    [
      "nagbabago ayon sa uso",
      "pangkalahatan at hindi nagbabago",
      "para sa iilang tao lamang",
      "isinulat ng isang hari",
    ],
    1,
    "Ito ay unibersal at walang hanggan, para sa lahat ng tao.",
  ),
  item(
    "Ang maluwag (lax) na konsensiya ay…",
    [
      "masyadong mahigpit sa lahat",
      "madaling ipagwalang-bahala ang mali",
      "laging tama",
      "hindi gumagana",
    ],
    1,
    "Binabalewala nito ang kasamaan ng kilos.",
  ),

  // Kalayaan
  item(
    "Ano ang tunay na kalayaan ayon sa EsP?",
    [
      "Gawin ang lahat ng gusto kahit makasakit",
      "Ang kakayahang pumili ng mabuti nang may pananagutan",
      "Walang sinusunod na batas",
      "Pag-alis sa bahay",
    ],
    1,
    "Ang tunay na kalayaan ay may kasamang pananagutan.",
  ),
  item(
    "Ang kalayaan ay laging may kaakibat na…",
    ["pananagutan", "kayamanan", "katanyagan", "kapangyarihan"],
    0,
    "Pananagutan ang kasama ng bawat malayang pagpili.",
  ),
  item(
    "Alin ang maling paggamit ng kalayaan?",
    [
      "Pagpili ng mabuting kaibigan",
      "Pagpo-post ng paninira sa kapuwa sa social media",
      "Pagboto nang tapat",
      "Pag-aaral nang mabuti",
    ],
    1,
    "Ang paninira ay pang-aabuso sa kalayaan sa pagpapahayag.",
  ),
  item(
    'Ang "kalayaan mula sa" (freedom from) ay tumutukoy sa…',
    [
      "paglaya mula sa mga hadlang tulad ng masasamang bisyo",
      "paggawa ng masama",
      "pagtakas sa responsibilidad",
      "pag-alis sa paaralan",
    ],
    0,
    "Paglaya ito mula sa mga bagay na pumipigil sa paggawa ng mabuti.",
  ),
  item(
    'Ang "kalayaan para sa" (freedom for) ay tumutukoy sa…',
    [
      "kalayaang gamitin ang sarili para sa paglilingkod at pagmamahal",
      "kalayaang magpabaya",
      "kalayaang manakit",
      "kalayaang magsinungaling",
    ],
    0,
    "Ang kalayaan ay ginagamit para sa kabutihan at pagmamahal sa kapuwa.",
  ),

  // Makataong kilos
  item(
    "Ano ang makataong kilos (human act)?",
    [
      "Kilos na ginagawa nang may kaalaman, kalayaan at pagkukusa",
      "Kilos na likas tulad ng paghinga",
      "Kilos sa pagtulog",
      "Kilos na hindi sinasadya",
    ],
    0,
    "Ang makataong kilos ay may kaalaman, kalayaan at kusa.",
  ),
  item(
    "Ang kilos ng tao (act of man) ay…",
    [
      "kilos na may lubos na pagkukusa",
      "likas na kilos na hindi pinag-iisipan, tulad ng pagkurap",
      "kilos na pinag-aralan",
      "kilos ng pagboto",
    ],
    1,
    "Ang kilos ng tao ay likas at walang pananagutang moral.",
  ),
  item(
    "Ayon kay Aristoteles, ang kilos na may kaalaman at pagsang-ayon ay tinatawag na…",
    ["kusang-loob", "di-kusang-loob", "walang kusang-loob", "likas na kilos"],
    0,
    "Ang kusang-loob ay may lubos na kaalaman at pagsang-ayon.",
  ),
  item(
    "Ang kilos na ginawa nang walang kaalaman kaya walang pagsang-ayon ay…",
    ["kusang-loob", "di-kusang-loob", "walang kusang-loob", "makataong kilos"],
    2,
    "Walang kusang-loob kapag walang kaalaman sa kilos.",
  ),
  item(
    "Ang kilos na may kaalaman ngunit kulang ang pagsang-ayon, tulad ng pagsunod dahil napilitan, ay…",
    ["kusang-loob", "di-kusang-loob", "walang kusang-loob", "likas"],
    1,
    "Di-kusang-loob ang kilos na may kaalaman ngunit hindi lubos ang pagsang-ayon.",
  ),
  item(
    "Sino ang may pananagutan sa isang makataong kilos?",
    [
      "Ang gumawa nito",
      "Ang kapitbahay",
      "Walang may pananagutan",
      "Ang pamahalaan lamang",
    ],
    0,
    "Ang tao na malayang kumilos ang may pananagutan sa kaniyang kilos.",
  ),

  // Mga salik na nakaaapekto sa pananagutan
  item(
    "Alin ang salik na maaaring magpababa ng pananagutan sa kilos?",
    ["Kaalaman", "Kamangmangan", "Pagmamahal", "Katapatan"],
    1,
    "Ang kamangmangan ay nakaaapekto sa pananagutan ng tao.",
  ),
  item(
    "Ang kamangmangang maaari pang malampasan sa pag-aaral ay tinatawag na…",
    ["di-madaraig (invincible)", "madaraig (vincible)", "likas", "permanente"],
    1,
    "Ang madaraig na kamangmangan ay maaaring malunasan kaya may pananagutan pa rin.",
  ),
  item(
    'Ang "masidhing damdamin" bilang salik ay tumutukoy sa…',
    [
      "mahinahong pag-iisip",
      "matinding emosyon tulad ng galit na nakaaapekto sa pagpapasya",
      "pag-aaral",
      "pagdarasal",
    ],
    1,
    "Ang matinding emosyon ay nakababawas sa kalayaan ng pagpapasya.",
  ),
  item(
    "Ang paulit-ulit na gawain na nagiging bahagi na ng tao ay tinatawag na…",
    ["takot", "gawi (habit)", "karahasan", "kamangmangan"],
    1,
    "Ang gawi ay salik na nakaaapekto sa kilos ngunit may pananagutan pa rin.",
  ),
  item(
    "Kapag pinilit ang isang tao gamit ang pisikal na puwersa, ang salik ay…",
    ["karahasan", "gawi", "kamangmangan", "pag-ibig"],
    0,
    "Ang karahasan ay panlabas na puwersang pumipilit sa kilos.",
  ),
  item(
    "Ang takot ay nakaaapekto sa kilos dahil…",
    [
      "pinatitibay nito ang kalayaan",
      "nababawasan nito ang kalayaan sa pagpapasya",
      "pinatatalas nito ang isip",
      "wala itong epekto",
    ],
    1,
    "Ang takot ay nagpapahina sa malayang pagpili.",
  ),

  // Mga yugto ng makataong kilos
  item(
    "Ayon kay Santo Tomas de Aquino, ilan ang yugto ng makataong kilos?",
    ["Apat", "Walo", "Labindalawa", "Dalawampu"],
    2,
    "Labindalawang yugto ang inilahad ni Santo Tomas.",
  ),
  item(
    "Bago magpasya, mahalagang suriin ang…",
    [
      "mga pagpipilian at ang posibleng bunga ng bawat isa",
      "kulay ng damit",
      "panahon lamang",
      "opinyon ng artista",
    ],
    0,
    "Ang matalinong pagpapasya ay sumusuri sa mga pagpipilian at bunga.",
  ),
  item(
    "Ano ang layunin (intention) sa isang kilos?",
    [
      "Ang dahilan o pakay ng gumagawa",
      "Ang lugar ng kilos",
      "Ang oras ng kilos",
      "Ang kasuotan",
    ],
    0,
    "Ang layunin ay ang nais makamit ng gumagawa.",
  ),
  item(
    "Ayon sa EsP, ang mabuting kilos ay dapat mabuti ang…",
    [
      "layunin lamang",
      "paraan lamang",
      "layunin, paraan at sirkumstansiya",
      "resulta lamang",
    ],
    2,
    "Dapat mabuti ang layunin, ang paraan at ang sirkumstansiya.",
  ),
  item(
    '"Ang mabuting layunin ay hindi nagbibigay-katuwiran sa masamang paraan." Ibig sabihin…',
    [
      "puwedeng magnakaw para tumulong",
      "hindi tama ang masamang paraan kahit mabuti ang layunin",
      "laging tama ang layunin",
      "walang kinalaman ang paraan",
    ],
    1,
    "Hindi dapat gumamit ng masamang paraan para sa mabuting layunin.",
  ),
  item(
    "Ang huling yugto, kung saan isinasakatuparan ang napiling kilos, ay ang…",
    ["pagnanais", "paggawa o pagsasakatuparan", "pag-iisip", "pagninilay"],
    1,
    "Isinasagawa na ang pinili sa huling yugto.",
  ),

  // Paninindigan sa mga isyung moral
  item(
    "Ano ang aborsiyon?",
    [
      "Pagpapalaki ng bata",
      "Sinadyang pagpapalaglag o pagwawakas ng pagbubuntis",
      "Pagpapabakuna",
      "Pagpapakasal",
    ],
    1,
    "Ang aborsiyon ay pagwawakas ng buhay ng sanggol sa sinapupunan.",
  ),
  item(
    "Ano ang euthanasia o mercy killing?",
    [
      "Pagpapagamot sa maysakit",
      "Sinadyang pagkitil sa buhay ng taong may malubhang sakit",
      "Pag-aalaga sa matanda",
      "Pagpapaospital",
    ],
    1,
    "Ito ay pagpatay upang wakasan ang paghihirap, isang isyung moral.",
  ),
  item(
    "Ang paggamit ng ipinagbabawal na gamot ay paglabag sa…",
    [
      "kasagraduhan at kalusugan ng buhay",
      "karapatang bumoto",
      "kalayaang magsalita",
      "batas trapiko lamang",
    ],
    0,
    "Sinisira ng droga ang buhay at kalusugan na dapat pahalagahan.",
  ),
  item(
    "Ano ang wastong paninindigan tungkol sa paggalang sa buhay?",
    [
      "Ang buhay ay sagrado at dapat pangalagaan mula paglilihi hanggang natural na kamatayan",
      "Ang buhay ay walang halaga",
      "Ang buhay ay pag-aari ng iba",
      "Puwedeng sirain ang buhay kung gusto",
    ],
    0,
    "Itinuturo ng EsP ang kasagraduhan ng buhay.",
  ),
  item(
    "Ano ang korapsiyon?",
    [
      "Paggamit ng posisyon para sa pansariling interes",
      "Tapat na paglilingkod",
      "Pagbabayad ng buwis",
      "Pagtulong sa kapuwa",
    ],
    0,
    "Ang korapsiyon ay pang-aabuso sa kapangyarihan para sa sarili.",
  ),
  item(
    "Ano ang katapatan (honesty)?",
    [
      "Pagsasabi ng totoo at pagiging tapat sa salita at gawa",
      "Pagsisinungaling para hindi mapagalitan",
      "Pagkopya sa pagsusulit",
      "Pagtatago ng mali",
    ],
    0,
    "Ang katapatan ay pagkakatugma ng salita, isip at gawa sa katotohanan.",
  ),
  item(
    "Ang pagkopya sa pagsusulit ay paglabag sa…",
    [
      "katapatang akademiko",
      "karapatang pantao",
      "kalayaang magsalita",
      "kalusugan",
    ],
    0,
    "Ang pandaraya ay paglabag sa katapatan sa pag-aaral.",
  ),
  item(
    "Paano maipakikita ang pagmamahal sa bayan?",
    [
      "Pagsunod sa batas at paglilingkod sa kapuwa",
      "Pagtatapon ng basura kahit saan",
      "Pagbili ng boto",
      "Pagbabalewala sa pambansang awit",
    ],
    0,
    "Ang mabuting mamamayan ay sumusunod sa batas at naglilingkod.",
  ),
  item(
    "Ang pornograpiya ay itinuturing na isyung moral dahil…",
    [
      "iginagalang nito ang dignidad",
      "binabalewala nito ang dignidad at kasagraduhan ng sekswalidad",
      "nakatutulong ito sa pag-aaral",
      "wala itong epekto",
    ],
    1,
    "Ginagawang bagay ang tao at nilalapastangan ang sekswalidad.",
  ),
  item(
    "Bilang kabataan, alin ang mabuting paninindigan sa isyu ng alak at sigarilyo?",
    [
      "Subukan dahil uso",
      "Iwasan ito at pangalagaan ang kalusugan",
      "Gawin kung walang nakakakita",
      "Ipilit sa iba",
    ],
    1,
    "Ang pag-iwas ay paggalang sa sariling kalusugan at buhay.",
  ),
];
