/**
 * Araling Panlipunan 10 (Mga Kontemporaryong Isyu) Reviewer and Exam: 50
 * aytem mula sa mga yunit ng kurso (suliraning pangkapaligiran, DRRM,
 * globalisasyon, paggawa at migrasyon, kasarian, karapatang pantao,
 * pagkamamamayan, pakikilahok at mabuting pamamahala).
 */
import type { QuizItem } from "../grade10-quiz";
import { item } from "./common";

export const AP10_EXAM: QuizItem[] = [
  // Mga suliraning pangkapaligiran
  item(
    "Ano ang tawag sa unti-unting pagtaas ng temperatura ng daigdig dahil sa greenhouse gases?",
    ["Deforestation", "Global warming", "El Niño", "Ozone layer"],
    1,
    "Ang global warming ay pag-init ng daigdig dahil sa greenhouse gases.",
  ),
  item(
    "Aling batas ang tungkol sa wastong pamamahala ng solid waste sa Pilipinas?",
    [
      "RA 9003 (Ecological Solid Waste Management Act)",
      "RA 10121",
      "RA 9262",
      "RA 7610",
    ],
    0,
    "Ang RA 9003 ay batas sa ekolohikal na pamamahala ng basura.",
  ),
  item(
    "Ano ang pangunahing sanhi ng pagkakalbo ng kagubatan (deforestation)?",
    [
      "Pagtatanim ng puno",
      "Ilegal na pagtotroso at kaingin",
      "Pag-ulan",
      "Pagdami ng ibon",
    ],
    1,
    "Ang illegal logging at kaingin ang pangunahing nagpapakalbo sa gubat.",
  ),
  item(
    "Ang 3R sa pamamahala ng basura ay nangangahulugang…",
    [
      "Reduce, Reuse, Recycle",
      "Run, Rest, Read",
      "Remove, Return, Repair",
      "Rain, River, Road",
    ],
    0,
    "Bawasan, gamitin muli at i-recycle ang basura.",
  ),
  item(
    "Ano ang climate change?",
    [
      "Pagbabago ng panahon sa isang araw",
      "Pangmatagalang pagbabago sa klima ng daigdig",
      "Paglipat ng tirahan",
      "Pagbabago ng oras",
    ],
    1,
    "Pangmatagalang pagbabago ito sa temperatura at padron ng panahon.",
  ),
  item(
    "Alin ang epekto ng pagtaas ng antas ng dagat dahil sa climate change?",
    [
      "Paglawak ng lupain",
      "Pagbaha sa mga baybaying lugar",
      "Paglamig ng karagatan",
      "Pagdami ng yelo",
    ],
    1,
    "Natutunaw ang yelo kaya tumataas ang dagat at bumabaha sa baybayin.",
  ),

  // DRRM
  item(
    "Anong batas ang Philippine Disaster Risk Reduction and Management Act of 2010?",
    ["RA 9003", "RA 10121", "RA 8749", "RA 9275"],
    1,
    "Ang RA 10121 ang batas sa DRRM.",
  ),
  item(
    "Ano ang hazard?",
    [
      "Isang pangyayari o kalagayan na maaaring magdulot ng pinsala",
      "Ang kakayahan ng komunidad",
      "Isang uri ng gamot",
      "Ang plano sa paglikas",
    ],
    0,
    "Ang hazard ay banta na maaaring magdulot ng pinsala sa buhay at ari-arian.",
  ),
  item(
    "Ang kakayahan ng isang komunidad na makabangon mula sa kalamidad ay tinatawag na…",
    ["vulnerability", "resilience", "hazard", "risk"],
    1,
    "Ang resilience ay kakayahang bumangon at umangkop.",
  ),
  item(
    "Aling yugto ng DRRM ang nagaganap bago dumating ang kalamidad?",
    [
      "Disaster response",
      "Disaster preparedness",
      "Rehabilitation and recovery",
      "Relief",
    ],
    1,
    "Ang preparedness ay paghahanda bago ang kalamidad.",
  ),
  item(
    "Sa community-based DRRM (CBDRRM), sino ang pangunahing kalahok?",
    [
      "Ang mga mamamayan ng komunidad",
      "Mga dayuhan lamang",
      "Mga turista",
      "Mga kompanya sa ibang bansa",
    ],
    0,
    "Ang CBDRRM ay pinangungunahan ng mismong komunidad.",
  ),
  item(
    "Kapag may lindol at nasa loob ka ng silid-aralan, ano ang tamang gawin?",
    [
      "Tumakbo agad palabas",
      "Duck, cover and hold",
      "Sumakay ng elevator",
      "Tumayo malapit sa bintana",
    ],
    1,
    "Yumuko, magtago sa ilalim ng mesa at kumapit.",
  ),

  // Globalisasyon
  item(
    "Ano ang globalisasyon?",
    [
      "Pagsasara ng mga bansa sa kalakalan",
      "Mabilis na pagdaloy ng tao, produkto, impormasyon at kapital sa iba't ibang bansa",
      "Pagbabawal ng internet",
      "Paghiwalay ng mga kontinente",
    ],
    1,
    "Ito ang pag-uugnayan ng mga bansa sa ekonomiya, teknolohiya at kultura.",
  ),
  item(
    "Alin ang halimbawa ng globalisasyong teknolohikal?",
    [
      "Paggamit ng internet at social media",
      "Pagtatanim ng palay",
      "Pangingisda gamit ang lambat",
      "Paggawa ng banig",
    ],
    0,
    "Ang internet ay nag-uugnay sa mga tao sa buong mundo.",
  ),
  item(
    "Ano ang tawag sa mga kompanyang may operasyon sa maraming bansa?",
    [
      "Sari-sari store",
      "Multinational/transnational corporations",
      "Kooperatiba",
      "Kalakalang panlokal",
    ],
    1,
    "Ang MNC/TNC ay may sangay sa iba't ibang bansa.",
  ),
  item(
    "Ano ang outsourcing?",
    [
      "Pagkuha ng serbisyo mula sa ibang kompanya o bansa para sa ilang gawain",
      "Pagsasara ng negosyo",
      "Pagbebenta sa palengke",
      "Pag-aangkat ng bigas lamang",
    ],
    0,
    "Halimbawa nito ang BPO o call center sa Pilipinas.",
  ),
  item(
    "Alin ang isang negatibong epekto ng globalisasyon?",
    [
      "Mas maraming pagpipiliang produkto",
      "Paghina ng maliliit na lokal na negosyo dahil sa kompetisyon",
      "Mabilis na komunikasyon",
      "Pagdami ng trabaho sa BPO",
    ],
    1,
    "Nahihirapang makipagsabayan ang maliliit na negosyo sa malalaking dayuhang kompanya.",
  ),
  item(
    'Ang "guarded globalization" ay patakaran ng pamahalaan na…',
    [
      "walang kontrol sa kalakalan",
      "nagbibigay-proteksiyon sa lokal na produkto at negosyo",
      "nagbabawal ng lahat ng import",
      "nagsasara ng hangganan",
    ],
    1,
    "Pinoprotektahan nito ang lokal na industriya laban sa labis na kompetisyon.",
  ),

  // Paggawa at migrasyon
  item(
    "Ano ang tawag sa paglipat ng tao mula sa isang lugar o bansa patungo sa iba?",
    ["Migrasyon", "Urbanisasyon", "Industriyalisasyon", "Kolonyalismo"],
    0,
    "Ang migrasyon ay paglipat ng tirahan.",
  ),
  item(
    'Ano ang "brain drain"?',
    [
      "Pagkakasakit sa utak",
      "Pag-alis ng mga propesyonal at may kasanayan patungo sa ibang bansa",
      "Pagbagsak ng ekonomiya",
      "Pagdami ng mag-aaral",
    ],
    1,
    "Nawawalan ang bansa ng mga dalubhasa kapag sila ay nangibang-bansa.",
  ),
  item(
    "Ang mga OFW ay nakatutulong sa ekonomiya ng Pilipinas sa pamamagitan ng…",
    [
      "remittance",
      "pagbabayad ng utang ng bansa",
      "pagsasara ng negosyo",
      "pag-aangkat ng langis",
    ],
    0,
    "Ang perang ipinapadala nila (remittance) ay malaking tulong sa ekonomiya.",
  ),
  item(
    'Ano ang "mura at flexible labor"?',
    [
      "Mataas na sahod at permanenteng trabaho",
      "Mababang pasahod at kontraktuwal na trabaho",
      "Libreng edukasyon",
      "Pagpapalawig ng bakasyon",
    ],
    1,
    "Ito ay mababang sahod at hindi permanenteng kontrata ng manggagawa.",
  ),
  item(
    'Ang "endo" o end-of-contract ay may kaugnayan sa…',
    ["kontraktuwalisasyon", "pagreretiro", "pagpapakasal", "pag-aaral"],
    0,
    "Ang endo ay paulit-ulit na maikling kontrata para hindi maging regular ang manggagawa.",
  ),
  item(
    "Ang pangunahing dahilan kung bakit maraming Pilipino ang nangingibang-bansa ay…",
    [
      "mas mataas na sahod at oportunidad",
      "ayaw sa pamilya",
      "pagbabakasyon lamang",
      "pag-iwas sa pag-aaral",
    ],
    0,
    "Hinahanap nila ang mas magandang kita at oportunidad.",
  ),

  // Mga isyu sa kasarian
  item(
    "Ano ang pagkakaiba ng sex at gender?",
    [
      "Pareho lang sila",
      "Ang sex ay biyolohikal; ang gender ay mga gampanin at pagkakakilanlang hinubog ng lipunan",
      "Ang gender ay biyolohikal lamang",
      "Ang sex ay tumutukoy sa damit",
    ],
    1,
    "Biyolohikal ang sex; panlipunan at kultural ang gender.",
  ),
  item(
    "Ano ang ibig sabihin ng SOGIE?",
    [
      "Sexual Orientation, Gender Identity and Expression",
      "Social Order and Government Issues",
      "School of Gender in Education",
      "Sex, Origin, Group and Income",
    ],
    0,
    "Ang SOGIE ay oryentasyong sekswal, pagkakakilanlan at pagpapahayag ng kasarian.",
  ),
  item(
    "Anong batas ang Anti-Violence Against Women and Their Children Act?",
    ["RA 9262", "RA 10121", "RA 9003", "RA 8371"],
    0,
    "Ang RA 9262 ay nagpoprotekta sa kababaihan at mga bata laban sa karahasan.",
  ),
  item(
    "Anong batas ang Magna Carta of Women?",
    ["RA 9710", "RA 7877", "RA 10354", "RA 9262"],
    0,
    "Ang RA 9710 ay nagtataguyod ng karapatan ng kababaihan.",
  ),
  item(
    "Ang diskriminasyon batay sa kasarian ay…",
    [
      "pagtrato nang pantay sa lahat",
      "hindi pantay na pagtrato dahil sa kasarian",
      "pagbibigay ng scholarship",
      "pagboto sa halalan",
    ],
    1,
    "Ito ay hindi patas na pagtrato dahil sa kasarian ng tao.",
  ),
  item(
    "Ang Safe Spaces Act (RA 11313) ay naglalayong…",
    [
      "parusahan ang gender-based sexual harassment sa pampublikong lugar at online",
      "magtayo ng mga parke",
      "magbigay ng libreng internet",
      "magpatayo ng ospital",
    ],
    0,
    "Ipinagbabawal nito ang harassment sa kalye, trabaho, paaralan at online.",
  ),

  // Karapatang pantao
  item(
    "Ano ang karapatang pantao?",
    [
      "Mga pribilehiyo ng mayayaman lamang",
      "Mga karapatang taglay ng bawat tao dahil siya ay tao",
      "Mga utos ng pulis",
      "Mga patakaran sa paaralan lamang",
    ],
    1,
    "Likas ito sa bawat tao anuman ang lahi, kasarian o katayuan.",
  ),
  item(
    "Anong dokumento ng United Nations ang pinagtibay noong 1948 tungkol sa karapatang pantao?",
    [
      "Magna Carta",
      "Universal Declaration of Human Rights",
      "Treaty of Paris",
      "Bill of Rights ng US",
    ],
    1,
    "Ang UDHR ay pinagtibay ng UN noong Disyembre 10, 1948.",
  ),
  item(
    "Saang bahagi ng Saligang Batas ng 1987 makikita ang mga karapatan ng mamamayan?",
    [
      "Artikulo II",
      "Artikulo III (Bill of Rights)",
      "Artikulo VI",
      "Artikulo XIV",
    ],
    1,
    "Ang Artikulo III ang Katipunan ng mga Karapatan.",
  ),
  item(
    "Aling ahensiya ang nagsisiyasat ng paglabag sa karapatang pantao sa Pilipinas?",
    ["COMELEC", "Commission on Human Rights (CHR)", "DepEd", "BIR"],
    1,
    "Ang CHR ang nagsisiyasat ng mga paglabag sa karapatang pantao.",
  ),
  item(
    "Ang karapatang bumoto ay halimbawa ng karapatang…",
    ["sibil", "pampulitika", "pangkabuhayan", "pangkultura"],
    1,
    "Ang pagboto ay karapatang pampulitika.",
  ),
  item(
    "Ano ang tungkulin ng bawat tao kaugnay ng karapatang pantao?",
    [
      "Igalang ang karapatan ng iba",
      "Ipagwalang-bahala ang karapatan ng iba",
      "Karapatan lamang ang mahalaga, walang tungkulin",
      "Ipagbili ang karapatan",
    ],
    0,
    "Kaakibat ng karapatan ang tungkuling igalang ang karapatan ng kapuwa.",
  ),

  // Pagkamamamayan
  item(
    "Ayon sa Saligang Batas, ang pagkamamamayang Pilipino ay batay sa prinsipyong…",
    [
      "jus soli lamang",
      "jus sanguinis (dugo ng magulang)",
      "lugar ng trabaho",
      "relihiyon",
    ],
    1,
    "Pilipino ang anak ng magulang na Pilipino: jus sanguinis.",
  ),
  item(
    "Ano ang naturalisasyon?",
    [
      "Pagkawala ng pagkamamamayan",
      "Legal na proseso para maging mamamayan ang isang dayuhan",
      "Pagtatanim ng halaman",
      "Pagboto sa halalan",
    ],
    1,
    "Sa naturalisasyon, nagiging mamamayan ang dayuhan sa pamamagitan ng batas.",
  ),
  item(
    "Ilang taong gulang ang pinakamababang edad para makaboto sa pambansang halalan sa Pilipinas?",
    ["15", "16", "18", "21"],
    2,
    "Labing-walong taong gulang ang minimum na edad ng botante.",
  ),
  item(
    "Ang aktibong mamamayan ay…",
    [
      "walang pakialam sa lipunan",
      "nakikilahok sa mga gawain at isyu ng komunidad at bansa",
      "umiiwas sa pagboto",
      "hindi nagbabayad ng buwis",
    ],
    1,
    "Nakikilahok siya at may malasakit sa lipunan.",
  ),
  item(
    "Alin ang halimbawa ng pagganap ng tungkulin bilang mamamayan?",
    [
      "Pagbabayad ng buwis at pagsunod sa batas",
      "Pagtatapon ng basura sa ilog",
      "Pagbili ng boto",
      "Pag-iwas sa census",
    ],
    0,
    "Ang pagbabayad ng buwis at pagsunod sa batas ay tungkulin ng mamamayan.",
  ),
  item(
    "Ang dual citizenship ng mga Pilipino ay pinahihintulutan ng…",
    ["RA 9225", "RA 9003", "RA 10121", "RA 8293"],
    0,
    "Ang RA 9225 (Citizenship Retention and Re-acquisition Act of 2003).",
  ),

  // Pakikilahok at mabuting pamamahala
  item(
    'Ano ang "good governance"?',
    [
      "Pamamahalang tapat, bukas, may pananagutan at nakikinig sa mamamayan",
      "Pamamahalang walang batas",
      "Pamamahala ng iisang tao lamang",
      "Pamamahalang lihim",
    ],
    0,
    "Ito ay pamamahalang may transparency, accountability at partisipasyon.",
  ),
  item(
    "Ano ang korapsiyon?",
    [
      "Tapat na paglilingkod",
      "Paggamit ng kapangyarihan o pondo ng bayan para sa pansariling kapakinabangan",
      "Pagboto nang tapat",
      "Pagbabayad ng buwis",
    ],
    1,
    "Ito ay pang-aabuso sa tungkulin para sa sariling interes.",
  ),
  item(
    "Ang civil society ay binubuo ng…",
    [
      "mga sangay ng pamahalaan",
      "mga NGO, people's organization at iba pang samahang hindi bahagi ng pamahalaan",
      "mga sundalo",
      "mga dayuhang bansa",
    ],
    1,
    "Ito ay mga organisasyong nagsusulong ng kapakanan ng mamamayan.",
  ),
  item(
    "Aling gawain ang anyo ng pakikilahok na pampolitika?",
    [
      "Pagboto at pakikilahok sa konsultasyon ng barangay",
      "Panonood ng sine",
      "Paglalaro ng online games",
      "Pamimili sa mall",
    ],
    0,
    "Ang pagboto at pakikilahok sa pamahalaang lokal ay pakikilahok na pampolitika.",
  ),
  item(
    "Ano ang layunin ng Freedom of Information (FOI)?",
    [
      "Itago ang impormasyon ng pamahalaan",
      "Bigyan ang mamamayan ng karapatang makakuha ng impormasyon mula sa pamahalaan",
      "Magbenta ng datos",
      "Isara ang mga tanggapan",
    ],
    1,
    "Itinataguyod nito ang transparency sa pamahalaan.",
  ),
  item(
    "Ang participatory governance ay nangangahulugang…",
    [
      "ang mamamayan ay kasama sa pagpaplano at pagpapasya ng pamahalaan",
      "iilang opisyal lamang ang nagpapasya",
      "walang halalan",
      "pagsunod nang walang tanong",
    ],
    0,
    "Kabahagi ang mamamayan sa mga desisyon ng pamahalaan.",
  ),
  item(
    "Ano ang tawag sa ulat ng pamahalaan tungkol sa kita at gastos ng pondo ng bayan na maaaring suriin ng publiko?",
    [
      "Transparency report o full disclosure",
      "Lihim na talaan",
      "Personal na talaarawan",
      "Liham pag-ibig",
    ],
    0,
    "Ang full disclosure ng pondo ay bahagi ng transparency sa mabuting pamamahala.",
  ),
  item(
    "Ang Sangguniang Kabataan (SK) ay halimbawa ng…",
    [
      "pakikilahok ng kabataan sa pamamahala",
      "pribadong kompanya",
      "samahang pang-isports lamang",
      "ahensiya ng ibang bansa",
    ],
    0,
    "Sa SK, nakikilahok ang kabataan sa pamahalaang barangay.",
  ),
];
