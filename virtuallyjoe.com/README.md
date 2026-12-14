# virtuallyjoe.com

Joe's playground on the information superhighway — a Hugo static site styled
like a well-loved CRT monitor. P3 amber phosphor by default, P1 green on demand.

## dev

```sh
hugo server          # http://localhost:1313
hugo                 # builds to public/
```

## layout

```
hugo.toml            config
data/identity.toml   the public key — body, fingerprint, rotation notes
content/_index.md    home page (copy lives in the partials)
layouts/
  _default/          baseof, single (future posts)
  index.html         assembles the home page
  404.html           SIGNAL LOST
  partials/
    head.html        meta, fonts, CRT-safe theme boot script
    boot.html        POST sequence overlay — once per browser
    crt.html         the glass: scanlines, roll band, grain, vignette, flicker
    header.html      prompt-brand nav + P1/P3 and SND toggles
    hero.html        tty window, glitch title, matrix rain canvas, stats
    marquee.html     ticker (used twice)
    about.html       ./whoami
    identity.html    the public key window (renders data/identity.toml)
    tinkering.html   ./tinkering — the modules
    transmissions.html  ./transmissions — field notes
    terminal.html    the shell — full-screen overlay (in baseof, every page)
    footer.html      contact, visitor counter, credits
assets/
  css/main.css       all of it (tokens → CRT → sections)
  js/main.js         boot, rain, shell, theme, sound, konami
static/
  favicon.svg  og.png
```

## the shell

A full-screen CRT overlay — it powers on like a tube warming up.
Open it from the nav `/shell`, the hero button, or the <code>`</code> key
anywhere on the page. Close with <code>esc</code>, <code>[×]</code>, or `exit`.
State persists while you're in; the page behind is scroll-locked.

Type `help` inside. Highlights:

- `whoami` · `ls` · `cat FILE` · `neofetch` · `fortune` · `uptime`
- `cat pubkey` — the ML-KEM-1024 key, straight out of the page's DOM
- `theme [P1|P3]` — phosphor switch (also the header button)
- `matrix [OFF|LOW|HIGH]` — rain intensity
- `sound ON|OFF` — piezo speaker beeps
- `contact` · `rabbit` · `echo` · `history` · `clear` · `sudo` · `exit`
- TAB completes, ↑/↓ walks history, <code>`</code> opens from anywhere

## easter eggs

- Konami code (↑↑↓↓←→←→BA) anywhere on the page → the rabbit
- `cat .secrets` in the shell
- the visitor counter starts at 1337

## notes

- `prefers-reduced-motion` is respected: no boot roll, static rain, no flicker
- theme choice persists in `localStorage` (`vj-theme`), applied pre-paint
- no cookies, no trackers, no framework — just phosphor