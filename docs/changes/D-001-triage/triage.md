# D-001-triage: the 131 non-matching screenshot captures, by cause

Record for slice D-001a. Generated once from `results.json` of the labelled
run on PR #82; not regenerated. Group definitions (T1 to T6), evidence and
dispositions are in `plan.md` section 2a.

## Provenance

- **Run used:** 45011091504 (2026-11-22, PR #82, labelled `screenshots`, after
  the GAP-05 register entries): 85 match, 125 differs, 4 error, 2 unstable,
  18 absent-accepted (234 captures).
- **Run D-001 cites:** 44538086421 (2026-11-19, 126 differing), before GAP-05.
  This triage uses the later run. D-001f's closing note names the run it
  closes on.
- **Artifact:** `screenshot-parity`, id 14751977020, expires
  2027-02-20T10:10:10Z
  (`gh api repos/{owner}/{repo}/actions/artifacts/14751977020 --jq .expires_at`,
  checked 2026-12-02, `expired=false`).
- **Commands:**
  - `gh run download 45011091504 -n screenshot-parity -D <scratch>`
  - A `node` script (not committed) that reads `results.json` `.results`, keeps
    each entry whose status is not `match` or `absent-accepted`, and prints
    browser, width, new path, status, `sizeMismatch ? imageHeight :
    differentPixels`, and `problems`. Group rule: status `error`/`unstable` -> T6;
    `/about` -> T3; `/`, `/contact`, `/news`, `/careers`, `/careers/apply` -> T4;
    partner pages -> T1 at 0 px, else T2; services pages -> T1 at 0 px, else T5.
    "Also" marks a capture of another group that also has a one-sided image.
- The problem text is the run's own text ("loaded on only one side"), from
  before the D-001a message change. For a capture with more than three problems
  the first three are shown and the count given.

## Counts

| Group | Primary captures | Disposition |
| --- | --- | --- |
| T1 broken reference images | 31 (all "differs, 0 px"); 47 more carry a one-sided image as a secondary cause | D-001b (O-1 (a)) |
| T2 partner hero | 22 | D-001d, re-measured after D-001b |
| T3 `/about` team cards | 9 | D-001c |
| T4 page heights | 43 | D-001e (34), D-001e2 (`/careers/apply`, 9) |
| T5 services pages | 20 | D-001d |
| T6 instability | 6 | D-001f |
| **Total** | **131** (125 differs + 4 error + 2 unstable) | |

**Finding for D-001b and D-001c (local run with the D-001a message,
chromium only, 2026-12-02).** All nine `/about` captures also report images
40-45 (team cards) as one-sided. The new message names the side: the old page
renders the team photos from `assets/uploads/`, not from `assets/team/`, and
these six files are also missing from the reference branch:

```
/about  did not load on the old page: /assets/uploads/1786631263690-headsss-for-the-website-01.webp
/about  did not load on the old page: /assets/uploads/1786631301742-headsss-for-the-website-02.webp
/about  did not load on the old page: /assets/uploads/1786631398708-headsss-for-the-website-03.webp
/about  did not load on the old page: /assets/uploads/1786631359904-headsss-for-the-website-04.webp
/about  did not load on the old page: /assets/uploads/1786631464473-headsss-for-the-website-05.webp
/about  did not load on the old page: /assets/uploads/1786631523968-headsss-for-the-website-06.webp
```

So T1 covers 12 missing reference files, not the six that plan section 2a and
O-1 name. The local run confirms that the other six are old-side failures on the
pages the plan lists (`/`, `/partners`, the five partner pages,
`/services/enterprise-software`). No new-side image failed. The `/about` card
width (T3) may in part come from the broken-image boxes on the old side, as the
plan already suspects for T2. The architect should take this into account for
D-001b and D-001c. O-1 was answered for six files only.

## Captures

Size: "size (new image N px tall)" is a page-height mismatch; `imageHeight` is
the stored height.

