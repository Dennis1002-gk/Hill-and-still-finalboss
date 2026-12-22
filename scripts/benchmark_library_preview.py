"""Compare synchronous app startup and library actions in two app.js revisions."""
import argparse
import json
import statistics
import subprocess
from pathlib import Path

from playwright.sync_api import sync_playwright

INSTRUMENT = """
window.normalizeCalls = 0;
const original = String.prototype.normalize;
String.prototype.normalize = function(...args) {
  window.normalizeCalls++;
  return original.apply(this, args);
};
"""

ACTIONS = """() => {
 const measure = action => {
   const calls = window.normalizeCalls, start = performance.now();
   action();
   return {ms: performance.now()-start, calls: window.normalizeCalls-calls};
 };
 const snapshot = () => [
   document.querySelector('#listeningCount').textContent,
   [...document.querySelectorAll('#listeningTracks strong')].map(x => x.textContent)
 ];
 const output = {startup: window.measuredStartup};
 const field = document.querySelector('#listeningSearch');
 const search = text => {
   field.value = text;
   field.dispatchEvent(new Event('input', {bubbles:true}));
 };
 const actions = {
   library: () => document.querySelector('[data-tab="mymusic"]').click(),
   first_search: () => search('Linkin Park'),
   equivalent_search: () => search('LINKIN PARK!!'),
   clear: () => search(''),
   next_page: () => document.querySelector('#listeningNext').click()
 };
 for (const [name, action] of Object.entries(actions)) {
   output[name] = measure(action);
   output[name].data = snapshot();
 }
 output.settings = measure(() => document.querySelector('[data-tab="settings"]').click());
 output.settings.data = document.querySelector('#libraryCount').textContent;
 return output;
}"""


def run(url, baseline, chromium):
    versions = {
        "before": subprocess.check_output(["git", "show", f"{baseline}:app.js"], text=True),
        "after": Path("app.js").read_text(),
    }
    samples = {label: [] for label in versions}
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=chromium)
        for index in range(7):
            order = list(versions) if index % 2 == 0 else list(reversed(versions))
            for label in order:
                page = browser.new_page(viewport={"width": 390, "height": 900}, reduced_motion="reduce")
                page.add_init_script(INSTRUMENT)
                cdp = page.context.new_cdp_session(page)
                cdp.send("Emulation.setCPUThrottlingRate", {"rate": 4})
                prefix = "window.begin = [performance.now(), window.normalizeCalls];\n"
                suffix = "\nwindow.measuredStartup = {ms:performance.now()-window.begin[0],calls:window.normalizeCalls-window.begin[1]};"
                page.route("**/app.js", lambda route: route.fulfill(
                    content_type="application/javascript", body=prefix + versions[label] + suffix))
                page.route("https://fonts.googleapis.com/**", lambda route: route.fulfill(content_type="text/css", body=""))
                page.goto(url, wait_until="load")
                samples[label].append(page.evaluate(ACTIONS))
                page.close()
        browser.close()
    for before, after in zip(samples["before"], samples["after"]):
        assert all(before[key].get("data") == after[key].get("data") for key in before)
    return {
        "baseline": baseline, "runs_per_revision": 7, "cpu_slowdown": 4, "viewport": 390,
        "startup_scope": "synchronous app.js execution only with Google Fonts mocked",
        "displayed_results_equal": True,
        **{
            label: {key: {"median_ms": round(statistics.median(run[key]["ms"] for run in sample), 2),
                          "normalization_calls": sorted({run[key]["calls"] for run in sample})}
                    for key in sample[0]}
            for label, sample in samples.items()
        },
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("url")
    parser.add_argument("--baseline", default="77e3cdb")
    parser.add_argument("--chromium", default="/usr/bin/chromium")
    args = parser.parse_args()
    print(json.dumps(run(args.url, args.baseline, args.chromium), indent=2))
