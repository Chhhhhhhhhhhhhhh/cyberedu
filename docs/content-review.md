# Learning experience and content review

Reviewed on 2026-11-15. The catalog contains 173 sections in 9 modules, with Chinese and English lesson packs. The catalog check covers every section and its two packs, lesson routes, task metadata, and the structure of the checkpoints. The technical review below covers specific lessons and examples.

## November 15 content review

| Area | Findings and changes | Evidence |
| --- | --- | --- |
| Programming | Corrected mismatched Python, C, and graph-traversal titles without changing section IDs. The file lesson now reuses the starter parser to write a JSON report, and the HTTP lesson retrieves that report with Requests. Array pointer arithmetic uses a real array and explains one-past bounds. | Run both language versions of the file example on the actual log sample. Explicit certificate trust follows the [Requests documentation](https://requests.readthedocs.io/en/latest/user/advanced/#ssl-cert-verification). See [WG14's discussion of C 6.5.6](https://www.open-std.org/jtc1/sc22/wg14/www/docs/n2012.htm). |
| Web | Rewrote SQL injection prevention around parameter binding and logical grouping in a sample catalog. The browser and downloadable SQLite exercise compare the same two fixed filters. The CSRF, SSRF, and OAuth lessons now specify browser, network, and protocol boundaries. | Compare both filters against SQLite with a category match, a title containing a quote, and an empty result. [SQLite operators](https://www.sqlite.org/lang_expr.html), [OWASP cheat sheets](https://cheatsheetseries.owasp.org/), [OAuth security BCP](https://www.rfc-editor.org/rfc/rfc9700.html). |
| Networking and pentesting | Linked capture filters and stream reconstruction to the real synthetic PCAP. Clarified missing packets and the need for matching TLS secrets. Nmap practice compares a loopback service before and after it stops. | Read request, response, and endpoints from the fixture. Command prerequisites and expected states are documented. [Wireshark TLS guide](https://wiki.wireshark.org/TLS), [Nmap port states](https://nmap.org/book/man-port-scanning-basics.html). |
| DFIR | Distinguished NIST Rev. 3, older Rev. 2, and SANS terminology. Scoped ransomware isolation decisions. Added an SSH log with decoy events, clarified Amcache prefix hashes, and changed Volatility findings to evidence that needs corroboration. | Derive task answers from the downloaded log in both languages. [NIST SP 800-61 Rev. 3](https://csrc.nist.gov/pubs/sp/800/61/r3/final), [CISA checklist](https://www.cisa.gov/sites/default/files/publications/CISA_MS-ISAC_Ransomware%20Guide_S508C_.pdf), [Volatility Malfind](https://volatility3.readthedocs.io/en/stable/volatility3.plugins.windows.malware.malfind.html). |
| Containers and malware | Corrected Kubernetes projected-token and RBAC scope explanations, limited EC2 IMDSv2 claims, and clarified that host-only networking leaves a host path. The isolation exercise uses benign traffic. | [Kubernetes ServiceAccounts](https://kubernetes.io/docs/concepts/security/service-accounts/), [AWS IMDS](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/configuring-instance-metadata-service.html), [VirtualBox networking](https://docs.oracle.com/en/virtualization/virtualbox/7.1/user/networkingdetails.html). |
| Cryptography and CTF | Distinguished final NIST PQC standards by use. Corrected the stack case and its byte-order example. Matched case prompts to the actual material, identified simulations, and aligned challenge links and diagrams with their lessons. | Execute the byte-packing example in both languages. Case transcripts and downloadable artifacts retain their answer digests. See [FIPS 203](https://csrc.nist.gov/pubs/fips/203/final) and the [AMD64 psABI](https://gitlab.com/x86-psABIs/x86-64-ABI). |

The pass updated 22 bilingual lesson entries, including new checkpoints in 21 lessons. The rewritten questions use outcomes and evidence in place of long correct choices and unrelated distractors. A length check on the full Chinese bank still finds 271 of 346 correct choices are the unique longest choice when whitespace is ignored, down from 294. This identifies where to review next. It is not a measure of learners' accuracy.

The tests execute the Python examples, the SQLite queries, and the sample-data checks. Lessons that describe Kubernetes, Volatility, or VM behavior specify their prerequisites or use illustrative records. These examples were checked against documentation, without provisioning a cluster or supplying a memory image.

## Earlier starter path review

| Area | Change | Verification |
| --- | --- | --- |
| `prog-01-01`–`prog-01-05`, both languages | Five progressive lessons: variables → loops → functions → dictionaries → error handling. Build a fixed-format failed-login counter. Keep the previous three advanced articles as optional reading. | Execute all 10 primary examples, compare their published output, then check the downloadable log's counts and rejected rows. |
| Python type/dictionary guidance | Numeric types can interoperate; strings need explicit conversion for arithmetic. Use `get` for optional keys and validated indexed access for required keys. | [Python introduction](https://docs.python.org/3/tutorial/introduction.html), [control flow](https://docs.python.org/3/tutorial/controlflow.html), [dictionaries](https://docs.python.org/3/tutorial/datastructures.html#dictionaries), [exceptions](https://docs.python.org/3/tutorial/errors.html). |
| `web-01-01`, both languages | Correct the specific SQL predicate: `AND` binds before `OR`; this example matches admin rows or rows with password xxx, not all rows. Do not assume row order or an absent SQL comment. | Execute the published predicate with SQLite; compare parameterized input handling. [SQLite precedence](https://www.sqlite.org/lang_expr.html), [OWASP prevention](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html). This is a targeted correction, not a full SQL chapter audit. |
| CTF 006 / 021 | Add real synthetic PCAP / PNG files with reproducible extraction instructions. | Decode HTTP response headers / PNG red-channel LSB data from the files and verify existing flag hashes. |
| 11 transcript-only challenges | Label as case studies. | UI checks that case notes and file download controls match the material type. |

## What progress means

- **Read** is a learner's manual mark, not proof of understanding.
- **Quiz passed** requires both answers to be correct. A later wrong answer returns that item to the review queue. Feedback stays until retry; progress persists across reloads and JSON backup/restore.
- **In-lesson exercise** checks the learner's entered output against the exercise answers. It is not a code submission or independent programming assessment.
- A five-question diagnostic reports correct/review topics and lets the learner choose a path. It does not estimate a skill percentage or certify competence.

Read marks and lesson URLs carry across revisions. Quiz results carry the section's `quizVersion`. A changed version clears prior quiz results for that lesson, so learners can answer the revised questions. Section reset clears reading, quiz, exercise and resume data together. Existing CTF records still match the challenge IDs and answer digests.

## Authoring and verification

Edit the canonical `lessons/<module>.<language>.js` packs and the catalog in `content.js`. Keep both language versions aligned. Use two checkpoints per section; bump `quizVersion` when their meaning changes. New output exercises should also have a documented version/migration policy before changing accepted answers.

For reviewed material, include primary references, a review date, runtime assumptions, expected output and limitations. Keep advanced material optional for beginner paths. Do not call a transcript an executable lab, and do not equate a formatting check with a factual review.

Run:

```sh
npm test
node scripts/verify-content-quality.js
node scripts/verify-ctf-solvable.js
python tests/lesson_examples.py
python tests/browser_smoke.py
node scripts/privacy-scan.js
```

`training/login-sample.log` and `training/ssh-triage.log` are synthetic inputs with documentation-range IPs. `training/sql-filter-lab.py` uses a temporary SQLite database held in memory. Rebuild `capture.pcap` and `landscape.png` with `python scripts/generate-training-samples.py`. These materials are available as downloads and cached for offline use.

## Remaining editorial work

Other advanced articles and glossary entries still need individual technical review, source annotations and executable examples. Memory forensics and binary exploitation cases still provide transcripts rather than runnable targets. These limitations are visible in the challenge labels; supplying realistic, maintained labs is separate future work.
