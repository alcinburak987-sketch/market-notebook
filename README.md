# Market Notebook (Borsa Defteri)

[![Tests](https://github.com/alcinburak987-sketch/market-notebook/actions/workflows/tests.yml/badge.svg)](https://github.com/alcinburak987-sketch/market-notebook/actions/workflows/tests.yml)

**[Play it in your browser](https://alcinburak987-sketch.github.io/market-notebook/)**

A browser game that lets people practice investing without real money.
You have 24 months, 10,000 lira of play money and one goal: beat inflation.

![The game in month 13: news, assets with prices, and the portfolio](docs/screenshot.jpg)

The game is in Turkish. An English version is planned.

## How to play

- Every month you get 1,000 lira of savings.
- Put it in five made-up companies, a stock fund, gram gold or a deposit account.
- Every month brings one news item. Some news moves the price, some is already old.
- Every trade costs a 0.5% commission.
- At the end you get a school report. It marks your decisions and shows what you would
  have had with the fund, gold or a deposit in the same market.

Each game picks one company from each of five sectors, 18 companies in total.

## What it teaches

In my first [Market Game](https://github.com/alcinburak987-sketch/market-game) following
the news was the way to win. Real markets are harder, so this game works differently.
These are average results after inflation in 3,000 simulated markets:

| Habit | Average result | Beats inflation |
|---|---|---|
| Buy the fund and wait | +8.6% | 59% |
| Buy gold and wait | +0.6% | 49% |
| Deposit account | −0.7% | 47% |
| Buy after every good news item | −11.8% | 25% |
| Keep cash | −18.7% | 0% |

The fund does not win every game: the deposit account beats it in 39% of the markets.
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
node tools/balance.js 3000
```

Needs Node.js 24, no packages to install. The tests also check the lessons themselves: they
fail if a change makes chasing the news better than buying the fund and waiting.
The second command prints the full table of simulated habits.

## How it is built

Plain HTML, CSS and JavaScript, without a framework or a build step.

| File | Job |
|---|---|
| `js/data.js` | companies, news and starting values |
| `js/market.js` | creates all prices and news from one seed number |
| `js/game.js` | the rules: buying, selling, deposit, next month |
| `js/report.js` | marks and comparison portfolios |
| `js/chart.js`, `js/ui.js`, `js/format.js` | charts, screens and Turkish number formats |

Two decisions worth knowing:

- **The whole market exists before the first turn.** The player cannot move prices, and the
  comparison portfolios live in exactly the same market, so the comparison is fair.
- **Money is stored in kuruş as whole numbers.** Decimal numbers can lose small amounts
  when they are added many times.

## Credits

Game idea and company ideas by Burak Alçın. The code was written with an AI coding assistant (Claude).

All companies and news are fictional. This is a learning game, not investment advice.
