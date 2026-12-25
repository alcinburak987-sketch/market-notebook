import { GLOSSARY as ENGLISH } from "./glossary.en.js";
import { lang } from "./lang.js";

// Two-sentence explanations of every term the screens use.
const TURKISH = {
  hisse: ["Hisse senedi", "Bir şirketin küçük bir parçasıdır. Alınca o şirkete ortak olursun; şirket değer kazanırsa parçan da kazanır, kaybederse sen de kaybedersin."],
  endeks: ["Endeks (index)", "Bir grup şirketin ortalama gidişini gösteren tek sayıdır. DEFTER 18, bu oyundaki bütün şirketleri eşit ağırlıkla izler. Gerçekte en bilinen endeks BIST 100'dür; onda büyük şirketlerin ağırlığı daha fazladır."],
  piyasa: ["Piyasa emri (market order)", "O anda karşı tarafta bekleyen en iyi fiyattan hemen gerçekleşir. Hızlıdır ama fiyatı sen seçemezsin; büyük emirde birkaç fiyat basamağı birden harcanır."],
  limit: ["Limit emir (limit order)", "En fazla kaça alacağını ya da en az kaça satacağını sen yazarsın. Fiyat oraya gelmezse gerçekleşmez ve gün sonunda iptal olur."],
  stop: ["Zarar durdur emri (stop order)", "Fiyat yazdığın seviyeye düşünce otomatik satış yapar. Zararı sınırlar, ama fiyat boşluklu açılırsa yazdığından daha düşüğe satabilir."],
  stoplimit: ["Stop-limit emir", "Seviyeye gelince piyasa emri yerine limit emir gönderir. Fiyatın belli olur, ama hızlı düşüşte emrin gerçekleşmeyebilir."],
  bracket: ["Kâr al / zarar durdur", "Aynı hisse için iki seviye yazarsın: biri kârda, biri zararda. Hangisine önce gelinirse o çalışır, diğeri iptal olur."],
  derinlik: ["Emir defteri, derinlik (order book)", "Bekleyen alıcıları ve satıcıları fiyat sırasıyla gösterir. Fiyat, bu iki taraf anlaştıkça oluşur."],
  makas: ["Alış satış farkı (spread)", "En iyi alış ile en iyi satış fiyatı arasındaki farktır. Alıp hemen satarsan bu farkı kaybedersin."],
  lot: ["Lot", "Borsa İstanbul'da 1 lot 1 hissedir. Emirler lot olarak girilir."],
  tavan: ["Tavan ve taban (price limits)", "Bir hisse bir günde önceki kapanışa göre en çok %10 yükselebilir ya da düşebilir. Tavanda satıcı, tabanda alıcı bulmak zorlaşır."],
  kesici: ["Devre kesici (circuit breaker)", "Fiyat kısa sürede %5 oynarsa o hissede işlem birkaç dakika durur. Amaç, insanların paniklemeden düşünmesidir."],
  takas: ["Takas, T+2 (settlement)", "Hisse satışının parası hesabına 2 iş günü sonra geçer. Bu parayla hemen yeni hisse alabilirsin, ama fona ya da mevduata koymak için beklemen gerekir."],
  komisyon: ["Komisyon (commission)", "Aracı kurumun her alım satımdan aldığı ücrettir. Oyunda %0,21; gerçekte kuruma göre sıfırdan %0,3'e kadar değişir."],
  fk: ["F/K oranı (P/E ratio)", "Hisse fiyatının yıllık hisse başı kâra bölümüdür. Yüksekse yatırımcı ileride büyüme bekliyordur; tek başına ucuz ya da pahalı demek değildir."],
  temettu: ["Temettü (dividend)", "Şirketin kârından ortaklarına dağıttığı paydır. Dağıtım sabahı fiyat aynı tutar kadar düşük başlar, yani bedava para değildir. %15 vergisi kesilir."],
  bilanco: ["Bilanço (quarterly results)", "Şirketin üç ayda bir açıkladığı sonuçtur. Fiyat, kârın kendisine değil beklentiden farkına tepki verir."],
  bedelsiz: ["Bedelsiz sermaye artırımı (stock split)", "Hisse sayısı artar, fiyat aynı oranda düşer. Pasta büyümez, sadece daha çok dilime bölünür."],
  halkaarz: ["Halka arz (IPO)", "Bir şirketin hisselerini ilk kez borsada satmasıdır. Çok talep olursa herkese eşit ve az sayıda dağıtılır; ilk gün fiyat yükselebilir de düşebilir de."],
  fon: ["Yatırım fonu (mutual fund)", "Birçok kişinin parasını toplayıp bir uzmanın yönettiği sepettir. Günde bir fiyatı olur; 13:30'dan önceki emir o akşam hesaplanan fiyatla gerçekleşir."],
  byf: ["Borsa yatırım fonu (ETF)", "Bir endeksi izleyen ve hisse gibi seans içinde alınıp satılan fondur. Tek alımla çok sayıda şirkete yayılırsın."],
  ppf: ["Para piyasası fonu (money market fund)", "Parayı çok kısa vadeli, düşük riskli yerlerde değerlendirir. Boşta bekleyen paranın enflasyona karşı erimesini yavaşlatır."],
  mevduat: ["Vadeli mevduat (time deposit)", "Parayı bankaya belirli süreyle bırakır, faiz alırsın. Süre dolmadan bozarsan faizi kaybedersin. Faizden %17,5 vergi kesilir."],
  tahvil: ["Devlet tahvili (government bond)", "Devlete verdiğin borçtur; düzenli kupon ödenir. Piyasada faiz yükselirse eldeki tahvilin fiyatı düşer, çünkü yenileri daha çok kazandırır."],
  faiz: ["Politika faizi (policy rate)", "Merkez bankasının belirlediği temel faizdir. Mevduat, tahvil, dolar ve hisse fiyatlarının hepsini etkiler."],
  enflasyon: ["Enflasyon (inflation)", "Fiyatların genel artışıdır; aynı parayla daha az şey alırsın. Yatırımın enflasyondan az kazandıysa sayı büyür ama alım gücün azalır."],
  reel: ["Reel getiri (real return)", "Kazancından enflasyonu çıkarınca kalan kısımdır. Gerçekten zenginleşip zenginleşmediğini bu gösterir."],
  stopaj: ["Stopaj (withholding tax)", "Kazancın sana ödenmeden kesilen vergidir. 2026'da hisse kazancında %0, temettüde %15, çoğu fonda %17,5. Oranlar değişebilir."],
  cesit: ["Çeşitlendirme (diversification)", "Parayı farklı yerlere bölmektir. Biri düşerken diğeri dengeleyebilir; tek bir şirketin kötü haberi seni batırmaz."],
  risk: ["Risk değeri", "Fonların 1 ile 7 arasında yazmak zorunda olduğu sayıdır. Büyüdükçe fiyat daha çok oynar."],
  hacim: ["Hacim (volume)", "Gün içinde el değiştiren hisse sayısıdır. Düşük hacimli hissede büyük emir fiyatı daha çok oynatır."],
  mum: ["Mum grafik (candlestick)", "Her mum bir zaman dilimidir: gövde açılış ile kapanışı, çizgiler en yüksek ve en düşüğü gösterir. İçi boş mum yükselişi, dolu mum düşüşü anlatır."],
  kaliplar: ["Haber fiyata girdi mi?", "Beklenen haber açıklanmadan önce fiyata yansır. Bu yüzden iyi haberden sonra alan çoğu zaman geç kalır."],
};

export const GLOSSARY = lang === "en" ? ENGLISH : TURKISH;
