# RateFlix: what it does

RateFlix is a social movie-rating website. You discover films, score them from 1 to 10, write reviews, keep a watchlist, follow other people and see what they are watching. Movie information and images come from [TMDB](https://www.themoviedb.org); everything else (accounts, ratings, reviews, follows) is RateFlix's own.

This document lists every feature in plain language. It is organised by what a person can do, page by page.

**Contents**

1. [The idea in one minute](#1-the-idea-in-one-minute)
2. [Discover (home page)](#2-discover-home-page)
3. [Movie page](#3-movie-page)
4. [Browse, search and Ask](#4-browse-search-and-ask)
5. [Accounts and sign-in](#5-accounts-and-sign-in)
6. [Your profile and other people's](#6-your-profile-and-other-peoples)
7. [Watchlist](#7-watchlist)
8. [Feed](#8-feed)
9. [Settings](#9-settings)
10. [AI features](#10-ai-features)
11. [Look, feel and motion](#11-look-feel-and-motion)
12. [Everyday details](#12-everyday-details)
13. [Try it: demo accounts](#13-try-it-demo-accounts)
14. [Status and what is next](#14-status-and-what-is-next)
15. [Running it locally](#15-running-it-locally)

---

## 1. The idea in one minute

- **Rate on a ten-point scale.** Every film gets a score from 1 to 10, no half stars. Every score has its own colour, from cool blue (1) to warm gold (10), and that colour appears wherever a score does. Colour in RateFlix always means a score.
- **Two scores side by side.** TMDB's score (from the wider world) next to the **RateFlix score**, which is the average of what RateFlix members gave the film.
- **Say why.** Write a review, mark it as containing spoilers if it does, and let others like it.
- **Follow people, not algorithms.** Follow members whose taste you trust and see their ratings and reviews in your feed.
- **Get suggestions that make sense.** Picks are based on the films you rated highly.
- **Ask in plain words.** Type "cosy 90s romantic comedies" and get a list of real films.

---

## 2. Discover (home page)

The home page is a stack of sections, from top to bottom.

### First visit: the opening

The first time you open the site in a browser session, a short opening plays: ten coloured bars rise like a level meter, the name appears, and the screen opens like cinema curtains onto the page. It plays once per session and is skipped for anyone who prefers reduced motion.

### Hero: trending films carousel

A full-width showcase of the **eight most-trending films**.

- Shows the film's backdrop image, title, TMDB score, year, runtime, genres and a short synopsis.
- Two buttons: **Rate this film** (opens the movie page) and **Watch trailer** (plays it in a pop-up player).
- Changes film by itself every **6 seconds**. The picture fades into the next one with a slow drift, and the text rises in again.
- A **rolling strip of posters** at the bottom right shows what is coming. The playing film is first, with a bar that fills to show the time left. Click any poster to jump to it. When a film finishes it slides off the left and rejoins the end of the line, so the strip never jumps back to the start.
- On phones the strip becomes thin story-style bars, and you can **swipe** left or right.
- Left and right **arrow keys** also change film.
- A **pause / play button** sits in the top-right corner.
- It **pauses by itself** while you are using the keyboard on it, while a trailer is playing, when you scroll past it and when you switch to another browser tab.
- If your device is set to **reduced motion**, it never changes film on its own.
- A film that is not out yet shows no score (instead of a misleading 0.0).

### "Because you rated…" (signed in) or the rating demo (signed out)

- **Signed in:** a row of recommended films based on your highest-rated ones. A new member with no ratings sees today's trending films instead.
- **Signed out:** a playable demo of the rating scale ("Ten points, no half stars"), with a Create account button.

### Film rows

Three rows, each with a title, a short description and arrow buttons:

- **Popular right now**, with a See all link
- **The all-time greats** (highest rated, with enough votes to count), with a See all link
- **Coming soon**

Rows scroll sideways with the arrow buttons, by dragging with the mouse, by swiping on a trackpad or phone, with Shift plus the mouse wheel and with the keyboard. A soft fade on the edge shows there is more.

### From the community

The latest reviews from RateFlix members: the newest one is shown large over the film's still, and a few more sit beside it. Each shows who wrote it, the score they gave, how long ago, and a like button.

### New trailers

A row of trailers for the films trending today. Click one to watch it in a pop-up player.

### The poster cards

Every poster in the app behaves the same way:

- Shows the TMDB score in a small badge, plus the title and year.
- When you are signed in, shows **your own score** on films you rated, or a bookmark mark on films in your watchlist.
- On hover (mouse), the poster leans toward your cursor, a soft glare follows it, it lifts with a deep shadow, and the other posters in the row step back slightly so the one you are on stands out.
- Clicking a poster opens the film with a transition where the poster flies into the movie page.

---

## 3. Movie page

Everything about one film.

- **Header:** large backdrop, poster, title, tagline, year, runtime, director(s) and genre tags. Each genre tag opens Browse filtered to that genre.
- **Two scores:** the TMDB score and the **RateFlix score**, each as a big coloured number that counts up when it comes into view, with a ten-segment bar and the number of votes or ratings. If nobody has rated it yet, it says so.
- **Your rating panel:**
  - **Rate 1 to 10** with ten coloured segments that light up as you move across them. Each point has a name: Unwatchable, Awful, Bad, Weak, Passable, Decent, Good, Great, Superb, Masterpiece. Works with the mouse, touch and the arrow keys.
  - **Clear** your rating, with an **Undo** button in the message that appears.
  - **Add to watchlist / Remove**, also with **Undo**.
  - Signed out, the panel invites you to sign in instead.
- **Write a review:** between 10 and 5,000 characters, with a character counter and a "Contains spoilers" switch. You can **edit** or **delete** your review later (delete asks you to confirm).
- **Spoiler helper:** after you pause typing, RateFlix reads your draft and, if it looks like it gives away the plot, offers **Mark as spoiler** or **It's fine**. It never stops you from publishing.
- **What reviewers think:** an AI-written summary of the film's reviews, with a few "liked" and "disliked" points (see [AI features](#10-ai-features)).
- **Story:** the official synopsis.
- **Cast:** the top 15 billed actors with photos and character names, in a scrollable row.
- **Trailer:** a Watch trailer button when a trailer exists.
- **Reviews list:**
  - Sort by **Most liked** or **Newest**.
  - Shows each author, the score they gave the film, when it was posted (and "edited" if it was changed later) and a **like** button (you can't like your own review).
  - Reviews marked as spoilers are **blurred** until you click Reveal spoilers.
  - Loads more as you ask.
- Pages have proper titles and preview images, so links look good when shared.

---

## 4. Browse, search and Ask

### Browse

Filter every film in the catalogue.

- **Genre** chips (with a sliding highlight), a **year** field and a **sort**: Popular, Highest rated, Newest.
- Shows how many films match.
- **Endless scrolling:** more films load as you reach the bottom, and it tells you when you have seen everything.
- The filters live in the web address, so a filtered view can be **bookmarked or shared**.
- When signed in, posters show your own scores and watchlist marks.
- Friendly messages for "nothing matches" and for errors, with a retry.

### Search

- **Quick search (⌘K, Ctrl+K, or "/" anywhere):** opens a floating search box.
  - Before you type: today's trending films and shortcuts (Browse every film, Highest rated of all time, and Your watchlist when signed in).
  - While you type: live results with poster, year and score, a thin progress line while it searches, and two extra options: **See all results** and **Ask for films like…**.
  - Fully keyboard-driven (up and down, Enter, Esc).
- **Search page:** the full results with endless scrolling, and the search text is kept in the address.

### Ask

Describe the film you are in the mood for in your own words ("mind-bending sci-fi like Inception", "the best horror films of the last few years").

- Shows **how your request was understood**: a short label plus tags for genres, years, ordering or the film it is "like".
- Then shows the matching films.
- Comes with example prompts to try.
- If AI is not available, it says so and points to Browse instead.

---

## 5. Accounts and sign-in

- **Create an account:** name, a unique username (3 to 20 letters, numbers or underscores) with a **live "is it free?" check**, email and a password (at least 8 characters). Show/hide password.
- **Sign in** with email and password. If you were sent to sign in from another page, you land back where you were.
- **Stay signed in:** sessions renew quietly in the background, so you are not logged out in the middle of using the site.
- **Forgot password:** enter your email to get a reset link (valid for one hour). Setting a new password signs you out everywhere else.
- **Confirm your email:** a confirmation link (valid for 24 hours). It is **optional**: nothing in the app requires a confirmed email. Settings shows a Confirmed badge or a button to resend the link.
- **Change password** (needs your current one) in Settings. Other devices are signed out, this one stays signed in.
- **Sign out** from the account menu, or **sign out everywhere** in Settings.
- **Privacy by design:** the sign-in and password-reset screens never reveal whether an email has an account.
- Pages for signed-in members (Feed, Watchlist, Settings) send you to sign in if you are not.

---

## 6. Your profile and other people's

Every member has a public profile at `/u/their-username`.

- **Header:** photo, name, @username, when they joined, bio and four numbers: **ratings, reviews, followers, following**.
- **Follow / Following / Unfollow** button on other people's profiles (hovering Following turns it into Unfollow). On your own profile it says **Edit profile**.
- **Taste charts:**
  - **How they rate:** how many films they gave each score, coloured by score, plus their average.
  - **Favourite genres:** their top genres by number of ratings.
  - **Films rated, last 12 months:** activity month by month.
  - Hovering a bar shows exact numbers. A new profile shows "Stats appear after the first few ratings".
- **Two tabs:** **Ratings** (a poster grid with their scores) and **Reviews** (their written reviews).

---

## 7. Watchlist

Films you want to see.

- A poster grid, newest first. Hover a poster for a small **remove** button (always visible on phones). The poster animates away, and the rest slide into place.
- A friendly empty state with a link to Browse.
- **Bring over your old data:** if your browser still holds a watchlist or ratings from the earlier version of RateFlix, a banner offers a one-click import into your account. Anything already on your account is kept as it is.

---

## 8. Feed

A timeline of what the people you follow are doing.

- **Ratings:** "Someone rated _Film_", with the score and how long ago.
- **Reviews:** the full review card, with a like button.
- Newest first, with a button to load older activity.
- An empty feed explains how to fill it and links to the home page to find people.

---

## 9. Settings

Five sections:

- **Profile:** change your **photo** (JPG, PNG or WebP up to 2 MB, automatically cropped to a square around the face; replace or remove it any time), your **name**, your **username** (changing it changes your profile link) and your **bio** (up to 280 characters).
- **Account:** your email and whether it is confirmed, with a button to resend the confirmation link.
- **Password:** change it.
- **Appearance:** switch between **Screening room** (dark) and **Matinee** (light).
- **Sessions:** sign out everywhere.

---

## 10. AI features

RateFlix uses an AI model for three things. It never invents films: it only interprets requests and summarises text, and every film shown comes from TMDB. Everything still works if AI is switched off; those parts simply hide or say they are unavailable.

1. **What reviewers think** (movie page). Once a film has at least **three reviews**, a short summary appears with the main things reviewers liked and disliked. It is built from the most-liked reviews, leaves out reviews marked as spoilers, is saved so it loads instantly, and refreshes only when enough new reviews arrive. Below three reviews, a note says how many more are needed.
2. **Ask** (plain-words search): turns a sentence into genres, years, ordering or "like this film" and shows the real matches.
3. **Spoiler helper** (writing a review): suggests marking a review as a spoiler when it seems to reveal the plot.

---

## 11. Look, feel and motion

- **Two themes:** the dark _Screening room_ (default) and the light _Matinee_. Choose in the account menu or Settings.
- **Type and shape:** one typeface in a condensed, film-credits style for headlines; rounded, glassy surfaces.
- **The score colour spectrum:** ten colours from cool to warm, used only for scores.
- **Floating navigation pill:** a frosted bar with Discover, Browse, Ask and, when signed in, Feed and Watchlist, plus search and your account. The selected tab is a sliding pill that moves the moment you click. The bar slides out of the way while you scroll down and returns as soon as you scroll up. The account menu has your profile, Settings, a theme switch and Sign out. On phones it becomes a slide-in menu.
- **Motion you will notice:** the opening curtains; the hero's drift and rising text; posters that fly into the movie page; sections that rise into view as you scroll; scores that count up; the rating scale that fills as you move across it; smooth poster hover; tabs and filters whose highlight slides to the new choice.
- **Loading:** placeholder shapes with a soft shimmer instead of blank space.
- **Messages (toasts):** frosted pop-ups at the bottom with a clear icon (a check for success, a red cross for a problem), the film's name where relevant, and an **Undo** button for quick actions like adding to the watchlist or clearing a rating.
- **Respects your settings:** if your device asks for reduced motion, animations are switched off, and the hero never changes film by itself.
- **Accessible:** works with the keyboard, has visible focus, labels for screen readers, and the score colours were checked for contrast in both themes.
- **Friendly dead ends:** a custom "This reel is missing" page and a "This page didn't load" page with a Try again button.

---

## 12. Everyday details

- **Sharing and search engines:** proper page titles, preview images for films and profiles, a sitemap and a robots file.
- **Fast pages:** film and profile pages are prepared in advance and refresh in the background; your own ratings and watchlist load separately so pages are quick even when you are signed in.
- **Fair use protection:** limits on sign-ins, emails, reviews, uploads and AI requests keep the service safe from abuse.
- **Your data stays yours:** passwords are stored securely and never in plain text, and sign-in cookies cannot be read by page scripts.
- **Email:** confirmation and reset emails are sent when an email service is configured; otherwise they are printed in the server's console for development. With the free email setup, only the account owner's address receives mail, which is why confirming an email is optional.
- **Interface not built yet:** you can see follower and following _counts_, but there is no page listing those people yet.

---

## 13. Try it: demo accounts

A ready-made set of ten demo members, with ratings, reviews, likes and follows, is created with one command (see [Running it locally](#15-running-it-locally)).

- **Password for all ten:** `rateflix-demo`
- **Emails** (all end in `@demo.rateflix.app`): `maya_reels`, `popcorn_raj`, `noir_nadia`, `leo_frames`, `sam_watches`, `ivy_reviews`, `kenji_cuts`, `ava_sundays`, `omar_scores`, `lena_lights`. For example `maya_reels@demo.rateflix.app`.
- The data includes **eight featured films** (today's trending titles) that each have six or seven film-specific reviews plus one spoiler-marked review. These are the best films to try the "What reviewers think" summary and the spoiler blur on.
- The command only ever touches `@demo.rateflix.app` accounts, so it never affects real members. Run it again to refresh the demo data.

---

## 14. Status and what is next

**Built and working**

- Everything described above, across the website, the server behind it and the database.
- Automated tests (120) cover the server's rules: accounts, sessions, ratings and the community score, reviews, likes, follows, the feed, recommendations, importing old data, AI features, email failures and image uploads.
- Code checks (formatting, style rules, type checks, tests and a build) are set up to run automatically on GitHub for every push.

**Not done yet**

- **End-to-end browser tests** (a robot that clicks through sign-up, rating, reviewing and following).
- **Putting the site online** (hosting for the website and the server, with the database already on Neon).
- A "Try a demo account" button on the sign-in page, so visitors can explore without signing up.
- Pages listing a person's followers and the people they follow.
- Removing the old version's code from the `legacy/` folder, now that its features have been rebuilt.

---

## 15. Running it locally

The project is one repository containing the website (`apps/web`), the server (`apps/api`) and the definitions they share (`packages/shared`). It uses TMDB for film data, Neon (Postgres) for the database, Cloudinary for photos, Resend for email and Groq for AI. Technical details are in `README.md`.

```bash
pnpm install
# copy apps/api/.env.example to apps/api/.env and fill in the keys you have
# copy apps/web/.env.example to apps/web/.env.local
pnpm run dev                                  # website on :3000, server on :4000
pnpm --filter @rateflix/api db:seed           # optional: create the demo data
```

Three things are required to start the server: a TMDB key, a database address and a long random secret for sign-in sessions (`JWT_ACCESS_SECRET`, at least 32 characters). The email, photo and AI features each switch on when their key is added, and are skipped politely when it is missing.
