# Design

## Why

The first [Market Game](https://github.com/alcinburak987-sketch/market-game) rewards
trading on rumors, because most of its rumors are true. Real markets are not like that.
This game keeps the fun of trading, but lets players discover how investing works:
risk, diversification, fees, inflation and patience.

## The game

- The player starts with 10,000 lira and gets 1,000 lira of savings every month for 24 months.
- They can hold five made-up companies (one from each of five sectors, 18 in total), a stock fund, gram gold, a deposit account or cash.
- Every month brings one news item. The player cannot see which kind it is:
  - **fresh**: the price moves next month;
  - **priced in**: the price already moved before the news was printed;
  - **overreaction**: the price already moved too far and gives half of it back;
  - **empty**: nothing happens.
- After each month the game explains what the last news item really was.
- The game ends with a school report. It compares the result with inflation and with simply
  buying the fund, gold or a deposit every month. The marks judge decisions, not luck.

## Rules that must stay true

- News trading without thinking must lose to buying the fund and waiting, on average.
- The fund must not always win. Stocks carry risk, also in the game.
- The market is created from a seed before the first turn. The player cannot move prices,
  and the comparison portfolios live in exactly the same market.
- Companies are fictional (names that looked like a real firm were changed) and the game never tells players what to buy in real life.

## Approaches

1. **Web page with plain JavaScript (chosen):** opens at once, works on phones, needs no build step.
2. **Unity again:** reuses some C#, but the web build is about 9 MB and hard to use on a phone.

## Stages

1. Playable game, new interface and school report
2. Short lessons: fees, risk, funds, inflation
3. English version
