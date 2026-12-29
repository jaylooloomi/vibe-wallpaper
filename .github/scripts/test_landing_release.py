import runpy
import unittest
from pathlib import Path

render = runpy.run_path(str(Path(__file__).with_name("landing-release.py")))["render"]
page = Path("apps/landing/index.html").read_text(encoding="utf-8")
repo = "jaylooloomi/vibe-wallpaper"
base = f"https://github.com/{repo}/releases"
name = "Vibe-Wallpaper_1.2.3_x64-setup.exe"
url = f"{base}/download/v1.2.3/{name}"
asset = dict(name=name, browser_download_url=url, size=600 * 1048576 + 524288, state="uploaded")
release = dict(tag_name="v1.2.3", html_url=f"{base}/tag/v1.2.3", assets=[asset],
               draft=False, prerelease=False)


class LandingTest(unittest.TestCase):
    def test_next_release_and_repeat(self):
        result = render(page, release, repo)
        self.assertIn('href="' + url + '"', result)
        self.assertIn("v1.2.3　·　Windows x64　·　601 MiB", result)
        self.assertIn('href="' + release["html_url"] + '"', result)
        self.assertEqual(render(result, release, repo), result)

    def test_reject_incomplete_or_unrelated_downloads(self):
        for changes in [dict(draft=True), dict(prerelease=True), dict(tag_name="gpu-bench-v1.0.0"),
                        dict(assets=[]), dict(assets=[asset, asset]), dict(assets=[dict(asset, size=0)]),
                        dict(assets=[dict(asset, state="starter")]),
                        dict(assets=[dict(asset, browser_download_url="https://example.org/setup.exe")])]:
            with self.subTest(changes=changes), self.assertRaises(ValueError):
                render(page, dict(release, **changes), repo)

    def test_missing_field(self):
        with self.assertRaises(ValueError):
            render(page.replace("data-release-page", "missing"), release, repo)


if __name__ == "__main__":
    unittest.main()
