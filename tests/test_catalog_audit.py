import csv
import hashlib
import os
import tempfile
import unittest
from collections import Counter, defaultdict
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from scripts import catalog_audit as audit


SPOTIFY = "A" * 22
OTHER_SPOTIFY = "B" * 22
VIDEO = "A" * 11
OTHER_VIDEO = "B" * 11
HEADERS = ["Uri", "Url_youtube", "Artist", "Track", "Title", "Channel",
           "Views", "Licensed", "official_video", "Description"]
EMPTY_PRIOR = {"Official_video_title": "", "Channel": ""}


def snapshot_row(spotify=SPOTIFY, youtube=VIDEO, song="Écho", artist="L'été",
                 video="L'été — Écho (Official Music Video)", views="27.0"):
    return [f"spotify:track:{spotify}", f"https://www.youtube.com/watch?v={youtube}",
            artist, song, video, "L'étéVEVO", views, "True", "True",
            'A multiline field\nwith a comma, and "quotation marks".']


def load_csv(path):
    with path.open(encoding="utf-8", newline="") as file:
        return list(csv.DictReader(file, strict=True))


class MatchingTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.snapshot = Path(folder.name) / "origin.csv"

    def source(self, *rows):
        with self.snapshot.open("w", encoding="utf-8", newline="") as file:
            writer = csv.writer(file)
            writer.writerow(HEADERS)
            writer.writerows(rows)
        return audit.read_snapshot(self.snapshot)

    def review(self, source, spotify=SPOTIFY, song="Écho", prior=None):
        track = audit.Track("S001", "legacy", song, "L'été", spotify, "Pop", "Pop")
        return audit.evaluate(track, audit.track_candidates(track, source, prior or {}), EMPTY_PRIOR)

    def test_reads_logical_csv_records_and_prefers_stored_id(self):
        source = self.source(snapshot_row(), snapshot_row(OTHER_SPOTIFY, OTHER_VIDEO))
        self.assertEqual(source.counts["records"], 2)
        self.assertGreater(source.physical_lines, 3)
        rows, status = self.review(source)
        self.assertEqual(status, "HISTORICAL_MATCH")
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["match_basis"], "STORED_SPOTIFY_ID")
        self.assertEqual(rows[0]["historical_views"], 27)
        self.assertEqual(rows[0]["source_records"], f"{audit.SNAPSHOT}#1")
        self.assertNotIn("multiline field", str(rows))
        self.assertEqual(rows[0]["live_embeddability"], "NOT_VERIFIED")

    def test_name_match_preserves_accents_and_conflicting_spotify_id(self):
        source = self.source(snapshot_row())
        rows, status = self.review(source, spotify="", song="Écho")
        self.assertEqual(status, "HISTORICAL_MATCH")
        self.assertEqual(rows[0]["match_basis"], "NORMALIZED_TITLE_ARTIST")
        _, status = self.review(source, spotify="", song="Echo")
        self.assertEqual(status, "UNKNOWN_VIDEO")
        rows, status = self.review(source, spotify=OTHER_SPOTIFY)
        self.assertEqual(status, "CONFLICT_REVIEW")
        self.assertEqual(rows[0]["match_basis"], "TITLE_ARTIST_OTHER_SPOTIFY_ID")

    def test_live_remix_cover_and_unspecified_version_stay_in_review(self):
        for version in ("Live at Example Hall", "The XYZ Remix", "Cover by Someone"):
            with self.subTest(version=version):
                source = self.source(snapshot_row(video=f"Écho [{version}] - L'été"))
                rows, status = self.review(source)
                self.assertEqual(status, "CONFLICT_REVIEW")
                self.assertIn("VIDEO_VERSION_DIFFERS", rows[0]["version_conflict"])
        source = self.source(snapshot_row(song="Écho - Live", video="Écho (Official Audio) - L'été"))
        rows, status = self.review(source, song="Écho - Live")
        self.assertEqual(status, "CONFLICT_REVIEW")
        self.assertIn("VIDEO_VERSION_DIFFERS", rows[0]["version_conflict"])

    def test_version_alternate_is_logged_when_there_is_no_name_match(self):
        source = self.source(snapshot_row(song="Écho - ABC Remix", video="Écho (ABC Remix) - L'été"))
        rows, status = self.review(source, spotify="")
        self.assertEqual(status, "CONFLICT_REVIEW")
        self.assertEqual(rows[0]["match_basis"], "VERSION_ALTERNATIVE")

    def test_different_video_or_metadata_on_same_id_is_not_selected_silently(self):
        source = self.source(snapshot_row(), snapshot_row(youtube=OTHER_VIDEO))
        rows, status = self.review(source)
        self.assertEqual(status, "CONFLICT_REVIEW")
        self.assertEqual({row["youtube_id"] for row in rows}, {VIDEO, OTHER_VIDEO})
        source = self.source(snapshot_row(artist="Another Artist"))
        rows, status = self.review(source)
        self.assertEqual(status, "CONFLICT_REVIEW")
        self.assertIn("EXACT_ID_TITLE_OR_ARTIST_DIFFERS", rows[0]["review_flags"])

    def test_prior_pair_is_reconciled_and_keeps_all_view_values_without_guessing(self):
        source = self.source(snapshot_row(), snapshot_row(views="11"))
        refs = {(SPOTIFY, VIDEO): {"batch.csv#1:reported_row=0": audit.Evidence()}}
        rows, status = self.review(source, prior=refs)
        self.assertEqual(status, "HISTORICAL_MATCH")
        self.assertEqual(len(rows), 1)
        self.assertIn("batch.csv#1", rows[0]["source_records"])
        self.assertEqual(rows[0]["historical_views"], "")
        self.assertEqual(rows[0]["historical_view_values_if_disagree"], "11|27")
        self.assertIn("HISTORICAL_VIEW_VALUES_DIFFER", rows[0]["review_flags"])

    def test_prior_conflicting_id_is_retained_even_if_exact_id_exists(self):
        source = self.source(snapshot_row(), snapshot_row(OTHER_SPOTIFY, OTHER_VIDEO))
        prior = {(OTHER_SPOTIFY, OTHER_VIDEO): {"batch.csv#1": audit.Evidence()}}
        rows, status = self.review(source, prior=prior)
        self.assertEqual(status, "CONFLICT_REVIEW")
        row = next(row for row in rows if row["spotify_id"] == OTHER_SPOTIFY)
        self.assertEqual(row["match_basis"], "PRIOR_PAIR_SNAPSHOT_LOOKUP")
        self.assertIn(audit.SNAPSHOT, row["source"])
        self.assertIn("STORED_SPOTIFY_ID_DIFFERS", row["review_flags"])

    def test_prior_pair_without_stored_id_can_be_unconfirmed_without_id_conflict(self):
        source = self.source(snapshot_row(OTHER_SPOTIFY, OTHER_VIDEO, artist="Another Artist"))
        prior = {(OTHER_SPOTIFY, OTHER_VIDEO): {"batch.csv#1": audit.Evidence()}}
        rows, status = self.review(source, spotify="", prior=prior)
        self.assertEqual(status, "VIDEO_EVIDENCE_REVIEW")
        self.assertIn("PRIOR_PAIR_CATALOG_TITLE_OR_ARTIST_UNCONFIRMED", rows[0]["review_flags"])
        self.assertNotIn("STORED_SPOTIFY_ID_DIFFERS", rows[0]["review_flags"])

    def test_unknowns_only_get_search_links_and_false_flags_stay_visible(self):
        source = self.source()
        rows, status = self.review(source, spotify="")
        self.assertEqual(status, "UNKNOWN_VIDEO")
        self.assertEqual(rows[0]["youtube_id"], "")
        self.assertEqual(rows[0]["live_embeddability"], "NO_VIDEO_ID")
        query = parse_qs(urlsplit(rows[0]["youtube_search"]).query)["search_query"]
        self.assertEqual(query, ["Écho L'été"])
        record = snapshot_row()
        record[7:9] = ["False", "False"]
        rows, status = self.review(self.source(record))
        self.assertEqual(status, "HISTORICAL_MATCH")
        self.assertEqual(rows[0]["confidence"], "HISTORICAL_CANDIDATE")
        self.assertIn("SOURCE_LICENSED_FLAG_FALSE", rows[0]["review_flags"])

    def test_partial_video_title_is_held_for_review(self):
        source = self.source(snapshot_row(video="L'été - Écho of Another Song"))
        rows, status = self.review(source)
        self.assertEqual(status, "VIDEO_EVIDENCE_REVIEW")
        self.assertIn("VIDEO_TITLE_UNCONFIRMED", rows[0]["review_flags"])

    def test_shared_provider_ids_flag_catalog_tracks_without_removing_them(self):
        a = audit.Track("S001", "legacy", "Écho", "L'été", SPOTIFY, "Pop", "Pop")
        b = audit.Track("S002", "staged", "Écho (Live)", "L'été", SPOTIFY, "Jazz", "Jazz")
        audit.duplicate_groups({a.id: a, b.id: b}, [
            {"HS_ID": a.id, "spotify_id": SPOTIFY, "youtube_id": VIDEO},
            {"HS_ID": b.id, "spotify_id": SPOTIFY, "youtube_id": VIDEO},
        ])
        self.assertEqual(a.duplicates, {b.id})
        self.assertEqual(b.duplicates, {a.id})
        self.assertIn("SHARED_STORED_SPOTIFY_ID", a.flags)
        self.assertIn("SHARED_CANDIDATE_YOUTUBE_ID", b.flags)
        self.assertIn("SAME_SONG_VERSION_REVIEW", b.flags)

    def test_malformed_csv_and_forged_url_are_rejected(self):
        self.assertEqual(audit.video_id(f"https://www.youtube.com.example.org/watch?v={VIDEO}"), "")
        self.assertEqual(audit.video_id(f"https://www.youtube.com/watch?v={VIDEO}&v={OTHER_VIDEO}"), "")
        self.assertEqual(audit.video_id(f"https://youtu.be/{VIDEO}"), VIDEO)
        self.snapshot.write_text(",".join(HEADERS) + '\n"unclosed', encoding="utf-8")
        with self.assertRaisesRegex(ValueError, "CSV error"):
            audit.read_snapshot(self.snapshot)


