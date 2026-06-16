# Implementation Plan: BigQuery Release Notes Web Application

This document outlines the design and architecture of the BigQuery Release Notes web application, focusing on the UI design, backend parsing logic, and the **Twitter/X Composer & Preview Card** integration.

---

## 1. System Architecture

The application is built using a Python Flask backend serving a responsive, single-page vanilla frontend.

```mermaid
graph TD
    A[User Browser] -->|HTTP GET /| B(Flask App)
    A -->|HTTP GET /api/release-notes| B
    B -->|Fetch XML Feed| C[Google Cloud Docs]
    A -->|Select & Draft Tweet| D[X/Twitter Web Intent]
```

### Components:
*   **Backend ([app.py](file:///D:/agy-cli-projects/bq-release-notes/app.py))**: Fetches feed XML data using Python's standard `urllib` and parses it into JSON entries.
*   **Frontend Template ([index.html](file:///D:/agy-cli-projects/bq-release-notes/templates/index.html))**: Structure with glassmorphic elements, filters, and Tweet Composer Modal.
*   **Styles ([style.css](file:///D:/agy-cli-projects/bq-release-notes/static/style.css))**: Premium dark theme styles with custom glowing gradients and transitions.
*   **Logic ([script.js](file:///D:/agy-cli-projects/bq-release-notes/static/script.js))**: Dynamically parses feed entries into discrete update cards and manages the Tweet composer state.

---

## 2. Twitter/X Composer & Preview Card Design

To deliver an exceptional user experience, the Twitter sharing functionality uses a custom client-side modal rather than a simple redirect.

### A. Card Hover State
*   Each release note card has an actions area (`.card-actions`) which fades in when the card is hovered over.
*   Includes two actions:
    1.  **Tweet button** (<i class="fa-brands fa-x-twitter"></i>) to initiate share.
    2.  **Copy button** (<i class="fa-regular fa-copy"></i>) to copy plain text to the clipboard.

### B. Custom Tweet Composer Modal
Instead of immediately opening Twitter, the app presents a custom glassmorphic overlay modal containing:
*   **Update Preview Card**: A read-only preview of the selected update, including its type badge (Feature, Change, Issue, Deprecation) and publication date.
*   **Editable Draft Area**: A textarea pre-populated with a standard status layout.
*   **Interactive Character Counter**: A counter displaying `current / 280` characters.

### C. Text Formatting & Intelligent Truncation
To guarantee tweets comply with X/Twitter's 280-character limit, the frontend JavaScript calculates the length dynamically:
1.  **Prefix**: `BigQuery [Type] ([Date]): "`
2.  **Suffix**: `..."\n\nRead more: [Link] #BigQuery #GoogleCloud`
3.  **Quote space**: `280 - prefixLength - suffixLength`
4.  If the release note body text exceeds the `quote space`, it is truncated and appended with `...` to stay within the limit.

### D. Sharing Integration
*   The modal contains a **"Tweet on X"** button.
*   Upon validation (character count <= 280), it invokes the Twitter Web Intent URL:
    `https://twitter.com/intent/tweet?text=[EncodedText]`
    This opens the standard X/Twitter composer in a new browser tab, avoiding authentication overhead and ensuring user safety.

---

## 3. SEO & Aesthetic Standards

*   **Responsive Layout**: Two-column layout on desktop (Filters sidebar + Feed timeline) collapsing to a single column on mobile.
*   **Color Palette**: Harmonious dark navy (`#090b11`), glowing violet/indigo, and standard status badges (Green, Blue, Orange, Purple).
*   **Semantic Markup**: Clean semantic tags (`<header>`, `<main>`, `<aside>`, `<section>`, `<article>`) and unique element IDs for standard testing coverage.
