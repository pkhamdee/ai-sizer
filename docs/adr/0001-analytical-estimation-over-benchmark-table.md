# Analytical estimation with calibration, not a benchmark table

The sizer is a static page and cannot measure anything, so every performance figure must be either looked up or derived. We derive Estimates analytically from GPU specs (VRAM, memory bandwidth, compute) and Model specs (parameter count, Precision), with optional per Model–GPU Calibration factors where real measurements exist. This covers any Model–GPU pair, including custom Models, at the cost of accuracy, and the page labels all figures as estimates to validate before purchase. The speed constants were fitted on 2026-11-16 to published vLLM results for Llama 3.1 8B on one H100 (typical miss about 10%); other Model–GPU pairs remain unverified.

## Considered Options

- **Benchmark lookup table**: accurate for measured pairs, but covers only pairs someone has benchmarked, cannot handle custom Models, and goes stale with every engine release.
- **Analytical only**: full coverage, but no way to correct a pair known to be off.

## Consequences

- The serving stack is a fixed assumption (a continuous-batching engine of the vLLM class); there is no engine selector.
- All tuning constants live in one named block so they can be adjusted against reference points without touching the model's logic.
