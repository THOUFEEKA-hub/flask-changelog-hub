# Changelog & Release Notes Hub 🚀

A modern, high-fidelity web application built using **Flask** and **Marked.js** for managing and rendering software release notes. It features a premium, responsive glassmorphic dark theme, a dynamic AJAX-powered refresh button with spinning state transitions, and a built-in markdown editor with live side-by-side previews.

---

## ✨ Features

- **Dynamic AJAX Operations & Refresh Spinner**: Updates the release list asynchronously with beautiful, shimmering skeleton loading animations and a spinning state indicator.
- **Glassmorphic Theme**: A premium dark-mode interface styled with tailored HSL violet/indigo color palettes, smooth gradient glows, and card-backdrop blur effects.
- **Markdown Compiler**: Real-time rendering of GitHub-Flavored Markdown (GFM) directly in the web UI.
- **Visual Release Creator**: An interactive editor modal with a split view ("Write" pane for markdown input, "Preview" pane for real-time styled preview rendering).
- **Clipboard & Search**: Filter releases by version tags or dates, and copy raw markdown with a single click.

---

## 🛠️ Tech Stack

- **Backend**: Python 3.x, Flask (3.0.3)
- **Frontend**: Vanilla HTML5, Vanilla CSS3 (Custom Layout and Animations), ES6 JavaScript
- **Libraries**: [Marked.js](https://marked.js.org/) (Markdown Parser)

---

## 🚀 Getting Started

### Prerequisites

- Python 3.x installed
- Flask installed (`pip install Flask`)

### Installation & Run

1. Clone this repository:
   ```bash
   git clone <repository-url>
   cd <repository-dir>
   ```

2. Run the application:
   ```bash
   python app.py
   ```

3. Open your browser and navigate to:
   [http://127.0.0.1:5000](http://127.0.0.1:5000)

---

## 📁 Repository Structure

```
├── app.py                  # Flask backend server
├── release_notes/          # Markdown release files storage
│   ├── v1.2.0.md
│   ├── v1.1.0.md
│   └── v1.0.0.md
├── templates/
│   └── index.html          # Main HTML structure
├── static/
│   ├── css/
│   │   └── style.css       # Custom glassmorphic styling
│   └── js/
│       └── app.js          # Interactive JavaScript client logic
└── .gitignore              # Standard git exclusion lists
```
