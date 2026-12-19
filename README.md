
<div align="center">

<pre align="center">
██╗  ██╗██╗  ██╗ ██████╗██╗  ██╗██╗      ██████╗  ██████╗ 
██║  ██║██║  ██║██╔════╝██║ ██╔╝██║     ██╔═████╗██╔════╝ 
███████║███████║██║     █████╔╝ ██║     ██║██╔██║██║  ███╗
██╔══██║╚════██║██║     ██╔═██╗ ██║     ████╔╝██║██║   ██║
██║  ██║     ██║╚██████╗██║  ██╗███████╗╚██████╔╝╚██████╔╝
╚═╝  ╚═╝     ╚═╝ ╚═════╝╚═╝  ╚═╝╚══════╝ ╚═════╝  ╚═════╝ 
</pre>
**Offensive Security & Malware Research Blog**

[![License: MIT](https://img.shields.io/badge/LICENSE-MIT-00e0ff?style=for-the-badge&logo=opensourceinitiative&logoColor=00e0ff&labelColor=0d1117)](LICENSE)
[![Stack](https://img.shields.io/badge/HTML%20·%20CSS%20·%20JS-vanilla-ff4d6d?style=for-the-badge&logo=javascript&logoColor=ff4d6d&labelColor=0d1117)](#)
[![Status](https://img.shields.io/badge/STATUS-ACTIVE-00ffb3?style=for-the-badge&logo=statuspage&logoColor=00ffb3&labelColor=0d1117)](#)
[![Purpose](https://img.shields.io/badge/PURPOSE-EDU%20ONLY-a78bfa?style=for-the-badge&logo=gitbook&logoColor=a78bfa&labelColor=0d1117)](#)
 
*Knowledge they won't teach you in school.*
 
[Live](https://h4ckl0g.ch4rum.workers.dev/) · [Report Bug](https://github.com/ch4rum/H4ckL0g/issues) · [Request Feature](https://github.com/ch4rum/H4ckL0g/issues)

</div>

---

## 📖 Description

**H4ckL0g** is a static offensive security blog focused on malware analysis, ethical hacking, network protocols, and OSINT. Built entirely with vanilla HTML, CSS, and JavaScript; no frameworks, no build tools, no dependencies.

The site features:
- Technical articles on malware internals, ransomware anatomy, and attack techniques
- CTF and platform writeups (HackTheBox, TryHackMe, PicoCTF)
- Open source offensive security tools with in-browser code viewer
- Fully client-side markdown rendering from `.md` files
- Global terminal-style search: press `Ctrl K` or `/` on any page
- Paginated listings, "On This Page" table of contents and reading progress
- Every post, writeup and repo gets a fixed hex serial (`0x01`, `0x02`…) by publish date
- Click-to-zoom images, terminal-style code blocks with line numbers, copyable section links
- Related-entries carousel at the end of every article
- RSS feed, custom 404 page and a `whoami` page

> [!WARNING]
>All content is for educational and authorized security research purposes only. Never use any technique or tool against systems you do not own or have explicit written permission to test.

---

## 🗂️ Project Structure

```
H4ckL0g/
├── wrangler.jsonc          # Cloudflare Workers deploy config (publishes ./www)
├── README.md · LICENSE
├── docs/NOTES.md           # How to write posts/writeups in Markdown (callouts, images, tables…)
├── tools/                  # Local helper scripts (gitignored, never published)
├── worker/index.js         # Link previews: writes each post/writeup's title, description and
│                           #   image into the HTML for Discord/WhatsApp/X bots (they skip JS)
│
└── www/                    # The published site: this folder is the site root,
    │                       # so www/writeup.html is served as /writeup
    ├── index.html              # Main page (posts grid)
    ├── github.html             # Repositories page
    ├── post.html               # Single post reader
    ├── writeup.html            # Writeups list + single writeup reader
    ├── whoami.html             # About page (stats, arsenal, activity, links)
    ├── 404.html                # Terminal-style "not found" page
    ├── style.css               # Global styles
    ├── robots.txt              # Crawler rules + sitemap location
    ├── sitemap.xml             # Every page, post and published writeup (for search engines)
    ├── feed.xml                # RSS feed (newest posts + published writeups)
    ├── _headers                # Cloudflare security headers
    │
    ├── js/
    │   ├── utils.js            # Shared: renderMarkdown, pagination, TOC, typing prompt,
    │   │                       #         Ctrl+K search, hex serials, meta tags
    │   ├── posts.js            # DATA: post metadata array
    │   ├── writeups.js         # DATA: writeup metadata array
    │   ├── githubs.js          # DATA: repository metadata array
    │   ├── whoami-profile.js   # DATA: whoami page (bio, certs, platforms, links, base64 images)
    │   ├── main.js             # Logic: index.html (posts grid) + header search on every page
    │   ├── github.js           # Logic: github.html (repo list, modal, MD parser)
    │   ├── post.js             # Logic: post.html (fetch & render post MD)
    │   ├── writeup.js          # Logic: writeup.html (list, filters, fetch & render writeup MD)
    │   └── whoami.js           # Logic: whoami.html (stats and history built from the data files)
    │
    ├── posts/<category>/       # Post markdown files
    ├── writeups/<category>/    # Writeup markdown files (htb, thm, ctfs, picoCTF…)
    └── githubs/
        ├── <category>/         # Repo README + files markdown
        └── 0xLocal_code/       # .zip files for local-only tools
```

---

## ⚙️ Architecture

H4ckL0g is **100% static** — no server, no database, no build step.

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Structure | HTML5 | 4 pages, semantic markup |
| Styling | CSS3 (custom vars) | Dark hacker theme, responsive |
| Logic | Vanilla JS (ES2020) | Rendering, filtering, pagination, search |
| Content | Markdown `.md` files | Posts, writeups, repo READMEs |
| Fonts | Google Fonts (VT323, Share Tech Mono) | Terminal aesthetic |
| Hosting | Cloudflare Workers (static assets) | Deploy + security headers |

### Script Load Order

Each page loads only what it needs:

```
index.html   → utils.js · posts.js · main.js
github.html  → utils.js · githubs.js · github.js · main.js
post.html    → utils.js · posts.js · post.js
writeup.html → utils.js · writeups.js · writeup.js · main.js
whoami.html  → utils.js · whoami-profile.js · posts.js · writeups.js · githubs.js · whoami.js
```

> [!NOTE]
> Data files (`posts.js`, `writeups.js`, `githubs.js`) must load **before** the logic that uses them. The `Ctrl K` search loads any data file a page is missing on its own.

### Markdown Rendering

Content lives in `.md` files fetched at runtime. `utils.js` provides `renderMarkdown()` which handles (full writing guide with examples and limits: [`docs/NOTES.md`](docs/NOTES.md)):
- Headings, bold, italic, inline code
- Fenced code blocks with copy button and syntax label
- Blockquotes, horizontal rules, images, links
- Ordered and unordered lists
- **Markdown tables** (`markdown-table` CSS class)
- **Callouts**, same syntax as GitHub:

```markdown
> [!NOTE]
> Useful context.

> [!WARNING]
> Only run this against lab machines.
```

Available types: `NOTE`, `TIP`, `IMPORTANT`, `WARNING`, `CAUTION`.

---

## 🚀 Running Locally

Clone and serve with any static file server:

```bash
git clone https://github.com/ch4rum/H4ckL0g.git
cd H4ckL0g

# Python
python3 -m http.server 3333

# Node (npx)
npx serve .

# PHP
php -S localhost:3333
```

Then open `http://localhost:3333`.

> [!NOTE]
>Must be served over HTTP — `fetch()` calls to `.md` files will fail on `file://` protocol due to CORS.

---

## ✍️ Adding Content

### New Post

1. Add an entry to `www/js/posts.js`:

```js
{
  id:       "my-post-slug",
  title:    "My Post Title",
  category: "malware",          // malware | hacking | networks | osint
  date:     "Jun 01, 2026",     // "Mmm DD, YYYY": used for ordering and the 0x serial
  author:   "Ch4rum",
  reading:  "7 min",
  image:    "https://...",      // URL or local path
  excerpt:  "Short description shown on the card."
},
```

2. Create `www/posts/<category>/my-post-slug.md` with your content (e.g. `www/posts/malware/my-post-slug.md`).
3. Add the post URL to `sitemap.xml` and `feed.xml`.

---

### New Writeup

1. Add an entry to `www/js/writeups.js`:

```js
{
  id:         "machine-name",
  title:      "Platform: MachineName",
  category:   "htb",                // folder inside writeups/: htb | thm | ctfs | picoCTF…
  platform:   "HackTheBox",         // HackTheBox | TryHackMe | …
  os:         "Linux",              // Linux | Windows | "" (none)
  difficulty: "Easy",               // Easy | Medium | Hard | Insane
  date:       "Jun 05, 2026",       // "Mmm DD, YYYY": used for ordering and the 0x serial
  author:     "Ch4rum",
  image:      "https://...",        // URL or local path
  locked:     false,                // true = still active, content hidden
  achievement: "https://labs.hackthebox.com/achievement/machine/<user>/<machine>",  // optional: share link, shown at the end
  excerpt:    "Brief description of the machine.",
  tags:       ["kerberos", "xss", "rce"]   // techniques/tech used
},
```

2. Create `www/writeups/<category>/machine-name.md` with your walkthrough (e.g. `www/writeups/htb/machine-name.md`). Paths written inside the data files and the markdown (images like `writeups/htb/src/...`) stay relative to the site root, without `www/`.
3. `sitemap.xml` and `feed.xml` are regenerated on every commit (local `tools/sitemap.py` via a git pre-commit hook). Locked writeups are already in the sitemap; they enter the RSS feed once you set `locked: false`.
4. Its `tags` show up as clickable chips that open the writeups list filtered by that tag.

---

### New Repository

1. Add an entry to `www/js/githubs.js`:

```js
{
  id:        "Tool-Name",
  name:      "Tool Name",
  category:  "hacking",
  githubUrl: "https://github.com/ch4rum/tool-name",  // or "" for local
  lang:      "Python",
  date:      "Jun 10, 2026",    // "Mmm DD, YYYY": used for ordering and the 0x serial
  desc:      "Short description shown on the card."
},
```

2. Create `www/githubs/<category>/Tool-Name.md` (e.g. `www/githubs/hacking/Tool-Name.md`).

> For local-only tools (no GitHub URL), place a `Tool-Name.zip` in `www/githubs/0xLocal_code/`.

---

### Whoami page

Edit `www/js/whoami-profile.js` (status, intro, about text, focus, operating systems, arsenal, certifications, platform profiles, contact links; images go as base64 in its `IMAGES` block: `tools/img64.sh badge.png ejpt` writes it there as `ejpt`, then use `image: "ejpt"`). Empty fields are hidden. Stats, capabilities by kill-chain phase (from writeup tags), operations, research categories and latest repos are computed automatically from the other data files.

---

## 🔒 Security & Ethics

This project is built for **educational purposes only**.

- All tools are designed for **authorized penetration testing** environments
- No content encourages or facilitates unauthorized access to systems
- Writeups are published only for **retired/public** machines and past CTF challenges
- The author complies with responsible disclosure practices

**If you find a security issue in this project itself**, please open a private issue or contact via Discord.

---

## 📡 Contributions
 
Feel free to fork this repository and propose improvements or additional content through pull requests. New posts, writeups, tools, and bug fixes are all welcome.
 
<div align="center">
 
![Typing SVG](https://readme-typing-svg.demolab.com?font=JetBrains+Mono&size=18&pause=1000&color=00FFB3&center=true&vCenter=true&width=500&lines=All+contributions+are+welcome!;Fork+it.+Hack+it.+PR+it.;Knowledge+shared+is+knowledge+multiplied.)
 
</div>
 
<div align="center">

[![Instagram](https://img.shields.io/badge/Instagram-%40Ch4rum-E4405F?style=for-the-badge&logo=instagram&logoColor=white&labelColor=0d1117)](https://www.instagram.com/Ch4rum/)
[![GitHub](https://img.shields.io/badge/GitHub-ch4rum-181717?style=for-the-badge&logo=github&logoColor=white&labelColor=0d1117)](https://github.com/ch4rum)
[![Discord](https://img.shields.io/badge/Discord-Ch4rum-5865F2?style=for-the-badge&logo=discord&logoColor=white&labelColor=0d1117)](https://discord.gg/Z4WwQJqjB)
[![Facebook](https://img.shields.io/badge/Facebook-Ch4rum-1877F2?style=for-the-badge&logo=facebook&logoColor=white&labelColor=0d1117)](https://www.facebook.com/people/Ch4rum/100066815058123/)

</div>

<div align="center">
<sub>Made with ❤️ by <a href="https://www.instagram.com/Ch4rum/">ch4rum</a> · H4ckL0g © 2026</sub>
</div>
