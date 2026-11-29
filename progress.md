# Dev Progress Summary

RCX Group is a static site with 21 routes (including the unlinked `/rcxcard/` page); its browser icon uses the RCX Fit logo. It is live at `https://rcx-website.vercel.app/`. Build with `python3 build_site.py`; serve with `python3 -m http.server 8000 --directory dist`. The 14 brand profiles share `src/data/brand-data.json`, `src/components/brand_pages.py`, `brands.css`, and `brands.js`. Main-page heroes use responsive 80px desktop/45px mobile headings and 16px paragraphs. Brand hero locations appear in Find us. Brand descriptions use a uniform 1rem text style. Stories and awards are expanded; socials sit below headings; Find us is purple. Responsive layouts pass Chrome/WebKit at 320–2560px. Portfolio links directly to its overview, with a separate brand dropdown. Motion uses slower hero/section entrances, quick control feedback, and native page crossfades; reduced-motion remains static. Shared footer uses `src/components/h-footer.html`, `footer.css`, `src/data/footer-data.json`; group social/legal URLs remain pending. Shared enquiry forms use `src/components/forms.py`, `forms.css`, `site.js`; Web3Forms recipient and paid attachment entitlement remain unverified, and QA uses mocks. Publuu works. Only supplied Gotham Medium is valid. Deployment is direct from local files; GitHub main tracks the current site. Live image references use matching WebP assets with display settings preserved. Join Us benefit cards now show benefit names as white headings above their original descriptions. Next: News/articles, Contact hero, careers file upload, and live form delivery verification.

# Recent Work (last 3 dates)

## 2026-11-29

- Updated the SnoozeKL @ Kepong Gi Square telephone number to 018-256 8999.

- Added the HQ staff applicability note below the Join Us benefits grid; verified at mobile and desktop widths and published deployment `dpl_5TEeCCY6AD5NLvfbemVVQhJKjgNk`.

- Updated Join Us benefit cards to use each benefit name as the white heading, removing the separate gold label and former headline while preserving descriptions. Published deployment `dpl_DgafndXq5VNGzMCE8vEKm4R2ZYSh` and verified all eight headings on the live page.

## 2026-11-23

- Published the replacement Rama V hero image in `dpl_DZiLRbnjhZTsAbKKVubCtXXWfADy`. Live image bytes match the supplied file; mobile/desktop browser checks passed with centered cover positioning.

- Added the supplied shareholder privileges page at `/rcxcard/`, omitted from navigation; added Japan filter and local card image. Published `dpl_FxYGyfK6MGeWuTsPge7Z1SfKRXFF`; live Playwright checks passed at four widths, including filters and language controls. Route is not access-controlled.

- Renamed Beer Factory Penang to Raja Uda and added Summerton with supplied Google Maps and Waze links. Published `dpl_89ZNpwdCgKL7zSLsSqjoEf9gdyNp`; live mobile/desktop location checks passed.

- Published 13 updated brand headings and the seven-photo Beer Factory gallery in `dpl_2X8JqmFXH9JNmgQEhhq9NBa7qt1Y`. Mobile/desktop gallery and heading checks passed; 13 live pages and seven photos matched the tested build.

- Published the updated eight-photo Rama V gallery, with the new image first and existing profile hero preserved, in `dpl_FKzT7BSEf1DuBCABcJyKBZRAPNqG`. Live page and images matched the tested build; gallery navigation passed mobile and desktop checks.

- Published the refreshed 12-photo Common Space gallery and TAP TAP story in `dpl_ETGSbqZjFa9sXJ3TNDHyweDzGi98`. All gallery photos and navigation passed local/live mobile and desktop checks; both live pages and all 12 photos matched the tested build. Removed stale gallery entries 13 and 14.

- Published the replaced Common Space profile hero WebP with existing centered cover settings. Verified the staged and live image bytes and mobile/desktop browser rendering; promoted `dpl_3c3J4NM9ytkmNK6R42n47UaXunnZ`.

## 2026-11-20

- Transferred `rcx-website` to TinkyAndrew Team; project ID and `rcx-website.vercel.app` domain retained, and Home/Contact/Join returned HTTP 200. Updated local Vercel team link and deploy instructions. Verified the current CLI login can access the project in its new team.

- Replaced Contact Us and Join Us forms with a shared enquiry section, dynamic subjects and conditional resume upload; removed footer fax. Mocked Chrome/WebKit checks passed. Published as `dpl_2VULuFWcwPykoxJ3mT2DCyC4j6Xe` at user request; live pages/assets match tested build. Existing Web3Forms key’s recipient and paid attachment entitlement are unverified; real routing/delivery still needs account confirmation.

- Changed the Home Taste & ID section to deep purple (`#3E2A6E`), improved description contrast, and removed the Let’s Come Together section. Chrome and WebKit passed layout checks at four widths; the flipbook embed remains. Promoted deployment `dpl_GMW2fu6qvJejpc4eNq2sBTrHL1Di` and verified the live Home page matches the tested build.

- Updated About Us and Join Us hero copy as requested. Chrome and WebKit passed mobile/desktop checks; staged and promoted `dpl_A29EBanFVNaEA33ZTX72qmk9EHrD`, and both live pages matched the tested build.
