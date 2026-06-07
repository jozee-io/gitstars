# GitStars 🌟

A modern, static single-page application built to search, sort, filter, and explore starred repositories for any GitHub user.

## Features
*   **Stunning UI:** Responsive dark theme with glassmorphic cards, glowing accents, and smooth hover micro-animations.
*   **Dynamic Data:** Loads starred repos dynamically using the GitHub REST API (100 items per page).
*   **Search & Filter:** Search repositories by name/description and filter by programming language.
*   **Interactive Sorting:** Sort by stars count, forks count, name, or update date.
*   **Rate-Limit Support:** Add a Personal Access Token (PAT) directly in the app to increase API limits (saved locally in your browser's `localStorage`).

## Getting Started
Just open `index.html` in your browser, or serve it locally using a simple HTTP server:

```bash
# Using python:
python -m http.server 8080
```
Open `http://localhost:8080` in your web browser.
