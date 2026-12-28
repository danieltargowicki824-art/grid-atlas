"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isNationalBuyer = isNationalBuyer;
exports.guessLocation = guessLocation;
const KNOWN_PLACES = [
    { match: /^gliwic/i, municipality: "Gliwice", voivodeship: "śląskie" },
    { match: /^malechow/i, municipality: "Malechowo", voivodeship: "zachodniopomorskie" },
    { match: /^bia[łl]y(m)?stok(u)?$/i, municipality: "Białystok", voivodeship: "podlaskie" },
    { match: /^toru[nń](iu)?$/i, municipality: "Toruń", voivodeship: "kujawsko-pomorskie" },
    { match: /^elbl[aą]g(u)?$/i, municipality: "Elbląg", voivodeship: "warmińsko-mazurskie" },
    { match: /^warszaw(a|ie|y)$/i, municipality: "Warszawa", voivodeship: "mazowieckie" },
    { match: /^krak[oó]w(ie)?$/i, municipality: "Kraków", voivodeship: "małopolskie" },
    { match: /^[łl][oó]d(zi|ź)$/i, municipality: "Łódź", voivodeship: "łódzkie" },
    { match: /^wroc[łl]aw(iu)?$/i, municipality: "Wrocław", voivodeship: "dolnośląskie" },
    { match: /^pozna[nń](iu)?$/i, municipality: "Poznań", voivodeship: "wielkopolskie" },
    { match: /^gda[nń]sk(u)?$/i, municipality: "Gdańsk", voivodeship: "pomorskie" },
    { match: /^szczecin(ie)?$/i, municipality: "Szczecin", voivodeship: "zachodniopomorskie" },
    { match: /^bydgoszcz(y)?$/i, municipality: "Bydgoszcz", voivodeship: "kujawsko-pomorskie" },
    { match: /^lublin(ie)?$/i, municipality: "Lublin", voivodeship: "lubelskie" },
    { match: /^katowic(e|ach)$/i, municipality: "Katowice", voivodeship: "śląskie" },
    { match: /^kielc(e|ach)$/i, municipality: "Kielce", voivodeship: "świętokrzyskie" },
    { match: /^olsztyn(ie)?$/i, municipality: "Olsztyn", voivodeship: "warmińsko-mazurskie" },
    { match: /^rzesz[oó]w(ie)?$/i, municipality: "Rzeszów", voivodeship: "podkarpackie" },
    { match: /^opol(e|u)$/i, municipality: "Opole", voivodeship: "opolskie" },
    { match: /^zabrz(e|u)$/i, municipality: "Zabrze", voivodeship: "śląskie" },
    { match: /^radlin(ie)?$/i, municipality: "Radlin", voivodeship: "śląskie" },
    { match: /^[łl]om[żz](a|y)$/i, municipality: "Łomża", voivodeship: "podlaskie" },
    { match: /^pabianic(e|ach)$/i, municipality: "Pabianice", voivodeship: "łódzkie" },
    { match: /^radomsk(o|u)$/i, municipality: "Radomsko", voivodeship: "łódzkie" },
    { match: /^sosnow(iec|cu)$/i, municipality: "Sosnowiec", voivodeship: "śląskie" },
    { match: /^[śs]wiebodzic(e|ach)$/i, municipality: "Świebodzice", voivodeship: "dolnośląskie" },
    { match: /^[śs]widnic(a|y)$/i, municipality: "Świdnica", voivodeship: "dolnośląskie" },
    { match: /^koniecpol(u)?$/i, municipality: "Koniecpol", voivodeship: "śląskie" },
    { match: /^ryk(i|ach)$/i, municipality: "Ryki", voivodeship: "lubelskie" },
    { match: /^kleczew(ie)?$/i, municipality: "Kleczew", voivodeship: "wielkopolskie" },
    { match: /^zakroczym(iu)?$/i, municipality: "Zakroczym", voivodeship: "mazowieckie" },
    { match: /^rybnik(u|a|iem)?$/i, municipality: "Rybnik", voivodeship: "śląskie" },
    { match: /^bytom(i|iu|a|em)?$/i, municipality: "Bytom", voivodeship: "śląskie" },
    { match: /^racib[oó]rz(u|a|em)?$/i, municipality: "Racibórz", voivodeship: "śląskie" },
    { match: /^jarocin(ie|a|u|em)?$/i, municipality: "Jarocin", voivodeship: "wielkopolskie" },
    { match: /^b[ęe]dzin(o|a|ie|u|em)?$/i, municipality: "Będzino", voivodeship: "zachodniopomorskie" },
    { match: /^narewk[aąęiy]$/i, municipality: "Narewka", voivodeship: "podlaskie" },
    { match: /^kramsk(u|a|iem)?$/i, municipality: "Kramsk", voivodeship: "wielkopolskie" },
    { match: /^imielin(ie|a|u|em)?$/i, municipality: "Imielin", voivodeship: "śląskie" },
    { match: /^werchrat[aąęiy]$/i, municipality: "Werchrata", voivodeship: "podkarpackie" },
    { match: /^w[łl]odowic[eaąęuch]*$/i, municipality: "Włodowice", voivodeship: "śląskie" },
    { match: /^przykon[aąęiy]$/i, municipality: "Przykona", voivodeship: "wielkopolskie" },
    { match: /^ostro[łl][ęe]k[aąęie]$/i, municipality: "Ostrołęka", voivodeship: "mazowieckie" },
    { match: /^s[łl]upsk(u|a|iem)?$/i, municipality: "Słupsk", voivodeship: "pomorskie" },
    { match: /^mied[źz]n[aąęiejych]*$/i, municipality: "Miedźna", voivodeship: "śląskie" },
    { match: /^[żz]ychlin(ie|a|u|em)?$/i, municipality: "Żychlin", voivodeship: "łódzkie" },
    { match: /^andrespol(u|a|em|owi)?$/i, municipality: "Andrespol", voivodeship: "łódzkie" },
    { match: /^ropczyc(e|ach|om)?$/i, municipality: "Ropczyce", voivodeship: "podkarpackie" },
    { match: /^gnojnik(u|a|iem)?$/i, municipality: "Gnojnik", voivodeship: "małopolskie" },
    { match: /^kozieg[łl]ow(y|ach|om)?$/i, municipality: "Koziegłowy", voivodeship: "śląskie" },
    { match: /^parady[żz](a|owi|em|u)?$/i, municipality: "Paradyż", voivodeship: "łódzkie" },
    { match: /^miko[łl][oó]w(ie|a|u|em)?$/i, municipality: "Mikołów", voivodeship: "śląskie" },
    { match: /^libi[aą][żz](a|owi|em|u)?$/i, municipality: "Libiąż", voivodeship: "małopolskie" },
    { match: /^golesz[oó]w(ie|a|u|em)?$/i, municipality: "Goleszów", voivodeship: "śląskie" },
    { match: /^boron[oó]w(ie|a|u|em)?$/i, municipality: "Boronów", voivodeship: "śląskie" },
    { match: /^brzezin(y|ach|om)?$/i, municipality: "Brzeziny", voivodeship: "łódzkie" },
    { match: /^br[oó]jc(e|ach|om)?$/i, municipality: "Brójce", voivodeship: "łódzkie" },
    { match: /^andrzejew(o|ie|a|u|em)?$/i, municipality: "Andrzejewo", voivodeship: "mazowieckie" },
    { match: /^kra[śs]nik(u|a|iem)?$/i, municipality: "Kraśnik", voivodeship: "lubelskie" },
    { match: /^mys[łl]owic(e|ach|om)?$/i, municipality: "Mysłowice", voivodeship: "śląskie" },
    { match: /^gr[oó]jc(a|owi|u|em|e)?$/i, municipality: "Grójec", voivodeship: "mazowieckie" },
    { match: /^modliborzyc(e|ach|om)?$/i, municipality: "Modliborzyce", voivodeship: "lubelskie" },
    { match: /^tarn[oó]w(ie|a|u|em)?$/i, municipality: "Tarnów", voivodeship: "małopolskie" },
    { match: /^[żz]ark(i|ach|om)?$/i, municipality: "Żarki", voivodeship: "śląskie" },
    { match: /^starachowic(e|ach|om)?$/i, municipality: "Starachowice", voivodeship: "świętokrzyskie" },
    { match: /^gr[oó]jec$/i, municipality: "Grójec", voivodeship: "mazowieckie" },
    { match: /^strzegom(iu|a|owi|em)?$/i, municipality: "Strzegom", voivodeship: "dolnośląskie" },
    { match: /^[żz]ar[oó]w(ie|a|u|em)?$/i, municipality: "Żarów", voivodeship: "dolnośląskie" },
    { match: /^zawierci(e|u|a|em)?$/i, municipality: "Zawiercie", voivodeship: "śląskie" },
    { match: /^[łl][ęe][żz]yc(a|e|ach|om)?$/i, municipality: "Łężyca", voivodeship: "lubuskie" },
    { match: /^m[ęe]cink(a|i|ę|ą|e|ce)?$/i, municipality: "Męcinka", voivodeship: "dolnośląskie" },
    { match: /^lubran(iec|ca|cowi|cem|cu)?$/i, municipality: "Lubraniec", voivodeship: "kujawsko-pomorskie" },
    { match: /^cieszyn(ie|a|owi|em)?$/i, municipality: "Cieszyn", voivodeship: "śląskie" },
    { match: /^so[sś]nicowic(e|ach|om)?$/i, municipality: "Sośnicowice", voivodeship: "śląskie" },
    { match: /^wilamowic(e|ach|om)?$/i, municipality: "Wilamowice", voivodeship: "śląskie" },
    { match: /^dobromierz(u|a|owi|em)?$/i, municipality: "Dobromierz", voivodeship: "dolnośląskie" },
    { match: /^wierzbin(ek|ka|kowi|kiem|ku)?$/i, municipality: "Wierzbinek", voivodeship: "wielkopolskie" },
    { match: /^frampol(a|owi|em|u)?$/i, municipality: "Frampol", voivodeship: "lubelskie" },
    { match: /^przygodzic(e|ach|om)?$/i, municipality: "Przygodzice", voivodeship: "wielkopolskie" },
    { match: /^krzy[żz]anowic(e|ach|om)?$/i, municipality: "Krzyżanowice", voivodeship: "śląskie" },
    { match: /^szemud(u|a|owi|em)?$/i, municipality: "Szemud", voivodeship: "pomorskie" },
    { match: /^kaw[ęe]czyn(ie|a|owi|em)?$/i, municipality: "Kawęczyn", voivodeship: "wielkopolskie" },
    { match: /^mokrsk(o|a|u|iem)?$/i, municipality: "Mokrsko", voivodeship: "łódzkie" },
    { match: /^drwini(a|i|ę|ą|e|ach)?$/i, municipality: "Drwinia", voivodeship: "małopolskie" },
    { match: /^wejherow(o|a|u|em|ie)?$/i, municipality: "Wejherowo", voivodeship: "pomorskie" },
    { match: /^ko[śs]cierzyn(a|y|ie|ę|ą)?$/i, municipality: "Kościerzyna", voivodeship: "pomorskie" },
    { match: /^ch[aą][śs]n(o|a|u|ie|em)?$/i, municipality: "Chąśno", voivodeship: "łódzkie" },
    { match: /^domaniewic(e|ach|om)?$/i, municipality: "Domaniewice", voivodeship: "łódzkie" },
    { match: /^por[aąbk]+(a|i|ę|ą|ce|ach)?$/i, municipality: "Porąbka", voivodeship: "śląskie" },
    { match: /^legnic(a|y|ę|ą|e|ach)?$/i, municipality: "Legnica", voivodeship: "dolnośląskie" },
    { match: /^radzi[łl][oó]w(ie|a|u|em)?$/i, municipality: "Radziłów", voivodeship: "podlaskie" },
    { match: /^chorz[oó]w(ie|a|u|em)?$/i, municipality: "Chorzów", voivodeship: "śląskie" },
    { match: /^grajew(o|a|u|em|ie)?$/i, municipality: "Grajewo", voivodeship: "podlaskie" },
    { match: /^rum(ia|i|ie|ę|ą)?$/i, municipality: "Rumia", voivodeship: "pomorskie" },
    { match: /^[śs]wierklaniec$/i, municipality: "Świerklaniec", voivodeship: "śląskie" },
    { match: /^koszalin(ie|a|owi|em)?$/i, municipality: "Koszalin", voivodeship: "zachodniopomorskie" },
    { match: /^odolan[oó]w(ie|a|u|em)?$/i, municipality: "Odolanów", voivodeship: "wielkopolskie" },
    { match: /^[łl]odygowic(e|ach|om)?$/i, municipality: "Łodygowice", voivodeship: "śląskie" },
    { match: /^tych(y|ach|om)?$/i, municipality: "Tychy", voivodeship: "śląskie" },
    { match: /^radom(iu|ia|iowi|iem)?$/i, municipality: "Radom", voivodeship: "mazowieckie" },
    { match: /^ostro[łl][ęe]k(a|i|ę|ą|ce|ach)?$/i, municipality: "Ostrołęka", voivodeship: "mazowieckie" },
    { match: /^golin(a|y|ę|ą|e|ach)?$/i, municipality: "Golina", voivodeship: "wielkopolskie" },
    { match: /^be[łl]chat[oó]w(ie|a|u|em)?$/i, municipality: "Bełchatów", voivodeship: "łódzkie" },
    { match: /^kornowac(a|owi|em|u)?$/i, municipality: "Kornowac", voivodeship: "śląskie" },
    { match: /^god[oó]w(ie|a|u|em)?$/i, municipality: "Godów", voivodeship: "śląskie" },
    { match: /^pysznic(a|y|ę|ą|e|ach)?$/i, municipality: "Pysznica", voivodeship: "podkarpackie" },
    { match: /^myszk[oó]w(ie|a|u|em)?$/i, municipality: "Myszków", voivodeship: "śląskie" },
    { match: /^bia[łl]acz[oó]w(ie|a|u|em)?$/i, municipality: "Białaczów", voivodeship: "łódzkie" },
    { match: /^gdyni(a|i|ę|ą|e|ach)?$/i, municipality: "Gdynia", voivodeship: "pomorskie" },
    { match: /^czelad[źz](i|y|ą|e|ach)?$/i, municipality: "Czeladź", voivodeship: "śląskie" },
    { match: /^che[łl]m(ie|a|owi|em|u)?$/i, municipality: "Chełm", voivodeship: "lubelskie" },
    { match: /^pi[łl](a|y|ę|ą|e|ach)?$/i, municipality: "Piła", voivodeship: "wielkopolskie" },
    { match: /^s[łl]upsk(u|a|owi|em|ie)?$/i, municipality: "Słupsk", voivodeship: "pomorskie" },
    { match: /^cz[ęe]stochow(a|y|ę|ą|ie|ach)?$/i, municipality: "Częstochowa", voivodeship: "śląskie" },
    { match: /^ko[łl]obrzeg(u|a|owi|em)?$/i, municipality: "Kołobrzeg", voivodeship: "zachodniopomorskie" },
    { match: /^[żz]or(y|ach|om)?$/i, municipality: "Żory", voivodeship: "śląskie" },
    { match: /^[łl]az(y|om|ach)?$/i, municipality: "Łazy", voivodeship: "śląskie" },
    { match: /^sierak[oó]w(ie|a|u|em)?$/i, municipality: "Sieraków", voivodeship: "wielkopolskie" },
    { match: /^nowosoln(a|y|ę|ą|ie|ach)?$/i, municipality: "Nowosolna", voivodeship: "łódzkie" },
    { match: /^[śs]lesin(ie|a|owi|em)?$/i, municipality: "Ślesin", voivodeship: "wielkopolskie" },
    { match: /^janow(sk[a-z]*|ie|a|ego|emu|ym|ej|ą)/i, municipality: "Janów Lubelski", voivodeship: "lubelskie" },
    { match: /^krasnick(a-z]*|i|ego|emu|iemu|a|ej)/i, municipality: "Kraśnik", voivodeship: "lubelskie" },
    { match: /^sandomiersk(a-z]*|i|ego|emu|iemu|a|ej)/i, municipality: "Sandomierz", voivodeship: "świętokrzyskie" },
    { match: /^wroclawsk(a-z]*|i|ich|ych|ego|emu|a|ej)/i, municipality: "Wrocław", voivodeship: "dolnośląskie" },
    { match: /^poznansk(a-z]*|i|ich|ych|ego|emu|a|ej)/i, municipality: "Poznań", voivodeship: "wielkopolskie" },
    { match: /^ostrod(a|y|e|zie|ą|ę)/i, municipality: "Ostróda", voivodeship: "warmińsko-mazurskie" },
    { match: /^ostrow(ek|ka|kowi|kiem|ku)/i, municipality: "Ostrówek", voivodeship: "lubelskie" },
    { match: /^maszew(o|a|u|em|ie)/i, municipality: "Maszewo", voivodeship: "lubuskie" },
    { match: /^dzwierzut(y|ach|om)/i, municipality: "Dźwierzuty", voivodeship: "warmińsko-mazurskie" },
    { match: /^rydzyn(a|y|ie|ą|ę)/i, municipality: "Rydzyna", voivodeship: "wielkopolskie" },
    { match: /^genowef(a|y|ie|ą|ę)/i, municipality: "Genowefa", voivodeship: "wielkopolskie" },
    { match: /^kragol(a|i|ę|ą|i)/i, municipality: "Krągola", voivodeship: "wielkopolskie" },
    { match: /^lubieszow(a|ie|u|em|owi)/i, municipality: "Lubieszów", voivodeship: "lubuskie" },
    { match: /^zlotow(a|ie|u|em|owi)/i, municipality: "Złotów", voivodeship: "wielkopolskie" },
    { match: /^pil(a|y|e|ę|ą)/i, municipality: "Piła", voivodeship: "wielkopolskie" },
    { match: /^gol(a|i|ę|ą)/i, municipality: "Gola", voivodeship: "wielkopolskie" },
    { match: /^krasnick([a-z]*|i|ego|emu|iemu|a|ej)/i, municipality: "Kraśnik", voivodeship: "lubelskie" },
    { match: /^sandomiersk([a-z]*|i|ego|emu|iemu|a|ej)/i, municipality: "Sandomierz", voivodeship: "świętokrzyskie" },
    { match: /^wroclawsk([a-z]*|i|ich|ych|ego|emu|a|ej)/i, municipality: "Wrocław", voivodeship: "dolnośląskie" },
    { match: /^poznansk([a-z]*|i|ich|ych|ego|emu|a|ej)/i, municipality: "Poznań", voivodeship: "wielkopolskie" },
    { match: /^jastrz[eę]b(i|iu|ie|ia|iem|e-zdr[oó]j|i-zdr[oó]j)?$/i, municipality: "Jastrzębie-Zdrój", voivodeship: "śląskie" },
    { match: /^gorz[oó]w(\s+wlkp\.?|\s+wielkopolski)?$/i, municipality: "Gorzów Wielkopolski", voivodeship: "lubuskie" },
    { match: /^ostr[oó]d(a|y|e|zie|ą|ę)$/i, municipality: "Ostróda", voivodeship: "warmińsko-mazurskie" },
    { match: /^bobolic[eaąęuy]*$/i, municipality: "Bobolice", voivodeship: "zachodniopomorskie" },
    { match: /^stalow[aąeęiówu]*$/i, municipality: "Stalowa Wola", voivodeship: "podkarpackie" },
    { match: /^rud[aąeęiówu]*$/i, municipality: "Ruda Śląska", voivodeship: "śląskie" },
    { match: /^siemianowic[eaąęich]*$/i, municipality: "Siemianowice Śląskie", voivodeship: "śląskie" },
    { match: /^sochaczew(ie|a|u|em)?$/i, municipality: "Sochaczew", voivodeship: "mazowieckie" },
    { match: /^tarnowsk[ieaąówych]*$/i, municipality: "Tarnowskie Góry", voivodeship: "śląskie" },
    { match: /^jeziorsk[oaąue]*$/i, municipality: "Jeziorsko", voivodeship: "łódzkie" },
    { match: /^zielon[aąeęóych]*$/i, municipality: "Zielona Góra", voivodeship: "lubuskie" },
    { match: /^sok[oó]lk[aąęie]*$/i, municipality: "Sokółka", voivodeship: "podlaskie" },
    { match: /^manow[oaąue]*$/i, municipality: "Manowo", voivodeship: "zachodniopomorskie" },
    { match: /^grodzisk[aąeiuow]*$/i, municipality: "Grodzisk Mazowiecki", voivodeship: "mazowieckie" },
    { match: /^ptaszkow[oaąue]*$/i, municipality: "Ptaszkowo", voivodeship: "wielkopolskie" },
    { match: /^kotow[oaąue]*$/i, municipality: "Kotowo", voivodeship: "wielkopolskie" },
    { match: /^łazienk[iaąów]*$/i, municipality: "Warszawa", voivodeship: "mazowieckie" },
    { match: /^bielsk[oa]?-?bia[?l][a?e?y]?$/i, municipality: "Bielsko-Bia?a", voivodeship: "?l?skie" },
    { match: /^wa[?l]brzych(u|a|owi|em)?$/i, municipality: "Wa?brzych", voivodeship: "dolno?l?skie" },
    { match: /^zamo[?s][?c](ia|i|owi|em)?$/i, municipality: "Zamo??", voivodeship: "lubelskie" },
    { match: /^suwa[?l]k(i|ach|om)?$/i, municipality: "Suwa?ki", voivodeship: "podlaskie" },
    { match: /^konin(ie|a|owi|em)?$/i, municipality: "Konin", voivodeship: "wielkopolskie" },
    { match: /^kalisz(u|a|owi|em)?$/i, municipality: "Kalisz", voivodeship: "wielkopolskie" },
    { match: /^p[?l]ock(u|a|iem)?$/i, municipality: "P?ock", voivodeship: "mazowieckie" },
];
const VOIVODESHIP_STEMS = [
    { stem: "dolnoslask", canonical: "dolnośląskie" },
    { stem: "kujawskopomorsk", canonical: "kujawsko-pomorskie" },
    { stem: "lubelsk", canonical: "lubelskie" },
    { stem: "lubusk", canonical: "lubuskie" },
    { stem: "lodzk", canonical: "łódzkie" },
    { stem: "malopolsk", canonical: "małopolskie" },
    { stem: "mazowieck", canonical: "mazowieckie" },
    { stem: "opolsk", canonical: "opolskie" },
    { stem: "podkarpack", canonical: "podkarpackie" },
    { stem: "podlask", canonical: "podlaskie" },
    { stem: "pomorsk", canonical: "pomorskie" },
    { stem: "slask", canonical: "śląskie" },
    { stem: "swietokrzysk", canonical: "świętokrzyskie" },
    { stem: "warminskomazursk", canonical: "warmińsko-mazurskie" },
    { stem: "wielkopolsk", canonical: "wielkopolskie" },
    { stem: "zachodniopomorsk", canonical: "zachodniopomorskie" },
];
const NON_PLACE_WORDS = new Set([
    "główny",
    "głównego",
    "głównym",
    "trybunalski",
    "wielkopolski",
    "wielkopolskiego",
    "energii",
    "polski",
    "polskiej",
    "śląskiej",
    "wschód",
    "zachód",
    "północ",
    "południe",
    "domu",
    "oczyszczalni",
    "zespołu",
    "akademii",
    "mieście",
    "elektrociepłowni",
    "elektrociepłownia",
    "reprezentowana",
    "reprezentowany",
    "reprezentowani",
]);
function foldPolish(value) {
    return value
        .toLowerCase()
        .replaceAll("ą", "a")
        .replaceAll("ć", "c")
        .replaceAll("ę", "e")
        .replaceAll("ł", "l")
        .replaceAll("ń", "n")
        .replaceAll("ó", "o")
        .replaceAll("ś", "s")
        .replaceAll("ź", "z")
        .replaceAll("ż", "z")
        .replace(/[^a-z]+/g, "");
}
function normalizeVoivodeship(raw) {
    const folded = foldPolish(raw);
    const found = VOIVODESHIP_STEMS.find((item) => folded.startsWith(item.stem));
    return found ? found.canonical : raw.trim().toLowerCase();
}
function normalizeMunicipality(raw) {
    const trimmed = raw.trim().replace(/-+$/g, "");
    if (trimmed.includes(" "))
        return trimmed;
    if (/ie$/i.test(trimmed))
        return trimmed.replace(/ie$/i, "o");
    if (/ach$/i.test(trimmed))
        return trimmed.replace(/ach$/i, "e");
    return trimmed;
}
// To wygląda na nazwę firmy, przymiotnik lub nie-miejscowość (np. "Elbląskim Przedsiębiorstwie", "Główny")
function looksLikeOrganization(label) {
    const cleaned = label.trim().replace(/-+$/g, "");
    if (!cleaned)
        return true;
    const lower = cleaned.toLowerCase();
    if (NON_PLACE_WORDS.has(lower))
        return true;
    if (lower.split(/\s+/).some((w) => NON_PLACE_WORDS.has(w)))
        return true;
    if (/przedsi[eę]biorstw|sp[oó][łl]k|zak[łl]ad|urz[aą]d|oddzia[łl]|powiat|gmin|centrum|dyrekcj|zarz[aą]d/i.test(cleaned))
        return true;
    return /(im|ym|ej|ego|ich|ych)$/i.test(cleaned.split(/\s+/)[0]);
}
function extractVoivodeship(text) {
    const m = text.match(/\b(?:woj\.|wojew[oó]dztw[oaie])\s+([a-ząćęłńóśźż-]+(?:\s+[a-ząćęłńóśźż-]+)?)/i);
    if (!m?.[1])
        return undefined;
    return normalizeVoivodeship(m[1]);
}
function enrichAdmin(label, fullText, source) {
    const known = KNOWN_PLACES.find((entry) => entry.match.test(label));
    if (known) {
        return { municipality: known.municipality, voivodeship: known.voivodeship };
    }
    const explicitVoiv = extractVoivodeship(fullText);
    return {
        municipality: (source === "zamawiający" || explicitVoiv !== undefined) ? normalizeMunicipality(label) : "nieokreślona",
        voivodeship: explicitVoiv ?? "nieokreślone",
    };
}
const NATIONAL_BUYER_RX = /(wody polskie|generalna dyrekcja dr[óo]g krajowych|polskie sieci elektroenergetyczne|polskie elektrownie j[aą]drowe|pkp polskie linie kolejowe|energa-operator|\b(gddkia|pkp plk|pse|pej|tauron|enea|pge)\b)/i;
function isNationalBuyer(buyer = "", title = "") {
    return NATIONAL_BUYER_RX.test(`${buyer} ${title}`);
}
const BUYER_CITY_FALLBACKS = [
    { rx: /gorz[óo]w wielkopolski/i, municipality: "Gorzów Wielkopolski", voivodeship: "lubuskie", label: "Gorzów Wielkopolski" },
    { rx: /stalowowolsk/i, municipality: "Stalowa Wola", voivodeship: "podkarpackie", label: "Stalowa Wola" },
    { rx: /powiat lubelski/i, municipality: "Lublin", voivodeship: "lubelskie", label: "Lublin" },
    { rx: /powiat sandomierski/i, municipality: "Sandomierz", voivodeship: "świętokrzyskie", label: "Sandomierz" },
    { rx: /powiat sok[óo]lsk/i, municipality: "Sokółka", voivodeship: "podlaskie", label: "Sokółka" },
    { rx: /portu?\s+gda[ńn]sk/i, municipality: "Gdańsk", voivodeship: "pomorskie", label: "Gdańsk" },
    { rx: /muzeum [łl]azienki kr[óo]lewskie|ministerstwo finans[óo]w|komenda g[łl][óo]wna policji/i, municipality: "Warszawa", voivodeship: "mazowieckie", label: "Warszawa" },
    { rx: /nadle[śs]nictwo daleszyce/i, municipality: "Daleszyce", voivodeship: "świętokrzyskie", label: "Daleszyce" },
    { rx: /wysokiem mazowieckiem/i, municipality: "Wysokie Mazowieckie", voivodeship: "podlaskie", label: "Wysokie Mazowieckie" },
    { rx: /podkarpacki zarz[aą]d dr[óo]g wojew[óo]dzkich/i, municipality: "Rzeszów", voivodeship: "podkarpackie", label: "Rzeszów" },
];
function guessLocation(title, buyer = "") {
    const combined = `${title} ${buyer}`;
    const fromTitle = [...title.matchAll(/\b(?:w|we|na|okolice|rejon)\s+([A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż-]+(?:\s+[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż-]+)?)/g)]
        .map((c) => c[1].trim().replace(/-+$/g, ""))
        .find((candidate) => KNOWN_PLACES.some((e) => e.match.test(candidate)) || !looksLikeOrganization(candidate));
    if (fromTitle) {
        const label = fromTitle;
        const admin = enrichAdmin(label, combined, "tytuł");
        if (admin.municipality && admin.municipality !== "nieokreślona") {
            return { label, ...admin, source: "tytuł", estimated: true, verified: false };
        }
    }
    const fromBuyer = buyer.match(/\b(?:Urząd\s+(?:Miasta|Gminy|Marszałkowski)\s+(?:w\s+|we\s+)?|Gmina\s+|Miasto\s+)([A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż-]+(?:\s+[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż-]+)?)/i);
    if (fromBuyer?.[1]) {
        const label = fromBuyer[1].trim().replace(/-+$/g, "");
        const admin = enrichAdmin(label, combined, "zamawiający");
        return { label, ...admin, source: "zamawiający", estimated: true, verified: false };
    }
    const wordTokens = combined.match(/\p{Lu}[\p{L}-]+(?:\s+\p{Lu}[\p{L}-]+)?/gu) ?? [];
    for (const tok of wordTokens) {
        const cleaned = tok.trim().replace(/-+$/g, "");
        if (!cleaned || looksLikeOrganization(cleaned))
            continue;
        const known = KNOWN_PLACES.find((entry) => entry.match.test(cleaned));
        if (known) {
            return {
                label: cleaned,
                municipality: known.municipality,
                voivodeship: known.voivodeship,
                source: "zamawiający",
                estimated: true,
                verified: false,
            };
        }
    }
    for (const fb of BUYER_CITY_FALLBACKS) {
        if (fb.rx.test(combined)) {
            return {
                label: fb.label,
                municipality: fb.municipality,
                voivodeship: fb.voivodeship,
                source: "zamawiający",
                estimated: true,
                verified: false,
            };
        }
    }
    return {
        label: "nieokreślona",
        municipality: "nieokreślona",
        voivodeship: extractVoivodeship(combined) ?? "nieokreślone",
        source: "brak",
        estimated: true,
        verified: false,
    };
}
