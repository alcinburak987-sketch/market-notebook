import { ASSETS } from "./data.js";
import { count, exact, money } from "./format.js";
import { t } from "./lang.js";

// Turns the events of the game into short messages.
const name = (id) => ASSETS[id].name;

export const ERRORS = {
  finished: t("Oyunun yılı bitti, yeni emir verilemez.", "The year is over, no new orders."),
  closed: t("Bu işlem seans saatinde yapılır (10:00-18:00).", "This is only possible during the session (10:00-18:00)."),
  notListed: t("Bu şirket henüz borsada işlem görmüyor.", "This company is not trading on the exchange yet."),
  shares: t("Geçerli bir adet yaz.", "Enter a valid quantity."),
  tick: t("Fiyat, fiyat adımına uymuyor. Eksi ve artı düğmelerini kullan.", "The price does not fit the price step. Use the minus and plus buttons."),
  limits: t("Fiyat bugünün taban ve tavanı arasında olmalı.", "The price must be between today's lower and upper limit."),
  stopBelow: t("Zarar durdur seviyesi şu anki fiyatın altında olmalı.", "The stop loss level must be below the current price."),
  stopAbove: t("Alış için seviye şu anki fiyatın üstünde olmalı.", "For a purchase the level must be above the current price."),
  bracketSell: t("Kâr al / zarar durdur, elindeki hisseyi satmak içindir.", "Take profit / stop loss is for selling shares you own."),
  takeAbove: t("Kâr al seviyesi şu anki fiyatın üstünde olmalı.", "The take profit level must be above the current price."),
  noShares: t("Satılabilir adedin yetmiyor. Bekleyen satış emirlerin de adet tutar.", "You do not have enough to sell. Your open sell orders hold some too."),
  noDepth: t("Şu an bu kadar satıcı yok. Daha az adet yaz ya da on dakika bekle.", "There are not that many sellers right now. Enter fewer shares or wait ten minutes."),
  noMoney: t("Kullanılabilir paran yetmiyor.", "You do not have enough available money."),
  small: t("Tutar en az bir payın fiyatı kadar olmalı.", "The amount must be at least the price of one unit."),
  depositSmall: t("Mevduat en az 1.000 ₺ ile açılır.", "A deposit needs at least ₺1,000."),
  ipoClosed: t("Bu halka arzda talep toplama açık değil.", "This IPO is not open for orders."),
};

const verb = { buy: t("alındı", "bought"), sell: t("satıldı", "sold") };
const noun = { buy: t("alış", "buy"), sell: t("satış", "sell") };
const shareText = (number) => t(`${count(number)} hisse`, `${count(number)} ${number === 1 ? "share" : "shares"}`);

const TEXTS = {
  orderFilled: ({ id, side, shares, price: at }) => [t(`${count(shares)} ${ASSETS[id].code} ${verb[side]}, fiyat ${exact(at)}`, `${count(shares)} ${ASSETS[id].code} ${verb[side]} at ${exact(at)}`), "good"],
  orderPartial: ({ id, side, shares, left, price: at }) => [t(`${ASSETS[id].code} emrinin bir kısmı oldu: ${count(shares)} adet ${exact(at)}, ${count(left)} adet bekliyor`, `${ASSETS[id].code} order partly filled: ${count(shares)} at ${exact(at)}, ${count(left)} still waiting`), "info"],
  orderTriggered: ({ id, reason }) => [t(`${ASSETS[id].code} ${reason === "take" ? "kâr al" : "stop"} seviyesine geldi, emrin gönderildi`, `${ASSETS[id].code} reached your ${reason === "take" ? "take profit" : "stop"} level, your order was sent`), "warn"],
  orderExpired: ({ id, side, shares }) => [t(`${ASSETS[id].code} ${noun[side]} emri gün bitince iptal oldu (${count(shares)} adet)`, `${ASSETS[id].code} ${noun[side]} order was cancelled at the end of the day (${shareText(shares)})`), "info"],
  orderCancelled: ({ id, reason }) => [reason === "split" ? t(`${ASSETS[id].code} bedelsiz yüzünden bekleyen emrin iptal edildi`, `Your open ${ASSETS[id].code} order was cancelled because of the stock split`) : t(`${ASSETS[id].code} emri iptal: fiyat yükseldi, paran yetmedi`, `${ASSETS[id].code} order cancelled: the price rose and you did not have enough money`), "warn"],
  settled: ({ amount }) => [t(`Takas tamamlandı: ${money(amount)} hesabında`, `Settlement finished: ${money(amount)} is in your account`), "info"],
  salary: ({ amount }) => [t(`Aylık birikimin geldi: ${money(amount)}`, `Your monthly savings arrived: ${money(amount)}`), "good"],
  depositDone: ({ interest, renew }) => [t(`Mevduatın vadesi doldu, net faiz ${exact(interest)}${renew ? ". Hesap yenilendi" : ""}`, `Your deposit ended with ${exact(interest)} interest after tax${renew ? ". It was renewed" : ""}`), "good"],
  dividend: ({ id, amount }) => [t(`${name(id)} temettü verdi: net ${exact(amount)}, 2 iş günü sonra hesabında`, `${name(id)} paid a dividend: ${exact(amount)} after tax, in your account in 2 business days`), "good"],
  split: ({ id, shares }) => [t(`${name(id)} bedelsiz yaptı: artık ${count(shares)} hissen var, fiyat yarıya indi`, `${name(id)} split its shares: you now have ${shareText(shares)} at half the price`), "info"],
  coupon: ({ amount }) => [t(`Devlet tahvili kupon ödedi: net ${exact(amount)}`, `Your government bond paid a coupon: ${exact(amount)} after tax`), "good"],
  ipoShares: ({ id, lots, wanted }) => [t(`${name(id)} halka arzından ${count(lots)} hisse aldın${lots < wanted ? ` (${count(wanted)} istemiştin, talep çoktu)` : ""}`, `You got ${shareText(lots)} in the ${name(id)} IPO${lots < wanted ? ` (you asked for ${count(wanted)}, demand was high)` : ""}`), "good"],
  fundDone: ({ id, side, shares, price: at }) => [t(`${ASSETS[id].code}: ${count(shares)} pay ${verb[side]}, fiyat ${exact(at)}`, `${ASSETS[id].code}: ${count(shares)} ${shares === 1 ? "unit" : "units"} ${verb[side]} at ${exact(at)}`), "good"],
};

export function describe(event) {
  if (event.type === "news") return { text: event.item.title, tone: event.item.up === null ? "info" : event.item.up ? "up" : "down", id: event.item.about, news: true };
  const make = TEXTS[event.type];
  if (!make) return null;
  const [text, tone] = make(event);
  return { text, tone, id: event.id };
}
