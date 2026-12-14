# Put PixelCrush online: step by step

This takes about 45 minutes the first time. You need:

- this GitHub repository (you have it),
- a free **Cloudflare** account (hosting, runs the site),
- a free **Gumroad** account (takes the payments and sends license keys).

You don't need to install anything on your computer for this part. Everything is clicks in a browser.

> Screens change from time to time. If a button has a slightly different name, look for the closest match. The names that matter (`GAMES`, `GUMROAD_URL`, and so on) must be typed exactly as written here.

---

## Part A: Gumroad (the payment)

1. Go to **gumroad.com** and sign up.
2. Set up your payouts so you get paid: **Settings** → **Payments**, add your bank or PayPal.
3. Create the product: **Products** → **New product**.
   - Name: `PixelCrush Loyalty Test` (or anything you like).
   - Type: **Digital product**.
   - Price: **12** (US dollars). If you choose another price, also change it in step D2 below.
   - Click **Next** / **Customize**.
4. Turn on license keys for this product. In the product editor open the **Content** tab, click **Insert** and choose **License key**. (Older Gumroad screens show a checkbox called **Generate a unique license key per sale** instead: tick it.)
5. Find the **product ID**. Click the license key block you just added (or look right next to the checkbox). Gumroad shows a `product_id`, a code that looks like `SDGgCnivv6gTTHfVRfUBxQ==`. **Copy it into a note.** This is your `GUMROAD_PRODUCT_ID`.
6. In the **Content** tab, add a short text above the license key so buyers know what to do:
   > Thank you! Go back to the PixelCrush tab: your test unlocks by itself in a few seconds. If it doesn't, copy the license key below and paste it into the "Paste your license key" box.
7. Click **Publish**.
8. Copy the product's public link (it looks like `https://yourname.gumroad.com/l/abcde`). **Put it in your note.** This is your `GUMROAD_URL`.
9. Make up a long secret password for the automatic unlock, for example 30 random letters and numbers. **Put it in your note.** This is your `GUMROAD_PING_SECRET`. Don't use it anywhere else.

You'll come back to Gumroad once more in Part E, after the site is online.

---

## Part B: Cloudflare storage (where the tests are saved)

1. Go to **dash.cloudflare.com** and sign up (free plan is fine to start).
2. In the left menu open **Storage & Databases** → **Workers KV** (on some screens: **Workers & Pages** → **KV**).
3. Click **Create** / **Create a namespace**.
4. Name it `pixelcrush-games` and click **Add** / **Create**.

---

## Part C: Cloudflare Pages (the website)

