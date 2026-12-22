# Pit Duvarı

A race strategy simulation that runs in the browser. You don't drive the car: you decide when to change tyres and which ones to fit, against a rival that computes its own plan.

> **Türkçe:** Pit Duvarı, 20 turluk ve yaklaşık 1,5 dakika süren bir yarış stratejisi simülasyonudur. Aracı sürmezsin; lastiği ne zaman ve hangisiyle değiştireceğine karar verip hesap yapan bir rakibi geçmeye çalışırsın. F1 bilmen gerekmez. Arayüz Türkçedir.

![The race screen while the safety car is out](docs/race.jpg)

## How it plays

- Tyres get slower as they wear. Changing them costs 20 seconds.
- **Soft** is fast and wears quickly, **Hard** is slow and lasts, **Medium** sits in between. You must use at least two types.
- A safety car appears in about 70% of races. While it is out, a tyre change costs only 10 seconds.
- When the race ends, the result card shows a decision that would have won, if there was one, and ranks every plan for that race.

The interface is in Turkish and works on desktop and on phones held upright.

<img src="docs/phone.jpg" alt="The same race on a phone" width="280">

## Run it

You need a recent version of Node.js (developed on 26).

```bash
npm install
npm run dev
```

`npm test` runs the tests and `npm run build` creates a static site in `dist/`.

For a quick tour, enter race number **37**, pick Medium and Kolay (easy), and fit Soft when the safety car comes out on lap 9. You win by 16.6 seconds. Wait until lap 14 instead and you lose by 0.5.

## How it works

```text
src/sim       race rules, seeded randomness, the race clock
src/strategy  plan search, the rival, the result explanation
src/ui        canvas track and screens
```

Dependencies only point one way: `ui → strategy → sim`. The first two folders compile without browser types, so the rules can be tested without a screen.

- **The rival searches every plan.** There are 4,218 valid plans with one or two stops. On hard it takes the fastest one that doesn't start on your tyre. On medium and easy it picks one that is 0–5 or 5–10 seconds slower.
- **The rival doesn't cheat.** It never sees your upcoming decisions or a safety car that hasn't appeared yet. The only thing it knows about you is your starting tyre, so that it can choose a different one.
- **Races are repeatable.** The same race number, difficulty and decisions always give the same result. Times are whole milliseconds and don't depend on the frame rate.
- **The advice is real.** Tests replay the suggested decisions and check that they win by exactly the stated margin.
- **The difficulty is measured.** A simple simulated beginner wins about 55% of races on easy, 30% on medium and 9% on hard over 600 races each. These are model results, not data from real players.

There are no runtime libraries. TypeScript, Vite and Vitest are used for development, and the Saira Condensed font is bundled.

## How it was built

This started as a one-hour project at the EPAM x İYTE bootcamp "Önce Spec, Sonra Kod" (Spec First, Then Code) in December 2026, and was polished afterwards.

It was built spec-first with [Spec Kit](https://github.com/github/spec-kit). I chose the idea, the rules and the design decisions; most of the code and documents were written with an AI assistant, Claude Code. The full trail is in the repository, in Turkish:

- [Constitution](.specify/memory/constitution.md): the project's ground rules
- [Specification](specs/001-pit-strategy-race/spec.md): requirements and the decisions behind them
- [Plan](specs/001-pit-strategy-race/plan.md) and [research](specs/001-pit-strategy-race/research.md): technical choices and how the numbers were balanced
- [Tasks](specs/001-pit-strategy-race/tasks.md): the work, step by step

Driver names are fictional.

## License

[MIT](LICENSE)
