# IcebergSim RCT

A real trial is run once, and chance has a say in its result. IcebergSim runs the same trial
thousands of times, so you can see how often it finds the truth and how often it misses.

<p>
  <a href="https://rct.icebergsim.com/"><img src="docs/button-run-the-simulator.svg" alt="Run the simulator" height="44"></a>
  &nbsp;
  <a href="https://icebergsim.com/"><img src="docs/button-visit-icebergsim.svg" alt="Visit icebergsim.com" height="44"></a>
</p>

Free and open source. Nothing to install.

Part of the [IcebergSim program](https://icebergsim.com) · program handle: **ISM_RCT_R** · [program map](https://github.com/ebergel/icebergsim)
Implements the ICEBERGSIM v2 specification ([spec/](spec/), SPEC_VERSION 2.0.0-alpha.1).

A clinical trial simulator for binary-outcome randomized controlled trials, regenerated from the
Phoenix specification in [spec/](spec/). The specification is the source of truth; this Python
implementation is a translation verified against [spec/tests.yaml](spec/tests.yaml).

## What it does

- Two-arm individually randomized binary-outcome trial simulation (Monte Carlo).
- Pragmatic imperfections: loss to follow-up (with lost-risk multiplier), noncompliance,
  crossover, incomplete/false-positive outcome ascertainment.
- Effect measures (ARR, RR, RRR, NNT/NNH), confidence intervals, p-values, power, Type I error.
- Formula sample size for two proportions, cluster design-effect sample size.
- Interim stopping rules (Peto, Pocock, O'Brien-Fleming, custom).
- Risk subgroup simulation with count-level aggregation.
- Post-only cluster randomized trials (beta-binomial, ICC).

## Web UI

A local FastAPI + React interface covering the SPEC §17 workflows (quick trial, pragmatic
imperfections, sample size & power, stopping rules, risk subgroups, cluster trials), with
field-level validation errors and SPEC §16 plots drawn from server-provided plot data.

```bash
cd web && npm install && npm run build && cd ..   # once, builds web/dist
uv run icebergsim-server                          # serves UI + API at http://127.0.0.1:8000
```

The UI contains no statistical formulas (ARCHITECTURE §3.12): every number comes from the
REST API (`server/icebergsim_server/`), which is a thin bridge to the engine. Restart the
server after backend changes. Frontend dev mode: `cd web && npm run dev` (proxies /api).

## Development

```bash
uv sync
uv run pytest
uv run ruff check
uv run mypy
cd web && npm test && npx tsc --noEmit   # frontend tests + typecheck
```

Canonical spec tests are parsed from `spec/tests.yaml` and run as first-class pytest cases
(`tests/test_spec_yaml.py`).

## Status

Implements SPEC_VERSION 2.0.0-alpha.1 completely for v2.0 scope: **all 19 canonical cases
and all 5 property tests in spec/tests.yaml pass**, all four canonical examples run
end-to-end, and every result carries a reproducibility manifest (input hash, seed, PCG64,
spec version, analysis method).

v2.1 additions implemented: cluster pre/post *simulation* (SPEC §2.8/§15 — correlated
cluster rates matching the §15.1 variance algebra, change-score + follow-up-only analyses).

Still reserved (explicitly rejected with structured errors, never silent):
`legacy_expected_partition` mode, `monte_carlo_exact` p-values, `legacy_beta_size` cluster
sizes, non-default analysis populations (`as_treated`, `per_protocol`,
`intention_to_treat_all_randomized`), and parquet export.

## License

MIT — see [LICENSE](LICENSE). The Phoenix specification in `spec/` documents the
behavior any reimplementation must preserve.

## Design rules

See [CLAUDE.md](CLAUDE.md). In short: pure functions over frozen data, RNG always injected,
validation returns structured errors as data, I/O only at the edges.
