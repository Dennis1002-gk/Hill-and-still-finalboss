# Jamendo acquisition preflight — 2026-12-07
Joined 100 candidates to upstream exact full-quality MTG MP3 and TAR SHA256 lists. Track hash blob 1b59a5056b9b9380b24660e21bf5e3f9a0538c6e; TAR blob 5e5f05fa53b95e9a359cd8dba5a96e2e8e167e96; license audit blob d9c96dd923b29c783e75d0c4a4a5eff705922f91. Hashes are expected values, not proof of download. Current API files may be reencoded and not hash-identical. Official MTG distribution uses TAR packages; this pilot spans 66 of 100, so whole TAR acquisition is inefficient. No actual archive download attempted here. Metadata-only API audit script uses the registered client ID from local environment; no credential sharing, no audio retrieval, no automatic rights approval, stops on errors. API syntax based on https://developer.jamendo.com/v3.0/tracks and https://devportal.jamendo.com/api_terms_of_use ; verify current terms before use. Jamendo Licensing terms https://licensing.jamendo.com/en/legal/termsofuse request prior written authorization for non-commercial scientific TDM in certain circumstances; distinguish this from the explicit MTG academic research distribution terms. Obtain clarification on selective acquisition and analysis/website use before proceeding via API. Source https://github.com/MTG/mtg-jamendo-dataset . Six synthetic metadata checks executed; real API call not tested, no authorized client ID in this execution. Do not equate API download flag with analysis or publication rights. No audio or live changes.

```json
{
  "tracks": 100,
  "official_track_hashes": 100,
  "unique_tar_packages": 66,
  "all_tar_packages": 100,
  "unique_track_hashes": 99,
  "audio_downloaded": 0,
  "sha256_verified": 0
}
```
