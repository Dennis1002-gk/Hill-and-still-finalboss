"""Exercise the shared study in Chromium without sending participant data."""
import argparse
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "https://study.test"
STATIC = {
    "research-study.html", "style.css", "data/sounds.js", "ai/recommender.js",
    "data/playback-links.js", "data/listening-catalog.js", "playback.js",
    "research/pilot-intake-core.js", "research/pilot-live-ui.js",
}


def run(browser, arm):
    calls = []
    page = browser.new_page(viewport={"width": 390, "height": 844})
    page.clock.install()

    def handle(route):
        path = urlsplit(route.request.url).path.lstrip("/")
        if path in STATIC:
            route.fulfill(path=ROOT / path)
        elif path == "api/research-pilot":
            if route.request.method == "GET":
                route.fulfill(json={"open": arm is not None})
                return
            body = route.request.post_data_json
            calls.append(body)
            replies = {
                "prepare_shared": {"ready": True},
                "enroll_shared": {"arm": arm},
                "finish_shared": {"saved": True, "receipt": "synthetic-receipt"},
            }
            route.fulfill(json=replies[body["action"]])
        else:
            route.abort()

    page.route("**/*", handle)
    page.goto(ORIGIN + "/research-study.html")
    begin = page.get_by_role("button", name="Đồng ý và bắt đầu")
    if arm is None:
        expect(page.get_by_role("status")).to_have_text("Nghiên cứu chưa mở nhận người tham gia.")
        expect(begin).to_be_disabled()
    else:
        expect(begin).to_be_enabled()
        begin.click()
        assert calls == []
        page.locator("#consent").check()
        begin.click()
        expect(page.locator("#pre")).to_be_visible()
        for field, value in {"preStress": "5", "preEnergy": "3", "mood": "neutral",
                             "goal": "relax", "genre": "pop"}.items():
            page.locator("#" + field).select_option(value)
        page.locator("#assign").click()
        expect(page.locator("#experience")).to_be_visible()
        expect(page.locator("#tracks .track")).to_have_count(0 if arm == "D" else 5)
        page.locator("#startTimer").click()
        page.clock.fast_forward(121_000)
        expect(page.locator("#post")).to_be_visible()
        for field, value in {"postStress": "4", "postEnergy": "4", "goalAchievement": "4",
                             "satisfaction": "4", "exposure": "completed"}.items():
            page.locator("#" + field).select_option(value)
        page.locator("#finish").click()
        expect(page.locator("#receipt")).to_have_text("synthetic-receipt")
        assert [body["action"] for body in calls] == ["prepare_shared", "enroll_shared", "finish_shared"]
        assert calls[1]["attempt"] == calls[2]["attempt"]
        assert calls[-1]["arm"] == arm and all("token" not in body for body in calls)
    page.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--chromium")
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=parser.parse_args().chromium)
        for arm in (None, "A", "B", "C", "D"):
            run(browser, arm)
            print(f"{arm or 'closed'}: passed")
        browser.close()
