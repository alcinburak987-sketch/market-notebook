import * as english from "./data.en.js";
import { lang } from "./lang.js";

// Money is always a whole number of kuruş (1 lira = 100 kuruş).
export const START_CASH = 5_000_000;
export const SALARY = 500_000;

// Rules as researched on 2026-12-25, see docs/design-v2.md.
export const RULES = {
  commission: 0.0021,      // 0.2% plus the tax on it
  dailyLimit: 0.1,
  haltMove: 0.05,
  settlementDays: 2,
  fundCutoffStep: 21,      // 13:30
  dividendTax: 0.15,
  interestTax: 0.175,
  fundTax: 0.175,
  bondTax: 0.1,
  depositDays: 32,
};

export const SECTORS = {
  tech: "Teknoloji",
  food: "Gıda ve market",
  energy: "Enerji ve sanayi",
  health: "Sağlık",
  transport: "Ulaşım ve lojistik",
};

// start: price one year before the game, or the offer price of a new company (kuruş).
// beta: how strongly a company follows the whole market.
// risk: how much its price moves for its own reasons in a typical month.
// pe: price divided by yearly profit. yield: yearly dividend divided by price.
// shares: number of shares in millions. depth: lira waiting at one price in the order book.
export const COMPANIES = {
  norolinka: { name: "NöroLinka", code: "NRLK", sector: "tech", start: 24500, beta: 1.6, risk: 0.1, pe: 38, yield: 0, shares: 120, depth: 42000, color: "#5b3df5",
    about: "Yapay zekâ yazılımı yapar. Beklenti çok yüksek, bu yüzden fiyatı sert oynar.",
    good: ["NöroLinka'nın yapay zekâ asistanı bir haftada bir milyon kullanıcıya ulaştı.", "Büyük bir banka NöroLinka'nın yazılımını seçti."],
    bad: ["NöroLinka'nın yeni modeli testlerde rakiplerinin gerisinde kaldı.", "NöroLinka'nın sunucu giderleri iki katına çıktı."] },
  kuantumbit: { name: "KuantumBit", code: "QBIT", sector: "tech", start: 31200, beta: 1.5, risk: 0.09, pe: 31, yield: 0, shares: 90, depth: 38000, color: "#0b6e99",
    about: "İşlemci ve veri merkezi teknolojisi geliştirir. Yatırımı büyük, geliri dalgalıdır.",
    good: ["KuantumBit yeni işlemcisini planlanandan önce satışa çıkardı.", "KuantumBit'in veri merkezi kapasitesi şimdiden kiralandı."],
    bad: ["KuantumBit'in fabrikasında üretim bir ay durdu.", "KuantumBit'in yeni işlemcisi fazla ısınıyor."] },
  pikselvadi: { name: "PikselVadi", code: "PKSV", sector: "tech", start: 12800, beta: 1.3, risk: 0.11, pe: 24, yield: 0, shares: 60, depth: 20000, color: "#d6336c",
    about: "Oyun stüdyosu. Bir oyun tutarsa uçar, tutmazsa sert düşer.",
    good: ["PikselVadi'nin yeni oyunu indirme listesinde birinci oldu.", "PikselVadi'nin oyunu dizi oluyor."],
    bad: ["PikselVadi beklenen oyununu erteledi.", "PikselVadi'nin son oyunu oyunculardan düşük puan aldı."] },
  siberkalkan: { name: "SiberKalkan", code: "SBRK", sector: "tech", start: 18600, beta: 1.2, risk: 0.075, pe: 27, yield: 0.004, shares: 110, depth: 34000, color: "#1f4e8c",
    about: "Siber güvenlik ve bulut depolama satar. Müşterisi her ay abonelik öder.",
    good: ["SiberKalkan üç büyük şirketle güvenlik anlaşması imzaladı.", "Siber saldırılar arttı, SiberKalkan'a talep yükseldi."],
    bad: ["SiberKalkan'ın depolama hizmeti bir gün boyunca çöktü.", "SiberKalkan'ın en büyük müşterisi sözleşmesini yenilemedi."] },

  bolsepet: { name: "BolSepet", code: "BLSP", sector: "food", start: 7400, beta: 0.6, risk: 0.045, pe: 13, yield: 0.022, shares: 600, depth: 60000, color: "#d9480f",
    about: "İndirim marketi zinciri. Kötü günde de alışveriş sürer, fiyatı daha sakindir.",
    good: ["BolSepet bu yıl yüz yeni mağaza açıyor.", "Aileler indirim marketlerine yöneldi, BolSepet'in satışı arttı."],
    bad: ["BolSepet'in kira giderleri hızla yükseldi.", "BolSepet'in deposunda çıkan sorun yüzünden raflar boş kaldı."] },
  kirkbasak: { name: "KırkBaşak Gıda", code: "KRKB", sector: "food", start: 5900, beta: 0.5, risk: 0.045, pe: 9, yield: 0.035, shares: 420, depth: 36000, color: "#b7791f",
    about: "Un, makarna ve bakliyat üretir. Yavaş büyür ama ürünü her evde vardır.",
    good: ["Buğday hasadı bereketli geçti, KırkBaşak Gıda'nın maliyeti düştü.", "KırkBaşak Gıda üç yeni ülkeye makarna satmaya başlıyor."],
    bad: ["Kuraklık buğday fiyatını artırdı, KırkBaşak Gıda zorlanıyor.", "KırkBaşak Gıda bir ürününü raflardan geri çağırdı."] },
  kozdekahve: { name: "KözdeKahve", code: "KZKH", sector: "food", start: 9300, beta: 0.9, risk: 0.07, pe: 19, yield: 0.008, shares: 150, depth: 22000, color: "#6f4518",
    about: "Kahve dükkânı zinciri. Modayı yakalarsa büyür, moda geçerse boş kalır.",
    good: ["KözdeKahve'nin soğuk kahvesi sosyal medyada akım oldu.", "KözdeKahve üniversite kampüslerine giriyor."],
    bad: ["Kahve çekirdeği pahalandı, KözdeKahve'nin kârı eriyor.", "Gençler kahveyi bırakıp matcha içiyor, KözdeKahve sakin."] },
  tazerota: { name: "TazeRota", code: "TZRT", sector: "food", start: 8200, beta: 1.2, risk: 0.085, pe: 33, yield: 0, shares: 210, depth: 28000, color: "#2b8a3e",
    about: "Market ve yemeği eve getirir. Hızlı büyür ama kâr etmekte zorlanır.",
    good: ["TazeRota ilk kez kâr açıkladı.", "TazeRota teslimat süresini on dakikaya indirdi."],
    bad: ["TazeRota kuryeleri daha yüksek ücret istiyor.", "TazeRota'nın indirimleri bitti, siparişler azaldı."] },

  gunesgucu: { name: "GüneşGücü", code: "GNSG", sector: "energy", start: 14200, beta: 1.1, risk: 0.075, pe: 16, yield: 0.012, shares: 240, depth: 34000, color: "#e67700",
    about: "Güneş paneli ve yenilenebilir enerji üretir. Santral pahalıdır, geliri yıllar içinde gelir.",
    good: ["GüneşGücü çölde dev bir santral kuracağını duyurdu.", "Güneş enerjisine yeni destek geldi, GüneşGücü sevinçli."],
    bad: ["Ucuz ithal paneller GüneşGücü'nün satışını düşürdü.", "GüneşGücü'nün santral inşaatı gecikiyor."] },
  demircelik: { name: "DemirÇelik A.Ş.", code: "DMCL", sector: "energy", start: 6700, beta: 1.2, risk: 0.06, pe: 8, yield: 0.045, shares: 900, depth: 62000, color: "#495057",
    about: "İnşaat ve otomotiv için metal üretir. Ekonomi hızlanınca kazanır, yavaşlayınca bekler.",
    good: ["Köprü projesi için çelik DemirÇelik A.Ş.'den alınacak.", "Otomobil üretimi arttı, DemirÇelik A.Ş. fazla mesaiye geçti."],
    bad: ["İnşaatlar yavaşladı, DemirÇelik A.Ş.'nin stokları birikti.", "DemirÇelik A.Ş. bir fırınını bakıma aldı."] },
  voltapil: { name: "VoltaPil", code: "VLTP", sector: "energy", start: 16900, beta: 1.4, risk: 0.09, pe: 29, yield: 0, shares: 130, depth: 30000, color: "#0c8599",
    about: "Elektrikli araç bataryası üretir. Yeni bir alan, umut da risk de büyük.",
    good: ["VoltaPil'in yeni bataryası beş dakikada doluyor.", "Büyük bir otomobil markası bataryada VoltaPil'i seçti."],
    bad: ["VoltaPil bir batarya serisini geri çağırdı.", "Lityum fiyatı fırladı, VoltaPil'in gideri arttı."] },
  karadamla: { name: "KaraDamla Petrol", code: "KDML", sector: "energy", start: 11300, beta: 0.8, risk: 0.055, pe: 7, yield: 0.06, shares: 500, depth: 66000, color: "#212529",
    about: "Rafineri ve akaryakıt işletir. Kazancı dünya petrol fiyatına bağlıdır.",
    good: ["KaraDamla Petrol denizde yeni bir yatak buldu.", "Tatil yolları doldu, KaraDamla Petrol rekor satış yaptı."],
    bad: ["KaraDamla Petrol'ün rafinerisi bakım için durdu.", "Elektrikli araçlar yaygınlaştı, KaraDamla Petrol'ün satışı geriledi."] },

  biosifa: { name: "BioŞifa", code: "BIOS", sector: "health", start: 19800, beta: 1.0, risk: 0.11, pe: 35, yield: 0, shares: 70, depth: 18000, color: "#ae3ec9",
    about: "Aşı ve biyoteknoloji geliştirir. Yıllarca araştırır, sonucu tek bir onaya bağlıdır.",
    good: ["BioŞifa'nın aşısı son denemeyi başarıyla geçti.", "BioŞifa büyük bir araştırma desteği aldı."],
    bad: ["BioŞifa'nın aşı denemesi beklenen sonucu vermedi.", "BioŞifa'nın onay başvurusu altı ay uzadı."] },
  egeilac: { name: "Ege İlaç", code: "EGIL", sector: "health", start: 8800, beta: 0.5, risk: 0.045, pe: 12, yield: 0.03, shares: 320, depth: 34000, color: "#1971c2",
    about: "Reçeteli ilaç ve vitamin üretir. İlaç her dönem gerekir, fiyatı daha sakindir.",
    good: ["Grip salgını erken başladı, Ege İlaç'ın satışı arttı.", "Ege İlaç yeni vitamin fabrikasını açtı."],
    bad: ["Ege İlaç'ın en çok satan ilacının ucuz bir benzeri çıktı.", "Ege İlaç hammadde bulmakta zorlanıyor."] },
  medtech: { name: "MedTech Sistemleri", code: "MDTC", sector: "health", start: 22400, beta: 1.1, risk: 0.07, pe: 22, yield: 0.01, shares: 80, depth: 26000, color: "#099268",
    about: "Hastane robotu ve görüntüleme cihazı satar. Az sayıda ama çok pahalı ürün satar.",
    good: ["MedTech Sistemleri kırk hastaneye ameliyat robotu satacak.", "MedTech Sistemleri'nin yeni cihazı yurt dışında onay aldı."],
    bad: ["Hastaneler cihaz alımını erteledi, MedTech Sistemleri bekliyor.", "MedTech Sistemleri'nin robotunda yazılım hatası bulundu."] },

  maviliman: { name: "MaviLiman", code: "MVLM", sector: "transport", start: 13500, beta: 0.9, risk: 0.055, pe: 10, yield: 0.04, shares: 260, depth: 38000, color: "#1864ab",
    about: "Konteyner taşır ve liman işletir. Dünya ticareti canlanınca kazanır.",
    good: ["MaviLiman yeni bir limanın işletmesini aldı.", "Dünya ticareti canlandı, MaviLiman'ın gemileri dolu."],
    bad: ["Fırtına MaviLiman'ın limanını bir hafta kapattı.", "Konteyner fiyatları düştü, MaviLiman daha az kazanıyor."] },
  hizkargo: { name: "HızKargo", code: "HZKG", sector: "transport", start: 7900, beta: 1.0, risk: 0.065, pe: 15, yield: 0.018, shares: 280, depth: 30000, color: "#e03131",
    about: "İnternet alışverişinin paketlerini dağıtır. İndirim günlerinde işi patlar.",
    good: ["İndirim haftasında HızKargo günlük paket rekoru kırdı.", "HızKargo büyük bir internet mağazasıyla anlaştı."],
    bad: ["HızKargo'da geciken paketler için şikâyetler arttı.", "HızKargo'nun yakıt gideri yükseldi."] },
  buluthava: { name: "BulutHava", code: "BLTH", sector: "transport", start: 11700, beta: 1.4, risk: 0.085, pe: 9, yield: 0.01, shares: 350, depth: 48000, color: "#4263eb",
    about: "Ucuz uçak bileti satar. Yakıt fiyatı ve tatil sezonu kârını belirler.",
    good: ["BulutHava'nın yaz biletleri erkenden tükendi.", "Uçak yakıtı ucuzladı, BulutHava'nın gideri düştü."],
    bad: ["BulutHava'nın pilotları greve hazırlanıyor.", "Sis yüzünden BulutHava yüzlerce uçuşu iptal etti."] },
};

