# Executive and Agency review

These Chromium captures show the running production export on fictional data. Dates and approval ages depend on when you seed the database. [Run the seeded workspace and browser checks](../../../HANDOVER.md).

## 90-second owner tour

Run `node scripts/build-owner-tour.mjs /tmp/MONOLITH-tour.html` from the repository root. Open the resulting file in a browser. Choose Play or use the arrow keys to step through the nine scenes. Click a capture to enlarge it, then use Escape to return. The HTML embeds the screenshots, wordmark and typeface. There is no backend, sign-in or model connection. These are captured states of the demo and test fixtures. The live private preview is a separate application.

The tour starts with a late project. Ask which decision would unblock the team. Pause at the calendar to compare the saved forecast and a same-day review scenario. Show how the studio carries approved colours into web production and how a writer can challenge a promise. Before revealing the final frame, ask how many extra hours of copy the quoted fee covers. The twentieth hour turns the forecast negative. Hours and money in the story are fictional.

For a silent 1080p cut or a fresh set of frames for an editor, run the following in a new output directory. FFmpeg is optional for video encoding.

```sh
out=$(mktemp -d)
MONOLITH_TOUR_FRAMES="$out" node scripts/test-owner-tour.mjs
ffmpeg -framerate 1/10 -start_number 1 -i "$out/%02d.png" -vf "fps=24,format=yuv420p" -c:v libx264 -preset veryfast -crf 15 -threads 2 -tune stillimage -movflags +faststart -t 90 "$out/MONOLITH-90s.mp4"
```

## Creative studios

1. Choose Eastmere Arts in Execution and open [Brand system](palette-tools.webp). Try a headline and change the three swatches independently. Put pale ink on a light background to reveal **Adjust ink to AA**. The ratio checks normal text against that background only. Compare directions or switch to stationery. **Export concept** downloads a JSON specification with no approval or artwork.
2. On a disposable working project, **Use direction in draft** inserts the specification. Save and review the new version. In Creative direction, load the approved brand, apply it and follow the same review path. The approved Creative direction determines the website colours. Choosing a sample photograph never adds that photograph to a website.
3. In [Page copy](editorial-variants.webp), the Willow practice exercise opens when demo copy is locked and has no versions. Choose About and **Pin variant**. Try “Speak to an adviser about the choices ahead.” The proof updates as you type. Restore option 1, open **Replace across pages**, find “always” and try “can”. Inspect the before and after text, apply and undo. Up to three options per page stay in the current editor until save or exit. In a working project only the chosen draft goes to review. Search strategy protects the title separator.
4. For a separate, model-enabled administrator, **Direct one model draft** appears on a ready or retryable Brand, Creative, Search or Copy stage. Tone and creative freedom guide generation. Required and excluded phrases are checked case-insensitively across the draft. The word cap applies to each page for Search and Copy and the full draft otherwise. These checks are repeated on saved edits and block approval until passed. No provider is needed for the owner tour.

## Shared capacity and delivery costs

1. Open [Schedule](shared-capacity.webp) from Team workspace. Mint shows active hours for this project, blue shows other bookings and the dark portion is available. Pick a day to inspect the actual assignments in the forecast. Weekends are skipped. The available figure covers the visible weekdays.
2. Select a contributor, move daily capacity and test a different review window. Compare release dates for every open project. Reset plan returns the calendar to the saved forecast. The administrator form below remains separate.
3. In [Commercial value](shared-commercial.webp) select Production. Inspect the hours, frozen or proposed rate and share of delivery cost. Compare projects sorts by margin. Export the current project or comparison as CSV. Revenue, costs, profit and savings appear once per project total. The hours and departmental labour amounts appear on their individual rows.
4. Approval waits never count as labour. Reconciled comparisons require a closed ledger and a measured baseline reference. These demonstration records only support forecast claims.

## Executive Intelligence · The cost of one more revision

In the seeded team demo, open Executive Intelligence. The four buttons in Project outlook rank the same open projects by different measures. Select a row on desktop or use the project picker on a phone. The centre ticks mark zero on each desktop comparison. Amber extends left for an unfavourable difference. Mint extends right for a favourable one.

1. Open [Deadline risk](decision-risk.webp). Birch & Reed Law is forecast ten days late, yet £280 below its cost baseline. The Discovery brief is awaiting review. Test approval windows to compare release dates without changing the plan.
2. Select [Cost overruns](decision-overrun.webp). Eastmere Arts has eight days to spare. Its labour is £180 below baseline, but other costs are £300 higher. The difference is a £120 overrun. Other costs here are inferred from the total and labour comparisons.
3. Select [Active hours](decision-hours.webp). The three open projects together forecast 21 fewer active hours than their supplied baselines. Birch accounts for ten. The white ticks mark each department’s baseline. Approval waits are excluded. Only reconciled records with a measured comparison can support a realised savings claim.
4. Ask how much extra work Eastmere can absorb at the quoted fee. Select [Forecast profit](decision-profit.webp). At £60 per Content hour, 19 extra hours leave £50. Choose [Loss starts at +20 h](decision-loss.webp) to see the £10 loss and the margin fall from 30.9% to −0.3%. The white dot marks the original margin. Reset hours, or choose Inspect costs to review assumptions.

These are fictional forecasts. The slider adds up to 40 whole hours at one department’s rate, holding the fee and other costs constant. No hours are logged. The original portfolio totals, schedule and approvals stay in place.

## From the portfolio to an approval

