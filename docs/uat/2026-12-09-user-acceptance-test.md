# Ace Your Course: User Acceptance Test (UAT)

**Version:** 1.0 · **Prepared:** 9 December 2026
**Covers:** the Website, the Admin, the Member App, Payments, and Video Courses

## How to use this document

1. Before you start, do everything in [Before you start](#before-you-start).
2. Work through each section in order. Each row is one check.
3. Do what the **Steps** column says, then compare with **Expected result**.
4. Write **Pass** or **Fail** in the Result column. If it fails, write what you saw in **Notes**. A screenshot helps.
5. Rows marked **(sad path)** check what happens when something goes wrong, such as bad input, missing permission, or a failed payment. They matter as much as the happy paths.
6. When you're done, fill in the [Sign-off](#sign-off) at the end.

**Result values:** Pass · Fail · Blocked (couldn't test, for example because a setting isn't on yet) · N/A

---

## Before you start

### Where to test

- **Address:** https://www.aceyourcourse.com (Website), `/admin` (Admin), `/app` (Member App)
- Test on **a phone** (Android or iPhone) **and a computer**. Rows that depend on screen size say so.

### Settings that must be on (Vercel → Settings → Environment Variables, then Redeploy)

| Setting                   | Value for UAT                                                                | Why                                                              |
| ------------------------- | ---------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `MEMBER_APP_LIVE`         | `false` for section 3.1, then `true` for the rest of the Member App sections | Shows the Member App buttons on the Website and lets everyone in |
| PayMongo keys             | **Test mode** keys                                                           | So no real money moves                                           |
| `PAYMONGO_WEBHOOK_SECRET` | Test mode webhook secret                                                     | Payments get confirmed                                           |
| `VDOCIPHER_API_SECRET`    | Set                                                                          | Video upload and playback                                        |
| `CRON_SECRET`             | Set                                                                          | Nightly clean-up of unpaid Orders                                |
| Google sign-in            | Set up in Supabase and Google Cloud                                          | Everyone signs in with Google                                    |

### Test accounts you need (Google accounts)

| Name in this doc | What it is                                                                    |
| ---------------- | ----------------------------------------------------------------------------- |
| **Owner**        | Staff with the Owner role. Sees everything in the Admin.                      |
| **Editor**       | Staff with the Editor role. Website and content only.                         |
| **Member A**     | A normal Google account that has never used AYC                               |
| **Member B**     | A second normal Google account, for the Beta Tester and "not open yet" checks |
| **Stranger**     | A Google account that is not Staff, used for the "not authorised" check       |

Keep the passwords to yourself. Never put them in this document.

### Test payments

PayMongo test mode accepts test cards and test e-wallet pages. Use the test card numbers from PayMongo's testing page: <https://developers.paymongo.com/docs/testing>. It lists cards that succeed, cards that need 3-D Secure, and cards that get declined.

---

## 1. Website (public)

### 1.1 Home

| ID                  | Steps                                                                | Expected result                                                                                                                                                                                                                                                                                           | Result | Notes |
| ------------------- | -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ----- |
| W-01                | Open the Home page                                                   | The headline says what AYC is. The page loads quickly with no broken images.                                                                                                                                                                                                                              |        |       |
| W-02                | Use "Try a card" and tap a card                                      | The card flips to show its back                                                                                                                                                                                                                                                                           |        |       |
| W-03                | In "Find your exam", pick an Exam                                    | It shows that Exam's Subjects and Products, best sellers first                                                                                                                                                                                                                                            |        |       |
| W-04                | Scroll to Best sellers                                               | Products are ordered by units sold                                                                                                                                                                                                                                                                        |        |       |
| W-05                | Scroll to "Which format fits how you study?"                         | There's a card for each format that has at least one Product shown on the Website, each with a "From" price. A format whose Products are all hidden, like Posters today, has no card. The Bundle card's price is the **whole set's** price, so it differs from the Product page's lowest variation price. |        |       |
| W-06                | On a phone, open Home and watch data use, then tap play on the video | The video doesn't download until you tap play, then it plays                                                                                                                                                                                                                                              |        |       |
| W-07                | Scroll the review wall                                               | Real Reviews scroll past, including some critical ones                                                                                                                                                                                                                                                    |        |       |
| W-08                | Check the trust figures (rating, number of ratings, followers)       | They show an "as of" date                                                                                                                                                                                                                                                                                 |        |       |
| W-09                | Close the announcement bar, then reload the page                     | The bar stays closed                                                                                                                                                                                                                                                                                      |        |       |
| W-10                | With a promo banner set in the Admin for today (see A-24), open Home | The promo banner shows                                                                                                                                                                                                                                                                                    |        |       |
| W-11 **(sad path)** | Set the promo end date to yesterday, then open Home                  | The promo banner doesn't show                                                                                                                                                                                                                                                                             |        |       |

### 1.2 Products

| ID                  | Steps                                                                     | Expected result                                                                                                     | Result | Notes |
| ------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------ | ----- |
| W-12                | Open Products                                                             | Every Product for every Exam is listed                                                                              |        |       |
| W-13                | Filter by Exam, by format and by maximum price                            | The list narrows to match all three filters                                                                         |        |       |
| W-14                | Search for a Subject name, such as "MSTC"                                 | Matching Products show                                                                                              |        |       |
| W-15                | Sort by best selling, price low to high, price high to low, and top rated | The order changes correctly each time                                                                               |        |       |
| W-16                | Apply filters, copy the address, and open it in a new tab                 | The same filtered list shows                                                                                        |        |       |
| W-17                | Use "Help me choose" and answer the two questions                         | One Product is recommended, with a reason                                                                           |        |       |
| W-18 **(sad path)** | Search for nonsense text, such as "zzzz"                                  | An empty message shows with a "Clear filters" button, and that button resets the list                               |        |       |
| W-19                | Look for a Coming Soon Product                                            | It sits in its own row with a "Coming soon" badge and no price, and it isn't counted in sorting or the price filter |        |       |

### 1.3 Product page

| ID                  | Steps                                                | Expected result                                                                       | Result | Notes |
| ------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------- | ------ | ----- |
| W-20                | Open a Product                                       | The photo gallery, Exam, format, size, paper, edition and full Subject names all show |        |       |
| W-21                | Open a Product that has variations                   | The variations, their prices and the price range show                                 |        |       |
| W-22                | Tap the Shopee, Lazada and TikTok Shop buttons       | Each opens that Product's own Listing in a new tab                                    |        |       |
| W-23 **(sad path)** | Open a Product with no Lazada Listing and tap Lazada | It opens AYC's Lazada shop page, not an error                                         |        |       |
| W-24                | Open a Product marked as a Deal                      | The deal badge shows                                                                  |        |       |
| W-25                | Scroll to Reviews and "More for the {board}"         | The Product's Reviews, its rating figures and related Products show                   |        |       |
| W-26 **(sad path)** | Open a Product with no Reviews                       | A friendly "no reviews yet" message shows, not a blank space                          |        |       |
| W-27 **(sad path)** | Open `/products/does-not-exist`                      | A "page not found" screen shows, with a way back                                      |        |       |

### 1.4 Exam pages

| ID   | Steps                                                                         | Expected result                                                                                                        | Result | Notes |
| ---- | ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------ | ----- |
| W-28 | From the Exams menu, open each Exam (CE, ME, EE, and the rest)                | Each page shows its board, long name, blurb, Subjects and stats (Products, units sold, average rating, starting price) |        |       |
| W-29 | On an Exam page, use the format chips and the "Which one should I get?" table | The Products filter correctly, and the table compares them                                                             |        |       |
| W-30 | Check the sample formula cards and Reviews                                    | Three sample cards show, and the Reviews come from that Exam                                                           |        |       |
| W-31 | Open the CE page                                                              | The CE bundle offer shows                                                                                              |        |       |
| W-32 | Switch Exam on the Exam page                                                  | The address changes to the new Exam                                                                                    |        |       |

### 1.5 Reviews, FAQ, About, Legal

| ID   | Steps                                                                                   | Expected result                                         | Result | Notes |
| ---- | --------------------------------------------------------------------------------------- | ------------------------------------------------------- | ------ | ----- |
| W-33 | On Reviews, use search, the star and Exam filters, and each sort                        | The wall updates correctly                              |        |       |
| W-34 | Click a Product in the ratings table                                                    | The wall shows only that Product's Reviews              |        |       |
| W-35 | On FAQ, search, then use expand all and collapse all                                    | Matching questions show, and all of them open and close |        |       |
| W-36 | Find an FAQ answer with a Review quote                                                  | The quote shows under the answer                        |        |       |
| W-37 | Open About                                                                              | The story, mission and Iloilo roots show                |        |       |
| W-38 | Open the Privacy Policy and the Terms of Use                                            | Both open and read correctly                            |        |       |
| W-39 | Check the contact email in the footer, on FAQ, on Legal and in the Member App's Support | The same email shows everywhere                         |        |       |

### 1.6 Navigation, phone layout, search engines

| ID   | Steps                                                  | Expected result                                                       | Result | Notes |
| ---- | ------------------------------------------------------ | --------------------------------------------------------------------- | ------ | ----- |
| W-40 | On a computer, use the Exams menu and the footer links | Every link goes to the right place                                    |        |       |
| W-41 | On a phone, open the menu and browse 3–4 pages         | The menu works. Nothing is cut off and there's no sideways scrolling. |        |       |
| W-42 | Browse the Website                                     | No cookie pop-up appears                                              |        |       |
| W-43 | Share a Product link in Messenger or Viber             | The preview shows the right title, description and image              |        |       |
| W-44 | Use the Website with only the keyboard (Tab and Enter) | You can reach and use every link and button                           |        |       |
| W-45 | Open `/llms.txt`                                       | A plain-text summary of the catalogue shows                           |        |       |
| W-46 | Open `/sitemap.xml`                                    | Every address starts with `https://www.aceyourcourse.com`             |        |       |

---

## 2. Admin

### 2.1 Signing in and permissions

| ID                  | Steps                                                                                                          | Expected result                                                                             | Result | Notes |
| ------------------- | -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ------ | ----- |
| A-01                | Go to `/admin` and sign in with Google as the **Owner**                                                        | You reach the Overview, and the menu shows every section                                    |        |       |
| A-02                | Sign in as the **Editor**                                                                                      | The menu hides Users, Plans & prices, Orders & payments and Settings                        |        |       |
| A-03 **(sad path)** | As the Editor, type `/admin/plans`, `/admin/orders`, `/admin/users` and `/admin/settings` into the address bar | Each one is blocked; you don't see the page                                                 |        |       |
| A-04 **(sad path)** | Sign in as the **Stranger**                                                                                    | A "not authorised" screen shows, offering to switch account or go to the Member App         |        |       |
| A-05                | As the Owner, open Settings → Activity → **Refused sign-ins** tab                                              | The refused sign-in from A-04 is listed, with its email, reason and time (needs UAT fix 02) |        |       |
| A-06                | Sign out, then press the browser's Back button                                                                 | You can't see Admin pages without signing in again                                          |        |       |

### 2.2 Staff invites (Settings, Owner)

| ID                  | Steps                                                                          | Expected result                                                                                      | Result | Notes |
| ------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- | ------ | ----- |
| A-07                | Invite a new person by Google email as an Editor, then copy the invite message | The invite is listed with its expiry date, and the message copies                                    |        |       |
| A-08                | That person signs in with that Google account                                  | They become an Editor straight away                                                                  |        |       |
| A-09                | Renew an invite, then cancel another one                                       | The renewed invite gets a new expiry date. Someone with a cancelled invite can't get in.             |        |       |
| A-10                | Change an Editor to an Owner, then back. Then remove them.                     | The role changes take effect. Once removed, they lose access straight away, even with the page open. |        |       |
| A-11 **(sad path)** | Try to remove or demote the **last** Owner                                     | You're stopped, with a message explaining why                                                        |        |       |
| A-12 **(sad path)** | Invite an invalid email, such as "abc"                                         | A clear error shows and nothing is saved                                                             |        |       |

### 2.3 Overview

| ID   | Steps                                                       | Expected result                                                                                                                       | Result | Notes |
| ---- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ------ | ----- |
| A-13 | Open the Overview as the Owner                              | "Needs attention" shows, along with sales figures (paid today, this month, active Members, passes ending this week) and a sales chart |        |       |
| A-14 | Open the Overview as the Editor                             | "Needs attention" shows, but no sales figures                                                                                         |        |       |
| A-15 | Remove a Product's Shopee Listing, then reopen the Overview | "Products missing Listings" shows up in Needs attention                                                                               |        |       |

### 2.4 Products & store links

| ID                  | Steps                                                                                             | Expected result                                                                                    | Result | Notes |
| ------------------- | ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------ | ----- |
| A-16                | Search Products, filter by Exam, and use "missing Listings"                                       | The list narrows. The S, L and T badges show which Marketplaces have a Listing.                    |        |       |
| A-17                | Add a Product with every field filled in, including photos, then drag the photos into a new order | It saves, the first photo becomes the cover, and it appears on the Website within seconds          |        |       |
| A-18                | Edit a Product's rating, number of ratings and units sold                                         | The "as of" date updates when you save                                                             |        |       |
| A-19                | Switch Coming Soon, Deal, "Available in app" and "Show on website" on and off                     | The Website changes to match each time                                                             |        |       |
| A-20 **(sad path)** | Delete a Product without typing the confirmation                                                  | Delete stays disabled. The dialog says Marketplace Listings aren't affected.                       |        |       |
| A-21 **(sad path)** | Leave the name empty, or put "price up to" below "price from", then save                          | A clear error shows, and your other edits are kept                                                 |        |       |
| A-22 **(sad path)** | Turn off Wi-Fi, edit a Product, then save                                                         | A "save failed" message shows and your edits are kept. Save again after reconnecting and it works. |        |       |

### 2.5 Pages & promo

| ID                  | Steps                                                                                              | Expected result                                                      | Result | Notes |
| ------------------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ------ | ----- |
| A-23                | On an Exam page, hide an optional section, edit some text, and save                                | The Website changes to match                                         |        |       |
| A-24                | Set the promo banner text, button, link and dates (today to next week)                             | The banner shows on Home (see W-10)                                  |        |       |
| A-25                | Edit an Exam page's search title, description and share image                                      | The search preview updates as you type                               |        |       |
| A-26 **(sad path)** | Enter a search title longer than 60 characters                                                     | It's refused, or flagged with guidance                               |        |       |
| A-27                | Edit the search title and description of Home, Products, Reviews, About and FAQ                    | They save, and the page's title in the browser tab changes           |        |       |
| A-28                | Edit the About text and photos                                                                     | About on the Website changes to match                                |        |       |
| A-29                | Set an Exam's Official Exam Date                                                                   | New Members choosing that Exam see this date filled in (see M-10)    |        |       |
| A-30                | As the Owner, add a new Exam with its board, page text and one Subject. Then add a Product for it. | The Exam appears on the Website once it has a Product                |        |       |
| A-31 **(sad path)** | Try to delete an Exam or Subject that has Products or content                                      | You're stopped. Deleting an unused one works.                        |        |       |
| A-32                | Check the "NOT ON SITE" note on an Exam with no Products                                           | It explains why the Exam isn't on the Website, with steps and a link |        |       |

### 2.6 Reviews & FAQs

| ID                  | Steps                                                                            | Expected result                                         | Result | Notes |
| ------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------- | ------ | ----- |
| A-33                | Add a Review with text, stars, Product, variation, Marketplace and helpful votes | The live preview matches, and it appears on the Website |        |       |
| A-34                | Pin 10 Reviews to Home                                                           | A warning says Home shows only the first 9              |        |       |
| A-35                | Filter Reviews by Exam, stars and pinned status, and search their text           | The list narrows                                        |        |       |
| A-36                | Add, edit, hide, reorder and delete FAQs, and attach a Review quote              | The FAQ page on the Website changes to match            |        |       |
| A-37 **(sad path)** | Type an FAQ answer longer than 400 characters                                    | You can't save it, and the character count shows        |        |       |

### 2.7 Settings (Owner)

| ID                  | Steps                                                | Expected result                                                              | Result | Notes |
| ------------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------- | ------ | ----- |
| A-38                | Change the contact email and a shop link, and save   | Every button and the footer update                                           |        |       |
| A-39 **(sad path)** | Enter a bad email or a link that isn't a web address | A clear error shows and nothing is saved                                     |        |       |
| A-40                | Update the trust figures                             | Home shows the new figures and the new "as of" date                          |        |       |
| A-41                | Enter the business name, address, TIN and VAT status | They show on new Payment Acknowledgements (see P-16)                         |        |       |
| A-42                | Open Settings → Activity and filter it               | Every change from this UAT is listed with who made it, what changed and when |        |       |

---

## 3. Member App

### 3.1 Before launch (`MEMBER_APP_LIVE` = false)

| ID                  | Steps                                                             | Expected result                                                              | Result | Notes |
| ------------------- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------- | ------ | ----- |
| M-01                | Browse the Website                                                | No Member App buttons, badges or "See plans" links show anywhere             |        |       |
| M-02 **(sad path)** | Sign in at `/app` as **Member B**, who isn't a Beta Tester        | The "Not open yet" screen shows                                              |        |       |
| M-03                | As the Owner, go to Users → Beta Testers and add Member B's email | Member B is listed                                                           |        |       |
| M-04                | Member B signs in again                                           | They get in. Free Preview works before any Access Pass.                      |        |       |
| M-05                | Remove Member B as a Beta Tester, then Member B reloads the page  | They're back on "Not open yet"                                               |        |       |
| M-06                | The Owner or Editor opens `/app`                                  | Staff always get in, and can open all Visible content without an Access Pass |        |       |

**Now set `MEMBER_APP_LIVE` = `true` and redeploy.**

| ID    | Steps                                                                                                                                                                               | Expected result                                                                                                                                                                                           | Result | Notes |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ----- |
| M-07  | Wait until the redeploy is **Ready** and **Current** in Vercel, then hard-refresh the Website (Ctrl+Shift+R, or Cmd+Shift+R on a Mac; on a phone, close the tab and open a new one) | "Sign in" shows in the menu and "Start reviewing" on Home. On Products, every Product marked "Available in app" shows a blue **"In app"** badge. That Product's page has an app section with "See plans". |        |       |
| M-07a | Open an Exam page, such as CE, before and after switching **On sale** on for one of that Exam's Plans (P-01)                                                                        | The Exam page's "See plans" section shows only once that Exam has a Plan on sale                                                                                                                          |        |       |

### 3.2 Joining

| ID                  | Steps                                              | Expected result                                                                  | Result | Notes |
| ------------------- | -------------------------------------------------- | -------------------------------------------------------------------------------- | ------ | ----- |
| M-08                | Sign in as **Member A** with Google                | The consent screen shows, with both boxes unticked                               |        |       |
| M-09 **(sad path)** | Try to continue without ticking both boxes         | You can't continue                                                               |        |       |
| M-10                | Tick both boxes, then pick an Exam                 | Its Official Exam Date is filled in and you can change it. The countdown starts. |        |       |
| M-11                | Add a second Target Exam, then switch between them | Switching works and each Exam keeps its own dashboard                            |        |       |
| M-12                | Edit one Target Exam's Exam Date                   | The countdown updates                                                            |        |       |
| M-13                | Remove a Target Exam, then add it back             | Its progress comes back                                                          |        |       |
| M-14 **(sad path)** | Try to remove your **last** Target Exam            | You're stopped                                                                   |        |       |

### 3.3 Home dashboard

| ID   | Steps                                                             | Expected result                                                                                           | Result | Notes |
| ---- | ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------ | ----- |
| M-15 | Open Home                                                         | Days left, Study Streak (current, best, last 7 days), progress per Subject and your 3 weakest Topics show |        |       |
| M-16 | Study a deck, a Reviewer PDF and a Lesson, then come back to Home | "Continue where you left off" shows each one, and they open where you stopped                             |        |       |

### 3.4 Library and studying

| ID                  | Steps                                                                                          | Expected result                                                                     | Result | Notes |
| ------------------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ------ | ----- |
| M-17                | Open Library without an Access Pass                                                            | Free Preview Topics open. Locked Topics show 🔒 "Unlock with {Exam} All-Access".    |        |       |
| M-18 **(sad path)** | Tap a locked Topic                                                                             | A lock screen shows with "See plans", not the content                               |        |       |
| M-19                | Study a deck: tap or press Space to flip, swipe or use the arrow keys to mark                  | Formulas, fractions, subscripts, Greek letters and images look right                |        |       |
| M-20                | Finish a deck                                                                                  | The summary shows ("X of Y got it · Z to review again"), and "Review the Z" works   |        |       |
| M-21                | Try to select and copy card text                                                               | You can't select it, and a watermark shows                                          |        |       |
| M-22                | Take a quiz: go back to an earlier question, then submit                                       | Score, missed questions, your answer, the right answer and the explanation all show |        |       |
| M-23                | Retake the quiz with a lower score                                                             | Your Best Score stays the same, and earlier attempts are listed                     |        |       |
| M-24                | Read a Reviewer PDF: zoom, turn pages, leave, then come back                                   | It reopens at your last page. Each page has your email and Member ID stamped on it. |        |       |
| M-25 **(sad path)** | Turn off Wi-Fi and turn a PDF page                                                             | "Page didn't load · Try again" shows, and it works after you reconnect              |        |       |
| M-26 **(sad path)** | Open a Topic with no content                                                                   | It says the content is still being prepared                                         |        |       |
| M-27 **(sad path)** | While a Member is studying a deck, the Editor hides it. The Member then goes to the next card. | It says the content is no longer available, and the Member's progress is kept       |        |       |

### 3.5 Devices

| ID   | Steps                                                                                                                                     | Expected result                                                                                                                                                                  | Result | Notes |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ----- |
| M-28 | Sign in as Member A on a phone, then on a computer                                                                                        | The phone shows "Session ended"                                                                                                                                                  |        |       |
| M-29 | On the phone, tap "Sign in on this device"                                                                                                | The phone is active again, and the computer shows "Session ended"                                                                                                                |        |       |
| M-30 | In a **private or incognito window** (or a browser that has never opened the Member App), sign in to the Admin as Staff, then open `/app` | The one-tap "Use the Member App on this device" screen shows, not a second Google sign-in. In a browser that is already your Active Device, you go straight in; that's expected. |        |       |
| M-31 | Using the Admin doesn't sign Staff out of the Member App                                                                                  | Both stay signed in                                                                                                                                                              |        |       |

### 3.6 Account, Support and privacy

| ID                  | Steps                                                                        | Expected result                                                                    | Result | Notes |
| ------------------- | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ------ | ----- |
| M-32                | Open Account                                                                 | Profile, Target Exams, what you agreed to (date and version) and Sign out all show |        |       |
| M-33                | Open Support                                                                 | The contact email and common questions show                                        |        |       |
| M-34                | Request a copy of your data                                                  | The request is confirmed. The Owner sees it in Users → Privacy Requests.           |        |       |
| M-35                | The Owner downloads that Member's data file and marks the request done       | The file downloads and the request shows Done                                      |        |       |
| M-36                | Ask to delete the account                                                    | A clear warning shows: removed within 30 days, paid access isn't refunded          |        |       |
| M-37                | The Owner deletes the account from the request after typing the confirmation | The account is gone and its Orders are kept, marked "Account deleted"              |        |       |
| M-38 **(sad path)** | Try to delete an account that has a **Pending** Order                        | It's blocked until the Order is no longer Pending                                  |        |       |

---

## 4. Admin: Member App content and Users

### 4.1 Member App content (Editor)

| ID                  | Steps                                                                                        | Expected result                                                                             | Result | Notes |
| ------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ------ | ----- |
| C-01                | Download the flashcard import template                                                       | A spreadsheet template downloads                                                            |        |       |
| C-02                | Import a Subject's flashcards (spreadsheet plus a zip of images)                             | A preview shows before anything saves. Topics are created, and the decks arrive **Hidden**. |        |       |
| C-03 **(sad path)** | Import a file with a bad row, such as a missing front or a broken formula                    | The exact row and cell are shown, and nothing saves                                         |        |       |
| C-04                | Re-import a Topic with **Replace** after changing one card                                   | Members keep their marks on the cards that didn't change                                    |        |       |
| C-05                | Import a quiz (choices A–D, correct answer, explanation)                                     | The preview shows. The quiz arrives Hidden.                                                 |        |       |
| C-06                | Edit, add, reorder and delete single cards and questions, using "Save & add next"            | The live formula preview works and the changes save                                         |        |       |
| C-07                | Set a quiz's passing score, shuffling and show-answers option                                | The Member App's quiz follows these settings                                                |        |       |
| C-08 **(sad path)** | Try to make an empty deck or quiz Visible                                                    | It's blocked                                                                                |        |       |
| C-09                | Mark a deck, quiz or Reviewer PDF as Free Preview                                            | Members without an Access Pass can open it                                                  |        |       |
| C-10                | In a Subject's Topics list, add, rename, reorder and delete an empty Topic                   | The changes save                                                                            |        |       |
| C-11 **(sad path)** | Try to delete a Topic that has content                                                       | It's blocked                                                                                |        |       |
| C-12                | Upload a large Reviewer PDF, leave the page, then come back                                  | It's processed in the background and shows up as a Draft                                    |        |       |
| C-13 **(sad path)** | Upload a password-protected PDF                                                              | It fails with "remove the password and upload again"                                        |        |       |
| C-14 **(sad path)** | Try to publish a Reviewer PDF without choosing a Topic                                       | It's blocked                                                                                |        |       |
| C-15                | Place a Reviewer PDF (creating a new Topic there), preview it, publish it, then unpublish it | Members see it while it's published and not after                                           |        |       |

### 4.2 Users (Owner)

| ID                  | Steps                                                                        | Expected result                                                                                              | Result | Notes |
| ------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ------ | ----- |
| U-01                | Search Users and filter by Active Pass, Expired, None and Staff              | The list narrows. Each row shows the Target Exam, pass end date, Active Device and role.                     |        |       |
| U-02                | Open a Member's page                                                         | Exam Dates, Access Passes, progress, device switch count, Orders and Courses show                            |        |       |
| U-03                | Grant Member A an Access Pass for an Exam they haven't picked, with a reason | Member A gets the pass and a notice, and the Exam is added to their Target Exams. The reason is in Activity. |        |       |
| U-04                | Extend that pass by 7 days                                                   | The end date moves by 7 days                                                                                 |        |       |
| U-05                | End the granted access, with a reason                                        | Only the unused granted days are removed. Any paid days stay.                                                |        |       |
| U-06 **(sad path)** | Try to grant without a reason                                                | It's blocked                                                                                                 |        |       |
| U-07                | Force-sign-out Member A's Active Device                                      | That device shows "Session ended"                                                                            |        |       |

---

## 5. Payments (PayMongo **test mode**)

### 5.1 Plans & prices (Owner)

| ID                  | Steps                                                                         | Expected result                                                           | Result | Notes |
| ------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ------ | ----- |
| P-01                | Open Plans & prices, and switch **On sale** on for one CE Plan                | The Member Plans page shows it (the preview matches)                      |        |       |
| P-02                | Create a new Plan (name, 30/90/180/365 days, price)                           | It saves                                                                  |        |       |
| P-03 **(sad path)** | Set a price of ₱0 or ₱100,000                                                 | It's refused (prices run from ₱1 to ₱99,999)                              |        |       |
| P-04 **(sad path)** | Mark two Plans "Best value", or two "On sale", for the same Exam and duration | It's refused                                                              |        |       |
| P-05 **(sad path)** | Try to delete a Plan that has had an Order                                    | It's blocked, and the message says to switch it off instead               |        |       |
| P-06                | Switch a Plan off after someone bought it                                     | It disappears from the Plans page. The buyer's Access Pass is unaffected. |        |       |

### 5.2 Buying a Plan (Member A)

| ID                  | Steps                                                                                          | Expected result                                                                                                                                                                  | Result | Notes |
| ------------------- | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ----- |
| P-07                | Open Plans                                                                                     | Each Plan shows its duration, price, per-month price, "Best value" tag, the exact end date, and whether it covers your Exam Date. A "TEST PAYMENTS · no real money" strip shows. |        |       |
| P-08                | Pick a method (QR Ph, GCash, Maya or Card), then Pay                                           | PayMongo's page opens on that method                                                                                                                                             |        |       |
| P-09                | Pay with a test card that succeeds                                                             | "Confirming payment" updates by itself, then access starts. Library content unlocks.                                                                                             |        |       |
| P-10                | Buy again while the pass is active                                                             | The new days are added to the current end date                                                                                                                                   |        |       |
| P-11                | Buy a Plan for an Exam you haven't added                                                       | That Exam is added to your Target Exams                                                                                                                                          |        |       |
| P-12 **(sad path)** | On PayMongo's page, tap cancel or back                                                         | You land on Plans with "Payment cancelled · you weren't charged"                                                                                                                 |        |       |
| P-13 **(sad path)** | Pay with a test card that gets declined, then retry on the same page with a card that succeeds | The decline shows on PayMongo. The retry goes through and access starts.                                                                                                         |        |       |
| P-14 **(sad path)** | Start a payment and leave without paying                                                       | The Order stays Pending, then turns Expired after 24 hours (or after "Check status with PayMongo")                                                                               |        |       |
| P-15                | Open Billing                                                                                   | The active pass and every Order (status, method, amount, reference) show                                                                                                         |        |       |
| P-16                | Open a Paid Order's Payment Acknowledgement and print it                                       | It shows the seller details from A-41 and says it's **not an official invoice**                                                                                                  |        |       |
| P-17                | Request the official invoice with a name, address and TIN                                      | The request saves, and the Order shows it was requested                                                                                                                          |        |       |
| P-18 **(sad path)** | Request an invoice with the TIN missing or badly formatted                                     | A clear error shows                                                                                                                                                              |        |       |
| P-19                | Check the Member's email inbox                                                                 | PayMongo's receipt arrived                                                                                                                                                       |        |       |
| P-20                | Wait until a pass has 7 days or fewer left (or grant a short pass)                             | A reminder banner shows, comparing the end date with your Exam Date                                                                                                              |        |       |
| P-21                | Let a pass end (or end it from the Admin)                                                      | Content locks, progress is kept, and "Renew access" shows                                                                                                                        |        |       |
| P-22                | Check that nothing renews by itself                                                            | No charge happens after a pass ends                                                                                                                                              |        |       |

### 5.3 Orders & payments (Owner)

| ID   | Steps                                                                                                | Expected result                                                                                          | Result | Notes |
| ---- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ------ | ----- |
| P-23 | Open Orders. Search by reference or email, and filter by status, method, dates and Plans vs Courses. | The list and stats update                                                                                |        |       |
| P-24 | Export the CSV                                                                                       | The filtered Orders download. TEST Orders are left out unless you ask for them.                          |        |       |
| P-25 | Open an Order                                                                                        | Timeline, PayMongo reference, "Check status with PayMongo" and an Admin-only note all show               |        |       |
| P-26 | Use "Invoice requested", then "Mark invoice sent"                                                    | The Member's Billing shows the invoice was sent                                                          |        |       |
| P-27 | Refund a whole Order **in the PayMongo dashboard**                                                   | That Order's days are removed from the pass, it's logged, and the Member gets an in-app notice           |        |       |
| P-28 | Partly refund an Order in PayMongo                                                                   | The refund is recorded on the Order, and the Member's access doesn't change                              |        |       |
| P-29 | Check Needs attention                                                                                | It lists pending payments, invoices to send, Orders paid after expiry, and payments for deleted accounts |        |       |
| P-30 | Check the sales figures                                                                              | They use Manila time, refunds are subtracted on the day they happen, and TEST Orders are left out        |        |       |

---

## 6. Video Courses

### 6.1 Building Courses (Editor)

| ID                  | Steps                                                               | Expected result                                                  | Result | Notes |
| ------------------- | ------------------------------------------------------------------- | ---------------------------------------------------------------- | ------ | ----- |
| V-01                | Create a Course with an Exam, Subject, description and cover        | It saves as Hidden                                               |        |       |
| V-02                | Add, rename, reorder and remove Modules. Move Lessons between them. | The order saves                                                  |        |       |
| V-03                | Upload an MP4 to a Lesson                                           | A progress bar and time left show, then "Processing", then Ready |        |       |
| V-04 **(sad path)** | Upload a file that isn't a video, or one over 4 GB                  | It's refused with a clear message                                |        |       |
| V-05 **(sad path)** | Try to publish a Lesson with no title or no ready video             | It's blocked                                                     |        |       |
| V-06                | Publish a Lesson                                                    | The Course can now be shown to Members                           |        |       |
| V-07                | Use "Replace video"                                                 | The new video plays, and the old one is removed                  |        |       |
| V-08 **(sad path)** | Delete a Lesson that Members have watched                           | The dialog says how many Members lose their saved position       |        |       |

### 6.2 Selling Courses (Owner)

| ID                  | Steps                                                                                  | Expected result                                              | Result | Notes |
| ------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------ | ------ | ----- |
| V-09                | On Plans & prices, set a Course as Sold separately with a price, and switch On sale on | It shows under "One-time purchases" on the Member Plans page |        |       |
| V-10                | Switch a Course between Included and Sold separately                                   | You're told how many Members it affects before it changes    |        |       |
| V-11                | Give Member A a Course from their Member page, then remove it                          | They gain the Course, then lose it                           |        |       |
| V-12 **(sad path)** | Try to delete a Course someone owns, or one an Order names                             | It's blocked                                                 |        |       |

### 6.3 Watching (Member A)

| ID                  | Steps                                                               | Expected result                                                                                                                             | Result | Notes |
| ------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------ | ----- |
| V-13                | Open Courses                                                        | Courses are grouped by Subject. Each says Owned, In your plan, or how to unlock it.                                                         |        |       |
| V-14                | Watch a Lesson partway, then open it on another device              | "You stopped here…" shows, and the video starts from that point                                                                             |        |       |
| V-15                | Watch to about 90%, or tap "Mark complete · next lesson →"          | The Lesson is marked done and the next one opens                                                                                            |        |       |
| V-16                | Check Home                                                          | Lesson counts show, and the last Lesson is in "Continue where you left off". Watching counts as a Study Day.                                |        |       |
| V-17                | Look at the video while it plays                                    | Your email and short Member ID drift across the video                                                                                       |        |       |
| V-18 **(sad path)** | Try a screen recording on a phone                                   | It's blocked or black where the phone supports blocking                                                                                     |        |       |
| V-19                | Open a locked Course's Lesson list and play its Free Preview Lesson | The preview plays, and the other Lessons stay locked                                                                                        |        |       |
| V-20                | Buy a Course with a test card                                       | "You own it for good. It never expires." shows. The Course card says "Owned · Watch". It appears on Billing with a Payment Acknowledgement. |        |       |
| V-21 **(sad path)** | Open the Plans page for a Course you already own                    | It shows "Owned · Watch", with no Pay button                                                                                                |        |       |
| V-22 **(sad path)** | While a video plays, sign in on another device                      | The video stops with "Session ended"                                                                                                        |        |       |
| V-23                | Refund the Course Order in PayMongo                                 | The Course is removed from the Member                                                                                                       |        |       |
| V-24                | After the Access Pass ends, open an included Course                 | It's locked, with progress kept and "Renew access"                                                                                          |        |       |
| V-25                | Hide a Course that Member A owns                                    | Member A can still watch it                                                                                                                 |        |       |

---

## 7. Phone and browser checks

| ID   | Steps                                                                                    | Expected result                                       | Result | Notes |
| ---- | ---------------------------------------------------------------------------------------- | ----------------------------------------------------- | ------ | ----- |
| X-01 | Run the main paths (Home → Product → Member App sign-in → study → buy) on Android Chrome | Everything works and fits the screen                  |        |       |
| X-02 | Do the same on iPhone Safari                                                             | Everything works and fits the screen                  |        |       |
| X-03 | Do the same on a computer in Chrome, then in Safari or Edge                              | Everything works                                      |        |       |
| X-04 | Use the Admin on a phone                                                                 | The menu drawer opens and the main screens are usable |        |       |

---

## Issues found

| #   | Test ID | What happened | Screenshot / link | Severity (Blocker / Major / Minor) | Status |
| --- | ------- | ------------- | ----------------- | ---------------------------------- | ------ |
| 1   |         |               |                   |                                    |        |
| 2   |         |               |                   |                                    |        |
| 3   |         |               |                   |                                    |        |

---

## Before going live (after UAT passes)

These aren't tests, but they must be done before real customers come in:

- [ ] Switch PayMongo to **live** keys and the **live** webhook secret, then redeploy
- [ ] Switch off the temporary password sign-in (`ADMIN_PASSWORD_SIGN_IN`) and the Supabase Email provider
- [ ] Remove the test Editor accounts and test Beta Testers
- [ ] Set the real prices, then switch On sale on for the Plans you want to sell
- [ ] Get the Terms of Use and Privacy Policy signed off
- [ ] Confirm `MEMBER_APP_LIVE` = `true` on Production

---

## Sign-off

|                      | Name | Signature | Date |
| -------------------- | ---- | --------- | ---- |
| Tested by            |      |           |      |
| Accepted by (client) |      |           |      |
| Developer            |      |           |      |

**Result:** ☐ Accepted ☐ Accepted with minor issues (listed above) ☐ Not accepted
