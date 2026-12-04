"use strict";

const form = document.querySelector("#animal-form");
const animalSelect = document.querySelector("#animal");
const ageInput = document.querySelector("#age");
const temperatureInput = document.querySelector("#temperature");
const symptomContainer = document.querySelector("#symptoms");
const symptomCount = document.querySelector("#symptom-count");
const formStatus = document.querySelector("#form-status");
const chart = document.querySelector("#probability-chart");
const chartPlaceholder = document.querySelector("#chart-placeholder");
const probabilityList = document.querySelector("#probability-list");
const metricsContainer = document.querySelector("#metrics");
const appError = document.querySelector("#app-error");

function renderSymptoms(symptoms) {
  symptomContainer.replaceChildren();
  for (const symptom of symptoms) {
    const label = document.createElement("label");
    label.className = "symptom-option";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.name = "symptoms";
    checkbox.value = symptom;
    const text = document.createElement("span");
    text.textContent = symptom;
    label.append(checkbox, text);
    symptomContainer.append(label);
  }
}

function softmax(logits) {
  const maximum = Math.max(...logits);
  const exponentials = logits.map((value) => Math.exp(value - maximum));
  const total = exponentials.reduce((sum, value) => sum + value, 0);
  return exponentials.map((value) => value / total);
}

function predict(model) {
  const selectedSymptoms = new Set(
    [...symptomContainer.querySelectorAll('input[name="symptoms"]:checked')].map((input) => input.value),
  );
  const age = Number(ageInput.value);
  const temperature = Number(temperatureInput.value);
  const animal = animalSelect.value;
  const features = [
    ...model.animals.map((category) => Number(category === animal)),
    (age - model.means[0]) / model.scales[0],
    (temperature - model.means[1]) / model.scales[1],
    ...model.symptoms.map((symptom) => Number(selectedSymptoms.has(symptom))),
  ];
  return softmax(model.coefficients.map((weights, diseaseIndex) =>
    model.intercepts[diseaseIndex] + weights.reduce((sum, weight, featureIndex) =>
      sum + weight * features[featureIndex], 0),
  ));
}

function renderChart(model, probabilities) {
  const sorted = probabilities
    .map((probability, index) => ({ name: model.classes[index], probability }))
    .sort((a, b) => b.probability - a.probability);
  probabilityList.replaceChildren();
  for (const item of sorted) {
    const row = document.createElement("li");
    row.className = "probability-row";
    const name = document.createElement("span");
    name.className = "disease-name";
    name.textContent = item.name;
    const track = document.createElement("span");
    track.className = "bar-track";
    track.setAttribute("aria-hidden", "true");
    const fill = document.createElement("span");
    fill.className = "bar-fill";
    fill.style.display = "block";
    fill.style.width = `${Math.max(0, Math.min(100, item.probability * 100))}%`;
    track.append(fill);
    const value = document.createElement("span");
    value.className = "probability-value";
    value.textContent = `${(item.probability * 100).toFixed(1)}%`;
    row.append(name, track, value);
    probabilityList.append(row);
  }
}

function renderMetrics(metrics) {
  if (!metrics) return;
  const cards = [
    { label: "Accuracy", value: `${(metrics.accuracy * 100).toFixed(1)}%`, direction: "Higher is better" },
    { label: "Score", value: metrics.mean_log10_likelihood.toFixed(3), direction: "Mean log₁₀ likelihood · higher is better" },
    { label: "Average gap", value: metrics.average_gap.toFixed(3), direction: "Mean absolute gap · lower is better" },
  ];
  metricsContainer.replaceChildren();
  for (const metric of cards) {
    const card = document.createElement("div");
    card.className = "metric-card";
    const value = document.createElement("strong");
    value.className = "metric-value";
    value.textContent = metric.value;
    const label = document.createElement("span");
    label.className = "metric-label";
    label.textContent = metric.label;
    const direction = document.createElement("span");
    direction.className = "metric-direction";
    direction.textContent = metric.direction;
    card.append(value, label, direction);
    metricsContainer.append(card);
  }
}

function update(model) {
  const selectedCount = symptomContainer.querySelectorAll('input[name="symptoms"]:checked').length;
  symptomCount.textContent = `${selectedCount} selected`;
  chart.hidden = true;
  chartPlaceholder.hidden = false;
  appError.hidden = true;

  if (selectedCount < 3) {
    formStatus.textContent = "Select at least 3 symptoms to see an estimate.";
    return;
  }
  if (!form.reportValidity()) {
    formStatus.textContent = "Enter a valid age and temperature to see an estimate.";
    return;
  }

  renderChart(model, predict(model));
  chart.hidden = false;
  chartPlaceholder.hidden = true;
  formStatus.textContent = "Estimate updated from your selected details.";
}

async function initialize() {
  try {
    const response = await fetch("./model.json");
    if (!response.ok) throw new Error(`Could not load model data (${response.status}).`);
    const model = await response.json();
    if (
      model.classes.length !== 5 ||
      model.coefficients.length !== model.classes.length ||
      model.coefficients.some((weights) => weights.length !== model.animals.length + 2 + model.symptoms.length)
    ) {
      throw new Error("The model data is incomplete or inconsistent.");
    }

    animalSelect.replaceChildren(...model.animals.map((animal) => {
      const option = document.createElement("option");
      option.value = animal;
      option.textContent = animal.charAt(0).toUpperCase() + animal.slice(1);
      return option;
    }));
    animalSelect.value = model.animals.includes("cow") ? "cow" : model.animals[0];
    renderSymptoms(model.symptoms);
    renderMetrics(model.metrics);
    form.addEventListener("input", () => update(model));
    form.addEventListener("change", () => update(model));
    update(model);
  } catch (error) {
    appError.textContent = `The app could not start: ${error.message}`;
    appError.hidden = false;
    formStatus.textContent = "Model data is unavailable.";
  }
}

initialize();
