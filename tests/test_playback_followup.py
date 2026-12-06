import csv
import unittest
from collections import Counter
from urllib.parse import parse_qs, urlsplit

from scripts.catalog_audit import ROOT, V3, YOUTUBE_ID
from scripts.catalog_wikidata import performer_evidence, results


def rows(name):
    with (ROOT / V3 / name).open(encoding="utf-8-sig", newline="") as file:
        return list(csv.DictReader(file, strict=True))


class PlaybackFollowupTests(unittest.TestCase):
    def test_wikidata_checks_performer_credits_before_recording_a_pointer(self):
        track = {"HS_ID": "S001", "catalog": "legacy", "title": "Test title", "artist": "Example ft. Guest"}
        first = {"hs": "S001", "item": "https://www.wikidata.org/entity/Q12", "video": "A" * 11,
                 "performer": "Q01", "credit": "Example"}
        second = dict(first, performer="Q02", credit="Guest")
        binding = lambda item: {key: {"value": value} for key, value in item.items()}
        no_match = list(results([track], [binding(first)], "2026-12-06"))
        self.assertEqual(no_match[0]["status"], "NO_EXACT_TITLE_PERFORMER_VIDEO")
        matched = list(results([track], [binding(first), binding(second)], "2026-12-06"))
        self.assertEqual(matched[0]["status"], "WIKIDATA_CANDIDATE")
        self.assertEqual(matched[0]["source"], "https://www.wikidata.org/wiki/Q12#P1651")
        self.assertEqual(matched[0]["match_basis"], "ALL_FEATURED_PERFORMERS")
        self.assertEqual(performer_evidence("Wrong Artist", {"Q01": {"Example"}}), ([], ""))

    def test_priority_results_cover_original_queue_and_label_media_evidence_separately(self):
        queue = rows("playback_priority_verification.csv")
        results = rows("playback_priority_results.csv")
        fields = ("HS_ID", "catalog", "title", "artist", "spotify_id", "youtube_id")
        self.assertEqual(
            [tuple(row[key] for key in fields) for row in results],
            [tuple(row[key] for key in fields) for row in queue],
        )
        self.assertEqual(Counter(row["catalog"] for row in results), {"legacy": 153, "staged": 82})
        for row in results:
            self.assertEqual(row["exact_recording_identity"], "NOT_VERIFIED")
            self.assertEqual(row["youtube_live_embeddability"], "NOT_VERIFIED")
            self.assertIn(row["youtube_playback_status"], {"NOT_TESTED", "CLOUD_FRAME_NOT_READY"})
            self.assertIn(row["spotify_playback_status"], {"NOT_TESTED", "PREVIEW_PLAYHEAD_ADVANCED"})
            watch = urlsplit(row["official_watch_url"])
            self.assertEqual(watch.netloc, "www.youtube.com")
            self.assertEqual(parse_qs(watch.query), {"v": [row["youtube_id"]]})
        tested = [row for row in results if row["browser_check_date"]]
        self.assertEqual([row["HS_ID"] for row in tested], ["S508"])
        self.assertEqual(tested[0]["spotify_playback_status"], "PREVIEW_PLAYHEAD_ADVANCED")

    def test_supplemental_candidates_keep_unknowns_ambiguous_and_unverified(self):
        unknown = {row["HS_ID"] for row in rows("catalog_playback_candidates.csv")
                   if row["track_status"] == "UNKNOWN_VIDEO"}
        by_id = {}
        for row in rows("playback_supplemental_candidates.csv"):
            variants = by_id.setdefault(row["HS_ID"], set())
            self.assertNotIn(row["youtube_id"], variants)
            variants.add(row["youtube_id"])
            self.assertEqual(row["exact_recording_identity"], "NOT_VERIFIED")
            self.assertEqual(row["rights_status"], "PENDING_RIGHTS_REVIEW")
            self.assertEqual(row["content_suitability"], "NOT_VERIFIED")
            if row["youtube_id"]:
                self.assertRegex(row["youtube_id"], YOUTUBE_ID)
                self.assertTrue(row["evidence_urls"])
                self.assertEqual(row["youtube_live_embeddability"], "NOT_VERIFIED")
            else:
                self.assertEqual(row["outcome"], "STILL_UNKNOWN")
                self.assertEqual(row["official_watch_url"], "")
        self.assertEqual(set(by_id), unknown)
        self.assertGreater(len(by_id["S001"]), 1)
        self.assertGreater(len(by_id["S002"]), 1)


if __name__ == "__main__":
    unittest.main()
