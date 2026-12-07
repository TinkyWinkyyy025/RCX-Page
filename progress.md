# Dev Progress Summary

RCX Group is a static site with 21 routes (including the unlinked `/rcxcard/` page); its browser icon uses the RCX Fit logo. It is live at `https://rcx-website.vercel.app/`. Build with `python3 build_site.py`; serve with `python3 -m http.server 8000 --directory dist`. The 14 brand profiles share `src/data/brand-data.json`, `src/components/brand_pages.py`, `brands.css`, and `brands.js`. Main-page heroes use responsive 80px desktop/45px mobile headings and 16px paragraphs. Brand hero locations appear in Find us. Brand descriptions use a uniform 1rem text style. Stories and awards are expanded; socials sit below headings; Find us is purple. Responsive layouts pass Chrome/WebKit at 320–2560px. Portfolio links directly to its overview, with a separate brand dropdown. Motion uses slower hero/section entrances, quick control feedback, and native page crossfades; reduced-motion remains static. Shared footer uses `src/components/h-footer.html`, `footer.css`, `src/data/footer-data.json`; group social/legal URLs remain pending. The Contact Us and Join Us forms email from `rcxgroup.rhombus@gmail.com` with readable HTML notifications, a plain-text fallback, and a private Cloudflare R2 résumé copy. General, Partnership and Media go to Kent. Job and Community Hiring go to Thanuja with Kent copied. All enquiries copy the sender mailbox. Job uploads have a 60-second browser timeout. Publuu works. Only supplied Gotham Medium is valid. Deployment is direct from local files; GitHub main tracks the current site. Live image references use matching WebP assets with display settings preserved. Join Us benefit cards now show benefit names as white headings above their original descriptions. Next: News/articles and the Contact hero.

# Recent Work (last 3 dates)

## 2026-12-07

- Restored five source images and rebuilt the site from a GitHub checkout. All 21 routes and both mocked form submissions passed mobile Chrome checks.

- Submitted live Join Us test E7C4 with a synthetic PDF. Gmail SMTP accepted the notification for Thanuja, Kent and RCX Gmail. The private R2 download matched the uploaded file byte for byte. Mailbox receipt requires a separate check.

- Deployed the new To and CC routes to 100% of traffic in Worker version `4f9ee274-8be8-4882-a1b9-64effa703244`. Six mock SMTP tests cover the five routes, message headers, résumé and R2 bytes, and retry after a rejected CC address. Missing-résumé validation passed.

- Switched the live Gmail sender to `rcxgroup.rhombus@gmail.com` using `RCX_GMAIL_APP_PASSWORD` in Worker version `ec736ca4-d05d-4123-bbe8-c58cadcd10ec`. A preview job enquiry reached the `+3` Gmail alias with the confirmed From address and PDF attachment. The private R2 copy matched the test PDF byte for byte. The HTML email template was preserved.

## 2026-12-03

- Deployed the HTML enquiry email card in Worker version `d78b37b7-6b59-44d1-b39e-90b7a53394f8`. Verified mobile and desktop rendering, a plain-text fallback and byte-exact attachment encoding. A synthetic job enquiry reached Gmail with blue labels, clickable email and phone fields, a PDF attachment and its private R2 reference.

- Published the Gmail/R2 form fix in `dpl_4UeMCmfk9jrws4h3E674Xacb2cHE` by updating the two enquiry pages and shared script from the current production release. Playwright verified the extended upload window and a synthetic production submission reached Gmail with the PDF attached and a matching private R2 copy.

- Published the current Dancing Fish hero image in deployment `dpl_B4JoAMhy3w1quDypZ4tJKan1FHy7`; mobile and desktop page checks passed.

- Updated Dancing Fish gallery to its six remaining photos in filename order; published `dpl_BSdJcTxNaTbxEqBbapntkKa5EHEK` after mobile and desktop gallery checks.

- Sorted Picaro and TapTap gallery photos by filename and published deployment `dpl_84sQQBM4tYRALpGxMHefbdtZBpVq`; browser QA checked the order and previews.

- Updated Picaro and TapTap gallery lists to match their revised folders (7 and 3 photos). Local mobile Playwright checks passed. Published album-only deployment `dpl_6E7f6QhhdYJ398i3MAV9nuSvYXkY` and verified all live images and both galleries.

## 2026-12-02

- Live Gmail QA passed for all five aliases (test reference `01adcf76`). Confirmed the job email in Gmail with its PDF attached, and verified the same 5 MiB PDF byte for byte from private R2. The first 18-second test timed out; the idempotent retry completed in 19.4 seconds. Vercel remains staged.

- Switched the sender and five recipient aliases to Gmail, added actual résumé attachments with a private R2 copy, and deployed Cloudflare Worker version `8f738e09-ad6a-4a3a-83b9-054597faea0e`. Mock SMTP verified all routes, exact 5 MiB attachment bytes and retry handling; Wrangler local runtime reached Gmail over TLS. Live release awaits `GMAIL_APP_PASSWORD` and delivery QA.

- Created private R2 bucket `rcx-resumes` and deployed `rcx-enquiries` to `rcx-enquiries.age-main.workers.dev` using the selected Cloudflare account. Staged Vercel deployment `9iTpvtnBUo7p1krVbSQr63TUQC2h` and verified both form actions. The Worker stored and served back a synthetic résumé from R2. The original Resend test was rejected because runningmen.my was unverified in that workspace.
