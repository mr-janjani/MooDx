# MooDx

MooDx is a static, client-side educational tool for exploring livestock disease probabilities. It is not a veterinary diagnostic tool; a sick animal needs a qualified veterinarian.

## Run locally

Serve this directory over HTTP so the browser can load `model.json`:

```powershell
python -m http.server 8000
```

Then open `http://localhost:8000`. The app uses plain HTML, CSS, and JavaScript and has no build step or backend.

## Model

The page accepts animal type, age in years, temperature in °F, and the dataset's symptom indicators. It displays no probabilities until at least three symptoms are selected.

For each disease, multinomial logistic regression combines a disease-specific intercept and weighted symptom, one-hot animal-type, standardized age, and standardized temperature evidence into a logit. Softmax converts the five logits into probabilities. Age and temperature are standardized using development-training data only; the fitted weights use L2 regularization.

The dataset was split once, stratified by disease, with a fixed seed: 80% for development and model selection, 20% reserved as a locked test set. Regularization was selected by five-fold stratified cross-validation within the development portion, minimizing log loss. The production assets contain only the final fitted model parameters and aggregate locked-test metrics—not individual holdout records.

The app reports test accuracy, mean log10 likelihood for the observed disease (higher is better), and the average probability gap (lower is better). The average gap is the mean absolute difference between each disease probability and its one-hot correctness indicator across test examples and diseases. That gap alone does not establish whether an individual model is calibrated, overconfident, or underconfident.

Locked-test results: accuracy **83.35%**, mean log10 likelihood **-0.1000**, and average gap **0.0664**.

## Data source

[Livestock Disease Diagnosis Dataset](https://www.kaggle.com/datasets/captaingee/livestock-disease-diagnosis-dataset)

The dataset itself is not included in this repository. `model.json` contains the fitted coefficients and required aggregate evaluation results.

## Publish on GitHub Pages

In the repository's GitHub Pages settings, publish from the branch and folder containing `index.html` (for example, the repository root). The app and its `model.json` are static assets and require no server-side configuration.
