"""Combine two clean checkouts. Never run build scripts from the index repository."""
import json
from pathlib import Path
import re
import subprocess

FILES = {
    "homepage": ("index.html", "home.js", "style.css", "workstation.svg", "aarick.svg", "favicon.svg"),
    "coding-plan-tracker": ("index.html", "app.js", "optimizer.js", "optimizer-view.js", "styles.css", "favicon.svg",
                            "i18n/en.js", "i18n/de.js", "i18n/zh.js", "i18n/runtime.js",
                            "data/latest.js", "data/latest.json", "data/history.json"),
}

SENSITIVE = re.compile(
    r"/Users/|/home/|[\w.+-]+@[\w.-]+\.[a-z]{2,}|(?:github_pat_|gh[pours]_|sk-|Bearer )[\w-]{10,}"
    r"|-----BEGIN [\w ]*PRIVATE KEY|\b(?:accountId|sessionId|emailAddress|api_key|access_token|refresh_token|authToken)\b",
    re.I,
)


def assemble(root):
    files = {}
    for repo, names in FILES.items():
        prefix = "" if repo == "homepage" else repo + "/"
        for name in names:
            data = subprocess.check_output(["git", "-C", root / repo, "show", f"HEAD:{name}"])
            path = root / repo / name
            if path.is_symlink() or data != path.read_bytes():
                raise RuntimeError(f"Uncommitted changes or link at {repo}/{name}")
            text = data.decode("utf-8")
            if SENSITIVE.search(text):
                raise ValueError(f"Review possible sensitive data in {repo}/{name}")
            files[prefix + name] = data
    data = "coding-plan-tracker/data/"
    bundle = files[data + "latest.js"].decode().splitlines()
    if len(bundle) != 3 or not bundle[0].startswith("//"):
        raise ValueError("Unexpected offline data bundle")
    for pos, key, filename in [(1, "DATA", "latest.json"), (2, "HISTORY", "history.json")]:
        value = json.loads(files[data + filename])
        prefix = f"window.__CODING_PLAN_{key}__ = "
        line = bundle[pos]
        if not line.startswith(prefix) or not line.endswith(";") or json.loads(line[len(prefix):-1]) != value:
            raise ValueError(f"Offline mirror does not match {filename}")
    latest = json.loads(files[data + "latest.json"])
    if not latest["plans"] or not all(p["metrics"]["observed"][key] > 0
                                     for p in latest["plans"] for key in ("weeklyApiUsd", "full5hApiUsd")):
        raise ValueError("Missing or invalid quota estimates")
    for name in ["index.html", "home.js"]:
        files[name] = files[name].replace(b"../coding-plan-tracker/", b"./coding-plan-tracker/")
    return files


if __name__ == "__main__":
    files = assemble(Path.cwd())
    site = Path("site")
    site.mkdir(exist_ok=False)
    for name, data in files.items():
        target = site / name
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
    print(f"Prepared {len(files)} static assets")
