const textBanks = {
  normal: [
    "clean code always looks like it was written by someone who cares about the craft.",
    "debugging is twice as hard as writing the code in the first place, so keep logic simple.",
    "small daily improvements over time lead to stunning results in software engineering.",
    "measuring keystroke latency reveals which fingers hesitate most during fast typing."
  ],
  code: {
    javascript: [
      "const double = (nums) => nums.map((n) => n * 2);",
      "if (err !== null && status === 200) { return data; }",
      "for (let i = 0; i < list.length; i++) { sum += list[i]; }",
      "const fetchJson = async (url) => { const res = await fetch(url); return res.json(); };"
    ],
    python: [
      "squares = [x ** 2 for x in nums if x % 2 == 0]",
      "def calc_avg(scores): return sum(scores) / len(scores)",
      "if key in cache and cache[key] is not None: return cache[key]",
      "filtered = [item for item in items if item.get('active')]"
    ],
    cpp: [
      "for (int i = 0; i < n; ++i) { total += arr[i]; }",
      "if (ptr != nullptr && val >= 0) { return val; }",
      "auto add = [](int a, int b) { return a + b; };",
      "std::vector<int> nums = {1, 2, 3, 4};"
    ]
  }
};

const syntaxDrillTemplates = {
  symbols: [
    "const cfg = { retries: 3, timeout: 500 };",
    "arr[idx] = (a + b) * (c - d);",
    "fn(arg1, [x, y], { ok: true });"
  ],
  ops: [
    "x += 1; y -= 2; ok = (a === b) && (c !== d);",
    "const next = (curr) => curr >= max ? 0 : curr + 1;",
    "if (flag || !disabled && count > 0) { run(); }"
  ],
  letters: [
    "const userCount = activeUsers.length;",
    "function validateInput(inputText) { return inputText.trim(); }",
    "let totalScore = basePoints + bonusPoints;"
  ]
};

const STORAGE_KEY = "codeSpeedHeatmapHistory_v1";

const modeSelect = document.getElementById("mode-select");
const langSelect = document.getElementById("lang-select");
const customBox = document.getElementById("custom-box");
const customInput = document.getElementById("custom-input");
const applyCustomBtn = document.getElementById("apply-custom-btn");
const newTextBtn = document.getElementById("new-text-btn");
const weakKeysBtn = document.getElementById("weak-keys-btn");
const aiDrillBtn = document.getElementById("ai-drill-btn");
const resetBtn = document.getElementById("reset-btn");

const textDisplay = document.getElementById("text-display");
const wpmEl = document.getElementById("wpm");
const bestWpmEl = document.getElementById("best-wpm");
const accuracyEl = document.getElementById("accuracy");
const timerEl = document.getElementById("timer");
const statusMsg = document.getElementById("status-msg");
const historyList = document.getElementById("history-list");

const accLettersEl = document.getElementById("acc-letters");
const accSymbolsEl = document.getElementById("acc-symbols");
const accOpsEl = document.getElementById("acc-ops");
const aiAlertEl = document.getElementById("ai-alert");

let targetText = "";
let currentIndex = 0;
let startTime = null;
let lastKeyTime = null;
let timerInterval = null;
let totalTyped = 0;
let totalErrors = 0;
let isFinished = false;
let keyStats = {};

let syntaxStats = {
  letters: { total: 0, errors: 0 },
  symbols: { total: 0, errors: 0 },
  ops: { total: 0, errors: 0 }
};

const recentWindow = [];

function resetSyntaxAndCoach() {
  syntaxStats = {
    letters: { total: 0, errors: 0 },
    symbols: { total: 0, errors: 0 },
    ops: { total: 0, errors: 0 }
  };
  recentWindow.length = 0;
  accLettersEl.textContent = "100%";
  accSymbolsEl.textContent = "100%";
  accOpsEl.textContent = "100%";
  aiAlertEl.textContent = "AI Coach: Ready";
  aiAlertEl.classList.remove("warn");
}

function classifyChar(ch) {
  if (/[a-zA-Z0-9_]/.test(ch)) return "letters";
  if (/[=><!+\-*/%&|^~?:]/.test(ch)) return "ops";
  return "symbols";
}

function recordSyntaxAccuracy(expectedChar, isCorrect) {
  const category = classifyChar(expectedChar);
  syntaxStats[category].total += 1;
  if (!isCorrect) syntaxStats[category].errors += 1;

  const pct = (cat) => {
    const { total, errors } = syntaxStats[cat];
    return total === 0 ? "100%" : `${Math.round(((total - errors) / total) * 100)}%`;
  };

  accLettersEl.textContent = pct("letters");
  accSymbolsEl.textContent = pct("symbols");
  accOpsEl.textContent = pct("ops");
}

