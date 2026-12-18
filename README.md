# DSangbo — Music Educator Website

A modern, responsive portfolio website for **D Sang Yolmo**, showcasing his work as a music educator, performer, and mentor.

🌐 **Live Website:** https://dsangbo-music-website-final-pz4r.vercel.app/

**GitHub Repository:** https://github.com/Samruddha9/dsangbo-music-website-final

The website features a cinematic visual experience, interactive sections, and a guided enquiry process that connects visitors directly through WhatsApp.

# DSangbo — Music Educator Website

A modern, responsive portfolio website for **D Sang Yolmo**, showcasing his work as a music educator, performer, and mentor.

The website features a cinematic visual experience, interactive sections, and a guided enquiry process that connects visitors directly through WhatsApp.

## Features

- **Responsive Design** — Optimized layouts and navigation for desktop, tablet, and mobile devices.
- **Interactive Hero Section** — Three.js-powered visual scene with an animated introduction.
- **About Section** — Personal introduction, interactive tabs, and experience timeline.
- **Services & Portfolio** — Dedicated sections showcasing music lessons, mentoring, performances, and creative work.
- **Contact Enquiry Wizard** — Guided enquiry experience with five categories:
  - Piano lessons
  - Violin lessons
  - Other instrument lessons
  - Music mentoring
  - Live performances and bookings
- **WhatsApp Integration** — Visitors review their enquiry details before continuing to WhatsApp to send their message.
- **Mobile Experience** — Bottom navigation dock, animated image strip, and mobile-specific interactions.
- **Motion Support** — Scroll animations, interactive button effects, and reduced-motion accessibility support.

## Tech Stack

| Technology | Purpose |
|---|---|
| HTML5 | Website structure |
| CSS3 | Styling, responsive layouts, and animations |
| JavaScript (ES Modules) | Website interactions and functionality |
| Three.js r0.187.0 | Interactive hero visuals |
| Google Fonts | Typography |
| Font Awesome Free | Icons |

Three.js is included locally in the `vendor/` directory.

## Getting Started

This is a static frontend project. It does not require a backend, database, build process, or package installation.

### Run locally

1. Clone the repository:

   ```bash
   git clone https://github.com/Samruddha9/dsangbo-music-website-final.git
   ```

2. Navigate into the project directory:

   ```bash
   cd dsangbo-music-website-final
   ```

3. Start a local HTTP server.

   Using Python:

   ```bash
   python -m http.server 8000
   ```

4. Open the website in your browser:

   ```text
   http://localhost:8000
   ```

You can also use another local static HTTP server.

**Note:** Use an HTTP server rather than opening `index.html` directly because the Three.js ES modules require HTTP serving.

## Project Structure

```text
dsangbo-music-website-final/
│
├── index.html
├── style.css
├── main.js
├── hero-scene.js
│
├── Images/
│   ├── Website images and backgrounds
│   ├── Portfolio images
│   └── DSangbo-New-CV.pdf
│
├── vendor/
│   └── three/
│       └── 0.187.0/
│           ├── LICENSE
│           ├── three.core.js
│           └── three.module.js
│
├── favicon-16x16.png
├── favicon-32x32.png
├── favicon-48x48.png
├── favicon.ico
├── apple-touch-icon.png
│
└── .gitignore
```

## Additional Notes

- The website is a static frontend application with no server-side functionality.
- Enquiries are prepared through the website's guided wizard and continued through WhatsApp. Visitors must press Send in WhatsApp to submit their message.
- The downloadable CV is located at `Images/DSangbo-New-CV.pdf`.
- Google Fonts and Font Awesome are loaded from external services, so an internet connection is required for those resources.
- Three.js is vendored locally, with its license included in the repository.

## Repository

[GitHub — dsangbo-music-website-final](https://github.com/Samruddha9/dsangbo-music-website-final)

---

**Website:** DSangbo — Music Educator, Performer & Mentor
