# road to X payouts

An iPhone widget that shows how close you are to X's Original Content Rewards: **500K verified impressions in 90 days and 500 verified followers**. It looks like a post, comes in every Home Screen size, and sits on the Lock Screen too.

<p align="center"><img src="media/demo.gif" width="320" alt="The widget on the Lock Screen, then on the Home Screen: it grows from large to extra large, and its numbers go up at each refresh"></p>

It is built by Claude on your phone from one prompt, and fed every night by Grok. Setup takes about 10 minutes.

## What it shows

![Small, the Lock Screen, extra large, large and medium](media/sizes.png)

*The demo and the pictures run on sample numbers.*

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
- Grok with Tasks and connectors (Google Drive, X).
- A Google account.
- Optional, for verified impressions without typing them: the Claude desktop app on a Mac.

## Setup

### 1. One message to Grok

Open a new chat in Grok and send this as it is. Grok asks you to connect Google Drive (and X, if it isn't connected yet): tap **Connect**, and it goes on by itself. It makes the sheet, sets up a task for every night at 23:30 your time, and sends you the sheet's link. Keep it: the prompts below call it `PASTE_YOUR_SHEET_LINK`.

```text
Set up a nightly log of my X stats in Google Sheets. Do all of it in this chat:

1. If my Google Drive or my X account isn't connected yet, ask me to connect it, then go on.

2. In my Google Drive, create a Google Sheet named "X stats" with 3 tabs. Row 1 of each tab holds the heads below, bold and frozen. Column A of every tab is plain text (post ids are too long for numbers). No other number formats: write plain numbers like 1207, never 1,207 or 1.207.
- "X stats": date | verified impressions today | total verified followers | total followers | followers gained | post views gained today | posts today | replies + quotes today | bookmarks today | best post today | likes today | reposts today
- "verified": captured_at | period | verified impressions | verified followers | all impressions | ok | note
- "post snapshots": post_id | published_at | views | likes | reposts | replies + quotes | bookmarks | checked_at

3. Right now, fill "post snapshots" with my original posts from the last 7 days (no replies, no reposts) and their current counts. Don't add anything to "X stats" yet.

4. Create a daily task at 23:30 my local time. Each run:
- Read my profile, and my original posts from the last 7 days (no replies, no reposts) with their current counts.
- "Gained" means: for each of those posts, its count now minus its count in "post snapshots" (for a post that isn't there yet, its whole count), all added up.
- Add ONE row at the bottom of "X stats":
  A date: today, as text YYYY-MM-DD
  B verified impressions today: leave empty
  C total verified followers: verified_followers_count from the X API
  D total followers
  E followers gained: D minus D of the row above (empty in the first row)
  F post views gained today: views gained
  G posts today: original posts I published after the checked_at in "post snapshots"
  H replies + quotes today: replies + quotes gained
  I bookmarks today: bookmarks gained
  J best post today: the post with the most views gained, as https://x.com/i/status/<id> (<its views now>)
  K likes today: likes gained
  L reposts today: reposts gained
- Then replace "post snapshots" with the current posts and counts.
- If you can't get a number, leave its cell empty and say why in your report.
- If "X stats" already has a row with today's date, don't add another.

5. Rules: never edit or delete rows in "X stats", never write to "verified", and only read X: never post, reply, like, repost, follow, send messages or change settings.

When it's done, send me the sheet's link, my followers and verified followers right now, and when the task runs first.
```

### 2. Make the widget in the Claude app

On your iPhone, turn on the **Google Sheets** connector in Claude. Then send Claude this, with your avatar attached:

```text
Make me a Home Screen and Lock Screen widget "road to X payouts", the same as in github.com/whatislove666/x-payouts-widget. Follow its code for the design and everything else: https://raw.githubusercontent.com/whatislove666/x-payouts-widget/main/widget/widget.js
Change only what is mine:
- SHEET: my Google Sheet, through Google Sheets: PASTE_YOUR_SHEET_LINK
- HANDLE: my X handle, @your_handle
- PAL and PIX: the attached picture, made into 40 x 40 squares the way https://raw.githubusercontent.com/whatislove666/x-payouts-widget/main/tools/avatar_grid.py does it. No picture attached: leave them empty, and the widget shows the first letter of my handle.
```

Claude asks once to read your sheet: say yes. When the widget is ready:
- **Home Screen:** add **Widgets** from Claude to your Home Screen in the size you like, then touch and hold it, tap **Edit Widget** and choose *road to X payouts*.
- **Lock Screen:** touch and hold it, tap **Customize**, add **Widgets** from Claude, then tap it to choose *road to X payouts*.

### 3. Verified impressions (pick one)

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

Without step 3 the widget still shows your verified followers (Grok writes them), your views and your week, and waits for the impressions.

## FAQ

**Is my data shared anywhere?** No. It stays in your own sheet. The widget reads it through your own Claude connection, and the prompts let Grok and Claude only read X.

**It says "waiting for numbers".** The `verified` tab has no row with `ok` = TRUE yet: see step 3.

**The bars are empty.** Grok writes once a night, so the first bar comes after its first run, the night you set it up.

**Grok couldn't make the sheet?** [Make a copy of the template sheet](https://docs.google.com/spreadsheets/d/1KwtiRjMDSk5ZnIWU292VF118I9LQqLrh9K2CksjyKd4/copy) instead: it has the 3 tabs and heads. Then send Grok the same message with step 2 replaced by *"Use this Google Sheet: PASTE_YOUR_SHEET_LINK"*.

**"check failed" under the bars?** The newest row in `verified` has `ok` = FALSE: X showed the Mac task a login page. It tries again, and the widget keeps the last good numbers.

**Can I change the look?** Ask Claude in the same chat, for example: *"make the bars green"*.

**Why the odd avatar code?** A widget that reads a connector can't download pictures, so it draws your avatar itself from 1,600 colored squares.

---

Made by [@whatislovv_](https://x.com/whatislovv_) with Claude and Grok.

MIT license, see [LICENSE](LICENSE).
