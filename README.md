# Parallel Nations

Which economies look alike when you leave GDP out? Select Poland in 2024 with five clusters, then remove GDP. Compare the nearest match before and after. Play the timeline to explore other years.

## Open locally

Double-click index.html. All visualizations work offline. The bundled results reflect a single download. Only the hosted site will refresh automatically.

## Publish with GitHub Pages

1. Create an empty public repository named parallel-nations on GitHub. Leave README, license and gitignore unchecked.
2. In Terminal, from the extracted project directory, run the following commands. Replace the account name if needed.

```bash
git init -b main
git add .
git status
git commit -m "Build historical atlas and automate World Bank updates"
git remote add origin https://github.com/monikamarr/parallel-nations.git
git push -u origin main
```

3. Under Settings → Pages → Build and deployment, set Source to GitHub Actions.
4. Under Actions → Refresh and publish Parallel Nations, click Run workflow on main. If the initial push ran before Pages was enabled, this step retries publication. Open the deploy job's URL after it succeeds.
5. The workflow also runs on pushes to main and is scheduled for the first of each month at 10:17 UTC. Scheduled runs can be delayed. In public repositories GitHub can disable schedules after 60 days without repository activity. Check Actions periodically and re-enable the workflow if needed.

The build downloads fresh data and publishes only validated web assets. It does not commit changes to the repository. A failed download, model build or validation prevents deployment. Check the Actions logs and retry after resolving the issue.

## Rebuild on a Mac with Python 3.12

```bash
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python build.py --refresh
python verify.py
python export.py
```

Omit --refresh to use bundled snapshots. The export writes a self-contained HTML file one directory above the project.

## How it works

For each year since 2000, exclude aggregates and economies missing any indicator. Require at least 150 complete economies. Each year's sample stays fixed when indicators change. Coverage varies across years and missing data can bias comparisons. Data checks and observation years are displayed separately.

Log-transform GDP per person and infant mortality, then standardize indicators within each year. Fit K-means for all 16 combinations of three to five features and three to seven clusters. Inspect silhouette scores for separation. Compare nearest neighbors in standardized feature space. Group colors are aligned by membership overlap to reduce arbitrary label changes. Groups are descriptive and do not rank countries. PCA and UMAP are refitted separately, so movement on those plots can reflect changes in projection as well as underlying data.

## Credits
Data adapted from World Bank World Development Indicators, annual observations from 2000 onward. Source series and indicator metadata are linked in the app. Licensed under https://creativecommons.org/licenses/by/4.0/ . No endorsement implied.

- [Individuals using the Internet (% of population)](https://data.worldbank.org/indicator/IT.NET.USER.ZS)

- [GDP per capita, PPP (constant 2021 international $)](https://data.worldbank.org/indicator/NY.GDP.PCAP.PP.KD)

- [Unemployment, total (% of total labor force) (modeled ILO estimate)](https://data.worldbank.org/indicator/SL.UEM.TOTL.ZS)

- [Mortality rate, infant (per 1,000 live births)](https://data.worldbank.org/indicator/SP.DYN.IMRT.IN)

- [Life expectancy at birth, total (years)](https://data.worldbank.org/indicator/SP.DYN.LE00.IN)

Country metadata from https://api.worldbank.org/v2/country . Map adapted from Natural Earth, 1:110m admin 0 countries, public domain, https://www.naturalearthdata.com/ . Vendored D3 v7 from https://d3js.org/ under D3-LICENSE.txt.
