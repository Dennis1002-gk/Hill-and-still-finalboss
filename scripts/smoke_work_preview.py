"""Run Playwright smoke checks against the private Work preview."""
import argparse
import json
import re
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright


MOCK_PLAYER = (
    "window.YT={Player:function(el,cfg){"
    "window.failYouTube=()=>cfg.events.onError({data:150});this.destroy=()=>{};"
    "}};window.onYouTubeIframeAPIReady();"
)


def verify(browser, url, width):
    page = browser.new_page(
        viewport={"width": width, "height": 900},
        reduced_motion="reduce" if width < 400 else "no-preference",
    )
    page.set_default_timeout(12000)
    errors, requests = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("request", lambda request: requests.append((request.method, urlsplit(request.url).hostname or "")))
    page.route("https://www.youtube.com/iframe_api",
               lambda route: route.fulfill(content_type="application/javascript", body=MOCK_PLAYER))
    page.route(re.compile(r"https://(?:www\.youtube-nocookie\.com|open\.spotify\.com)/"),
               lambda route: route.fulfill(content_type="text/html", body="Mock provider"))
    cdp = page.context.new_cdp_session(page)
    cdp.send("Emulation.setCPUThrottlingRate", {"rate": 4})
    cdp.send("Network.enable")
    cdp.send("Network.emulateNetworkConditions",
             {"offline": False, "latency": 100, "downloadThroughput": 200000, "uploadThroughput": 90000})
    page.goto(url, wait_until="load")
    page.evaluate("localStorage.setItem('hs_main_mood_background_v1', 'tense')")
    page.reload(wait_until="load")
    assert page.evaluate("localStorage.getItem('hs_main_mood_background_v1')") is None
    assert page.locator('[data-hero-mood="neutral"]').get_attribute("aria-pressed") == "true"
    page.get_by_role("button", name="Bình yên", exact=True).click()
    page.wait_for_function("document.querySelector('#heroSceneName').textContent === 'Suối giữa rừng'")
    assert page.evaluate("localStorage.getItem('hs_main_mood_background_v1')") is None
    page.locator('[data-go="discover"]').click()
    make = page.locator("#makePlaylist")
    tracks = page.locator("#playlist article")
    favorites = page.locator("#playlist [data-hs-favorite]")
    assert page.locator("#view-discover").get_by_text("Thông tin sử dụng và quyền riêng tư").count() == 0
    assert page.get_by_text("Chọn tâm trạng và mục tiêu để tìm bài hát phù hợp.").count() == 0

    page.locator("#goal").select_option("release")
    page.locator("#genre").select_option("indie")
    make.click()
    expect(tracks.first).to_be_visible()
    assert page.locator("#playlist .track-info").first.evaluate(
        "(info) => Array.from(info.children, child => child.tagName)"
    ) == ["STRONG", "SMALL"]

    page.locator("#goal").select_option("calm")
    page.locator("#genre").select_option("country")
    make.click()
    expect(tracks).to_have_count(5)
    assert page.locator("#playlist .discovery-track-label, #playlist .track-details").count() == 0
    page.locator("#restrictDiscovery").click()
    expect(page.locator("#d-top5")).to_be_hidden()
    make.click()
    expect(tracks).to_have_count(5)

    page.locator("#genre").select_option("rap")
    make.click()
    assert tracks.count() == 5
    initial_ids = set(favorites.evaluate_all("(buttons) => buttons.map(button => button.dataset.hsFavorite)"))
    page.locator("#refreshPlaylist").click()
    assert tracks.count() == 2
    next_ids = set(favorites.evaluate_all("(buttons) => buttons.map(button => button.dataset.hsFavorite)"))
    assert not initial_ids.intersection(next_ids)
    for _ in range(2):
        tracks.first.get_by_role("button", name="Không hợp mục tiêu").click()
    expect(page.locator("#undoEmptyDiscovery")).to_be_visible()
    expect(page.locator("#replayEmptyDiscovery")).to_be_visible()
    page.locator("#undoEmptyDiscovery").click()
    assert tracks.count() == 1

    page.locator("#goal").select_option("energize")
    expect(make).to_have_text("Xem gợi ý")
    page.locator("#genre").select_option("ballad")
    make.click()
    expect(tracks).to_have_count(5)
    expect(page.locator("#discoveryError")).to_be_empty()
    assert page.get_by_role("button", name="Xem bài tham khảo ở thể loại khác").count() == 0
    assert page.locator("#playlist .discovery-track-label, #playlist .track-details").count() == 0

    for goal in ("uplift", "energize"):
        page.locator("#goal").select_option(goal)
        page.locator("#genre").select_option("any")
        expect(make).to_have_text("Xem gợi ý")
        make.click()
        expect(tracks.first).to_be_visible()

    page.locator("#goal").select_option("calm")
    page.locator("#genre").select_option("any")
    expect(make).to_have_text("Xem gợi ý")
    make.click()
    assert tracks.count() == 5
    assert page.locator("#playlist .discovery-track-label, #playlist .track-details").count() == 0
    expect(page.locator("#d-top5 .panel-heading")).to_have_text("Gợi ý âm nhạc cho bạn")
    assert page.get_by_text("Vì sao hệ thống chọn những bài này?").count() == 0
    expect(page.locator("#discoveryOptions")).to_be_hidden()
    actions = tracks.first.locator(".track-actions button")
    assert actions.count() == 5
    ys = actions.evaluate_all("(buttons)=>buttons.map(button=>button.getBoundingClientRect().top)")
    assert all(y1 < y2 for y1, y2 in zip(ys, ys[1:]))
    tracks.first.get_by_role("button", name="♡ Yêu thích").click()
    tracks.nth(1).get_by_role("button", name="Không hợp mục tiêu").click()
    page.locator("#undoDiscovery").click()
    assessment = page.locator("#finishExplore")
    assert abs(assessment.bounding_box()["x"] + assessment.bounding_box()["width"] / 2 - width / 2) < 2
    assessment.click()
    review = page.locator("#d-research")
    expect(review).to_be_visible()
    expect(review.get_by_role("heading", name="Đánh giá sau trải nghiệm")).to_be_focused()
    assert review.locator(".form-grid label").count() == 4
    assert review.locator("label input[type=text], .section-copy, #listeningReport").count() == 0
    review.locator("#postStress").fill("2")
    expect(review.locator("#postStressOut")).to_have_text("2/10")
    review.locator("#researchSatisfaction").select_option("4")
    expect(review.get_by_role("checkbox", name="Tôi đồng ý gửi hai điểm đánh giá")).to_be_visible()
    expect(review.get_by_role("button", name="Gửi dữ liệu", exact=True)).to_be_disabled()
    expect(review.locator("#productFeedbackStatus")).to_have_text("Tạm thời chưa nhận đánh giá trực tuyến.")
    assert not any(any(provider in host for provider in ("spotify", "youtube", "supabase")) for _, host in requests)

    page.get_by_role("button", name="Thư viện", exact=True).click()
    expect(page.get_by_role("heading", name="Bản nhạc yêu thích", exact=True)).to_be_visible()
    assert page.locator("#myLibrary article").count() == 1
    assert page.locator("#listeningCount").inner_text() == "1524 bài · Trang 1/64"
    page.locator("#listeningNext").click()
    assert page.locator("#listeningPrev").is_enabled()
    page.locator("#listeningSearch").fill("In the End")
    track = page.locator("#listeningTracks article").filter(has_text="Linkin Park").first
    track.get_by_role("button", name="Nghe nhạc").click()
    page.wait_for_function("typeof window.failYouTube === 'function'")
    page.evaluate("window.failYouTube()")
    frame = page.locator(".hs-playback iframe")
    assert frame.count() == 1
    assert frame.get_attribute("src") == "https://open.spotify.com/embed/track/60a0Rd6pjrkxjPbaKzXjfq"
    original_frame = frame.element_handle()
    page.locator("#listeningSearch").fill("In the End Linkin")
    assert track.is_visible()
    assert original_frame.evaluate("frame => frame.isConnected")
    assert frame.count() == 1
    page.locator("#listeningSearch").fill("Chopin")
    assert frame.count() == 0
    page.locator("#listeningSearch").fill("")
    assert page.locator("#listeningCount").inner_text() == "1524 bài · Trang 1/64"
    page.get_by_role("button", name="Cài đặt", exact=True).click()
    assert page.locator("#hsUsage").is_visible()
    assert "1040 bài hát" in page.locator("#libraryCount").inner_text()
    assert not errors, errors
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not any(method != "GET" for method, _ in requests)
    timing = page.evaluate("""() => ({
        contentful_paint_ms: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime || 0),
        dom_content_loaded_ms: Math.round(performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd)
    })""")
    page.close()
    return {"viewport": width, "status": "passed", **timing}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("url")
    parser.add_argument("--chromium")
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium)
        try:
            print(json.dumps([verify(browser, args.url, width) for width in (320, 390, 1440)], indent=2))
        finally:
            browser.close()
