# CodeSpeed & Key Heatmap

A developer-focused typing speed and accuracy web application that tracks per-key millisecond latency, visualizes weak keys on a live QWERTY heatmap, breaks down syntax accuracy, and generates targeted practice drills.

## Features

- **Real-Time Keyboard Heatmap:** Measures inter-keystroke latency (`performance.now()`) and error rates per key, dynamically coloring the virtual keyboard from green (fast/accurate) to red (slow/error-prone).
- **Coding-Specialized Modes:** Practice real syntax across **JavaScript**, **Python**, and **C++**, switch to normal prose, or paste your own custom code/text.
- **Syntax Accuracy Breakdown:** Tracks accuracy independently across **Letters**, **Symbols/Delimiters** (`{}`, `()`, `[]`, `;`), and **Operators** (`===`, `=>`, `&&`, `+=`).
- **Sliding-Window AI Coach:** Monitors a rolling 12-keystroke window of latency and error bursts to detect slowdown/fatigue risk in real time.
- **Targeted Practice Drills:**
  - **Practice Weak Keys:** Generates custom drills from your highest-latency/error keys.
  - **AI Code Drill:** Selects code snippets targeting your weakest syntax category.
- **Persistent Session History:** Saves your personal best WPM and last 5 runs in `localStorage`.

## Tech Stack

- **Frontend:** HTML5, CSS3, Vanilla JavaScript (ES6+)
- **APIs & Storage:** High-Resolution Time API (`performance.now()`), Web Storage API (`localStorage`)

## How the Heatmap Score Works

Each key is scored using its average inter-keystroke latency plus a weighted error penalty:

$$\text{Key Score} = \text{Average Latency (ms)} + \left(\frac{\text{Errors}}{\text{Presses}} \times 250\right)$$

Scores are normalized against the slowest key in the active session and mapped across four visual heat levels.

## Getting Started

1. Clone the repository:
   ```bash
   git clone [https://github.com/your-username/typing-heatmap.git](https://github.com/your-username/typing-heatmap.git)