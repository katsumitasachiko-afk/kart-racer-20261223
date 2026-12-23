#!/usr/bin/env python3
"""Render the four deterministic BATIK TERRACE GP judging scenes."""

from __future__ import annotations

import os
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from functools import partial

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]
GAME_ROOT = ROOT / "game"
SHOT_ROOT = ROOT / "screenshots"
VIEWPORT = {"width": 1280, "height": 480}
SCENES = (
    ("cover", "01-cover.jpg"),
    ("grid", "02-grid.jpg"),
    ("items", "03-items.jpg"),
    ("finish", "04-finish.jpg"),
)


class QuietHandler(SimpleHTTPRequestHandler):
    """Serve static game files without request chatter in the capture log."""

    def log_message(self, format: str, *args: object) -> None:
        return


def start_server() -> ThreadingHTTPServer:
    handler = partial(QuietHandler, directory=str(GAME_ROOT))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server


def capture_scene(browser, base_url: str, scene: str, filename: str) -> Path:
    page = browser.new_page(viewport=VIEWPORT, device_scale_factor=1)
    errors: list[str] = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(f"{base_url}/?scene={scene}&seed=62026", wait_until="load")
    page.wait_for_function("window.__kartReady === true", timeout=15000)
    page.wait_for_timeout(120)
    destination = SHOT_ROOT / filename
    page.screenshot(
        path=str(destination),
        type="jpeg",
        quality=82,
        full_page=False,
        animations="disabled",
    )
    dimensions = page.locator("canvas").evaluate(
        "canvas => ({width: canvas.width, height: canvas.height})"
    )
    page.close()
    if dimensions != VIEWPORT:
        raise RuntimeError(f"{scene} canvas dimensions are {dimensions}, expected {VIEWPORT}")
    if errors:
        raise RuntimeError(f"{scene} raised a browser error: {errors[0]}")
    size = destination.stat().st_size
    if size >= 262144:
        raise RuntimeError(f"{filename} is {size} bytes; screenshot cap is 262144 bytes")
    print(f"{filename}: {dimensions['width']}x{dimensions['height']}, {size} bytes")
    return destination


def main() -> None:
    if not GAME_ROOT.is_dir():
        raise SystemExit(f"Game folder does not exist: {GAME_ROOT}")
    SHOT_ROOT.mkdir(parents=True, exist_ok=True)
    server = start_server()
    base_url = f"http://127.0.0.1:{server.server_port}"
    try:
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(headless=True)
            try:
                for scene, filename in SCENES:
                    capture_scene(browser, base_url, scene, filename)
            finally:
                browser.close()
    finally:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        raise SystemExit(f"Screenshot capture failed: {error}") from error
