# Kahiye documentation

Start with the [repository README](../README.md) to run or demo the app.

## Submission

- [Pitch PDF](pitch/Kahiye_Pitch_Deck.pdf)
- [Slide copy and sources](pitch/PITCH_DECK_COPY.md)
- [HTML presentation](pitch/deck.html) — arrow navigation and Print / Save as PDF
- [Real-speech demo retake and field-evidence checklist](pitch/DEMO_RETAKE.md)
- [Demo video](https://youtu.be/wf_zD9g9gmU) · [Live app](https://kahiye.onrender.com/)

Edit `pitch/slides.json`, then run `node docs/pitch/build-deck.mjs` to regenerate HTML and copy. Print the HTML to regenerate the PDF; check all ten pages and links.

## Product and engineering

| Document | Purpose |
| --- | --- |
| [PRD](PRD.md) | Users, requirements and scope |
| [Domain rules](DOMAIN_RULES.md) | Delhi checklist, Hindi templates and fixtures |
| [Technical requirements](TRD.md) | Proposed contracts and architecture |
| [System design](SYSTEM_DESIGN.md) | Intended state, mutation and failure handling |
| [Execution plan](EXECUTION_PLAN.md) | Original phased build roadmap |
| [Wispr integration](WISPR_INTEGRATION.md) | Desktop setup and API boundary |
| [Testing guide](TESTING.md) | Reproducible verification commands |
| [Verification record](VERIFICATION.md) | Dated implementation and test evidence |

Plans describe intended behavior; current capabilities are in the root README and runtime capabilities endpoint. [Historical audit evidence](archive/README.md) is archived separately. New audit reports go to ignored `test-results/audits/`.
