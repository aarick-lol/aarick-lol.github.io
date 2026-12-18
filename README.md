# Aarick

Think. Craft. Ship.

My personal homepage, available in English, German and Chinese, live at https://aarick.lol/. The language defaults to English. A light and a dark theme share their palette with the coding plan tracker: the page follows the system setting until you pick one with the toggle in the header, and the choice carries over to the tracker. Open `index.html` in a browser or serve the root as a static site. All artwork is local and the page needs no build step.

The featured project is my [Coding Plan Value Comparison](https://github.com/aarick-lol/coding-plan-tracker), live at https://aarick.lol/coding-plan-tracker/. Place that repository in a sibling folder named `coding-plan-tracker` for direct offline navigation. When hosting both sites, serve the tracker at `/coding-plan-tracker/` on the same origin.

## Publishing

A push to `main` here or in coding-plan-tracker runs the same [publish workflow](.github/workflows/publish.yml). It checks out the `main` branch of both repositories. [assemble.py](.github/assemble.py) copies only the listed site files and rejects possible private data or an offline data bundle that does not match its JSON. [publish.py](.github/publish.py) checks the scripts and deploys both sites to Cloudflare Pages as one release. Afterwards it checks both repositories again and rebuilds if either changed during the run.
