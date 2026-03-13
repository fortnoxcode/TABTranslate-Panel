
__Help__ [<img src="https://img.shields.io/github/issues/TABmk/TABTranslate-Panel">](https://github.com/TABmk/TABTranslate-Panel/issues?q=is%3Aopen+is%3Aissue) [<img src="https://img.shields.io/github/issues-pr/TABmk/TABTranslate-Panel">](https://github.com/TABmk/TABTranslate-Panel/pulls?q=is%3Aopen+is%3Apr)

__Rate__ [<img src="https://img.shields.io/github/stars/TABmk/TABTranslate-Panel?style=social">](https://github.com/TABmk/TABTranslate-Panel)

# TABTranslate Panel

<p align="center">
  <img src="previewImg/header.jpg" />
</p>

> Idea: I wanted to have a simple tool to collaborate on my translation files that doesn’t require 4GB+ of RAM just to edit two CSV files.

### Features
- Discord authentication
- Multiple projects
- Public or admin-only access
- Customization
- User management
- CSV import/export
- Merge an existing project with a newer CSV
- Any user can submit edits for public projects and admins can accept/decline them
- Automatic updates when edits are approved
- Contributor leaderboard
- Timeline history of all edits
- Easy setup

### Setup
1) Clone/download repo
2) Open .env.example
   1) Configure [AUTH_SECRET](https://authjs.dev/guides/environment-variables)
   2) [Create Discord App](https://discord.com/developers/applications/) and fill `AUTH_DISCORD_ID` and `AUTH_DISCORD_SECRET`
   3) Set your domain name in `ORIGIN`
3) Run `docker compose up -d --build`
4) Open http://localhost:3000 or whatever your host is, default port is 3000

### Limitations
- Currently supports only Discord OAuth. The project uses Auth.js, so other providers can be added. Contributions are welcome 🙏
- The CSV format is hardcoded at the moment. I use this project for my own Godot translation files, which have a header like "key,en,uk,fr". A more universal solution or configurable format would be nice.
- No per-project admins yet. Admins currently have access to ALL projects and can perform ALL actions, including deleting projects.

### Screenshots
<p align="center" width="100%">
  <img width="49%" src="previewImg/1.jpg" />
  <img width="49%" src="previewImg/2.jpg" />
</p>
<p align="center" width="100%">
  <img width="49%" src="previewImg/3.jpg" />
  <img width="49%" src="previewImg/4.jpg" />
</p>
<p align="center" width="100%">
  <img width="49%" src="previewImg/5.jpg" />
  <img width="49%" src="previewImg/6.jpg" />
</p>
<p align="center" width="100%">
  <img width="49%" src="previewImg/7.jpg" />
  <img width="49%" src="previewImg/8.jpg" />
</p>