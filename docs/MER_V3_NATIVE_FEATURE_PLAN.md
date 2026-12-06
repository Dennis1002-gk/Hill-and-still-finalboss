# HS-MER V3: native acoustic feature route (2026-12-06)

## Source decision
PMEmo official repository https://github.com/HuiZhangDB/PMEmo and paper https://doi.org/10.1145/3206025.3206037 describe 794 songs, chorus-level human emotion annotations and precomputed openSMILE features. Use same-source musicId linkage instead of attempting more fuzzy Spotify title matches. Existing 767 valid labels are from a mirror, not a verified official join. The 189 Spotify candidates and 83 album matches remain a separate baseline, not verified recordings. No sample count for native feature intersection is claimed until inspected.

## Acceptance contract
- Obtain official metadata, static annotations and static acoustic features; record SHA256 and license/usage restrictions. No need to redistribute audio.
- Join one-to-one by source musicId, report duplicate IDs, unmatched IDs, invalid labels and nonnumeric features. Reject ambiguous rows. Never replace labels by provider Valence.
- Keep chorus-level prediction distinct from listener emotional change and full-track prediction.
- Group splits by normalized artist credits and recording identity; review aliases. Reserve untouched grouped test before tuning. Fit imputation, scaling and feature selection only on training folds.
- Compare mean, Ridge, Random Forest and gradient boosting on identical groups; report MAE, RMSE, R2, CCC and group-bootstrap intervals for each target. Do not select on test metrics. Report exact cohort size and exclusions.
- Native openSMILE features cannot be fed to the Spotify-feature V2 model interchangeably. Inference on new songs requires matching feature extraction configuration and segment scope. Separate model artifacts and schema checks.
- Do not deploy, overwrite catalog metadata, or merge until independent evaluation and rights review. No clinical efficacy claim.

## Current blocker
Official archive is linked from the source repository, but feature bytes have not been obtained or validated in this session. No V3 training result yet. Target 500–1000 is aspirational, not a verified count.