// Everything that is not a company. saleTax: the share of a gain taken when it is sold.
export const PRODUCTS = {
  etf: { name: "Defter 18 Borsa Yatırım Fonu", code: "DFT18", type: "etf", start: 4000, color: "#2449c8",
    about: "Tek pay alırsın, bu borsadaki bütün şirketlere birden ortak olursun. Hisse gibi seans içinde alınıp satılır." },
  ppf: { name: "Para Piyasası Fonu", code: "PPF", type: "fund", start: 250, color: "#0c8599", saleTax: RULES.fundTax, risk: 1, instant: true,
    about: "Paranı kısa vadeli, düşük riskli işlemlerde değerlendirir. Boşta bekleyen para için kullanılır. Aynı gün alınıp satılır." },
  hsf: { name: "Hisse Senedi Fonu", code: "HSF", type: "fund", start: 1200, color: "#d9480f", risk: 6,
    about: "Paranı bir yönetici senin yerine hisselere dağıtır. Karşılığında yıllık yönetim ücreti alır. Kazancından vergi kesilmez." },
  alf: { name: "Altın Fonu", code: "ALF", type: "fund", start: 800, color: "#b7791f", saleTax: RULES.fundTax, risk: 5,
    about: "Altının fiyatını izler. Altını saklama derdi yoktur, ama yönetim ücreti vardır." },
  brf: { name: "Borçlanma Araçları Fonu", code: "BRF", type: "fund", start: 500, color: "#5f3dc4", saleTax: RULES.fundTax, risk: 3,
    about: "Devlet ve şirket tahvillerine yatırım yapar. Faizler düşerse değeri artar, yükselirse azalır." },
  gold: { name: "Gram Altın", code: "ALTIN", type: "spot", start: 480000, spread: 0.002, color: "#e0a100",
    about: "Şirket değildir, kâr üretmez. Fiyatı hem dünyadaki altın fiyatına hem dolar kuruna bağlıdır." },
  usd: { name: "Amerikan Doları", code: "USD", type: "spot", start: 3900, spread: 0.0015, color: "#2f9e44",
    about: "Dolar kuru yükselirse lira karşılığı artar. Alış ve satış fiyatı arasındaki fark senin maliyetindir." },
  eur: { name: "Euro", code: "EUR", type: "spot", start: 4500, spread: 0.0015, color: "#364fc7",
    about: "Euro da dolar gibi alınıp satılır. İkisi çoğu zaman benzer yönde hareket eder." },
  bond: { name: "2 Yıllık Devlet Tahvili", code: "TAHVİL", type: "bond", start: 10000, spread: 0.001, color: "#c92a2a", saleTax: RULES.bondTax,
    about: "Devlete borç verirsin, yılda iki kez kupon (faiz) alırsın. Vadeden önce satarsan fiyatı faizlere göre değişir." },
};
export const ASSETS = { ...COMPANIES, ...PRODUCTS };
export const STOCK_IDS = Object.keys(COMPANIES);
export const FUND_IDS = Object.keys(PRODUCTS).filter((id) => PRODUCTS[id].type === "fund");
export const typeOf = (id) => PRODUCTS[id]?.type ?? "stock";

