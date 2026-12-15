"""Windows desktop executable launcher for Project XENON (100% Offline Intel OpenVINO)."""

import threading
import time
import urllib.request
import webbrowser

import uvicorn

from app.main import app


def _open_browser_when_ready(url: str) -> None:
    for _ in range(40):
        try:
            with urllib.request.urlopen(f"{url}/health", timeout=1) as resp:
                if resp.status == 200:
                    webbrowser.open(url)
                    return
        except Exception:
            time.sleep(0.35)


def main() -> None:
    url = "http://127.0.0.1:8000"
    print("=" * 60)
    print("  Project XENON — Namma Bengaluru 3D (Intel Game for Good 2026)")
    print("  100% Offline AI via Intel OpenVINO (device='CPU')")
    print(f"  Launching local server at {url} ...")
    print("=" * 60)
    threading.Thread(target=_open_browser_when_ready, args=(url,), daemon=True).start()
    uvicorn.run(app, host="127.0.0.1", port=8000, log_level="info")


if __name__ == "__main__":
    main()
