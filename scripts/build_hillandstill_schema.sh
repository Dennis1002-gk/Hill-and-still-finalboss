#!/usr/bin/env bash
set -euo pipefail

repo_root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
cd "$repo_root"

# Emit one atomic installation script for a fresh Supabase project.
printf '%s\n' '-- hillandstill A/B/C/D schema for an empty project. Intake remains closed.' 'begin;'
sed '/^begin;$/d; /^commit;$/d' research/pilot23-intake-reviewed.sql
cat research/pilot23-shared-allocation.sql \
    research/pilot23-guided-allocation.sql \
    research/pilot23-result-number.sql \
    research/hillandstill-connectivity.sql
printf '%s\n' 'commit;'
