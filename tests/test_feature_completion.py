import csv
import tempfile
import unittest
from collections import Counter
from decimal import Decimal
from pathlib import Path

from scripts import feature_completion as audit
from scripts import feature_open_evidence as independent


def example_track():
    return {"HS_ID": "S001", "Title": "Écho", "Artist": "Bình", "Catalog_album": "Example Album",
            "Recording_ID_stored": "A" * 22}


class FeatureValidationTests(unittest.TestCase):
    def test_ranges_keep_real_zero_and_separate_unknown_from_invalid(self):
        self.assertEqual(audit.validated_value("0", "ratio"), ("VALID", Decimal(0)))
        self.assertEqual(audit.validated_value("0", "mode"), ("VALID", Decimal(0)))
        self.assertEqual(audit.validated_value("0", "key"), ("VALID", Decimal(0)))
        self.assertEqual(audit.validated_value("-1", "key"), ("UNKNOWN", None))
        self.assertEqual(audit.validated_value("0", "meter"), ("UNKNOWN", None))
        self.assertEqual(audit.validated_value("2", "meter"), ("INVALID", None))
        self.assertEqual(audit.validated_value("3.0", "meter"), ("VALID", Decimal(3)))
        self.assertEqual(audit.validated_value("False", "boolean"), ("VALID", "false"))
        self.assertEqual(audit.validated_value("127.037", "positive"), ("VALID", Decimal("127.037")))
        self.assertEqual(audit.validated_value("Inf", "ratio"), ("INVALID", None))

    def test_exact_id_does_not_override_edition_or_artist_conflicts(self):
        track = example_track()
        source = audit.SOURCES[0]
        def record(title, artist="Bình", album="Example Album", identifier="A" * 22):
            return audit.SourceRow(source, 3, identifier, title, artist, album, {}, False)
        self.assertEqual(audit.match_basis(track, record("Écho")), "EXACT_ID_TITLE_ARTIST")
        self.assertEqual(audit.match_basis(track, record("Écho - Live")), "EXACT_ID_IDENTITY_CONFLICT")
        self.assertEqual(audit.match_basis(track, record("Écho", "Other Artist")), "EXACT_ID_IDENTITY_CONFLICT")
        self.assertEqual(audit.match_basis(track, record("Écho", album="Example Album (Remastered)")),
                         "EXACT_ID_IDENTITY_CONFLICT")
        self.assertEqual(audit.match_basis(track, record("Écho (Remix)", identifier="B" * 22)), "EDITION_ALTERNATIVE")
        self.assertEqual(audit.match_basis(track, record("Écho", identifier="B" * 22)), "OTHER_ID_TITLE_ARTIST")
        self.assertNotEqual(audit.normalize("Bình"), audit.normalize("Binh"))

    def test_snapshot_variation_and_conflicts_do_not_collapse(self):
        values = [("vn", Decimal("100.034")), ("sp", Decimal("100.035"))]
        self.assertEqual(audit.field_agreement("tempo_bpm", values), "AGREE_ACROSS_SNAPSHOTS")
        values[1] = ("sp", Decimal("100.134"))
        self.assertEqual(audit.field_agreement("tempo_bpm", values), "EXACT_VALUES_DISAGREE")
        counts = [("vn", Decimal(38)), ("sp", Decimal(41))]
        self.assertEqual(audit.field_agreement("popularity_historical", counts), "SNAPSHOT_VARIATION")
        self.assertEqual(audit.field_agreement("duration_ms", counts), "EXACT_VALUES_DISAGREE")

    def test_staging_rounding_and_legacy_energy_bin_are_comparisons_only(self):
        track = example_track() | {"Catalog": "legacy", "BPM_candidate": "120",
                                    "Energy_1_5_candidate": "3", "Valence_source_candidate": "0.6"}
        exact = {"tempo_bpm": [("source", Decimal("120.349"))],
                 "energy_raw": [("source", Decimal("0.4"))],
                 "audio_valence_proxy": [("source", Decimal("0.604"))]}
        self.assertEqual(audit.compare_staging(track, "tempo_bpm", exact),
                         "STAGING_AGREES_WITH_ALL_EXACT_OBSERVATIONS")
        self.assertEqual(audit.compare_staging(track, "legacy_energy_bin", exact),
                         "STAGING_AGREES_WITH_ALL_EXACT_OBSERVATIONS")
        exact["energy_raw"].append(("other", Decimal("0.39")))
        self.assertEqual(audit.compare_staging(track, "legacy_energy_bin", exact),
                         "STAGING_DISAGREES_WITH_EXACT_OBSERVATION")
        self.assertEqual(track["Energy_1_5_candidate"], "3")

    def test_csv_uses_logical_records_and_rejects_malformed_ones(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "source.csv"
            path.write_text('ID,Notes\nA,"line 1\nline 2, with comma"\nB,"quote ""inside"""\n', encoding="utf-8")
            records = list(audit.csv_records(path))
            self.assertEqual([number for number, _ in records], [1, 2])
            self.assertIn("line 2, with comma", records[0][1]["Notes"])
            path.write_text("ID,Notes\nA,x,y\n", encoding="utf-8")
            with self.assertRaisesRegex(ValueError, "wrong column count"):
                list(audit.csv_records(path))

    def test_open_mapping_rejects_work_level_and_multi_edition_claims(self):
        track = example_track()
        recording_id = "aaaaaaaa-1111-2222-3333-bbbbbbbbbbbb"
        item = {"revision": 100, "types": ["Q7302866"], "spotify_ids": ["A" * 22],
                "mbids": [recording_id], "titles": ["Écho"], "performers": [["Bình"]]}
        self.assertEqual(independent.mapping_status(track, recording_id, item),
                         "EXACT_ID_RECORDING_METADATA_AGREES")
        self.assertEqual(independent.mapping_status(track, recording_id, item | {"types": ["Q7366"]}),
                         "WIKIDATA_ITEM_NOT_SPECIFIC_RECORDING")
        self.assertEqual(independent.mapping_status(track, recording_id, item | {
            "spotify_ids": ["A" * 22, "B" * 22]}), "WIKIDATA_EDITION_OR_ID_AMBIGUOUS")
        self.assertEqual(independent.mapping_status(track, recording_id, item | {"titles": ["Écho (Cover)"]}),
                         "WIKIDATA_TITLE_REVIEW")

    def test_acousticbrainz_remains_a_separate_method_with_an_edition_check(self):
        track = example_track()
        submission = {
            "metadata": {"tags": {"title": ["Écho"], "artist": ["Bình"], "album": ["Example Album"]},
                         "audio_properties": {"length": 200.582, "replay_gain": -2.7}},
            "rhythm": {"bpm": 104.3, "danceability": 1.38},
            "tonal": {"key_key": "Db", "key_scale": "minor"},
        }
        status, fields = independent.analyze_submission(track, submission, {200_400}, {"Example Album"})
        self.assertEqual(status, "OPEN_MATCHED_TECHNICAL_SUBMISSION")
        self.assertEqual(fields["ab_key_pitch_class"], 1)
        self.assertEqual(fields["ab_mode"], 0)
        self.assertEqual(fields["ab_duration_ms"], 200_582)
        self.assertEqual(fields["ab_danceability_dfa"], Decimal("1.38"))
        self.assertNotIn("loudness_db", fields)
        self.assertEqual(independent.analyze_submission(track, submission, {100_000}, set()),
                         ("SUBMISSION_DURATION_UNCONFIRMED_OR_DIFFERS", {}))
        self.assertEqual(independent.analyze_submission(track, submission, set(), set()),
                         ("SUBMISSION_DURATION_UNCONFIRMED_OR_DIFFERS", {}))


def delivered(name):
    with (audit.V3 / name).open(encoding="utf-8", newline="") as file:
        return list(csv.DictReader(file))


class ExportTests(unittest.TestCase):
    def test_every_track_is_preserved_and_rights_gate_prevents_provider_export(self):
        catalog, _ = audit.read_tracks()
        tracks = delivered("feature_completion_1516.csv")
        self.assertEqual({row["HS_ID"] for row in tracks}, set(catalog))
        self.assertEqual(Counter(row["Catalog"] for row in tracks), {"legacy": 1040, "staged": 476})
        self.assertTrue(all(row["v3_recommendation_eligible"] == row["research_eligible"] == "NO" for row in tracks))
        rows = delivered("feature_field_evidence.csv")
        self.assertEqual(len({(row["HS_ID"], row["field"]) for row in rows}), len(rows))
        self.assertEqual(len(rows), 1516 * (len(audit.PROVIDER_FIELDS) + len(audit.LOCAL_FIELDS)
                                           + len(independent.FEATURE_CATEGORIES)))
        for row in rows:
            if row["field"] in audit.PROVIDER_FIELDS:
                self.assertEqual(row["rights_status"], audit.HELD_RIGHTS)
                self.assertEqual(row["releasable_value"], "")
            if row["field"] in {"perceived_arousal", "perceived_valence", "felt_arousal", "felt_valence"}:
                self.assertEqual(row["releasable_value"], "")
        technical = delivered("feature_open_recording_checks.csv")
        self.assertEqual({row["HS_ID"] for row in technical}, set(catalog))
        for row in technical:
            if any(row[name] for name in independent.FEATURE_CATEGORIES):
                self.assertIn(row["open_status"], {"OPEN_WIKIDATA_DURATION", "OPEN_WIKIDATA_VOCAL_TRACK_CLAIM",
                                                   "OPEN_MUSICBRAINZ_DURATION", "OPEN_MATCHED_TECHNICAL_SUBMISSION"})
                self.assertEqual(row["rights_status"], "CC0_TECHNICAL_DATA_ONLY")
                self.assertTrue(row["wikidata_revision"])

    def test_evidence_pointers_and_aggregates_reference_real_export_rows(self):
        refs = {(row["HS_ID"], f'{row["source"]}#{row["logical_record"]}')
                for row in delivered("feature_source_evidence.csv")}
        result = delivered("feature_field_evidence.csv")
        for row in result:
            if row["field"] in audit.PROVIDER_FIELDS:
                links = row["exact_source_rows"].split(";") + row["other_source_rows"].split(";")
                self.assertTrue(all((row["HS_ID"], link) in refs for link in links if link))
        global_counts = {row["field"]: row for row in delivered("feature_coverage_by_genre.csv")
                         if row["catalog"] == row["genre_candidate"] == "ALL"}
        for field, aggregate in global_counts.items():
            fields = [row for row in result if row["field"] == field]
            released = sum(row["releasable_value"] != "" for row in fields)
            self.assertEqual(int(aggregate["after_public_open_value"]), released)
            self.assertEqual(int(aggregate["still_no_public_value_in_this_export"]), 1516 - released)
            self.assertEqual(int(aggregate["tracks"]), 1516)
