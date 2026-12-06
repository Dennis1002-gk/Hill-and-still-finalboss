"""Run app integration checks against local HTTP with simulated provider responses."""
import os
import re
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import expect, sync_playwright


BASE = os.environ.get("HS_TEST_URL", "http://127.0.0.1:3000/")
YOUTUBE = "eVTXPUF4Oz4"
DUAL_SPOTIFY = "60a0Rd6pjrkxjPbaKzXjfq"
TOP_SPOTIFY = "37zuIvk4KBkAxxLJsxJaHq"
YOUTUBE_FIXTURE = """
  window.testPlayers = [];
  window.YT = { Player: class {
    constructor(frame, {events}) {
      this.events = events;
      this.frame = frame;
      window.testPlayers.push(this);
      setTimeout(() => events.onReady({target: this}), 0);
    }
    destroy() {
      this.destroyed = true;
      this.frame.remove();
    }
  } };
  window.onYouTubeIframeAPIReady();
"""


def begin(page, condition):
    page.locator('[data-tab="discover"]').click()
    page.locator("#researchCondition").select_option(condition)
    page.locator("#makePlaylist").click()


def listen(card):
    trigger = card.get_by_role("button", name="Nghe nhạc", exact=True)
    trigger.click()
    expect(trigger).to_have_attribute("aria-expanded", "true")
    return trigger


def check_no_overflow(page):
    assert page.evaluate("document.documentElement.scrollWidth === window.innerWidth")