class CatalogManifestTests(unittest.TestCase):
    def test_manifests_cover_both_catalogs_without_implying_verified_playback(self):
        candidates = load_csv(audit.ROOT / audit.V3 / "catalog_playback_candidates.csv")
        selection = load_csv(audit.ROOT / audit.V3 / "catalog_selection_proposal.csv")
        by_track = defaultdict(list)
        for row in candidates:
            by_track[row["HS_ID"]].append(row)
        self.assertEqual(Counter(row["catalog"] for row in selection), {"legacy": 1040, "staged": 476})
        tracks = audit.catalog(audit.ROOT)
        self.assertEqual(set(tracks), set(by_track))
        self.assertEqual(set(tracks), {row["HS_ID"] for row in selection})
        triples = {(row["HS_ID"], row["spotify_id"], row["youtube_id"]) for row in candidates}
        self.assertEqual(len(triples), len(candidates))
        for row in selection:
            track = tracks[row["HS_ID"]]
            self.assertEqual((row["title"], row["artist"]), (track.title, track.artist))
            self.assertEqual(row["rights_status"], "PENDING_RIGHTS_REVIEW")
            for candidate in by_track[track.id]:
                self.assertEqual(candidate["catalog"], track.group)
                self.assertEqual(candidate["track_status"], row["playback_status"])
                self.assertEqual(candidate["independent_identity"], candidate["live_embeddability"])
                expected = "NOT_VERIFIED" if candidate["youtube_id"] else "NO_VIDEO_ID"
                self.assertEqual(candidate["live_embeddability"], expected)
                self.assertTrue(candidate["youtube_search"])
                self.assertTrue(candidate["spotify_search"])
        self.assertIn("VIDEO_VERSION_DIFFERS", by_track["S966"][0]["version_conflict"])
        self.assertEqual(by_track["S445"][0]["track_status"], "HISTORICAL_MATCH")

    @unittest.skipUnless(os.environ.get("HS_CATALOG_SOURCE"), "set HS_CATALOG_SOURCE for the full replay")
    def test_pinned_source_reproduces_both_committed_csv_files(self):
        source = Path(os.environ["HS_CATALOG_SOURCE"])
        with source.open("rb") as file:
            self.assertEqual(hashlib.file_digest(file, "sha256").hexdigest(), audit.SOURCE_SHA256)
        with tempfile.TemporaryDirectory() as folder:
            output = Path(folder)
            counts = audit.audit(audit.ROOT, source, output)
            self.assertEqual(counts["source_csv"]["records"], 20718)
            self.assertEqual(counts["prior_pairs_reproduced_in_snapshot"], 115)
            self.assertEqual(counts["prior_batch_export_indices_confirmed"], 89)
            for name in ("catalog_playback_candidates.csv", "catalog_selection_proposal.csv"):
                self.assertEqual((output / name).read_bytes(), (audit.ROOT / audit.V3 / name).read_bytes())


if __name__ == "__main__":
    unittest.main()
