"""Render release metadata into the Pages staging copy only."""
import json
import re
import sys
from pathlib import Path


def render(html, release, repo):
    tag = release["tag_name"]
    if release["draft"] or release["prerelease"] or not re.fullmatch(r"v[0-9]+\.[0-9]+\.[0-9]+", tag):
        raise ValueError("Expected a stable Vibe Wallpaper release")
    base = f"https://github.com/{repo}/releases"
    name = f"Vibe-Wallpaper_{tag[1:]}_x64-setup.exe"
    assets = [a for a in release["assets"] if a["name"] == name]
    if len(assets) != 1:
        raise ValueError(f"Expected one {name}, leaving Pages unchanged")
    asset = assets[0]
    url = asset["browser_download_url"]
    size = asset["size"]
    if (asset["state"] != "uploaded" or type(size) is not int or size <= 0
            or url != f"{base}/download/{tag}/{name}"
            or release["html_url"] != f"{base}/tag/{tag}"):
        raise ValueError("Invalid installer metadata, leaving Pages unchanged")

    mib = (size + 524288) // 1048576
    for pattern, value in [
        (r'(<a class="download" href=")[^"]+', url),
        (r'(<small data-release>)[^<]+', f"{tag}　·　Windows x64　·　{mib} MiB"),
        (r'(<a data-release-page href=")[^"]+', release["html_url"]),
    ]:
        html, count = re.subn(pattern, lambda m: m[1] + value, html)
        if count != 1:
            raise ValueError(f"Expected exactly one landing field for {pattern}")
    return html


if __name__ == "__main__":
    page = Path("apps/landing/index.html")
    release = json.load(sys.stdin)
    output = render(page.read_text(encoding="utf-8"), release, sys.argv[1])
    page.write_text(output, encoding="utf-8")
    print("Windows x64", release["tag_name"])
