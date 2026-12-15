// Wstępny trop lokalizacji (hipoteza), nie zweryfikowany fakt ani współrzędne GPS.
export type LocationGuess = {
  label: string;
  voivodeship: string;
  municipality: string;
  source: "tytuł" | "zamawiający" | "brak";
  estimated: true;
  verified: false;
};

const KNOWN_PLACES: Array<{
  match: RegExp;
  municipality: string;
  voivodeship: string;
}> = [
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
  { match: /^siemianowic(e|ach)(\s+[śs]l[ąa]sk(ie|ich))?$/i, municipality: "Siemianowice Śląskie", voivodeship: "śląskie" },
  { match: /^[śs]wiebodzic(e|ach)$/i, municipality: "Świebodzice", voivodeship: "dolnośląskie" },
  { match: /^[śs]widnic(a|y)$/i, municipality: "Świdnica", voivodeship: "dolnośląskie" },
  { match: /^koniecpol(u)?$/i, municipality: "Koniecpol", voivodeship: "śląskie" },
  { match: /^ryk(i|ach)$/i, municipality: "Ryki", voivodeship: "lubelskie" },
  { match: /^kleczew(ie)?$/i, municipality: "Kleczew", voivodeship: "wielkopolskie" },
  { match: /^zakroczym(iu)?$/i, municipality: "Zakroczym", voivodeship: "mazowieckie" },
  { match: /^rybnik(u|a|iem)?$/i, municipality: "Rybnik", voivodeship: "śląskie" },
  { match: /^bytom(i|iu|a|em)?$/i, municipality: "Bytom", voivodeship: "śląskie" },
  { match: /^rud[aąęy]\s+[śs]l[ąa]sk[aąęiejych]*$/i, municipality: "Ruda Śląska", voivodeship: "śląskie" },
  { match: /^racib[oó]rz(u|a|em)?$/i, municipality: "Racibórz", voivodeship: "śląskie" },
  { match: /^jastrz[ęe]bi(u|e|a|em)(\s*[-–]\s*zdr[oó]j(u|a|em)?)?$/i, municipality: "Jastrzębie-Zdrój", voivodeship: "śląskie" },
  { match: /^ostr[oó]w\s+wielkopolsk[aąeiegoemuch]*$/i, municipality: "Ostrów Wielkopolski", voivodeship: "wielkopolskie" },
  { match: /^jarocin(ie|a|u|em)?$/i, municipality: "Jarocin", voivodeship: "wielkopolskie" },
  { match: /^(miasto\s+)?sieradz(a|owi|em|u)?$/i, municipality: "Sieradz", voivodeship: "łódzkie" },
  { match: /^wysoki(em|m|ego)?\s+mazowiecki(em|m|ego)?$/i, municipality: "Wysokie Mazowieckie", voivodeship: "podlaskie" },
  { match: /^b[ęe]dzin(o|a|ie|u|em)?$/i, municipality: "Będzino", voivodeship: "zachodniopomorskie" },
  { match: /^narewk[aąęiy]$/i, municipality: "Narewka", voivodeship: "podlaskie" },
  { match: /^kramsk(u|a|iem)?$/i, municipality: "Kramsk", voivodeship: "wielkopolskie" },
  { match: /^imielin(ie|a|u|em)?$/i, municipality: "Imielin", voivodeship: "śląskie" },
  { match: /^werchrat[aąęiy]$/i, municipality: "Werchrata", voivodeship: "podkarpackie" },
  { match: /^w[łl]odowic[eaąęuch]*$/i, municipality: "Włodowice", voivodeship: "śląskie" },
  { match: /^przykon[aąęiy]$/i, municipality: "Przykona", voivodeship: "wielkopolskie" },
  { match: /^ostro[łl][ęe]k[aąęie]$/i, municipality: "Ostrołęka", voivodeship: "mazowieckie" },
  { match: /^s[łl]upsk(u|a|iem)?$/i, municipality: "Słupsk", voivodeship: "pomorskie" },
  { match: /^now(e|ych|ym|ymi)?\s+skalmierzyc(e|ach|om)?$/i, municipality: "Nowe Skalmierzyce", voivodeship: "wielkopolskie" },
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
  { match: /^gorz[oó]w(ie|a|u|em)?\s+wielkopolsk(i|im|iego|iemu)?$/i, municipality: "Gorzów Wielkopolski", voivodeship: "lubuskie" },
  { match: /^boron[oó]w(ie|a|u|em)?$/i, municipality: "Boronów", voivodeship: "śląskie" },
  { match: /^brzezin(y|ach|om)?$/i, municipality: "Brzeziny", voivodeship: "łódzkie" },
  { match: /^br[oó]jc(e|ach|om)?$/i, municipality: "Brójce", voivodeship: "łódzkie" },
  { match: /^andrzejew(o|ie|a|u|em)?$/i, municipality: "Andrzejewo", voivodeship: "mazowieckie" },
  { match: /^kra[śs]nik(u|a|iem)?$/i, municipality: "Kraśnik", voivodeship: "lubelskie" },
  { match: /^mys[łl]owic(e|ach|om)?$/i, municipality: "Mysłowice", voivodeship: "śląskie" },
  { match: /^gr[oó]jc(a|owi|u|em|e)?$/i, municipality: "Grójec", voivodeship: "mazowieckie" },
  { match: /^modliborzyc(e|ach|om)?$/i, municipality: "Modliborzyce", voivodeship: "lubelskie" },
  { match: /^tarn[oó]w(ie|a|u|em)?$/i, municipality: "Tarnów", voivodeship: "małopolskie" },
  { match: /^gr[oó]jc(a|owi|u|em|e)?$/i, municipality: "Grójec", voivodeship: "mazowieckie" },
  { match: /^[żz]ark(i|ach|om)?$/i, municipality: "Żarki", voivodeship: "śląskie" },
  { match: /^wielk(a|iej|ą|iej|ą)?\s+w(si|ieś|sią|siu)?$/i, municipality: "Wielka Wieś", voivodeship: "małopolskie" },
  { match: /^starachowic(e|ach|om)?$/i, municipality: "Starachowice", voivodeship: "świętokrzyskie" },
  { match: /^gr[oó]jec$/i, municipality: "Grójec", voivodeship: "mazowieckie" },
  { match: /^strzegom(iu|a|owi|em)?$/i, municipality: "Strzegom", voivodeship: "dolnośląskie" },
  { match: /^jezior(ach|a|om|y)?\s+wielk(ich|ie|im|imi)?$/i, municipality: "Jeziora Wielkie", voivodeship: "kujawsko-pomorskie" },
  { match: /^[żz]ar[oó]w(ie|a|u|em)?$/i, municipality: "Żarów", voivodeship: "dolnośląskie" },
  { match: /^zawierci(e|u|a|em)?$/i, municipality: "Zawiercie", voivodeship: "śląskie" },
  { match: /^[łl][ęe][żz]yc(a|e|ach|om)?$/i, municipality: "Łężyca", voivodeship: "lubuskie" },
  { match: /^tomasz[oó]w(ie|a|u|em)?\s+mazowieck(i|im|iego|iemu)?$/i, municipality: "Tomaszów Mazowiecki", voivodeship: "łódzkie" },
  { match: /^m[ęe]cink(a|i|ę|ą|e|ce)?$/i, municipality: "Męcinka", voivodeship: "dolnośląskie" },
  { match: /^lubran(iec|ca|cowi|cem|cu)?$/i, municipality: "Lubraniec", voivodeship: "kujawsko-pomorskie" },
  { match: /^gorz[oó]w(ie|a|u|em)?\s+wlkp\.?$/i, municipality: "Gorzów Wielkopolski", voivodeship: "lubuskie" },
  { match: /^cieszyn(ie|a|owi|em)?$/i, municipality: "Cieszyn", voivodeship: "śląskie" },
  { match: /^czerwionk(a|i|ę|ą|ce|ach)?[\s\-]+leszczyn(y|ach|om)?$/i, municipality: "Czerwionka-Leszczyny", voivodeship: "śląskie" },
  { match: /^so[sś]nicowic(e|ach|om)?$/i, municipality: "Sośnicowice", voivodeship: "śląskie" },
  { match: /^(miasto\s+)?rzesz[oó]w(ie|a|u|em)?$/i, municipality: "Rzeszów", voivodeship: "podkarpackie" },
  { match: /^wilamowic(e|ach|om)?$/i, municipality: "Wilamowice", voivodeship: "śląskie" },
  { match: /^dobromierz(u|a|owi|em)?$/i, municipality: "Dobromierz", voivodeship: "dolnośląskie" },
  { match: /^rabk(a|i|ę|ą|ce|ach)?[\s\-]+zdr[oó]j(u|a|owi|em)?$/i, municipality: "Rabka-Zdrój", voivodeship: "małopolskie" },
  { match: /^aleksandr[oó]w(ie|a|u|em)?\s+[łl][oó]dzk(i|im|iego|iemu)?$/i, municipality: "Aleksandrów Łódzki", voivodeship: "łódzkie" },
  { match: /^wierzbin(ek|ka|kowi|kiem|ku)?$/i, municipality: "Wierzbinek", voivodeship: "wielkopolskie" },
  { match: /^frampol(a|owi|em|u)?$/i, municipality: "Frampol", voivodeship: "lubelskie" },
  { match: /^przygodzic(e|ach|om)?$/i, municipality: "Przygodzice", voivodeship: "wielkopolskie" },
  { match: /^krzy[żz]anowic(e|ach|om)?$/i, municipality: "Krzyżanowice", voivodeship: "śląskie" },
  { match: /^szemud(u|a|owi|em)?$/i, municipality: "Szemud", voivodeship: "pomorskie" },
  { match: /^jawornik(u|a|owi|em)?\s+polsk(i|im|iego|iemu)?$/i, municipality: "Jawornik Polski", voivodeship: "podkarpackie" },
  { match: /^kaw[ęe]czyn(ie|a|owi|em)?$/i, municipality: "Kawęczyn", voivodeship: "wielkopolskie" },
  { match: /^mokrsk(o|a|u|iem)?$/i, municipality: "Mokrsko", voivodeship: "łódzkie" },
  { match: /^drwini(a|i|ę|ą|e|ach)?$/i, municipality: "Drwinia", voivodeship: "małopolskie" },
  { match: /^wejherow(o|a|u|em|ie)?$/i, municipality: "Wejherowo", voivodeship: "pomorskie" },
  { match: /^ko[śs]cierzyn(a|y|ie|ę|ą)?$/i, municipality: "Kościerzyna", voivodeship: "pomorskie" },
  { match: /^kazimierz(u|a|owi|em)?\s+biskupi(m|ego|emu)?$/i, municipality: "Kazimierz Biskupi", voivodeship: "wielkopolskie" },
  { match: /^ch[aą][śs]n(o|a|u|ie|em)?$/i, municipality: "Chąśno", voivodeship: "łódzkie" },
  { match: /^domaniewic(e|ach|om)?$/i, municipality: "Domaniewice", voivodeship: "łódzkie" },
  { match: /^por[aąbk]+(a|i|ę|ą|ce|ach)?$/i, municipality: "Porąbka", voivodeship: "śląskie" },
  { match: /^lewin(ie|a|u|em)?\s+k[łl]odzk(i|im|iego|iemu)?$/i, municipality: "Lewin Kłodzki", voivodeship: "dolnośląskie" },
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
  { match: /^star(y|ego|emu|ym|ej|ą|e|ych|ym|ymi)?\s+s[aą]cz(a|owi|em|u)?$/i, municipality: "Stary Sącz", voivodeship: "małopolskie" },
  { match: /^tarnowski(e|ch|m|ego|emu)?\s+g[oó]r(y|ach|om)?$/i, municipality: "Tarnowskie Góry", voivodeship: "śląskie" },
  { match: /^golin(a|y|ę|ą|e|ach)?$/i, municipality: "Golina", voivodeship: "wielkopolskie" },
  { match: /^(miejska\s+)?sulmierzyc(e|ach|om)?$/i, municipality: "Sulmierzyce", voivodeship: "łódzkie" },
  { match: /^be[łl]chat[oó]w(ie|a|u|em)?$/i, municipality: "Bełchatów", voivodeship: "łódzkie" },
  { match: /^w[ęe]giersk(a|iej|ą|ich|im)?\s+g[oó]rk(a|i|ę|ą|e|ach)?$/i, municipality: "Węgierska Górka", voivodeship: "śląskie" },
  { match: /^kornowac(a|owi|em|u)?$/i, municipality: "Kornowac", voivodeship: "śląskie" },
  { match: /^zielon(a|ej|ą|ych|ym)?\s+g[oó]r(a|y|ę|ą|e|ach)?$/i, municipality: "Zielona Góra", voivodeship: "lubuskie" },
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
  { match: /^(miejska\s+)?ko[śs]cian(ie|a|owi|em|u)?$/i, municipality: "Kościan", voivodeship: "wielkopolskie" },
  { match: /^ko[łl]obrzeg(u|a|owi|em)?$/i, municipality: "Kołobrzeg", voivodeship: "zachodniopomorskie" },
  { match: /^[żz]or(y|ach|om)?$/i, municipality: "Żory", voivodeship: "śląskie" },
  { match: /^[łl]az(y|om|ach)?$/i, municipality: "Łazy", voivodeship: "śląskie" },
  { match: /^sierak[oó]w(ie|a|u|em)?$/i, municipality: "Sieraków", voivodeship: "wielkopolskie" },
  { match: /^nowosoln(a|y|ę|ą|ie|ach)?$/i, municipality: "Nowosolna", voivodeship: "łódzkie" },
  { match: /^star(e|ego|emu|ym|ej|ą)\s+miast(o|a|u|em|ie)?$/i, municipality: "Stare Miasto", voivodeship: "wielkopolskie" },
  { match: /^[śs]lesin(ie|a|owi|em)?$/i, municipality: "Ślesin", voivodeship: "wielkopolskie" },
  { match: /^janow(sk[a-z]*|ie|a|ego|emu|ym|ej|ą)/i, municipality: "Janów Lubelski", voivodeship: "lubelskie" },
  { match: /^krasnick(a-z]*|i|ego|emu|iemu|a|ej)/i, municipality: "Kraśnik", voivodeship: "lubelskie" },
  { match: /^sokolsk(a-z]*|i|ego|emu|iemu|a|ej)/i, municipality: "Sokółka", voivodeship: "podlaskie" },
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
  { match: /^now(y|ym|ego|emu|ym)\s+sacz(u|a|owi|em)?/i, municipality: "Nowy Sącz", voivodeship: "małopolskie" },
  { match: /^janow(sk[a-z]*|ie|a|ego|emu|ym|ej|\u0105)/i, municipality: "Jan\u00f3w Lubelski", voivodeship: "lubelskie" },
  { match: /^krasnick([a-z]*|i|ego|emu|iemu|a|ej)/i, municipality: "Kra\u015bnik", voivodeship: "lubelskie" },
  { match: /^sokolsk([a-z]*|i|ego|emu|iemu|a|ej)/i, municipality: "Sok\u00f3\u0142ka", voivodeship: "podlaskie" },
  { match: /^sandomiersk([a-z]*|i|ego|emu|iemu|a|ej)/i, municipality: "Sandomierz", voivodeship: "\u015bwi\u0119tokrzyskie" },
  { match: /^wroclawsk([a-z]*|i|ich|ych|ego|emu|a|ej)/i, municipality: "Wroc\u0142aw", voivodeship: "dolno\u015bl\u0105skie" },
  { match: /^poznansk([a-z]*|i|ich|ych|ego|emu|a|ej)/i, municipality: "Pozna\u0144", voivodeship: "wielkopolskie" },
  { match: /^ostrod(a|y|e|zie|\u0105|\u0119)/i, municipality: "Ostr\u00f3da", voivodeship: "warmi\u0144sko-mazurskie" },
  { match: /^ostrow(ek|ka|kowi|kiem|ku)/i, municipality: "Ostr\u00f3wek", voivodeship: "lubelskie" },
  { match: /^maszew(o|a|u|em|ie)/i, municipality: "Maszewo", voivodeship: "lubuskie" },
  { match: /^dzwierzut(y|ach|om)/i, municipality: "D\u017awierzuty", voivodeship: "warmi\u0144sko-mazurskie" },
  { match: /^rydzyn(a|y|ie|\u0105|\u0119)/i, municipality: "Rydzyna", voivodeship: "wielkopolskie" },
  { match: /^genowef(a|y|ie|\u0105|\u0119)/i, municipality: "Genowefa", voivodeship: "wielkopolskie" },
  { match: /^kragol(a|i|\u0119|\u0105|i)/i, municipality: "Kr\u0105gola", voivodeship: "wielkopolskie" },
  { match: /^lubieszow(a|ie|u|em|owi)/i, municipality: "Lubiesz\u00f3w", voivodeship: "lubuskie" },
  { match: /^zlotow(a|ie|u|em|owi)/i, municipality: "Z\u0142ot\u00f3w", voivodeship: "wielkopolskie" },
  { match: /^pil(a|y|e|\u0119|\u0105)/i, municipality: "Pi\u0142a", voivodeship: "wielkopolskie" },
  { match: /^gol(a|i|\u0119|\u0105)/i, municipality: "Gola", voivodeship: "wielkopolskie" },
  { match: /^now(y|ym|ego|emu|ym)\s+sacz(u|a|owi|em)?/i, municipality: "Nowy S\u0105cz", voivodeship: "ma\u0142opolskie" },
];

