# CINI FX — Creation
Official-style CINI FX channel site redesign based on the user's existing public site. Cinema, AI, VFX, animation, games, channel and learning links, Student Offers, interactive 3D lens, and creative knowledge quiz. The original source and separate student-offers repo are not overwritten.

## Editing
Open index.html; style.css holds theme and responsive layouts; app.js holds resource links, quiz questions, and the procedural 3D lens. All source files are editable, with no paid libraries, API keys, trackers or backend.

## Publishing
GitHub Pages: public repository, main branch / (root). The GitHub-provided subdomain is free. A separate free hosting subdomain can be attached only through the appropriate provider/account; no paid domain is required. 

## AI Hub & news
`hub.js` contains official AI site links, a local prompt builder, and photo preview controls. External AI services have their own eligibility, terms, and fees; the site does not collect keys, payments or sign-ins. No embedded third-party AI API is used.
`news_refresh.py` reads official RSS/Atom feeds. `ai-news.json` records publication dates and the last refresh; the daily GitHub Actions workflow uses only free public feeds, no AI key, and keeps prior stories when a feed is unavailable. It publishes the static site through GitHub Pages every morning around 08:35 IST. Titles are not presented as breaking news if older.
Founder/portfolio photos: publish owner-approved files in the repository and update the founder/gallery markup in `index.html`. The public local photo preview never uploads content.
