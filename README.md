# Taliko Site

Static Privacy Policy, Support, and overview pages for Taliko, served by GitHub Pages at https://talikoapp.com.

## Publishing
1. In GitHub repo Settings → General → Danger Zone, change visibility from **Private** to **Public**.
2. In Settings → Pages, set Source to **Deploy from a branch** (`main` / `/ (root)`).
3. Keep the `CNAME` file. It tells GitHub Pages to use `talikoapp.com`. In Settings → Pages, check that the custom domain shows `talikoapp.com`, then turn on **Enforce HTTPS**.
4. Use these URLs in App Store Connect:
   - Privacy Policy URL: https://talikoapp.com/privacy.html
   - Support URL: https://talikoapp.com/support.html

## Food data
The support page and the app link to the `food-data-2026-10-28` release of this repo. It holds the Open Food Facts extract used in Taliko, free under the Open Database License (ODbL). Keep that release up for as long as the app or the site links to it.
