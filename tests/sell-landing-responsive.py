"""Read-only browser regressions: python3 tests/sell-landing-responsive.py."""
import unittest

from playwright.sync_api import sync_playwright


class SellLandingResponsiveTest(unittest.TestCase):
    def test_mobile_hero_and_page_fit_without_clipping(self):
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(headless=True)
            try:
                for path in ("/sell", "/offers"):
                    for width in (360, 390):
                        with self.subTest(path=path, width=width):
                            page = browser.new_page(viewport={"width": width, "height": 844})
                            page.goto("http://localhost:8080" + path, wait_until="domcontentloaded")
                            page.get_by_role("heading", level=1).wait_for(state="visible")
                            page.evaluate("document.fonts.ready")
                            dimensions = page.evaluate("""() => ({
                                pageWidth: document.documentElement.scrollWidth,
                                viewportWidth: window.innerWidth,
                                copy: [...document.querySelectorAll('main h1, main section > p')].map(e => ({
                                    width: e.clientWidth, contentWidth: e.scrollWidth,
                                    textRects: (() => {
                                        const range = document.createRange();
                                        range.selectNodeContents(e);
                                        return [...range.getClientRects()].map(r => ({left: r.left, right: r.right}));
                                    })()
                                }))
                            })""")
                            self.assertLessEqual(dimensions["pageWidth"], width)
                            self.assertEqual(dimensions["viewportWidth"], width)
                            self.assertEqual(len(dimensions["copy"]), 4)
                            for copy in dimensions["copy"]:
                                self.assertLessEqual(copy["contentWidth"], copy["width"])
                                for rect in copy["textRects"]:
                                    self.assertGreaterEqual(rect["left"], 0)
                                    self.assertLessEqual(rect["right"], width)
                            page.close()
            finally:
                browser.close()


if __name__ == "__main__":
    unittest.main()