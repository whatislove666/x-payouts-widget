# road to X payouts

An iPhone widget that shows how close you are to X's Original Content Rewards: **500K verified impressions in 90 days and 500 verified followers**. It looks like a post, comes in every Home Screen size, and sits on the Lock Screen too.

<!-- TODO: demo video (lock screen → unlock → every size), then 2–3 screenshots -->

It is built by Claude on your phone from one prompt, and fed every night by Grok. Setup takes about 10 minutes.

## What it shows

| Size | What's on it |
|---|---|
| Small | your avatar, verified impressions of 500K, the last 7 days of post views |
| Medium | the pace (*"need 6.5k/day to make it."*), verified impressions, verified followers, 7 days of views |
| Large | all of that, plus days left of 90, the week's growth of verified impressions and your share of 500K in a ring |
| Extra large (iOS 27) | plus your last 7 days against the week before: posts, replies + quotes, bookmarks, likes, reposts, new followers, and your best post (tap to open it) |
| Lock Screen | a ring, a line with a progress bar, or a short line above the clock |

On an iPad, the widest size puts the post and the week side by side.

## How it works

X shows **verified** impressions, the ones that count for payouts, only on its Original Content Rewards page. No API gives them. So the widget reads a Google Sheet that two helpers fill:

```
Grok, every night ─────────────────▶ tab "X stats": views, posts, replies, bookmarks,
                                       likes, reposts, followers, verified followers, best post
Claude on a Mac, every morning ────▶ tab "verified": verified impressions + verified followers
(optional, or type 2 numbers by hand)
                                            │
                                     your Google Sheet ──▶ the widget (Claude app on iPhone)
```

## What you need

- An iPhone with iOS 26.4 or later and the newest Claude app. Extra large needs iOS 27.
- Grok, with Tasks.
- A Google account.
- Optional, for verified impressions without typing them: the Claude desktop app on a Mac.

## Setup

### 1. Copy the sheet

**[Make a copy of the template sheet](https://docs.google.com/spreadsheets/d/1KwtiRjMDSk5ZnIWU292VF118I9LQqLrh9K2CksjyKd4/copy)** (Google asks where to save it). Keep its 2 tabs, `X stats` and `verified`, and the column heads in row 1 as they are. Your copy's link is what the prompts below call `PASTE_YOUR_SHEET_LINK`.

Rather start from scratch? Make a new Google Sheet with those 2 tabs, paste the heads from [`template/x-stats.csv`](template/x-stats.csv) and [`template/verified.csv`](template/verified.csv) into row 1, and set column A of both tabs to plain text (Format → Number → Plain text), so dates stay as Grok writes them.

### 2. Let Grok fill it every night

<!-- TODO: how Grok gets access to the sheet -->
In Grok, create a **daily Task** for late evening with this prompt. Put in your handle, your time zone and your sheet's link.

```text
Every day at 23:30 (time zone: Europe/Berlin), look at today's stats of my X account @your_handle and add ONE new row at the bottom of the tab "X stats" in my Google Sheet PASTE_YOUR_SHEET_LINK

Columns, in this order (row 1 has these heads):
A date: today, as YYYY-MM-DD
B verified impressions today: leave empty
C total verified followers: verified_followers_count from the X API
D total followers
E followers gained: since yesterday's row, like +3
F post views gained today
G posts today
H replies + quotes today
I bookmarks today
J best post today: its link and its views, like https://x.com/i/status/1234567890 (343)
K likes today
L reposts today

Rules:
- numbers only; if you can't see a number, leave the cell empty
- never edit or delete earlier rows
- never post, reply, like, repost or change anything on X
```

### 3. Make the widget in the Claude app

On your iPhone, turn on the **Google Sheets** connector in Claude. Then send Claude this, with your avatar attached:

```text
Make me a Home Screen and Lock Screen widget "road to X payouts", the same as in github.com/whatislove666/x-payouts-widget. Follow widget/widget.js there for the design and the code, and change only what is mine:
- SHEET: my Google Sheet, through Google Sheets: PASTE_YOUR_SHEET_LINK
- HANDLE: my X handle, @your_handle
- PAL and PIX: the attached picture, made into 40 x 40 squares the way tools/avatar_grid.py does it. No picture attached: leave them empty, and the widget shows the first letter of my handle.
```

Claude asks once to read your sheet: say yes. When the widget is ready:
- **Home Screen:** add **Widgets** from Claude to your Home Screen in the size you like, then touch and hold it, tap **Edit Widget** and choose *road to X payouts*.
- **Lock Screen:** touch and hold it, tap **Customize**, add **Widgets** from Claude, then tap it to choose *road to X payouts*.

### 4. Verified impressions (pick one)

The pace line and the big number need your **verified** impressions. Grok can't see them, so:

**By hand, 30 seconds.** When you open the Original Content Rewards page in X, add a row to the `verified` tab:

| captured_at | period | verified impressions | verified followers | all impressions | ok | note |
|---|---|---|---|---|---|---|
| 2026-12-19 11:17 | last 90 days | 9000 | 251 | | TRUE | |

The widget counts the pace from these rows, so a row every few days is enough.

**Automatic, with Claude on a Mac.** In the Claude desktop app, log in to X once in Claude's browser, then create a **scheduled task** (daily, morning) with this prompt. It runs only while the app is open.

```text
Every day at 11:00, open my X account's Original Content Rewards page in the browser: the page that shows my progress to 500K verified impressions and 500 verified followers over the last 90 days. Only read it, don't click anything on X.

Then add ONE row at the bottom of the tab "verified" in my Google Sheet PASTE_YOUR_SHEET_LINK
captured_at (YYYY-MM-DD HH:MM, my time) | period ("last 90 days") | verified impressions | verified followers | all impressions (if the page shows them, else empty) | ok (TRUE) | note

If X shows a login page or the numbers aren't there: write captured_at, leave the numbers empty, put ok = FALSE and the reason in note, then try once more a few minutes later.
```

Without step 4 the widget still shows your verified followers (Grok writes them), your views and your week, and waits for the impressions.

## FAQ

**Is my data shared anywhere?** No. It stays in your own sheet. The widget reads it through your own Claude connection, and the prompts let Grok and Claude only read X.

**It says "waiting for numbers".** The `verified` tab has no row with `ok` = TRUE yet: see step 4.

**The bars are empty.** Grok writes once a night, so the first bar comes after its first run.

**"check failed" under the bars?** The newest row in `verified` has `ok` = FALSE: X showed the Mac task a login page. It tries again, and the widget keeps the last good numbers.

**Can I change the look?** Ask Claude in the same chat, for example: *"make the bars green"*.

**Why the odd avatar code?** A widget that reads a connector can't download pictures, so it draws your avatar itself from 1,600 colored squares.

---

Made by [@whatislovv_](https://x.com/whatislovv_) with Claude and Grok.

<!-- TODO: license -->
