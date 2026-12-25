import { ASSETS } from "./data.js";
import { count, exact, money, price } from "./format.js";

// Turns the events of the game into short messages.
const name = (id) => ASSETS[id].name;

export const ERRORS = {
  finished: "Oyunun yılı bitti, yeni emir verilemez.",
  closed: "Bu işlem seans saatinde yapılır (10:00-18:00).",
  notListed: "Bu şirket henüz borsada işlem görmüyor.",
  shares: "Geçerli bir adet yaz.",
  tick: "Fiyat, fiyat adımına uymuyor. Eksi ve artı düğmelerini kullan.",
  limits: "Fiyat bugünün taban ve tavanı arasında olmalı.",
  stopBelow: "Zarar durdur seviyesi şu anki fiyatın altında olmalı.",
  stopAbove: "Alış için seviye şu anki fiyatın üstünde olmalı.",
  bracketSell: "Kâr al / zarar durdur, elindeki hisseyi satmak içindir.",
  takeAbove: "Kâr al seviyesi şu anki fiyatın üstünde olmalı.",
  noShares: "Satılabilir adedin yetmiyor. Bekleyen satış emirlerin de adet tutar.",
  noMoney: "Kullanılabilir paran yetmiyor.",
  small: "Tutar en az bir payın fiyatı kadar olmalı.",
  depositSmall: "Mevduat en az 1.000 ₺ ile açılır.",
  ipoClosed: "Bu halka arzda talep toplama açık değil.",
};

const verb = { buy: "alındı", sell: "satıldı" };
const noun = { buy: "alış", sell: "satış" };

const TEXTS = {
  orderFilled: ({ id, side, shares, price: at }) => [`${count(shares)} ${ASSETS[id].code} ${verb[side]}, fiyat ${price(at)} ₺`, "good"],
  orderPartial: ({ id, side, shares, left, price: at }) => [`${ASSETS[id].code} emrinin bir kısmı oldu: ${count(shares)} adet ${price(at)} ₺, ${count(left)} adet bekliyor`, "info"],
  orderTriggered: ({ id, reason }) => [`${ASSETS[id].code} ${reason === "take" ? "kâr al" : "stop"} seviyesine geldi, emrin gönderildi`, "warn"],
  orderExpired: ({ id, side, shares }) => [`${ASSETS[id].code} ${noun[side]} emri gün bitince iptal oldu (${count(shares)} adet)`, "info"],
  orderCancelled: ({ id, reason }) => [reason === "split" ? `${ASSETS[id].code} bedelsiz yüzünden bekleyen emrin iptal edildi` : `${ASSETS[id].code} emri iptal: fiyat yükseldi, paran yetmedi`, "warn"],
  settled: ({ amount }) => [`Takas tamamlandı: ${money(amount)} hesabında`, "info"],
  salary: ({ amount }) => [`Aylık birikimin geldi: ${money(amount)}`, "good"],
  depositDone: ({ interest, renew }) => [`Mevduatın vadesi doldu, net faiz ${exact(interest)}${renew ? ". Hesap yenilendi" : ""}`, "good"],
  dividend: ({ id, amount }) => [`${name(id)} temettü verdi: net ${exact(amount)}, 2 iş günü sonra hesabında`, "good"],
  split: ({ id, shares }) => [`${name(id)} bedelsiz yaptı: artık ${count(shares)} hissen var, fiyat yarıya indi`, "info"],
  coupon: ({ amount }) => [`Devlet tahvili kupon ödedi: net ${exact(amount)}`, "good"],
  ipoShares: ({ id, lots, wanted }) => [`${name(id)} halka arzından ${count(lots)} hisse aldın${lots < wanted ? ` (${count(wanted)} istemiştin, talep çoktu)` : ""}`, "good"],
  fundDone: ({ id, side, shares, price: at }) => [`${ASSETS[id].code}: ${count(shares)} pay ${verb[side]}, fiyat ${price(at)} ₺`, "good"],
};

export function describe(event) {
  if (event.type === "news") return { text: event.item.title, tone: event.item.up === null ? "info" : event.item.up ? "up" : "down", id: event.item.about, news: true };
  const make = TEXTS[event.type];
  if (!make) return null;
  const [text, tone] = make(event);
  return { text, tone, id: event.id };
}
