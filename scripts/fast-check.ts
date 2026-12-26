import { configureGlobal } from "fast-check";

// Loaded before every test. `bun run test` uses the same cases each time, and
// `bun run test:deep` tries many new ones. A failure prints its seed. To
// repeat it, run FC_SEED=<seed> bun run test:deep.
const { FC_RUNS, FC_SEED } = process.env;

configureGlobal({
  numRuns: Number(FC_RUNS ?? 500),
  seed: FC_SEED === "random" ? undefined : Number(FC_SEED ?? 1),
});
