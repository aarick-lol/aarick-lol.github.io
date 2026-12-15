"""Build aarick.lol from the main branches of both repositories and deploy it to Cloudflare Pages.

Both repositories run this script on every push to main. After each deploy it checks both main
branches again. If either moved during the run, it rebuilds from the newer commits, so the last
run to finish always leaves the newest homepage and index online.
"""
import os
import shutil
import subprocess
import sys
from pathlib import Path

REPOS = {"homepage": "aarick-lol/aarick-lol.github.io", "coding-plan-tracker": "aarick-lol/coding-plan-tracker"}
REQUIRED = ("CLOUDFLARE_API_TOKEN", "CLOUDFLARE_ACCOUNT_ID", "CF_PAGES_PROJECT", "WRANGLER")
ATTEMPTS = 3


def git(*args, cwd=None):
    return subprocess.run(["git", *args], cwd=cwd, check=True, capture_output=True, text=True).stdout.strip()


def latest(repo):
    try:
        out = git("ls-remote", f"https://github.com/{repo}.git", "refs/heads/main")
    except subprocess.CalledProcessError:
        return None
    return out.split()[0] if out else None


def build_and_deploy(heads):
    shutil.rmtree("site", ignore_errors=True)
    subprocess.run([sys.executable, "homepage/.github/assemble.py"], check=True)
    for script in sorted(Path("site").rglob("*.js")):
        subprocess.run(["node", "--check", str(script)], check=True)
    home, index = heads["homepage"], heads["coding-plan-tracker"]
    subprocess.run([os.environ["WRANGLER"], "pages", "deploy", "site",
                    "--project-name", os.environ["CF_PAGES_PROJECT"], "--branch", "main",
                    "--commit-hash", home, "--commit-message", f"homepage {home[:7]} + index {index[:7]}"],
                   check=True)


def main():
    missing = [name for name in REQUIRED if not os.environ.get(name)]
    if missing:
        print(f"::error::Missing {', '.join(missing)} in the production environment")
        return 1
    for _ in range(ATTEMPTS):
        heads = {path: git("rev-parse", "HEAD", cwd=path) for path in REPOS}
        build_and_deploy(heads)
        now = {path: latest(repo) for path, repo in REPOS.items()}
        if now == heads:
            print(f"Published homepage {heads['homepage']} and index {heads['coding-plan-tracker']}")
            return 0
        if None in now.values():
            print("::warning::Deployed, but could not confirm the latest commit of both repositories.")
            return 0
        print("A newer commit landed during this run. Rebuilding from the latest main of both repositories.")
        for path in REPOS:
            git("fetch", "--quiet", "--depth=1", "origin", "main", cwd=path)
            git("checkout", "--quiet", "--detach", "FETCH_HEAD", cwd=path)
    print("::error::The repositories kept changing during three deploys. Run this workflow again.")
    return 1


if __name__ == "__main__":
    sys.exit(main())
