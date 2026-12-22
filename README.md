# Pit Duvarı

A race strategy simulation that runs in the browser. You don't drive the car: you decide when to change tyres and which ones to fit, against nine rivals that each compute their own plan.

> **Türkçe:** Pit Duvarı, 20 turluk ve yaklaşık 1,5 dakika süren bir yarış stratejisi simülasyonudur. Aracı sürmezsin; lastiği ne zaman ve hangisiyle değiştireceğine karar verip hesap yapan 9 rakibi geçmeye çalışırsın. F1 bilmen gerekmez. Arayüz Türkçedir.

![The race screen while the safety car is out](docs/race.jpg)

## How it plays

- Tyres get slower as they wear. Changing them costs 20 seconds.
- **Soft** is fast and wears quickly, **Hard** is slow and lasts, **Medium** sits in between. You must use at least two types.
- A safety car appears in about 70% of races. While it is out, a tyre change costs only 10 seconds.
- Rivals have fixed driving styles. Attackers are quick on fresh tyres but fade sooner; savers start slowly and hold their pace. Neither is better overall.
- Live standings show all ten cars. The cars don't block each other, so only strategy decides the order.
- If you don't win, the result card shows a decision that would have won, or at least placed you higher, if there was one. You can also compare every plan for that race.

The interface is in Turkish and works on desktop and on phones held upright.

<img src="docs/phone.jpg" alt="The same race on a phone" width="280">

## Run it

You need a recent version of Node.js (developed on 26).

```bash
npm install
npm run dev
```

`npm test` runs the tests and `npm run build` creates a static site in `dist/`.

For a quick tour, enter race number **4**, pick Medium and Kolay (easy), and fit Soft when the safety car comes out on lap 9. You win by 15 seconds. Wait until lap 15 instead and you finish seventh.

## How it works

```text
src/sim       race rules, seeded randomness, the race clock
src/strategy  plan search, the rivals, the result explanation
src/ui        canvas track and screens
```

Dependencies only point one way: `ui → strategy → sim`. The first two folders compile without browser types, so the rules can be tested without a screen.

- **Rivals search every plan.** There are 4,218 valid plans with one or two stops. On hard, the strongest rival takes the fastest one that doesn't start on your tyre. On medium and easy it picks one that is 0–5 or 5–10 seconds slower. Each of the other eight aims a little slower than the one before.
- **Styles are balanced by measurement.** Each driver's best possible race is within a second of yours on average, with and without a safety car. Attackers usually need two stops where savers need one.
- **Rivals don't cheat.** They never see your upcoming decisions, each other's plans or a safety car that hasn't appeared yet. The strongest one knows your starting tyre, only so that it can choose a different one.
- **Races are repeatable.** The same race number, difficulty and decisions always give the same result. Times are whole milliseconds and don't depend on the frame rate.
- **The advice is real.** Tests replay the suggested decisions and check that they give exactly the stated position and margin.
- **The difficulty is measured.** A simple simulated beginner wins about 53% of races on easy, 25% on medium and 8% on hard over 600 races each. These are model results, not data from real players.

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