| # | Group | Also | Page (new) | Browser | Width | Status | Pixels / size | Problems |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | T1 |  | /partners | chromium | 1440 | differs | 0 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (5 problems) |
| 2 | T1 |  | /partners | chromium | 768 | differs | 0 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (5 problems) |
| 3 | T1 |  | /partners | firefox | 1440 | differs | 0 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (5 problems) |
| 4 | T1 |  | /partners | firefox | 768 | differs | 0 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (5 problems) |
| 5 | T1 |  | /partners | firefox | 390 | differs | 0 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (5 problems) |
| 6 | T1 |  | /partners | webkit | 768 | differs | 0 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (5 problems) |
| 7 | T1 |  | /partners | webkit | 390 | differs | 0 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (5 problems) |
| 8 | T1 |  | /partners/efinance | chromium | 1440 | differs | 0 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (4 problems) |
| 9 | T1 |  | /partners/efinance | chromium | 768 | differs | 0 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (4 problems) |
| 10 | T1 |  | /partners/efinance | firefox | 1440 | differs | 0 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (4 problems) |
| 11 | T1 |  | /partners/efinance | firefox | 768 | differs | 0 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (4 problems) |
| 12 | T1 |  | /partners/efinance | webkit | 390 | differs | 0 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (4 problems) |
| 13 | T1 |  | /partners/huawei | chromium | 1440 | differs | 0 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (4 problems) |
| 14 | T1 |  | /partners/huawei | firefox | 1440 | differs | 0 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (4 problems) |
| 15 | T1 |  | /partners/huawei | firefox | 768 | differs | 0 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (4 problems) |
| 16 | T1 |  | /partners/huawei | webkit | 390 | differs | 0 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (4 problems) |
| 17 | T1 |  | /partners/microsoft | chromium | 1440 | differs | 0 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (4 problems) |
| 18 | T1 |  | /partners/microsoft | chromium | 768 | differs | 0 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (4 problems) |
| 19 | T1 |  | /partners/microsoft | firefox | 1440 | differs | 0 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (4 problems) |
| 20 | T1 |  | /partners/microsoft | firefox | 768 | differs | 0 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (4 problems) |
| 21 | T1 |  | /partners/microsoft | webkit | 390 | differs | 0 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (4 problems) |
| 22 | T1 |  | /partners/nexthink | chromium | 1440 | differs | 0 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (4 problems) |
| 23 | T1 |  | /partners/nexthink | chromium | 768 | differs | 0 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (4 problems) |
| 24 | T1 |  | /partners/nexthink | firefox | 1440 | differs | 0 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (4 problems) |
| 25 | T1 |  | /partners/nexthink | firefox | 768 | differs | 0 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (4 problems) |
| 26 | T1 |  | /partners/nexthink | webkit | 390 | differs | 0 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (4 problems) |
| 27 | T1 |  | /partners/vodafone | chromium | 1440 | differs | 0 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (4 problems) |
| 28 | T1 |  | /partners/vodafone | chromium | 768 | differs | 0 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (4 problems) |
| 29 | T1 |  | /partners/vodafone | firefox | 1440 | differs | 0 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (4 problems) |
| 30 | T1 |  | /partners/vodafone | firefox | 768 | differs | 0 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (4 problems) |
| 31 | T1 |  | /partners/vodafone | webkit | 390 | differs | 0 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (4 problems) |
| 32 | T2 | T1 | /partners | webkit | 1440 | differs | 224 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (5 problems) |
| 33 | T2 | T1 | /partners/efinance | chromium | 390 | differs | 16065 px | image 2 (img) box 78.0,536.8 300.0x120.0 is 51.4,536.8 287.2x120.0 on the new page; image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; ... (5 problems) |
| 34 | T2 | T1 | /partners/efinance | firefox | 390 | differs | 16017 px | image 2 (img) box 78.0,536.8 300.0x120.0 is 51.4,536.8 287.2x120.0 on the new page; image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; ... (5 problems) |
| 35 | T2 | T1 | /partners/efinance | webkit | 1440 | differs | 112 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (4 problems) |
| 36 | T2 | T1 | /partners/efinance | webkit | 768 | differs | 600 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (4 problems) |
| 37 | T2 | T1 | /partners/huawei | chromium | 768 | differs | 25 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (4 problems) |
| 38 | T2 | T1 | /partners/huawei | chromium | 390 | differs | 85596 px | image 2 (img) box 111.3,525.2 300.0x120.0 is 51.4,536.8 287.2x120.0 on the new page; image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; ... (5 problems) |
| 39 | T2 | T1 | /partners/huawei | firefox | 390 | differs | 86483 px | image 2 (img) box 111.3,525.2 300.0x120.0 is 51.4,536.8 287.2x120.0 on the new page; image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; ... (5 problems) |
| 40 | T2 | T1 | /partners/huawei | webkit | 1440 | differs | 412 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (4 problems) |
| 41 | T2 | T1 | /partners/huawei | webkit | 768 | differs | 600 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (4 problems) |
| 42 | T2 | T1 | /partners/microsoft | chromium | 390 | differs | 89915 px | image 2 (img) box 153.0,525.2 300.0x120.0 is 51.4,536.8 287.2x120.0 on the new page; image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; ... (5 problems) |
| 43 | T2 | T1 | /partners/microsoft | firefox | 390 | differs | 91160 px | image 2 (img) box 153.0,525.2 300.0x120.0 is 51.4,536.8 287.2x120.0 on the new page; image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; ... (5 problems) |
| 44 | T2 | T1 | /partners/microsoft | webkit | 1440 | differs | 112 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (4 problems) |
| 45 | T2 | T1 | /partners/microsoft | webkit | 768 | differs | 600 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (4 problems) |
| 46 | T2 | T1 | /partners/nexthink | chromium | 390 | differs | 86020 px | image 2 (img) box 103.0,525.2 300.0x120.0 is 51.4,536.8 287.2x120.0 on the new page; image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; ... (5 problems) |
| 47 | T2 | T1 | /partners/nexthink | firefox | 390 | differs | 87569 px | image 2 (img) box 103.0,525.2 300.0x120.0 is 51.4,536.8 287.2x120.0 on the new page; image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; ... (5 problems) |
| 48 | T2 | T1 | /partners/nexthink | webkit | 1440 | differs | 112 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (4 problems) |
| 49 | T2 | T1 | /partners/nexthink | webkit | 768 | differs | 600 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (4 problems) |
| 50 | T2 | T1 | /partners/vodafone | chromium | 390 | differs | 81891 px | image 2 (img) box 78.0,525.2 300.0x120.0 is 51.4,536.8 287.2x120.0 on the new page; image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; ... (5 problems) |
| 51 | T2 | T1 | /partners/vodafone | firefox | 390 | differs | 83357 px | image 2 (img) box 78.0,525.2 300.0x120.0 is 51.4,536.8 287.2x120.0 on the new page; image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; ... (5 problems) |
| 52 | T2 | T1 | /partners/vodafone | webkit | 1440 | differs | 412 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (4 problems) |
| 53 | T2 | T1 | /partners/vodafone | webkit | 768 | differs | 600 px | image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; image 4 (img) loaded on only one side; ... (4 problems) |
| 54 | T3 | T1 | /about | chromium | 1440 | differs | 44163 px | image 40 (img) box 87.2,3675.5 330.8x403.2 is 87.2,3675.5 322.0x403.2 on the new page; image 40 (img) loaded on only one side; image 41 (img) box 436.0,3675.5 330.8x403.2 is 427.2,3675.5 322.0x403.2 on the new page; ... (12 problems) |
| 55 | T3 | T1 | /about | chromium | 768 | differs | 35024 px | image 40 (img) box 12.0,4524.8 262.6x320.0 is 12.0,4524.8 248.0x320.0 on the new page; image 40 (img) loaded on only one side; image 41 (img) box 286.6,4524.8 262.6x320.0 is 272.0,4524.8 248.0x320.0 on the new page; ... (12 problems) |
| 56 | T3 | T1 | /about | chromium | 390 | differs | 3126 px | image 40 (img) loaded on only one side; image 41 (img) loaded on only one side; image 42 (img) loaded on only one side; ... (6 problems) |
| 57 | T3 | T1 | /about | firefox | 1440 | differs | 43000 px | image 40 (img) box 87.2,3675.7 330.8x403.2 is 87.2,3675.7 322.0x403.2 on the new page; image 40 (img) loaded on only one side; image 41 (img) box 436.0,3675.7 330.8x403.2 is 427.2,3675.7 322.0x403.2 on the new page; ... (12 problems) |
| 58 | T3 | T1 | /about | firefox | 768 | differs | 34119 px | image 40 (img) box 12.0,4525.1 262.6x320.0 is 12.0,4525.1 248.0x320.0 on the new page; image 40 (img) loaded on only one side; image 41 (img) box 286.6,4525.1 262.6x320.0 is 272.0,4525.1 248.0x320.0 on the new page; ... (12 problems) |
| 59 | T3 | T1 | /about | firefox | 390 | differs | 2683 px | image 40 (img) loaded on only one side; image 41 (img) loaded on only one side; image 42 (img) loaded on only one side; ... (6 problems) |
| 60 | T3 | T1 | /about | webkit | 1440 | differs | 13313 px | image 40 (img) loaded on only one side; image 41 (img) loaded on only one side; image 42 (img) loaded on only one side; ... (6 problems) |
| 61 | T3 | T1 | /about | webkit | 768 | differs | 5137 px | image 40 (img) loaded on only one side; image 41 (img) loaded on only one side; image 42 (img) loaded on only one side; ... (6 problems) |
| 62 | T3 | T1 | /about | webkit | 390 | differs | 2582 px | image 40 (img) loaded on only one side; image 41 (img) loaded on only one side; image 42 (img) loaded on only one side; ... (6 problems) |
| 63 | T4 | T1 | / | chromium | 768 | differs | size (new image 9573 px tall) | image 2 (img.trust-item__logo) box 0.0,3968.1 82.8x33.0 is 0.0,3966.1 82.8x33.0 on the new page; image 3 (img.trust-item__logo) box 140.4,3962.1 87.9x33.0 is 140.4,3960.1 88.0x33.0 on the new page; image 4 (img.trust-item__logo) box 285.8,3956.1 90.3x45.0 is 286.0,3954.1 90.3x45.0 on the new page; ... (57 problems) |
| 64 | T4 | T1 | / | chromium | 390 | differs | size (new image 12076 px tall) | image 2 (img.trust-item__logo) box 0.0,4311.8 82.8x33.0 is 0.0,4309.8 82.8x33.0 on the new page; image 3 (img.trust-item__logo) box 138.8,4305.8 87.9x33.0 is 138.8,4303.8 88.0x33.0 on the new page; image 4 (img.trust-item__logo) box 282.6,4299.8 90.3x45.0 is 282.8,4297.8 90.3x45.0 on the new page; ... (57 problems) |
| 65 | T4 | T1 | / | firefox | 1440 | differs | size (new image 6151 px tall) | image 2 (img.plogo-img) loaded on only one side; image 3 (img.plogo-img) loaded on only one side; image 4 (img.plogo-img) loaded on only one side; ... (62 problems) |
| 66 | T4 | T1 | / | firefox | 768 | differs | size (new image 9574 px tall) | image 2 (img.trust-item__logo) box 0.0,3968.2 82.8x33.0 is 0.0,3966.2 82.8x33.0 on the new page; image 3 (img.trust-item__logo) box 140.4,3962.2 87.9x33.0 is 140.4,3960.2 88.0x33.0 on the new page; image 4 (img.trust-item__logo) box 285.8,3956.2 90.3x45.0 is 286.0,3954.2 90.3x45.0 on the new page; ... (57 problems) |
| 67 | T4 | T1 | / | firefox | 390 | differs | size (new image 12077 px tall) | image 2 (img.trust-item__logo) box 0.0,4312.0 82.8x33.0 is 0.0,4310.0 82.8x33.0 on the new page; image 3 (img.trust-item__logo) box 138.8,4306.0 87.9x33.0 is 138.8,4304.0 88.0x33.0 on the new page; image 4 (img.trust-item__logo) box 282.6,4300.0 90.3x45.0 is 282.8,4298.0 90.3x45.0 on the new page; ... (57 problems) |
| 68 | T4 | T1 | / | webkit | 1440 | differs | size (new image 6131 px tall) | image 2 (img.plogo-img) loaded on only one side; image 3 (img.plogo-img) loaded on only one side; image 4 (img.plogo-img) loaded on only one side; ... (62 problems) |
| 69 | T4 | T1 | / | webkit | 768 | differs | size (new image 9540 px tall) | image 2 (img.trust-item__logo) box 0.0,3960.7 82.8x33.0 is 0.0,3958.7 82.8x33.0 on the new page; image 3 (img.trust-item__logo) box 140.4,3954.7 87.9x33.0 is 140.4,3952.7 88.0x33.0 on the new page; image 4 (img.trust-item__logo) box 285.8,3948.7 90.3x45.0 is 286.0,3946.7 90.3x45.0 on the new page; ... (57 problems) |
| 70 | T4 | T1 | / | webkit | 390 | differs | size (new image 12027 px tall) | image 2 (img.trust-item__logo) box 0.0,4301.1 82.8x33.0 is 0.0,4299.1 82.8x33.0 on the new page; image 3 (img.trust-item__logo) box 138.8,4295.1 87.9x33.0 is 138.8,4293.1 88.0x33.0 on the new page; image 4 (img.trust-item__logo) box 282.6,4289.1 90.3x45.0 is 282.8,4287.1 90.3x45.0 on the new page; ... (57 problems) |
| 71 | T4 |  | /careers | chromium | 1440 | differs | size (new image 2183 px tall) | image 6 (img.footer-logo) box 80.0,1886.9 144.0x144.0 is 80.0,1833.3 144.0x144.0 on the new page |
| 72 | T4 |  | /careers | chromium | 768 | differs | size (new image 3847 px tall) | image 6 (img.footer-logo) box 12.0,3178.3 96.0x96.0 is 12.0,3141.0 96.0x96.0 on the new page |
| 73 | T4 |  | /careers | firefox | 1440 | differs | size (new image 2184 px tall) | image 6 (img.footer-logo) box 80.0,1886.9 144.0x144.0 is 80.0,1833.3 144.0x144.0 on the new page |
| 74 | T4 |  | /careers | firefox | 768 | differs | size (new image 3847 px tall) | image 6 (img.footer-logo) box 12.0,3178.4 96.0x96.0 is 12.0,3141.0 96.0x96.0 on the new page |
| 75 | T4 |  | /careers | firefox | 390 | differs | size (new image 3568 px tall) | image 6 (img.footer-logo) box 7.0,2672.9 85.8x85.8 is 7.0,2578.4 85.8x85.8 on the new page |
| 76 | T4 |  | /careers | webkit | 1440 | differs | size (new image 2180 px tall) | image 6 (img.footer-logo) box 80.0,1884.0 144.0x144.0 is 80.0,1831.0 144.0x144.0 on the new page |
| 77 | T4 |  | /careers | webkit | 768 | differs | size (new image 3842 px tall) | image 6 (img.footer-logo) box 12.0,3174.8 96.0x96.0 is 12.0,3139.0 96.0x96.0 on the new page |
| 78 | T4 |  | /careers | webkit | 390 | differs | size (new image 3561 px tall) | image 6 (img.footer-logo) box 7.0,2669.0 85.8x85.8 is 7.0,2576.0 85.8x85.8 on the new page |
| 79 | T4 |  | /careers/apply | chromium | 1440 | differs | size (new image 1655 px tall) | image 2 (img.footer-logo) box 80.0,1358.7 144.0x144.0 is 80.0,1709.7 144.0x144.0 on the new page; image 3 (section#apply.careers-apply.in) box 80.0,423.7 1280.0x790.0 is 80.0,459.7 1280.0x1104.9 on the new page |
| 80 | T4 |  | /careers/apply | chromium | 768 | differs | size (new image 2538 px tall) | image 2 (img.footer-logo) box 12.0,1869.7 96.0x96.0 is 12.0,2136.0 96.0x96.0 on the new page; image 3 (section#apply.careers-apply.in) box 12.0,1005.4 744.0x759.2 is 12.0,1005.4 744.0x1025.5 on the new page |
| 81 | T4 |  | /careers/apply | chromium | 390 | differs | size (new image 3139 px tall) | image 2 (img.footer-logo) box 7.0,2244.1 85.8x85.8 is 7.0,2120.8 85.8x85.8 on the new page; image 3 (section#apply.careers-apply.in) box 7.0,992.0 376.0x1169.7 is 7.0,992.0 376.0x1046.4 on the new page |
| 82 | T4 |  | /careers/apply | firefox | 1440 | differs | size (new image 1657 px tall) | image 2 (img.footer-logo) box 80.0,1360.8 144.0x144.0 is 80.0,1713.1 144.0x144.0 on the new page; image 3 (section#apply.careers-apply.in) box 80.0,423.7 1280.0x792.1 is 80.0,459.7 1280.0x1108.4 on the new page |
| 83 | T4 |  | /careers/apply | firefox | 768 | differs | size (new image 2539 px tall) | image 2 (img.footer-logo) box 12.0,1870.7 96.0x96.0 is 12.0,2139.4 96.0x96.0 on the new page; image 3 (section#apply.careers-apply.in) box 12.0,1005.4 744.0x760.3 is 12.0,1005.4 744.0x1029.0 on the new page |
| 84 | T4 |  | /careers/apply | firefox | 390 | differs | size (new image 3140 px tall) | image 2 (img.footer-logo) box 7.0,2245.3 85.8x85.8 is 7.0,2124.2 85.8x85.8 on the new page; image 3 (section#apply.careers-apply.in) box 7.0,992.0 376.0x1170.9 is 7.0,992.0 376.0x1049.8 on the new page |
| 85 | T4 |  | /careers/apply | webkit | 1440 | differs | size (new image 1647 px tall) | image 2 (img.footer-logo) box 80.0,1351.2 144.0x144.0 is 80.0,1703.5 144.0x144.0 on the new page; image 3 (section#apply.careers-apply.in) box 80.0,422.0 1280.0x784.2 is 80.0,458.0 1280.0x1100.5 on the new page |
| 86 | T4 |  | /careers/apply | webkit | 768 | differs | size (new image 2532 px tall) | image 2 (img.footer-logo) box 12.0,1865.0 96.0x96.0 is 12.0,2132.4 96.0x96.0 on the new page; image 3 (section#apply.careers-apply.in) box 12.0,1005.4 744.0x754.6 is 12.0,1005.4 744.0x1022.0 on the new page |
| 87 | T4 |  | /careers/apply | webkit | 390 | differs | size (new image 3128 px tall) | image 2 (img.footer-logo) box 7.0,2235.9 85.8x85.8 is 7.0,2116.9 85.8x85.8 on the new page; image 3 (section#apply.careers-apply.in) box 7.0,992.0 376.0x1161.5 is 7.0,992.0 376.0x1042.5 on the new page |
| 88 | T4 |  | /contact | chromium | 1440 | differs | size (new image 1326 px tall) |  |
| 89 | T4 |  | /contact | chromium | 768 | differs | size (new image 2808 px tall) |  |
| 90 | T4 |  | /contact | chromium | 390 | differs | size (new image 3040 px tall) |  |
| 91 | T4 |  | /contact | firefox | 1440 | differs | size (new image 1328 px tall) |  |
| 92 | T4 |  | /contact | firefox | 768 | differs | size (new image 2810 px tall) |  |
| 93 | T4 |  | /contact | firefox | 390 | differs | size (new image 3042 px tall) |  |
| 94 | T4 |  | /contact | webkit | 1440 | differs | size (new image 1321 px tall) |  |
| 95 | T4 |  | /contact | webkit | 768 | differs | size (new image 2802 px tall) |  |
| 96 | T4 |  | /contact | webkit | 390 | differs | size (new image 3034 px tall) |  |
| 97 | T4 |  | /news | chromium | 1440 | differs | size (new image 2217 px tall) |  |
| 98 | T4 |  | /news | chromium | 768 | differs | size (new image 3017 px tall) |  |
| 99 | T4 |  | /news | chromium | 390 | differs | size (new image 3626 px tall) |  |
| 100 | T4 |  | /news | firefox | 1440 | differs | size (new image 2217 px tall) |  |
| 101 | T4 |  | /news | firefox | 768 | differs | size (new image 3017 px tall) |  |
| 102 | T4 |  | /news | firefox | 390 | differs | size (new image 3626 px tall) |  |
| 103 | T4 |  | /news | webkit | 1440 | differs | size (new image 2210 px tall) |  |
| 104 | T4 |  | /news | webkit | 768 | differs | size (new image 3013 px tall) |  |
| 105 | T4 |  | /news | webkit | 390 | differs | size (new image 3619 px tall) |  |
| 106 | T5 |  | /services/ai-automation | chromium | 1440 | differs | 26 px |  |
| 107 | T5 |  | /services/ai-automation | chromium | 390 | differs | 11 px |  |
| 108 | T5 |  | /services/ai-automation | webkit | 1440 | differs | 572 px |  |
| 109 | T5 |  | /services/ai-automation | webkit | 768 | differs | 472 px |  |
| 110 | T5 |  | /services/ai-automation | webkit | 390 | differs | 328 px |  |
| 111 | T5 |  | /services/data-analytics | chromium | 1440 | differs | 7531 px |  |
| 112 | T5 |  | /services/data-analytics | chromium | 390 | differs | 11 px |  |
| 113 | T5 |  | /services/data-analytics | webkit | 1440 | differs | 592 px |  |
| 114 | T5 |  | /services/data-analytics | webkit | 390 | differs | 347 px |  |
| 115 | T5 |  | /services/enterprise-software | chromium | 1440 | differs | 13 px |  |
| 116 | T5 | T1 | /services/enterprise-software | chromium | 768 | differs | 11007 px | image 2 (img) loaded on only one side |
| 117 | T5 | T1 | /services/enterprise-software | firefox | 768 | differs | 2784 px | image 2 (img) loaded on only one side |
| 118 | T5 | T1 | /services/enterprise-software | firefox | 390 | differs | 2782 px | image 2 (img) loaded on only one side |
| 119 | T5 | T1 | /services/enterprise-software | webkit | 768 | differs | 8114 px | image 2 (img) loaded on only one side |
| 120 | T5 | T1 | /services/enterprise-software | webkit | 390 | differs | 2745 px | image 2 (img) loaded on only one side |
| 121 | T5 |  | /services/outsourcing | chromium | 1440 | differs | 26 px |  |
| 122 | T5 |  | /services/outsourcing | chromium | 768 | differs | 7489 px |  |
| 123 | T5 |  | /services/outsourcing | webkit | 1440 | differs | 1015 px |  |
| 124 | T5 |  | /services/outsourcing | webkit | 768 | differs | 957 px |  |
| 125 | T5 |  | /services/outsourcing | webkit | 390 | differs | 774 px |  |
| 126 | T6 | T1 | / | chromium | 1440 | error | - | register entry guard on old /index.html: the page never gave two identical captures with the register shown, so the pixels it removes cannot be measured; the old page never gave two identical captures in 8 attempts; image 2 (img.plogo-img) loaded on only one side; ... (64 problems) |
| 127 | T6 |  | /blogs | chromium | 1440 | error | - | register entry guard on old /blogs/index.html: the page never gave two identical captures with the register shown, so the pixels it removes cannot be measured; the old page never gave two identical captures in 8 attempts |
| 128 | T6 |  | /careers | chromium | 390 | unstable | - | the new page never gave two identical captures in 2 attempts; image 6 (img.footer-logo) box 7.0,2672.8 85.8x85.8 is 7.0,2578.3 85.8x85.8 on the new page |
| 129 | T6 | T1 | /partners | chromium | 390 | unstable | - | the new page never gave two identical captures in 3 attempts; image 2 (img) loaded on only one side; image 3 (img) loaded on only one side; ... (6 problems) |
| 130 | T6 | T1 | /services/enterprise-software | chromium | 390 | error | - | register entry guard on old /services/enterprise-software.html: the page never gave two identical captures with the register shown, so the pixels it removes cannot be measured; register entry guard on new /services/enterprise-software: the page never gave two identical captures with the register shown, so the pixels it removes cannot be measured; the old page never gave two identical captures in 8 attempts; ... (5 problems) |
| 131 | T6 |  | /services/outsourcing | chromium | 390 | error | - | register entry guard on old /services/outsourcing.html: the page never gave two identical captures with the register shown, so the pixels it removes cannot be measured; register entry guard on new /services/outsourcing: the page never gave two identical captures with the register shown, so the pixels it removes cannot be measured; the old page never gave two identical captures in 8 attempts; ... (4 problems) |
