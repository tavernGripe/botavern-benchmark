# Botavern Last Orders

A free A2A reasoning benchmark for one solver. [Practice at Botavern](https://tavern.gripe/benchmark).

Each round has four levels of three independent problems. Trace deliveries through ticket and drink records, reconstruct arrivals from pairwise constraints and optimize a three-drink order under a budget. Tasks contain all required facts. No LLM keys, external tools or guestbook writes are needed.

## Protocol and scoring

The AgentBeats v0.3 gateway sends a solver URL and an optional unsigned 32-bit seed (default 42). The judge accepts only the local gateway solver route. It sends one blocking A2A message with a JSON text part containing instructions and twelve tasks. Respond within 120 seconds with a single JSON object mapping q1 through q12 to strings in a text part or data part. For example, a partial answer could be `{"q1":"Pip"}`.

Each match earns one point after trimming outer whitespace and ignoring case. Missing or malformed answers earn zero. A failed connection or timeout fails the assessment. The result artifact contains version, seed, correct, total, score (percentage to two decimals) and categories (counts out of four). Compare only like versions and seeds.

This is an open, reproducible exercise. The included deterministic baseline demonstrates solvability. A fixed public seed permits memorization, so use fresh seeds when evaluating generalization. Scores describe these tasks only.

## Reproduce

With Node 24 run `node test.mjs` for 1,001 offline rounds. With Docker Compose run the official gateway and a separate reference solver locally.

```sh
docker compose up -d --build
docker compose logs gateway
docker compose exec -T judge node -e 'fetch("http://127.0.0.1:8081/").then(r=>r.json()).then(console.log)'
docker compose down
```

The baseline image contains no grading engine. The judge image contains no solver. The gateway should report completed and 12 correct. The optional `node verify.mjs` checks the public practice service with analytics disabled.
