# Parallel Nations

### Beyond GDP — Exploring global similarities through unsupervised machine learning

[Live Demo](https://monikamarr.github.io/parallel-nations/) · [Portfolio](https://monikamarr.github.io/)

Parallel Nations is an interactive machine learning application that explores how countries compare across economic, health and social indicators.

The project investigates a central question:

**How much does economic wealth influence which countries we consider similar?**

Using historical World Bank data, the application groups economies into clusters, identifies their closest statistical neighbors and allows users to explore how these relationships change when GDP or other indicators are removed.

## Key Features

- **Interactive World Map** — Explore countries grouped by socioeconomic similarities using K-means clustering.
- **Beyond GDP** — Remove GDP from the model and observe changes in cluster membership and nearest neighbors.
- **Historical Timeline** — Explore how country relationships evolve over time, starting in 2000.
- **3D Visualizations** — Explore multidimensional relationships through interactive PCA and UMAP projections.
- **Country Profiles** — Compare individual indicators between a selected country and its closest statistical match.
- **Income Peers** — Discover countries with similar GDP per capita but significantly different life expectancy.
- **Blind Comparison** — Compare anonymous country profiles before revealing their identities and economic indicators.
- **Adjustable Clustering** — Experiment with different combinations of indicators and cluster counts.

## Example Finding

Using 2024 data, Poland's closest statistical neighbor changes depending on whether GDP is included in the analysis.

| Indicator | Poland | Croatia | China |
|---|---:|---:|---:|
| GDP per capita (PPP) | $45,153 | $42,829 | $23,841 |
| Life expectancy | 78.4 | 78.9 | 78.0 |
| Infant mortality | 3.6 | 4.1 | 4.1 |
| Internet usage | 88.6% | 83.6% | 92.0% |
| Unemployment | 2.8% | 5.0% | 4.6% |

| Model configuration | Poland's closest match |
|---|---|
| Including GDP | Croatia |
| Excluding GDP | China |

Croatia is substantially closer to Poland in economic output per person. However, when GDP is excluded, China becomes more similar across the remaining standardized indicators.

Under the five-cluster configuration, 7 of 162 economies also change cluster membership when GDP is removed.

These results illustrate how feature selection influences the relationships identified by unsupervised learning algorithms.

## Technology Stack

| Category | Technologies |
|---|---|
| Programming | Python, JavaScript |
| Data Processing | NumPy, SciPy |
| Machine Learning | Scikit-learn |
| Clustering | K-means |
| Dimensionality Reduction | PCA, UMAP |
| Data Visualization | D3.js, SVG |
| Frontend | HTML, CSS, JavaScript |
| Data Source | World Bank API |
| Automation | GitHub Actions |
| Deployment | GitHub Pages |

## Dataset

The application uses publicly available data from the World Bank's World Development Indicators database.

The current dataset covers 25 years of observations from 2000 through 2024, with 162 economies meeting the data completeness requirements in 2024.

### Selected Indicators

| Indicator | Description |
|---|---|
| GDP per capita | Economic output per person, adjusted for purchasing power |
| Life expectancy | Average expected lifespan at birth |
| Infant mortality | Deaths before age one per 1,000 live births |
| Internet usage | Percentage of the population using the internet |
| Unemployment | Percentage of the labor force unemployed |

Each observation year must contain at least 150 economies with complete data across all five indicators.

The application automatically incorporates newer years once they meet the required coverage threshold.

## Machine Learning Methodology

### 1. Data Preprocessing

The data pipeline retrieves historical observations from the World Bank API and prepares them for analysis.

Preprocessing includes:

- Joining datasets by economy code and observation year
- Removing regional and economic aggregates
- Filtering incomplete observations
- Applying logarithmic transformations to GDP per capita and infant mortality
- Standardizing numerical features using `StandardScaler`

Standardization prevents indicators with larger numerical scales from disproportionately influencing distance calculations.

The same set of economies is retained within each year across all feature combinations, allowing consistent comparisons when indicators are removed.

### 2. K-Means Clustering

K-means clustering identifies groups of economies with similar socioeconomic characteristics.

The application supports:

- 3 to 7 clusters
- 16 unique feature combinations
- A minimum of three selected indicators
- 30 initializations per model
- A fixed random seed for reproducibility

Models are fitted independently for each observation year and feature configuration.

The current dataset produces **2,000 clustering configurations**.

| Parameter | Value |
|---|---:|
| Observation years | 25 |
| Feature combinations | 16 |
| Cluster configurations | 5 |
| Total clustering results | 2,000 |

### 3. Nearest Neighbor Identification

The application calculates Euclidean distances between economies using their standardized feature vectors.

The closest neighbor is the economy with the smallest distance from the selected country across the active indicators.

This calculation is independent of cluster membership and allows users to explore individual similarities alongside broader socioeconomic patterns.

### 4. Cluster Alignment

K-means assigns arbitrary numerical labels to clusters, which can make comparisons between independently fitted models misleading.

To address this, the application uses maximum-overlap label matching through SciPy's `linear_sum_assignment` algorithm.

Cluster labels are aligned across:

- Consecutive observation years
- Different feature combinations
- Models including and excluding GDP

This reduces apparent changes caused solely by cluster label reassignment and makes comparisons more interpretable.

### 5. Dimensionality Reduction

Two dimensionality reduction techniques provide alternative perspectives on the dataset.

**Principal Component Analysis (PCA)**

Projects standardized features into three dimensions while preserving as much variance as possible through linear combinations of the original features.

**Uniform Manifold Approximation and Projection (UMAP)**

Creates a nonlinear three-dimensional representation that emphasizes local neighborhood relationships.

Both projections support interactive rotation and exploration.

Clustering and nearest neighbor calculations remain in the original standardized feature space to avoid distortions introduced by dimensionality reduction.

## Model Evaluation

Clustering quality is evaluated using the silhouette score, which measures the relationship between within-cluster cohesion and separation from neighboring clusters.

Scores range from -1 to 1, with higher values indicating better-defined clusters.

### 2024 Model Comparison

Results using all five indicators:

| Number of clusters | Silhouette score |
|---:|---:|
| 3 | 0.387 |
| 4 | 0.408 |
| 5 | 0.383 |
| 6 | 0.353 |
| 7 | 0.324 |

The four-cluster configuration achieves the highest silhouette score among the evaluated configurations for 2024.

The application defaults to five clusters to provide a more granular starting point for exploration while allowing users to compare alternative configurations.

## System Architecture

```mermaid
flowchart TD
    A[World Bank API] --> B[Data Extraction]
    B --> C[Cleaning and Validation]
    C --> D[Feature Engineering]
    D --> E[Standardization]

    E --> F[K-Means Clustering]
    E --> G[PCA]
    E --> H[UMAP]

    F --> I[Cluster Alignment]
    I --> J[Model Evaluation]

    J --> K[Precomputed Analysis]
    G --> K
    H --> K

    K --> L[Data Validation]
    L --> M[GitHub Pages Deployment]
    M --> N[Interactive D3.js Dashboard]
```

The application separates computationally intensive machine learning tasks from frontend interactions.

Python handles data processing, model fitting and dimensionality reduction during the build process. The resulting model outputs are exported as static assets and consumed by the JavaScript frontend.

This architecture enables interactive exploration without requiring a continuously running backend or dedicated inference server.

## Automated Data Pipeline

A GitHub Actions workflow automates data ingestion, model fitting, validation and deployment.

The pipeline is configured to run:

- Monthly
- On pushes to the main branch
- Through manual workflow execution

Each execution:

1. Retrieves the latest available World Bank data.
2. Validates historical coverage and data completeness.
3. Rebuilds clustering models and dimensionality reduction projections.
4. Calculates evaluation metrics.
5. Validates generated model outputs.
6. Deploys the updated dashboard to GitHub Pages.

Deployment depends on successful completion of the build and validation stages. Failed builds leave the previous successful deployment available.

## Project Structure

```text
parallel-nations/
├── .github/
│   └── workflows/
│       └── refresh.yml
├── snapshots/
├── index.html
├── styles.css
├── app.js
├── analysis.js
├── map.js
├── d3.min.js
├── build.py
├── verify.py
├── export.py
├── requirements.txt
└── README.md
```

| File | Purpose |
|---|---|
| `build.py` | Data ingestion, preprocessing and model training |
| `verify.py` | Data integrity and model output validation |
| `export.py` | Standalone HTML generation |
| `analysis.js` | Precomputed model results and historical data |
| `app.js` | Dashboard logic and interactive visualizations |
| `map.js` | Geographic boundary data |
| `style.css` | Application styling and responsive layout |
| `refresh.yml` | Automated build and deployment workflow |

## Local Development

### Clone the repository

```bash
git clone https://github.com/monikamarr/parallel-nations.git
cd parallel-nations
```

### Run the dashboard

The repository includes precomputed model results, allowing the application to run without rebuilding the machine learning pipeline.

```bash
python -m http.server 8000
```

Open `http://localhost:8000` in a browser.

### Rebuild the machine learning pipeline

Python 3.12 is recommended.

```bash
python3.12 -m venv .venv
source .venv/bin/activate

pip install -r requirements.txt
```

Retrieve the latest data and rebuild the models:

```bash
python build.py --refresh
```

Validate the generated outputs:

```bash
python verify.py
```

## Limitations

- National averages can obscure socioeconomic inequalities within individual countries.
- Complete-case filtering may underrepresent economies with limited data availability.
- K-means assumes relatively compact clusters and can be sensitive to outliers.
- Correlated indicators may influence the relative importance of certain socioeconomic characteristics.
- Independently fitted yearly models can reflect changes in data coverage and distribution.
- Dimensionality reduction can distort distances between observations.
- Statistical similarity does not establish causation or provide a comprehensive measure of quality of life.

## Future Improvements

- Compare K-means with hierarchical clustering and Gaussian mixture models.
- Introduce customizable feature weights.
- Evaluate cluster stability through repeated sampling.
- Add additional indicators covering education, inequality and environmental conditions.
- Introduce fixed-cohort historical comparisons.
- Expand automated data quality monitoring and reporting.

## Data Sources and Attribution

- [World Bank — World Development Indicators](https://databank.worldbank.org/source/world-development-indicators)
- [GDP per capita, PPP](https://data.worldbank.org/indicator/NY.GDP.PCAP.PP.KD)
- [Life expectancy](https://data.worldbank.org/indicator/SP.DYN.LE00.IN)
- [Infant mortality](https://data.worldbank.org/indicator/SP.DYN.IMRT.IN)
- [Internet usage](https://data.worldbank.org/indicator/IT.NET.USER.ZS)
- [Unemployment](https://data.worldbank.org/indicator/SL.UEM.TOTL.ZS)
- [Natural Earth — Geographic Boundaries](https://www.naturalearthdata.com/)
- [D3.js](https://d3js.org/)

World Bank data is adapted under the [Creative Commons Attribution 4.0 license](https://creativecommons.org/licenses/by/4.0/).

Geographic boundaries are sourced from Natural Earth and are in the public domain.

## Author

**Monika Marek**

[Portfolio](https://monikamarr.github.io/) · [GitHub](https://github.com/monikamarr)
