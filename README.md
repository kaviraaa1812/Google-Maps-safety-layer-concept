# Google Maps — Safety Layer Concept 🗺️🛡️
> **A Global Feature Proposal for Ethical, Awareness-Based Routing**

[![GitHub Pages](https://img.shields.io/badge/Live_Demo-HTTPS-brightgreen?style=for-the-badge&logo=github)](https://kaviraaa1812.github.io/Google-Maps-safety-layer-concept/index.html)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)](https://opensource.org/licenses/MIT)
[![Technology](https://img.shields.io/badge/Tech-HTML5_/_CSS3_/_JS-orange?style=for-the-badge&logo=javascript)](https://kaviraaa1812.github.io/Google-Maps-safety-layer-concept/index.html)

---

## 🌟 Executive Summary

Modern navigation apps prioritize speed and distance, but often overlook personal comfort and situational awareness. 

This repository presents a **high-fidelity conceptual prototype** proposing a new global feature for Google Maps: **Safety Layer / Route Mode**. Rather than creating fear or "redlining" neighborhoods, this proposal models a calm, ethically designed assistance system that routes users based on street-level visibility, community trust, and safety indicators.

To demonstrate this concept, this prototype showcases an interactive implementation focused on the city of **Ahmedabad, India**, using real-world routing APIs and safety layers.

---

## 🚀 Live Demo

Experience the interactive proposal directly in your web browser:

👉 **[https://kaviraaa1812.github.io/Google-Maps-safety-layer-concept/index.html](https://kaviraaa1812.github.io/Google-Maps-safety-layer-concept/index.html)**

---

## 💡 Core Design Pillars

This proposal is designed around four key ethical UX/UI principles:

### 1. Ethically Calibrated UI (Safety Toggle)
*   Avoids red/yellow "danger zones" that cause anxiety or bias.
*   Uses a soft, organic blue/cyan pulse and neutral, modern typography to introduce safety consciousness calmly.

### 2. Contextual Routing Engine (Safety vs. Fast Route)
*   Offers two distinct options when routing:
    *   **Fast Route**: Standard speed-optimized path.
    *   **Safety Route**: Dynamically prioritizes well-lit primary corridors, high-density areas, and streets with positive community reviews.

### 3. Transparent Rationale (Informative, Not Alarming)
*   Clicking on a route reveals an **expandable rationale panel** explaining *why* the path was suggested (e.g., *"Prioritizes well-lit, active primary transit corridors. 85% of this path stays on main arterial roads."*).
*   Enables users to make informed decisions without inducing panic.

### 4. Dual-Confirmation Community Reporting
*   Allows users to report situational conditions (e.g., street light out, low density).
*   Uses a **confidence meter** requiring multi-user confirmations before reports become visible to others, mitigating false reports and bias.

---

## 🛠️ Architecture & Tech Stack

This project is built purely with lightweight, vanilla web technologies for lightning-fast loads and high accessibility:

*   **Mapping Library**: [MapLibre GL JS](https://maplibre.org/) for highly responsive vector map rendering.
*   **Tiles & Basemap**: OpenStreetMap vector layers with customized transit styling.
*   **Logic**: Standard asynchronous ES6+ Javascript (`app.js`, `safetyMode.js`).
*   **Styling**: Pure CSS3 (`styles.css`) utilizing modern HSL color palettes and fluid animations.
*   **Icons**: FontAwesome 6 + Google Fonts (Roboto).

---

## 💻 Running the Prototype Locally

If you want to modify or run the code on your local machine:

1.  **Clone the Repository**:
    ```bash
    git clone https://github.com/kaviraaa1812/Google-Maps-safety-layer-concept.git
    cd Google-Maps-safety-layer-concept
    ```

2.  **Start a Local Server**:
    *   If you have Python installed:
        ```bash
        python -m http.server 3000
        ```
    *   If you have Node/npm installed:
        ```bash
        npx http-server -p 3000
        ```

3.  **Open in Browser**:
    Navigate to `http://localhost:3000` in your web browser.

---

## ✉️ Feedback & Collaboration

This is a design and functional concept exploring how next-generation consumer maps can prioritize human well-being. If you are a UX researcher, product designer, or map engineer interested in developing this concept globally, feel free to open an issue or pull request!

---

*Disclaimer: This is an independent design proposal and is not officially affiliated with Google LLC or Google Maps.*
