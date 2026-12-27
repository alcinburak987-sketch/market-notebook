# Design

Research date of the rules: 2026-12-25.

## Why

The first version had 24 monthly turns. That was short, and buying worked like a shop: one price, one
button. This version should work like a real investment app, so that players recognize every screen and
term when they open a real account later.

## Time

- One game is one trading year: 252 days. A day runs from 10:00 to 18:00 with moving prices.
- The clock moves in steps of ten minutes. Speeds: slow (48 seconds a day), normal (16), fast (4),
  "next day" and "next event". The next event is a filled order, a payment, or news about something
  the player owns or watches.
- The clock waits while the player fills in a form or reads an explanation.
- The game is saved in the browser and can be continued.
- Start: 50,000 lira, plus 5,000 lira of savings every month.

## What can be traded

| Type | How it works in the game |
|---|---|
| Stocks | the 18 fictional companies: 16 from the start, 2 arrive as public offerings |
| Exchange traded fund | follows the game's own index, trades like a stock |
| Funds | money market, stock, gold and bond fund; one price a day, orders before 13:30 |
| Gold and currency | gram gold, US dollar, euro, with a gap between buying and selling price |
| Time deposit | 32 days; leaving early loses the interest |
| Government bond | pays a coupon; its price falls when interest rates rise |

Not included: leverage, short selling, futures, options, crypto. A beginner can lose more
than expected with these, and each needs its own lessons.

## Real rules used in the game

| Rule | Value | Source |
|---|---|---|
| Session | orders from 09:40, trading 10:00 to 18:00 | Garanti BBVA, Is Bankasi session pages |
| Daily price limit | 10% up or down from the last close | Borsa Istanbul, market operation page |
| Trading halt | 5% move from the reference price: 10 minutes of orders, 2 minutes of matching. The upward halt is back since 2026-12-01 | Midas help page |
| Price step | 0.01 below 20 lira, 0.02 below 50, 0.05 below 100, 0.10 below 250, 0.25 below 500, 0.50 below 1000 | Borsa Istanbul equity market procedure, table 7 |
| Order types | market, limit, stop, stop-limit, take profit/stop loss | Midas help page and academy video |
| Order life | the day only, then cancelled | Borsa Istanbul |
| Matching | best price first, then earliest order; partial fills are possible | Borsa Istanbul |
| Settlement | two working days (T+2); the move to T+1 is still in preparation | Borsa Istanbul news, 2026-12-09 |
| Funds | price of the next calculation; money market fund same day, stock fund usually T+1 in and T+2 out | Is Portfoy |
| Tax on stock gains | 0% | Garanti BBVA tax table 2026 |
| Tax on dividends | 15% | Garanti BBVA tax table 2026 |
| Tax on deposits up to 6 months | 17.5% | Garanti BBVA tax table 2026 |
| Tax on funds | 17.5%; 0% for stock-heavy funds | Garanti BBVA tax table 2026 |
| Tax on government bonds | 10% | Garanti BBVA tax table 2026 |
| Commission | about 0.2%; some brokers charge 0 | broker comparison pages |
| Interest and inflation at the start | policy rate 36%, yearly inflation about 30% | central bank news, December 2026 |

Taxes and rules change. The game shows the date of these values.

## Events

Quarterly results against expectations, dividends (the price drops by the dividend), a share
split, public offerings, monthly inflation, central bank rate decisions, company news.
The hidden kinds of news from version 1 stay.

## Screens

Modeled on the common structure of real investment apps, with our own look:
home, market (search, sectors, winners and losers, watchlist), asset page (price, line and candle
chart, 1D/1W/1M/3M/1Y, statistics, order book, news, about), order window, orders, portfolio, calendar.
Every term has a small "?" that explains it in two sentences.

## Rules that must stay true

- The lessons of version 1 stay under test: chasing the news loses to the fund on average, the fund
  does not always win.
- The market is created from a seed. Small orders do not move it; large orders eat through the order book.
- Companies are fictional and the game never tells players what to buy in real life.
- The page says clearly that prices are simulated.

## Simplifications

- Stop orders wait until the player cancels them. Limit orders end with the day.
- There is no closing auction, and everything is traded between 10:00 and 18:00, gold and currency too.
- A trading halt lasts one step of ten minutes.
- The average purchase price is used for tax, not first in, first out.
- The balance during the year is shown before the tax on unsold gains. The year-end result, the
  comparison habits, the marks and the best score take off the tax that selling funds and bonds on
  the last day would cost. A loss gives no tax back. The bank's buying price is used for the bond's
  gain, but the spread itself is not taken off the total.
- The order book is new every ten minutes. Within one step, the lots the player has taken stay taken.
- Dates of public offerings, dividends and results are created by the seed.
- Religious holidays are left out of the calendar.

## Approaches

1. **A new trading year inside the same project (chosen):** daily market, orders and new screens.
2. **Longer version 1:** 60 months and more assets. Quick, but orders, sessions and settlement
   make no sense in monthly turns.
3. **Real market data:** most realistic prices, but licences, a server and knowing the past
   ("which stock went up?") spoil the game.

## Sources

- [Borsa Istanbul: how the equity market works](https://borsaistanbul.com/piyasalar/pay-piyasasi/piyasa-isleyisi)
- [Borsa Istanbul: equity market procedure](https://borsaistanbul.com/files/pay-piyasasi-proseduru.pdf)
- [Midas: trading halts](https://www.getmidas.com/destek/midas-ile-yatirima-baslarken/bist-piyasa-bilgileri/borsa-istanbulda-devre-kesici-nedir)
- [Midas: order types](https://www.getmidas.com/destek/yatirim/emir-cesitleri/midasta-hangi-emir-tiplerini-kullanabilirim)
- [Garanti BBVA: tax table 2026](https://www.garantibbva.com.tr/content/dam/public-website/pdf/yatirim/vergilendirme/mk-vergilendirme-2026.pdf)
- [Is Portfoy: how funds are bought and sold](https://www.isportfoy.com.tr/medya-ve-blog/fon-alim-satim-islemleri-nasil-yapilir)
- [News about the settlement time](https://gazeteoksijen.com/ekonomi/borsa-istanbuldan-takas-suresinin-kisaltilmasina-dair-aciklama-298846)