export const GOLD_NEWS = {
  good: ["Belirsizlik arttı, yatırımcılar altına yöneliyor.", "Merkez bankaları altın alımını artırdı."],
  bad: ["Ortalık sakinleşti, altına ilgi azaldı.", "Büyük bir fon elindeki altının bir kısmını sattı."],
};
export const MARKET_NEWS = {
  good: ["Ekonomi beklenenden hızlı büyüdü.", "Yabancı yatırımcı borsaya geri dönüyor.", "Ülkenin kredi notu yükseltildi.",
    "İhracat rekor kırdı.", "Tüketici güveni son iki yılın en yükseğinde."],
  bad: ["Ekonomide yavaşlama işaretleri var.", "Yabancı yatırımcı borsadan çıkıyor.", "Bölgede gerginlik arttı, borsa tedirgin.",
    "Sanayi üretimi beklenenden zayıf geldi.", "İşsizlik yükseldi."],
};

if (lang === "en") {
  const pairs = [[SECTORS, english.SECTORS], [GOLD_NEWS, english.GOLD_NEWS], [MARKET_NEWS, english.MARKET_NEWS]];
  for (const id in COMPANIES) pairs.push([COMPANIES[id], english.COMPANIES[id]]);
  for (const id in PRODUCTS) pairs.push([PRODUCTS[id], english.PRODUCTS[id]]);
  for (const [target, texts] of pairs) Object.assign(target, texts);
}