function runAiCoachCheck(latency, isError) {
  recentWindow.push({ latency, isError });
  if (recentWindow.length > 12) recentWindow.shift();
  if (recentWindow.length < 8) return;

  const avgLatency = recentWindow.reduce((sum, item) => sum + item.latency, 0) / recentWindow.length;
  const errorRate = recentWindow.filter((item) => item.isError).length / recentWindow.length;

  const riskScore = Math.min(1, (avgLatency / 900) * 0.45 + errorRate * 1.4);

  if (riskScore >= 0.65) {
    aiAlertEl.textContent = `AI Coach: High risk (${Math.round(riskScore * 100)}%) — slow down on syntax`;
    aiAlertEl.classList.add("warn");
  } else {
    aiAlertEl.textContent = `AI Coach: Steady rhythm (${Math.round(riskScore * 100)}% risk)`;
    aiAlertEl.classList.remove("warn");
  }
}

function generateAiCodeDrill() {
  const errRates = {
    symbols: syntaxStats.symbols.total ? syntaxStats.symbols.errors / syntaxStats.symbols.total : 0,
    ops: syntaxStats.ops.total ? syntaxStats.ops.errors / syntaxStats.ops.total : 0,
    letters: syntaxStats.letters.total ? syntaxStats.letters.errors / syntaxStats.letters.total : 0
  };

  const weakest = Object.entries(errRates).sort((a, b) => b[1] - a[1])[0][0];
  const pool = syntaxDrillTemplates[weakest];
  const chosen = pool[Math.floor(Math.random() * pool.length)];

  setTargetText(chosen, `AI Code Drill generated for weak category: ${weakest.toUpperCase()}`);
}

function getSavedHistory() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveRunToHistory(wpm, accuracy, label) {
  const history = getSavedHistory();
  history.unshift({
    wpm,
    accuracy,
    mode: label,
    date: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  });
  const trimmed = history.slice(0, 5);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
  renderHistory();
}

function renderHistory() {
  const history = getSavedHistory();
  const best = history.reduce((max, item) => Math.max(max, item.wpm), 0);
  bestWpmEl.textContent = best;

  historyList.innerHTML = "";
  if (history.length === 0) {
    historyList.innerHTML = "<li>No completed tests yet. Finish a test to record your run.</li>";
    return;
  }

  history.forEach((run) => {
    const li = document.createElement("li");
    li.innerHTML = `<span><strong>${run.wpm} WPM</strong> (${run.accuracy}% acc)</span><span>${run.mode} • ${run.date}</span>`;
    historyList.appendChild(li);
  });
}

function getKeyScores() {
  const scores = {};
  let maxScore = 0;

  for (const [key, data] of Object.entries(keyStats)) {
    if (data.presses === 0) continue;
    const avgMs = data.totalMs / data.presses;
    const errorPenalty = (data.errors / data.presses) * 250;
    const score = avgMs + errorPenalty;
    scores[key] = score;
    if (score > maxScore) maxScore = score;
  }

  return { scores, maxScore };
}

function generateWeakKeysDrill() {
  const { scores } = getKeyScores();
  const sortedWeak = Object.entries(scores)
    .sort((a, b) => b[1] - a[1])
    .map(([k]) => k)
    .filter((k) => k !== " ");

  const weakPool = sortedWeak.length >= 2 ? sortedWeak.slice(0, 4) : ["e", "r", "t", "s"];

  const chunks = [];
  for (let i = 0; i < 12; i++) {
    let chunk = "";
    const len = 3 + (i % 3);
    for (let j = 0; j < len; j++) {
      chunk += weakPool[(i + j) % weakPool.length];
    }
    chunks.push(chunk);
  }

  setTargetText(chunks.join(" "), `Weak-key drill focusing on: ${weakPool.join(", ")}`);
}

function setTargetText(text, customStatus = "Start typing to begin the test...") {
  targetText = text;
  currentIndex = 0;
  startTime = null;
  lastKeyTime = null;
  totalTyped = 0;
  totalErrors = 0;
  isFinished = false;
  keyStats = {};

  clearInterval(timerInterval);
  wpmEl.textContent = "0";
  accuracyEl.textContent = "100%";
  timerEl.textContent = "0s";
  statusMsg.textContent = customStatus;
  resetSyntaxAndCoach();

  document.querySelectorAll(".key").forEach((keyEl) => {
    keyEl.classList.remove("heat-1", "heat-2", "heat-3", "heat-4", "pressed");
    keyEl.removeAttribute("title");
  });

  textDisplay.innerHTML = "";
  targetText.split("").forEach((char, index) => {
    const span = document.createElement("span");
    span.textContent = char;
    span.classList.add("char");
    if (index === 0) span.classList.add("current");
    textDisplay.appendChild(span);
  });
}

function loadModeText(pickNew = true) {
  const mode = modeSelect.value;
  langSelect.classList.toggle("hidden", mode !== "code");

  if (mode === "custom") {
    const val = customInput.value.trim();
    setTargetText(val || "const greet = (name) => `Hello, ${name}`;");
    return;
  }

  if (pickNew || !targetText) {
    const bank = mode === "code" ? textBanks.code[langSelect.value] : textBanks.normal;
    const randomText = bank[Math.floor(Math.random() * bank.length)];
    setTargetText(randomText);
  } else {
    setTargetText(targetText);
  }
}

