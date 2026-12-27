# Market Notebook (Borsa Defteri)

[![Tests](https://github.com/alcinburak987-sketch/market-notebook/actions/workflows/tests.yml/badge.svg)](https://github.com/alcinburak987-sketch/market-notebook/actions/workflows/tests.yml)

**[Play it in your browser](https://alcinburak987-sketch.github.io/market-notebook/)**

A browser game that lets people practice investing without real money, with the rules of a real
stock exchange. You have 50,000 lira of play money, one trading year and one goal: beat inflation.

![The page of one company: candle chart, price, own purchase and the order form](docs/screenshot.jpg)

The game speaks English and Turkish. It starts in the language of your browser, and you can switch
at any time without losing your game.

## What is in it

- **One year, 252 trading days.** The clock runs from 10:00 to 18:00. Pause it, speed it up, or jump
  to the next day or the next event. The game is saved in the browser.
- **18 fictional companies**, two of them join during the year with a public offering.
- **Other investments:** an exchange traded fund, four mutual funds, gold, dollar, euro, a 32-day
  deposit and a government bond.
- **Real order types:** market, limit, stop, stop-limit and take profit/stop loss, with an order book.
- **Things that happen in a real year:** company news, quarterly results, dividends, a share split,
  inflation numbers and central bank decisions.
- **Help for beginners:** seven first steps and a short explanation behind every "?".
- **A school report at the end** that marks the decisions and compares them with simple habits
  in the same market.

## Real rules in the game

Researched in December 2026 for Borsa Istanbul. Rules and taxes change.

| Rule | In the game |
|---|---|
| Daily price limit | 10% up or down |
| Trading halt | after a 5% move |
| Price steps | the official table, from 0.01 to 2.50 lira |
| Settlement | money of a sale arrives after two trading days |
| Funds | orders before 13:30 get the price calculated that evening |
| Tax | 0% on share gains, 15% on dividends, 17.5% on deposits and most funds, 10% on bonds |

Sources and simplifications are in [docs/design.md](docs/design.md).

## What it teaches

In my first [Market Game](https://github.com/alcinburak987-sketch/market-game) following
the news was the way to win. Real markets are harder, so this game works differently.
These are results after inflation, and after the tax on gains, in 1,000 simulated years:

| Habit | Average | Bad year | Good year | Beats inflation |
|---|---|---|---|---|
| Exchange traded fund every month | +8.1% | −16.7% | +35.8% | 61% |
| One company every month | +8.6% | −26.5% | +52.5% | 54% |
| Money market fund every month | +2.4% | −2.5% | +7.6% | 70% |
| Deposit every month | +3.1% | −1.6% | +8.0% | 78% |
| Gold every month | +3.3% | −13.0% | +20.7% | 58% |
| Buy after every good news item | −14.8% | −40.5% | +15.2% | 21% |
| Keep cash | −15.9% | −18.7% | −13.1% | 0% |

A bad year is worse than 90% of the years, a good year better than 90%.
These numbers describe the game's own rules. They are not a forecast for real markets.

## Run it

The page uses JavaScript modules, so it needs a small local server:

```
python -m http.server 8600
```

Then open http://localhost:8600.

## Tests

```
npm test
node tools/balance.js 200
```

Needs Node.js 24, no packages to install. The tests also check the lessons themselves: they
fail if a change makes chasing the news better than buying the fund and waiting. They also draw
every page in both languages on many days of a year and look for missing values and untranslated text.
The second command prints the full table of simulated habits.

## How it is built

Plain HTML, CSS and JavaScript, without a framework or a build step.

| File | Job |
|---|---|
| `js/data.js`, `js/calendar.js` | companies, products, rules and trading days |
| `js/market.js` | creates all prices, news and events from one seed number |
| `js/exchange.js` | price steps, limits, halts and the order book |
| `js/game.js` | the account: orders, settlement, funds, deposits, taxes |
| `js/storage.js` | browser storage that keeps working when the browser blocks it |
| `js/report.js` | marks and comparison portfolios |
| `js/app.js` | clock, clicks and saving |
| `js/screens.js`, `js/ticket.js`, `js/chart.js` | pages, order form and charts |
| `js/glossary.js`, `js/goals.js`, `js/messages.js` | explanations, first steps and messages |
| `js/lang.js`, `js/data.en.js`, `js/glossary.en.js` | choice of language and the longer English texts |

Three decisions worth knowing:

- **The whole market exists before the first day.** The player cannot move prices, and the
  comparison portfolios live in exactly the same market, so the comparison is fair.
- **Money is stored in kuruş as whole numbers.** Decimal numbers can lose small amounts
  when they are added many times.
- **A saved game holds numbers and events, not sentences.** Texts are made when they are shown,
  so the same game can continue in the other language.

## Credits

Game idea and company ideas by Burak Alçın. The code was written with an AI coding assistant (Claude).

All companies and news are fictional. This is a learning game, not investment advice.