1. Open Team workspace, then [Portfolio](operations-portfolio.webp). Each row compares the release forecast with its own deadline. Order by Cost overrun to see Eastmere rise above Birch. Select the row to inspect the project below.
2. Select Birch’s review count to open [My Work](operations-queue.webp). The spotlight links the Discovery brief to the cost limit, positioning and sitemap. Inspect the remaining prerequisites before deciding whether work can start. Follow Positioning and use browser Back to return to the queue.
3. Switch to All projects or select another project in the header. The active queue stays in place. Compare Reviews and Blocked to see the direction of dependencies change.

The captures use the existing fictional demo with Birch’s brand already approved. A freshly seeded demo can show an additional pending review. Nothing in this walkthrough requires approval.

## From a blocked deliverable to a decision

1. In Executive, select Birch & Reed Law, then Team workspace. In Portfolio open Birch’s reviews. Follow Positioning from the Discovery brief spotlight.
2. On [Positioning](execution-positioning.webp), inspect Inputs. In this fresh demo both Brand system and Discovery brief are awaiting review. The cost limit still depends on the brief. Switch to Next steps. Creative direction needs positioning. Page copy also needs search strategy.
3. Switch back to Inputs and follow Discovery brief. [On a phone](execution-approval-mobile.webp), the next steps are visible before you expand the map. Approval would unblock only Cost and scope limit. Tap the amber version to read the draft. No approval is needed for this tour.
4. Choose My Work to return to the same project, discipline, queue and task while it still matches the filter. Try the Brand system and Page copy studios. Show dependency map reveals the same handoffs alongside each studio.

The diagram uses direct project dependencies. The working brief cites signed versions further upstream. If a website requires another project’s release, the project name appears on that link. Estimated hours describe effort. Opening a handoff records no work or savings.

## A short owner demonstration

1. Switch between [Birch & Reed Law](executive-risk.webp) and [Eastmere Arts](executive-healthy.webp). Birch is forecast late but below its cost baseline. Eastmere has time to spare yet costs more than its baseline. Select the cost to investigate the difference. These are separate schedule and financial signals.
2. Open the [team portfolio](team-outlook.webp) and follow Brand system. In the [brand studio](brand-studio.webp), type “Know where you stand.” Compare the three directions. Switch to [stationery](stationery.webp) and change the primary ink. The artwork and photography are layout studies. Only the direction text enters the draft.
3. Choose Page copy in All stages. In a seeded demo with no copy draft and missing approvals, the [practice editor](copy-studio.webp) opens a separate Willow Advisory exercise. Choose About and select “always” in Editorial checks. Replace the unsupported promise, check the phone layout, then reset the sample. This exercise cannot save, send or approve a draft. In a working project, follow the prerequisites below.
4. Open Website production from All stages. Before project work is ready, the team demo shows the fictional Willow Advisory practice site. Switch between [Editorial](proof-Editorial.webp), [Modern](proof-Modern.webp) and [Organic](proof-Organic.webp). Choose Contact, then Phone. These are sample layouts generated by the same renderer used for the ZIP.
5. The [agency simulation](simulation-outlook.webp) uses a separate fictional portfolio. Its budget indicator compares simulated active effort cost with the project budget. Approval windows affect elapsed time. They never add billable effort on their own.

## Brand and content walkthrough

In Team workspace, open the active view menu just below the main header. Choose Execution, select Birch & Reed Law, and open Brand system from All stages. [Compare directions](brand-directions.webp), try a headline, then change the primary ink and check the contrast against white. Use direction in draft to review the resulting text. Undo edits to leave the demo record unchanged. Saving creates a new review.

Page copy requires approved positioning and search strategy. A freshly seeded demo deliberately stops before these approvals. When the draft exists, select a page, compare its approved search description and brand voice where available, edit the copy, and switch between phone and desktop. Compare against the saved version and restore a single page. Check any flagged claims manually. The signed release remains behind the existing build, QA and human approvals.

Commercial value shows a forecast of 57 baseline hours versus 47 projected hours for the default Birch & Reed budget. The 10-hour difference covers the whole project. Content alone is at its baseline. These figures are fictional assumptions. A faster review can move the delivery date without reducing paid effort.

## From the approved identity to the website

For a project with an approved Brand system direction, open Creative direction and choose **Load approved brand**. Adjust the study, choose **Use direction in draft**, then **Review edits**. Save and review the new creative version. The brand alone cannot change a package. Once Creative direction, Page copy and Search strategy are approved, choose **Build preview ZIP**. Select a page above the [saved website proof](saved-website.webp) and switch viewport widths. The approved input buttons link back to the source steps. Review the saved site and complete the separate human approval, QA and launch checks.

A new build uses the approved colours, chosen mark, type treatment and optional homepage headline. The preview photography stays inside the studio. The offline pages use inline artwork and system fonts. The preview never enables enquiries.

## Director walkthrough

1. Open [Executive intelligence](executive-risk.webp) on the seeded demo. Select Birch & Reed Law. Read its requested date, forecast release, forecast margin and waiting review.
2. Choose [Test approval windows](trial.webp). Move from one weekday to zero and back. Each row compares delivery dates using the same people and dependencies. Zero models a same-day decision. Human approval remains mandatory and the saved schedule is unchanged.
3. Choose [Explore layers](layers.webp). Focus a stage to separate its layer. Open the discovery brief in [Execution](specialist.webp). Select a connected deliverable in the field or the list to trace the handoff.
4. Open [My Work](reviews.webp) for decisions. Review the saved text, quality checks and cited evidence. Ask Expert guidance for the basis of its recommendation. Memory changes require human review.
5. In [Schedule](schedule.webp), choose Focus on dates and expand a person to inspect their bookings. In [Commercial value](profit.webp), select a department to trace its hours to work. Reconciled figures require a closed ledger. A shorter approval wait alone gives no labour saving.

The separate fictional portfolio keeps its browser ledger, guided simulation and sandbox launch approvals. No screenshot contains a client account or live provider result.