def exercise_viewport(browser, width, height):
    page = browser.new_page(viewport={"width": width, "height": height}, reduced_motion="reduce")
    page.clock.install()
    errors, external = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    api_failures_remaining = 1

    def fixture(route):
        nonlocal api_failures_remaining
        request = route.request
        url = urlsplit(request.url)
        if url.netloc == urlsplit(BASE).netloc:
            route.continue_()
            return
        external.append((request.method, url, request.post_data))
        if url.netloc == "www.youtube.com" and url.path == "/iframe_api":
            if api_failures_remaining:
                api_failures_remaining -= 1
                route.abort()
            else:
                route.fulfill(content_type="application/javascript", body=YOUTUBE_FIXTURE)
        elif url.netloc in {"www.youtube-nocookie.com", "open.spotify.com"}:
            route.fulfill(content_type="text/html", body="<title>Provider fixture</title>")
        else:
            route.fulfill(status=204)

    page.route("**/*", fixture)
    # Seed one existing favorite to exercise an actual dual-provider catalog mapping.
    favorite = {"id": "S445", "title": "In the End", "artist": "Linkin Park", "genre": "rock"}
    page.goto(BASE, wait_until="domcontentloaded")
    page.evaluate("(track) => localStorage.setItem('hs_v2_personal_collection', JSON.stringify([track]))", favorite)

    begin(page, "A")
    top = page.locator("#playlist article")
    expect(top).to_have_count(5)
    player = page.get_by_role("region", name="Trình phát nhạc")
    frame = player.locator("iframe")
    close = player.get_by_role("button", name="Đóng trình phát")
    status = player.get_by_role("status")
    my_music = page.locator('[data-tab="mymusic"]')
    listen(top.filter(has_text="Ước Gì"))
    expect(player.get_by_role("heading")).to_have_text("Ước Gì — Mỹ Tâm")
    expect(frame).to_have_count(0)
    assert "Ước Gì Mỹ Tâm official" == parse_qs(urlsplit(
        player.get_by_role("link", name="Tìm trên YouTube").get_attribute("href")
    ).query)["search_query"][0]
    expect(player.get_by_role("link", name="Tìm trên Spotify")).to_be_visible()
    check_no_overflow(page)
    assert not any("youtube" in url.netloc or "spotify" in url.netloc for _, url, _ in external)

    track = top.filter(has_text="Would That I")
    trigger = listen(track)
    expect(player.get_by_role("heading")).to_have_text("Would That I — Hozier")
    expect(frame).to_have_attribute("src", f"https://open.spotify.com/embed/track/{TOP_SPOTIFY}")
    track.get_by_role("button", name=re.compile("Yêu thích")).click()
    expect(frame).to_have_count(1)
    close.click()
    expect(player).to_have_count(0)
    expect(trigger).to_be_focused()
    expect(trigger).to_have_attribute("aria-expanded", "false")
    listen(track)
    page.locator("#finishExplore").click()
    expect(player).to_have_count(0)
    expect(page.locator("#listeningReport")).to_be_visible()
    expect(page.locator("#listeningReport")).to_have_value("")
    expect(page.locator("#researchConsent")).not_to_be_checked()
    expect(page.locator("#submitResearch")).to_be_disabled()

    my_music.click()
    library = page.locator("#myLibrary article")
    expect(library.filter(has_text="Would That I")).to_be_visible()
    linkin_park = library.filter(has_text="In the End")
    listen(linkin_park)
    expect(player.get_by_role("heading")).to_have_text("In the End — Linkin Park")
    expect(frame).to_have_count(1)
    src = urlsplit(frame.get_attribute("src"))
    assert src.netloc == "www.youtube-nocookie.com" and src.path == f"/embed/{YOUTUBE}"
    assert parse_qs(src.query) == {
        "enablejsapi": ["1"], "origin": [BASE.rstrip("/")], "playsinline": ["1"]
    }
    dimensions = frame.bounding_box()
    assert dimensions["width"] >= 200 and dimensions["height"] >= 200
    check_no_overflow(page)

    expect(status).to_contain_text("Chưa xác nhận được")
    expect(player.get_by_role("link", name="Mở video YouTube")).to_be_visible()
    spotify = player.get_by_role("button", name="Mở trình phát Spotify")
    youtube = player.get_by_role("button", name="Mở trình phát YouTube")
    spotify.click()
    youtube.click()
    expect(status).to_contain_text("Nhấn nút phát")
    page.evaluate("testPlayers[0].events.onAutoplayBlocked({target: testPlayers[0]})")
    expect(status).to_contain_text("chặn phát tự động")
    spotify.click()
    expect(frame).to_have_count(1)
    expect(frame).to_have_attribute("src", f"https://open.spotify.com/embed/track/{DUAL_SPOTIFY}")
    expect(spotify).to_have_attribute("aria-pressed", "true")
    assert page.evaluate("testPlayers[0].destroyed")
    page.evaluate("testPlayers[0].events.onError({data: 150})")
    expect(frame).to_have_count(1)
    youtube.click()
    expect(status).to_contain_text("Nhấn nút phát")
    page.evaluate("testPlayers[1].events.onError({data: 150})")
    expect(frame).to_have_count(0)
    expect(status).to_contain_text("mã 150")
    expect(player.get_by_role("link", name="Mở video YouTube")).to_have_attribute(
        "href", f"https://www.youtube.com/watch?v={YOUTUBE}"
    )
    spotify.click()
    expect(frame).to_have_count(1)
    page.locator("#myLibrarySearch").fill("Hozier")
    expect(player).to_have_count(0)
    listen(library.filter(has_text="Would That I"))
    library.filter(has_text="Would That I").get_by_role("button", name="Bỏ yêu thích").click()
    expect(player).to_have_count(0)
    page.locator("#myLibrarySearch").clear()

    begin(page, "B")
    listen(page.locator("#playlist article").first)
    page.locator("#refreshPlaylist").click()
    expect(player).to_have_count(0)
    begin(page, "A")
    listen(page.locator("#playlist article").filter(has_text="Would That I"))
    page.locator("#researchCondition").select_option("D")
    page.locator("#makePlaylist").click()
    expect(player).to_have_count(0)
    expect(page.locator("#d-top5")).to_be_hidden()
    expect(page.locator("#d-research")).to_be_hidden()

    request_count = len(external)
    page.locator("#startRest").click()
    page.clock.run_for(1000)
    expect(page.locator("#restTimer")).to_have_text("01:59")
    my_music.click()
    linkin_park.get_by_role("button", name="Nghe nhạc", exact=True).click()
    expect(page.locator("#toast")).to_contain_text("nghỉ yên tĩnh")
    expect(player).to_have_count(0)
    page.locator('[data-tab="discover"]').click()
    expect(page.locator("#restTimer")).to_have_text("02:00")
    page.locator("#startRest").click()
    page.clock.run_for(120_000)
    expect(page.locator("#restTimer")).to_have_text("00:00")
    expect(page.locator("#d-research")).to_be_visible()
    expect(page.locator("#listeningReportField")).to_be_hidden()
    my_music.click()
    linkin_park.get_by_role("button", name="Nghe nhạc", exact=True).click()
    expect(player).to_have_count(0)
    assert len(external) == request_count, "D must not contact either provider"

    begin(page, "A")
    listen(page.locator("#playlist article").filter(has_text="Would That I"))
    page.reload(wait_until="domcontentloaded")
    expect(player).to_have_count(0)
    my_music.click()
    expect(linkin_park).to_be_visible()
    expect(library.filter(has_text="Would That I")).to_have_count(0)
    assert not errors, errors
    allowed_hosts = {"fonts.googleapis.com", "fonts.gstatic.com", "www.youtube.com",
                     "www.youtube-nocookie.com", "open.spotify.com"}
    assert all(url.netloc in allowed_hosts and method == "GET" and body is None
               for method, url, body in external), external
    assert not page.evaluate("performance.getEntriesByType('resource').some(entry => entry.name.includes('supabase'))")
    page.close()
    print(f"PASS {width}x{height}: playback UI, mocked provider events, favorites, refresh and silent D")


if __name__ == "__main__":
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.environ.get("HS_CHROMIUM"))
        for viewport in ((1440, 900), (390, 844), (320, 740)):
            exercise_viewport(browser, *viewport)
        browser.close()
