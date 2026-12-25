// All amounts are in kuruş (1 lira = 100 kuruş), so money is always a whole number.
export const MONTHS = 24;
export const START_CASH = 1_000_000;
export const SALARY = 100_000;
export const COMMISSION_RATE = 0.005;

export const SECTORS = {
  tech: "Teknoloji",
  food: "Gıda ve market",
  energy: "Enerji ve sanayi",
  health: "Sağlık",
  transport: "Ulaşım ve lojistik",
};

// Every game uses one company from each sector.
// beta: how strongly a company follows the whole market.
// risk: how much its price moves for its own reasons in a typical month.
export const COMPANIES = {
  norolinka: { name: "NöroLinka", code: "NRLK", sector: "tech", start: 24500, beta: 1.6, risk: 0.1,
    about: "Yapay zekâ yazılımı yapar. Beklenti çok yüksek, bu yüzden fiyatı sert oynar.",
    good: ["NöroLinka'nın yapay zekâ asistanı bir haftada bir milyon kullanıcıya ulaştı.", "Büyük bir banka NöroLinka'nın yazılımını seçti."],
    bad: ["NöroLinka'nın yeni modeli testlerde rakiplerinin gerisinde kaldı.", "NöroLinka'nın sunucu giderleri iki katına çıktı."] },
  kuantumbit: { name: "KuantumBit", code: "QBIT", sector: "tech", start: 31200, beta: 1.5, risk: 0.09,
    about: "İşlemci ve veri merkezi teknolojisi geliştirir. Yatırımı büyük, geliri dalgalıdır.",
    good: ["KuantumBit yeni işlemcisini planlanandan önce satışa çıkardı.", "KuantumBit'in veri merkezi kapasitesi şimdiden kiralandı."],
    bad: ["KuantumBit'in fabrikasında üretim bir ay durdu.", "KuantumBit'in yeni işlemcisi fazla ısınıyor."] },
  pikselvadi: { name: "PikselVadi", code: "PKSV", sector: "tech", start: 12800, beta: 1.3, risk: 0.11,
    about: "Oyun stüdyosu. Bir oyun tutarsa uçar, tutmazsa sert düşer.",
    good: ["PikselVadi'nin yeni oyunu indirme listesinde birinci oldu.", "PikselVadi'nin oyunu dizi oluyor."],
    bad: ["PikselVadi beklenen oyununu erteledi.", "PikselVadi'nin son oyunu oyunculardan düşük puan aldı."] },
  siberkalkan: { name: "SiberKalkan", code: "SBRK", sector: "tech", start: 18600, beta: 1.2, risk: 0.075,
    about: "Siber güvenlik ve bulut depolama satar. Müşterisi her ay abonelik öder.",
    good: ["SiberKalkan üç büyük şirketle güvenlik anlaşması imzaladı.", "Siber saldırılar arttı, SiberKalkan'a talep yükseldi."],
    bad: ["SiberKalkan'ın depolama hizmeti bir gün boyunca çöktü.", "SiberKalkan'ın en büyük müşterisi sözleşmesini yenilemedi."] },

  bolsepet: { name: "BolSepet", code: "BLSP", sector: "food", start: 7400, beta: 0.6, risk: 0.045,
    about: "İndirim marketi zinciri. Kötü günde de alışveriş sürer, fiyatı daha sakindir.",
    good: ["BolSepet bu yıl yüz yeni mağaza açıyor.", "Aileler indirim marketlerine yöneldi, BolSepet'in satışı arttı."],
    bad: ["BolSepet'in kira giderleri hızla yükseldi.", "BolSepet'in deposunda çıkan sorun yüzünden raflar boş kaldı."] },
  kirkbasak: { name: "KırkBaşak Gıda", code: "KRKB", sector: "food", start: 5900, beta: 0.5, risk: 0.045,
    about: "Un, makarna ve bakliyat üretir. Yavaş büyür ama ürünü her evde vardır.",
    good: ["Buğday hasadı bereketli geçti, KırkBaşak Gıda'nın maliyeti düştü.", "KırkBaşak Gıda üç yeni ülkeye makarna satmaya başlıyor."],
    bad: ["Kuraklık buğday fiyatını artırdı, KırkBaşak Gıda zorlanıyor.", "KırkBaşak Gıda bir ürününü raflardan geri çağırdı."] },
  kozdekahve: { name: "KözdeKahve", code: "KZKH", sector: "food", start: 9300, beta: 0.9, risk: 0.07,
    about: "Kahve dükkânı zinciri. Modayı yakalarsa büyür, moda geçerse boş kalır.",
    good: ["KözdeKahve'nin soğuk kahvesi sosyal medyada akım oldu.", "KözdeKahve üniversite kampüslerine giriyor."],
    bad: ["Kahve çekirdeği pahalandı, KözdeKahve'nin kârı eriyor.", "Gençler kahveyi bırakıp matcha içiyor, KözdeKahve sakin."] },
  tazerota: { name: "TazeRota", code: "TZRT", sector: "food", start: 8200, beta: 1.2, risk: 0.085,
    about: "Market ve yemeği eve getirir. Hızlı büyür ama kâr etmekte zorlanır.",
    good: ["TazeRota ilk kez kâr açıkladı.", "TazeRota teslimat süresini on dakikaya indirdi."],
    bad: ["TazeRota kuryeleri daha yüksek ücret istiyor.", "TazeRota'nın indirimleri bitti, siparişler azaldı."] },

  gunesgucu: { name: "GüneşGücü", code: "GNSG", sector: "energy", start: 14200, beta: 1.1, risk: 0.075,
    about: "Güneş paneli ve yenilenebilir enerji üretir. Santral pahalıdır, geliri yıllar içinde gelir.",
    good: ["GüneşGücü çölde dev bir santral kuracağını duyurdu.", "Güneş enerjisine yeni destek geldi, GüneşGücü sevinçli."],
    bad: ["Ucuz ithal paneller GüneşGücü'nün satışını düşürdü.", "GüneşGücü'nün santral inşaatı gecikiyor."] },
  demircelik: { name: "DemirÇelik A.Ş.", code: "DMCL", sector: "energy", start: 6700, beta: 1.2, risk: 0.06,
    about: "İnşaat ve otomotiv için metal üretir. Ekonomi hızlanınca kazanır, yavaşlayınca bekler.",
    good: ["Köprü projesi için çelik DemirÇelik A.Ş.'den alınacak.", "Otomobil üretimi arttı, DemirÇelik A.Ş. fazla mesaiye geçti."],
    bad: ["İnşaatlar yavaşladı, DemirÇelik A.Ş.'nin stokları birikti.", "DemirÇelik A.Ş. bir fırınını bakıma aldı."] },
  voltapil: { name: "VoltaPil", code: "VLTP", sector: "energy", start: 16900, beta: 1.4, risk: 0.09,
    about: "Elektrikli araç bataryası üretir. Yeni bir alan, umut da risk de büyük.",
    good: ["VoltaPil'in yeni bataryası beş dakikada doluyor.", "Büyük bir otomobil markası bataryada VoltaPil'i seçti."],
    bad: ["VoltaPil bir batarya serisini geri çağırdı.", "Lityum fiyatı fırladı, VoltaPil'in gideri arttı."] },
  karadamla: { name: "KaraDamla Petrol", code: "KDML", sector: "energy", start: 11300, beta: 0.8, risk: 0.055,
    about: "Rafineri ve akaryakıt işletir. Kazancı dünya petrol fiyatına bağlıdır.",
    good: ["KaraDamla Petrol denizde yeni bir yatak buldu.", "Tatil yolları doldu, KaraDamla Petrol rekor satış yaptı."],
    bad: ["KaraDamla Petrol'ün rafinerisi bakım için durdu.", "Elektrikli araçlar yaygınlaştı, KaraDamla Petrol'ün satışı geriledi."] },

  biosifa: { name: "BioŞifa", code: "BIOS", sector: "health", start: 19800, beta: 1.0, risk: 0.11,
    about: "Aşı ve biyoteknoloji geliştirir. Yıllarca araştırır, sonucu tek bir onaya bağlıdır.",
    good: ["BioŞifa'nın aşısı son denemeyi başarıyla geçti.", "BioŞifa büyük bir araştırma desteği aldı."],
    bad: ["BioŞifa'nın aşı denemesi beklenen sonucu vermedi.", "BioŞifa'nın onay başvurusu altı ay uzadı."] },
  egeilac: { name: "Ege İlaç", code: "EGIL", sector: "health", start: 8800, beta: 0.5, risk: 0.045,
    about: "Reçeteli ilaç ve vitamin üretir. İlaç her dönem gerekir, fiyatı daha sakindir.",
    good: ["Grip salgını erken başladı, Ege İlaç'ın satışı arttı.", "Ege İlaç yeni vitamin fabrikasını açtı."],
    bad: ["Ege İlaç'ın en çok satan ilacının ucuz bir benzeri çıktı.", "Ege İlaç hammadde bulmakta zorlanıyor."] },
  medtech: { name: "MedTech Sistemleri", code: "MDTC", sector: "health", start: 22400, beta: 1.1, risk: 0.07,
    about: "Hastane robotu ve görüntüleme cihazı satar. Az sayıda ama çok pahalı ürün satar.",
    good: ["MedTech Sistemleri kırk hastaneye ameliyat robotu satacak.", "MedTech Sistemleri'nin yeni cihazı yurt dışında onay aldı."],
    bad: ["Hastaneler cihaz alımını erteledi, MedTech Sistemleri bekliyor.", "MedTech Sistemleri'nin robotunda yazılım hatası bulundu."] },

  maviliman: { name: "MaviLiman", code: "MVLM", sector: "transport", start: 13500, beta: 0.9, risk: 0.055,
    about: "Konteyner taşır ve liman işletir. Dünya ticareti canlanınca kazanır.",
    good: ["MaviLiman yeni bir limanın işletmesini aldı.", "Dünya ticareti canlandı, MaviLiman'ın gemileri dolu."],
    bad: ["Fırtına MaviLiman'ın limanını bir hafta kapattı.", "Konteyner fiyatları düştü, MaviLiman daha az kazanıyor."] },
  hizkargo: { name: "HızKargo", code: "HZKG", sector: "transport", start: 7900, beta: 1.0, risk: 0.065,
    about: "İnternet alışverişinin paketlerini dağıtır. İndirim günlerinde işi patlar.",
    good: ["İndirim haftasında HızKargo günlük paket rekoru kırdı.", "HızKargo büyük bir internet mağazasıyla anlaştı."],
    bad: ["HızKargo'da geciken paketler için şikâyetler arttı.", "HızKargo'nun yakıt gideri yükseldi."] },
  buluthava: { name: "BulutHava", code: "BLTH", sector: "transport", start: 11700, beta: 1.4, risk: 0.085,
    about: "Ucuz uçak bileti satar. Yakıt fiyatı ve tatil sezonu kârını belirler.",
    good: ["BulutHava'nın yaz biletleri erkenden tükendi.", "Uçak yakıtı ucuzladı, BulutHava'nın gideri düştü."],
    bad: ["BulutHava'nın pilotları greve hazırlanıyor.", "Sis yüzünden BulutHava yüzlerce uçuşu iptal etti."] },
};

export const OTHERS = {
  fund: { name: "Beşi Bir Fon", code: "FON", start: 10000,
    about: "Tek pay alırsın, bu oyundaki beş şirkete birden ortak olursun. Biri düşerken diğeri çıkabilir." },
  gold: { name: "Gram Altın", code: "ALTIN", start: 42000,
    about: "Şirket değildir, kâr üretmez. Çoğu zaman hisselerden farklı hareket eder.",
    good: ["Belirsizlik arttı, yatırımcılar altına yöneliyor.", "Merkez bankaları altın alımını artırdı."],
    bad: ["Ortalık sakinleşti, altına ilgi azaldı.", "Büyük bir fon elindeki altının bir kısmını sattı."] },
};
export const ASSETS = { ...COMPANIES, ...OTHERS };

export const MARKET_NEWS = {
  good: ["Ekonomi beklenenden hızlı büyüdü.", "Yabancı yatırımcı borsaya geri dönüyor."],
  bad: ["Ekonomide yavaşlama işaretleri var.", "Faizlerin yükseleceği konuşuluyor, borsa tedirgin."],
};