const VOIVODESHIP_STEMS: Array<{ stem: string; canonical: string }> = [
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

function foldPolish(value: string): string {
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

function normalizeVoivodeship(raw: string): string {
  const folded = foldPolish(raw);
  const found = VOIVODESHIP_STEMS.find((item) => folded.startsWith(item.stem));
  return found ? found.canonical : raw.trim().toLowerCase();
}

function normalizeMunicipality(raw: string): string {
  const trimmed = raw.trim().replace(/-+$/g, "");
  if (trimmed.includes(" ")) return trimmed;
  if (/ie$/i.test(trimmed)) return trimmed.replace(/ie$/i, "o");
  if (/ach$/i.test(trimmed)) return trimmed.replace(/ach$/i, "e");
  return trimmed;
}

// To wygląda na nazwę firmy, przymiotnik lub nie-miejscowość (np. "Elbląskim Przedsiębiorstwie", "Główny")
function looksLikeOrganization(label: string): boolean {
  const cleaned = label.trim().replace(/-+$/g, "");
  if (!cleaned) return true;
  const lower = cleaned.toLowerCase();
  if (NON_PLACE_WORDS.has(lower)) return true;
  if (lower.split(/\s+/).some((w) => NON_PLACE_WORDS.has(w))) return true;
  if (/przedsi[eę]biorstw|sp[oó][łl]k|zak[łl]ad|urz[aą]d|oddzia[łl]|powiat|gmin|centrum|dyrekcj|zarz[aą]d/i.test(cleaned)) return true;
  return /(im|ym|ej|ego|ich|ych)$/i.test(cleaned.split(/\s+/)[0]);
}

function extractVoivodeship(text: string): string | undefined {
  const m = text.match(/\b(?:woj\.|wojew[oó]dztw[oaie])\s+([a-ząćęłńóśźż-]+(?:\s+[a-ząćęłńóśźż-]+)?)/i);
  if (!m?.[1]) return undefined;
  return normalizeVoivodeship(m[1]);
}

function enrichAdmin(label: string, fullText: string, source: "tytuł" | "zamawiający"): { municipality: string; voivodeship: string } {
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


function matchKnownFromCombined(combined: string): LocationGuess | undefined {
  const tokens = combined.match(/[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż-]+(?:\s+[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż-]+)?/g) ?? [];
  for (const tok of tokens) {
    const cleaned = tok.trim().replace(/-+$/g, "");
    if (!cleaned || looksLikeOrganization(cleaned)) continue;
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
  return undefined;
}

export function guessLocation(title: string, buyer = ""): LocationGuess {
  const combined = `${title} ${buyer}`;
  const fromTitle = [...title.matchAll(/\b(?:w|we|na|okolice|rejon)\s+([A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż-]+(?:\s+[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż-]+)?)/g)]
    .map((c) => c[1].trim().replace(/-+$/g, ""))
    .find((candidate) => KNOWN_PLACES.some((e) => e.match.test(candidate)) || !looksLikeOrganization(candidate));
  if (fromTitle) {
    const label = fromTitle;
    const admin = enrichAdmin(label, combined, "tytuł");
    return { label, ...admin, source: "tytuł", estimated: true, verified: false };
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
    if (looksLikeOrganization(cleaned)) continue;
    const known = KNOWN_PLACES.find((entry) => entry.match.test(cleaned));
    if (known) {
      return {
        label: cleaned,
        municipality: known.municipality,
        voivodeship: known.voivodeship,
        source: "zamawiaj\u0105cy",
        estimated: true,
        verified: false,
      };
    }
  }
  const fallbackGuess = matchKnownFromCombined(combined);
  if (fallbackGuess) return fallbackGuess;

  return {
    label: "nieokreślona",
    municipality: "nieokreślona",
    voivodeship: extractVoivodeship(combined) ?? "nieokreślone",
    source: "brak",
    estimated: true,
    verified: false,
  };
}
