# CINI FX — Creation
Official-style CINI FX channel site redesign based on the user's existing public site. Cinema, AI, VFX, animation, games, channel and learning links, Student Offers, interactive 3D lens, and creative knowledge quiz. The original source and separate student-offers repo are not overwritten.

## Editing
Open index.html; style.css holds theme and responsive layouts; app.js holds resource links, quiz questions, and the procedural 3D lens. All source files are editable, with no paid libraries, API keys, trackers or backend.

## Publishing
GitHub Pages: public repository, main branch / (root). The GitHub-provided subdomain is free. A separate free hosting subdomain can be attached only through the appropriate provider/account; no paid domain is required. 

## AI Hub and repository directory
`hub.js` contains official AI site links, a local prompt builder, and photo preview controls. External AI services have their own eligibility, terms, and fees; the site does not collect keys, payments or sign-ins. No embedded third-party AI API is used.
The daily AI-news refresh is disabled. The Pages workflow deploys on source commits and manual dispatch only. Open Source Radar (repos.html) is a dated, curated GitHub Trending snapshot with links to current official trend lists. Founder/portfolio photos: publish owner-approved files in the repository and update the founder/gallery markup in `index.html`. The public local photo preview never uploads content.

## CINI DASH / Rewards Edition

The browser runner lives in arcade.html, dash.js and dash-progress.js. Milestone gifts are earned at 1,000-point intervals; the first seven unlock runners, and later milestones grant board charges. Game state is saved in localStorage on the current device. Multiplayer is local split-screen, not networked. Neon Atlas remains available at neon-atlas.html. The shared DASH glass theme is in dash-theme.css, and the home motion scene is in reel.js.

The game now has three selectable environments, original generated runner and car sprite assets, three-hit game-over logic, touch controls and existing licensed sound effects. Sound clips are embedded solely within the game code and are subject to SOUNDZA-LICENSE.txt; they are not distributed as an independent audio asset library.