1. In the left menu click **Workers & Pages**.
2. Click **Create** (or **Create application**), then choose the **Pages** tab, then **Connect to Git** / **Import an existing Git repository**.
3. Choose **GitHub**, sign in, and allow Cloudflare to see the repository **lovegift**. Select it and click **Begin setup**.
4. Fill in the setup page:
   - **Project name:** `pixelcrush` (this becomes `pixelcrush.pages.dev`; pick another name if it's taken).
   - **Production branch:** `claude/adoring-faraday-a7lolr` (all the code is on this branch).
   - **Framework preset:** `None`.
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - Open **Environment variables (advanced)** and add one: name `NODE_VERSION`, value `22`.
5. Click **Save and Deploy**. Wait 1–3 minutes until it says **Success**.
6. Connect the storage from Part B:
   1. Open your Pages project → **Settings** → **Bindings** (on older screens: **Settings** → **Functions** → **KV namespace bindings**).
   2. Click **Add** → **KV namespace**.
   3. **Variable name:** `GAMES` (capital letters, exactly).
   4. **KV namespace:** `pixelcrush-games`.
   5. Click **Save**. If the screen asks about **Production** and **Preview**, add it to both.
7. Add the payment settings:
   1. Still in **Settings**, open **Variables and Secrets** (older screens: **Environment variables**).
   2. Click **Add** and add these, one by one, for **Production**:

      | Name | Type | Value |
      | --- | --- | --- |
      | `GUMROAD_URL` | Text | your product link from A8 |
      | `GUMROAD_PRODUCT_ID` | Text | the product ID from A5 |
      | `GUMROAD_PING_SECRET` | Secret | the password from A9 |
      | `TEST_LICENSE_KEY` | Secret | a long made-up key, e.g. `TEST-` + 20 random letters (see the note below) |

   3. Click **Save**.
8. Settings only apply to new deployments, so redeploy: **Deployments** tab → the three dots (**⋯**) next to the latest deployment → **Retry deployment**. Wait for **Success**.
9. Open `https://pixelcrush.pages.dev` (your project name). The landing page with the playing demo should appear.

> **About `TEST_LICENSE_KEY`:** anyone who types this key unlocks a test for free, as many times as they like. It's handy for testing, for support, and for giving free tests to creators. Keep it secret. If it ever leaks, change it in step C7 and redeploy.

---

## Part D: Your details in the code

You can edit files directly on GitHub; Cloudflare rebuilds the site by itself after every change (about 2 minutes).

1. On github.com open the repository, switch the branch selector (top left of the file list) to `claude/adoring-faraday-a7lolr`, and open `src/site/brand.ts`.
2. Click the **pencil** icon (Edit). Change:
   - `CONTACT_EMAIL` to the email where people can reach you for refunds and deletion requests. **This one is required:** the privacy policy and refund page show it.
   - `PRICE` only if your Gumroad price is not $12 (write it with the currency sign, e.g. `'$9'`).
   - `REFUND_DAYS` if you want a refund window other than 14 days.
3. Click **Commit changes** → **Commit changes**.
4. Read the **Privacy**, **Terms** and **Refund** pages on your site (links at the bottom). They describe exactly what this site stores, but they were not written by a lawyer: have someone qualified check them for your country before you sell.

---

## Part E: Automatic unlock (Gumroad Ping)

Without this, buyers paste their license key by hand (that works too). With it, the test unlocks by itself a few seconds after payment.

1. In Gumroad open **Settings** → **Advanced**.
2. In the **Ping** field paste (with your own site address and the password from A9):

   ```
   https://pixelcrush.pages.dev/api/gumroad-ping?secret=YOUR-PASSWORD-FROM-A9
   ```

3. Click **Update settings** / **Save**.

---

## Part F: Test everything before you share it

1. **Free test, no payment:** open your site → **Make your test** → fill it in → on step 4 type your `TEST_LICENSE_KEY` into **Paste your license key** → **Unlock**. Copy the link, open it on your phone, play it, and watch **Open my results page** fill up live on your computer.
2. **Real payment, without spending money:** in Gumroad go to **Checkout** → **Discounts**, create a code `LAUNCHTEST` for **100% off**, limited to **3 uses**. Make a new test on your site, click **Unlock for $12**, buy with the code. The page should unlock by itself (Part E), and the receipt email should show a license key. **Delete the code afterwards.**
3. **Arabic:** tap **العربية** in the top bar and make a short test in Arabic. Check that the link preview in WhatsApp shows the Arabic title.
4. **Link preview:** send a test link to yourself on WhatsApp and Instagram. You should see the pixel couple under a **LOYALTY TEST** banner.
5. **Phones:** play one test on an iPhone (Safari) and one on Android (Chrome), with the sound on.

---

## Part G: Optional extras

- **Your own domain** (e.g. `pixelcrush.love`): Pages project → **Custom domains** → **Set up a custom domain**, and follow the steps. You can buy a domain inside Cloudflare (**Domain Registration**). After it works, update the Gumroad Ping address (Part E) to the new domain.
- **Before a big push (Valentine's week), upgrade Cloudflare to Workers Paid ($5/month):** dashboard → **Workers & Pages** → **Plans**. The free plan allows 1,000 saves a day. Each test that someone plays uses about 9 saves (the live results), and creating one uses about 4. So the free plan handles roughly 75–100 played tests a day, and if you go over, results stop updating until the next day. The paid plan includes a million saves a month.

---

## If something goes wrong

| What you see | What to do |
| --- | --- |
| The build fails on Cloudflare | Check the build command is `npm run build`, the output is `dist`, and `NODE_VERSION` is `22`. Then **Retry deployment**. |
| "Payments are not set up yet" | `GUMROAD_URL` or `GUMROAD_PRODUCT_ID` is missing. Add it (C7) and redeploy (C8). |
| Making a test shows an error, or links say "not found" | The `GAMES` binding is missing or misspelled (C6). Fix it and redeploy. |
| "This license key wasn't found" for a real purchase | `GUMROAD_PRODUCT_ID` is wrong. Copy it again from Gumroad (A5). |
| Paid, but the page doesn't unlock by itself | Check the Ping address and password (Part E). The buyer can always paste the key instead. |
| A buyer got a refund | Refund in Gumroad. The test stays unlocked until you lock it by hand: Cloudflare → **Workers KV** → `pixelcrush-games` → find the key `g:` + the test ID (the last part of the test link, e.g. `g:aL2XV62kUZwG`) → **Edit** → change `"paid":true` to `"paid":false` → **Save**. |