function startTimer() {
  startTime = performance.now();
  timerInterval = setInterval(() => {
    const elapsedSec = Math.floor((performance.now() - startTime) / 1000);
    timerEl.textContent = `${elapsedSec}s`;
    updateLiveStats();
  }, 500);
}

function computeStats() {
  if (!startTime) return { wpm: 0, accuracy: 100 };
  const elapsedMin = Math.max((performance.now() - startTime) / 60000, 1 / 600);
  const correctChars = Math.max(0, totalTyped - totalErrors);
  const wpm = Math.round((correctChars / 5) / elapsedMin);
  const accuracy = totalTyped > 0
    ? Math.round(((totalTyped - totalErrors) / totalTyped) * 100)
    : 100;
  return { wpm, accuracy };
}

function updateLiveStats() {
  const { wpm, accuracy } = computeStats();
  wpmEl.textContent = wpm;
  accuracyEl.textContent = `${accuracy}%`;
}

function updateHeatmap() {
  const { scores, maxScore } = getKeyScores();

  document.querySelectorAll(".key").forEach((keyEl) => {
    const k = keyEl.dataset.key;
    keyEl.classList.remove("heat-1", "heat-2", "heat-3", "heat-4");

    if (scores[k] !== undefined && maxScore > 0) {
      const ratio = scores[k] / maxScore;
      let level = "heat-1";
      if (ratio > 0.8) level = "heat-4";
      else if (ratio > 0.6) level = "heat-3";
      else if (ratio > 0.4) level = "heat-2";

      keyEl.classList.add(level);

      const avg = Math.round(keyStats[k].totalMs / keyStats[k].presses);
      const errs = keyStats[k].errors;
      keyEl.title = `Key '${k === " " ? "Space" : k}' | Avg: ${avg}ms | Errors: ${errs}`;
    }
  });
}

function flashKey(keyChar, isDown) {
  const normalized = keyChar.toLowerCase();
  const keyEl = document.querySelector(`.key[data-key="${CSS.escape(normalized)}"]`);
  if (!keyEl) return;
  keyEl.classList.toggle("pressed", isDown);
}

document.addEventListener("keyup", (e) => {
  if (e.key.length === 1) flashKey(e.key, false);
});

document.addEventListener("keydown", (e) => {
  if (document.activeElement === customInput) return;

  if (e.key.length === 1) flashKey(e.key, true);

  if (isFinished) return;
  if (e.key === " ") e.preventDefault();
  if (e.key.length !== 1) return;

  const now = performance.now();
  if (!startTime) {
    startTimer();
    lastKeyTime = now;
  }

  const expectedChar = targetText[currentIndex];
  const typedChar = e.key;
  const normalizedKey = expectedChar.toLowerCase();

  const latency = Math.min(now - lastKeyTime, 1500);
  lastKeyTime = now;

  if (!keyStats[normalizedKey]) {
    keyStats[normalizedKey] = { presses: 0, errors: 0, totalMs: 0 };
  }

  keyStats[normalizedKey].presses += 1;
  keyStats[normalizedKey].totalMs += latency;
  totalTyped += 1;

  const charSpans = textDisplay.querySelectorAll(".char");
  charSpans[currentIndex].classList.remove("current");

  const isCorrect = typedChar === expectedChar;
  if (isCorrect) {
    charSpans[currentIndex].classList.add("correct");
  } else {
    charSpans[currentIndex].classList.add("incorrect");
    keyStats[normalizedKey].errors += 1;
    totalErrors += 1;
  }

  recordSyntaxAccuracy(expectedChar, isCorrect);
  runAiCoachCheck(latency, !isCorrect);

  currentIndex += 1;
  updateLiveStats();
  updateHeatmap();

  if (currentIndex < targetText.length) {
    charSpans[currentIndex].classList.add("current");
  } else {
    isFinished = true;
    clearInterval(timerInterval);
    const finalStats = computeStats();
    wpmEl.textContent = finalStats.wpm;
    accuracyEl.textContent = `${finalStats.accuracy}%`;
    const runLabel = modeSelect.value === "code" ? `code (${langSelect.value})` : modeSelect.value;
    saveRunToHistory(finalStats.wpm, finalStats.accuracy, runLabel);
    statusMsg.textContent = "Test complete! Try 'AI Code Drill' or 'Practice Weak Keys' to improve.";
  }
});

modeSelect.addEventListener("change", () => {
  customBox.classList.toggle("hidden", modeSelect.value !== "custom");
  loadModeText(true);
});

langSelect.addEventListener("change", () => {
  if (modeSelect.value === "code") loadModeText(true);
});

applyCustomBtn.addEventListener("click", () => {
  const val = customInput.value.trim();
  if (!val) return;
  setTargetText(val, "Custom text loaded. Start typing!");
});

newTextBtn.addEventListener("click", () => loadModeText(true));
weakKeysBtn.addEventListener("click", generateWeakKeysDrill);
aiDrillBtn.addEventListener("click", generateAiCodeDrill);
resetBtn.addEventListener("click", () => loadModeText(false));

renderHistory();
loadModeText(true);