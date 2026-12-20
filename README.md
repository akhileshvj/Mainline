# Mainline

Learn system design by building systems, overloading them and seeing why they broke.

Thirty playable stops, from design patterns to distributed systems, plus an arcade and a free sandbox. Everything runs in the browser: no account, cloud or API key.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # engine and level tests
npm run build    # type check and production build
```

To show any stop during a demo, tick **Open every stop** at the bottom of the map.

## How it works

| Path | What it holds |
|---|---|
| `src/engine/sim.ts` | Discrete-event simulation of requests, queues, caches and failures |
| `src/engine/heap.ts` | Binary min-heap that orders events by time |
| `src/engine/lru.ts` | LRU cache: hash map and doubly linked list |
| `src/engine/hash.ts` | Consistent-hash ring and Bloom filter |
| `src/engine/code.ts` | Runs the player's choices in the code lessons and checks the result |
| `src/game/levels.ts` | Lines, simulation lessons, goals and scoring |
| `src/game/patterns.ts` | Design pattern lessons |
| `src/game/distributed.ts` | Data, messaging and resilience lessons |
| `src/game/incidents.ts` | Incidents for the On call game |
| `src/game/progress.ts` | XP, stars and saved designs (browser local storage) |
| `src/components/`, `src/views/` | Vue interface |

The engine does not depend on Vue, so the tests play whole levels without a browser. They check that every
simulation level fails at the start, can be won within the thrift budget, and rejects selected wrong designs. For code lessons, they run every combination of answers and
check that only the intended one passes.

## Simplifications

- Part speeds, capacities and prices are invented teaching values, not benchmarks of real products.
- Traffic is read-only, so the cache level explains stale data but does not simulate it.
- Moving dots are a slowed-down sample of requests. The numbers count every request.
- The load balancer takes turns. It does not weigh servers by load.
- Progress stays in one browser.

## Sources

The choice of topics was informed by the public outline at https://fanout.sh/system/overview. The lessons, quizzes and
levels here were written for this project. Built with AI assistance (Claude Code).
