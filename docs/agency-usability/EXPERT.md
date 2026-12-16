# Expert guidance and guest demonstrations

## Use expert guidance

Open **Agency operations → Team workspace → My Work**, choose a deliverable and expand **Expert guidance**. All twelve steps have a discussion, a recommendation and project memory. **Working brief** remains available for the source excerpts and upstream decisions.

1. Ask a specific question in **Discussion**. Try “What does the brief say about bookshops?” with the guest project. **Search project** ranks matching passages and quotes project records. For a follow-up like “Explain that”, it uses the last question and references from the same person at the same project revision. **Next action** checks the workflow. **Check quality** reports the saved version's results.
2. Open the linked decision or original evidence to verify a claim. A source excerpt is unverified. A saved draft or review note has its own label. Signed decisions come from the project's dependency graph. A superseded or mismatched input cannot supply a current decision. Earlier turns display their revision and keep their original excerpts.
3. In **Expert memory**, propose a methodology, preference, correction or standard. Sharing lists the downstream steps that will receive it as context. The scope is one project. Pending and declined entries do not inform work. A reviewer explicitly approves or declines an entry. Retiring it removes it from current guidance.
4. Approval or retirement triggers a new review. Editable work is copied unchanged to a new version for inspection. Generated system outputs return to pending. Dependent work reopens, including in-flight attempts, even if the guidance is local. Independent paths stay intact. The activity log records the affected steps. An authorised release freezes changes.
5. Check the version's **Quality checks**. Built-in checks such as duplicate metadata, page coverage and action words are advisory. A specialist can require or prohibit a phrase, require it on every line, or set a maximum line length on editable work. Text comparison ignores case. An unmet rule blocks approval on the server. On every step a specialist can also require the reviewer to confirm a criterion manually. These confirmations are saved with the reviewed version. Downstream recipients see shared criteria as context. The enforcement applies to the originating step.
6. Correct work through **Save new version** and request review. Advice never edits, signs, sends or deploys anything. Website QA and final package checks still apply.

## Permissions and retention

Named readers can inspect discussions within their tenant. Analysts and approvers can ask questions. Analysts propose guidance. Approvers decide it. Administrators have all these permissions, can clear a shared step discussion, and can explicitly opt into a configured model. Assignment tracks responsibility without granting additional permissions. The same person can perform both roles when authorised. External dispatch separately requires a different actor.

Each discussion keeps at most 24 question-and-answer pairs per project step, including cited excerpts. An administrator can clear it for all readers. Memory and version records remain with the project so earlier decisions are auditable. Avoid personal or confidential material in shared questions. Tenant storage, backups and operator retention policies apply. The browser keeps the existing tab credential. It does not persist discussion content locally.

The model path is optional and disabled by default. It sends a bounded selection of up to 16 relevant records with the current question, specialist method, step state and the same actor's previous exchange at this revision. Returned identifiers must match the submitted references. This verifies reference identity only. A human must still assess whether the answer is supported. Provider failure, malformed references, a newer turn or a changed project prevent saving a stale answer. Follow [the Replit instructions](REPLIT.md) before any provider test.

## Give a guest 24 hours

1. On a same-origin HTTPS installation, sign in as a **named administrator**. Open **Agency operations → Team workspace → Connections → 24-hour demonstrations**. Enter a non-sensitive label and choose **Create invitation**. Up to 50 invited or active demonstrations are allowed per issuing tenant.
2. Give the guest the entry address and single-use code privately. The UI shows the code once. Keep it out of query strings, screenshots, logs and Git. The app does not email invitations. A private host may require its own sign-in before the guest reaches MONOLITH.
3. The guest opens `/?demo=1` and submits the code. A single atomic redemption creates a fresh tenant and a new session credential. **Alder & Ink Studio** is fictional. No client data, production identities, model calls, connection settings or outbound actions are available. The guest can explore priorities, assign work to themselves, create synthetic projects, ask questions, review versions and test the local release flow.
4. The clock starts at issuance. A late redemption gets the remaining time. Refreshing or reopening the tab does not extend the deadline. The server checks every protected request. The browser checks on focus, on page restoration and every 12 seconds. **Leave demonstration** revokes the session. A lost code or closed tab may require a new invitation.
5. The administrator can **Refresh invitations** and revoke pending or active access. Expiry and revocation immediately deny new requests. A daily sweep removes ended invitation records, guest data and guest audit rows. The issuer's audit events remain under normal audit retention. Existing backups and downloaded ZIPs are outside the sweep.

The host and database must stay available for the duration. A temporary owner-only Cloud preview has an independent access gate and may suspend. A MONOLITH invitation cannot grant access through that gate. Use the existing isolated server demo to inspect the feature without issuing an invitation. Only a named administrator can create invitations.

## Engineering reference

- [Expert routes](../../apps/api/monolith/team_expert_api.py) handle project revisions, conversation cursors, decisions and provider calls. [Expertise](../../apps/api/monolith/team_expertise.py) selects evidence, scores matches, checks drafts and recommends actions.
- [Team execution](../../apps/api/monolith/team_api.py) records guidance and checks on generated and edited versions. [Provider](../../apps/api/monolith/team_agents.py) receives approved guidance on the draft path.
- [Guest service](../../apps/api/monolith/team_demo.py) hashes one-use codes and session tokens. The [access policy](../../apps/api/monolith/access.py) limits the guest to allowed team routes. The `guest:` namespace is reserved. The existing tenant record store needs no new tables.
- [Expert controls](../../apps/web/components/ExpertDesk.tsx), [invitation management](../../apps/web/components/DemoInvitations.tsx) and [guest entry](../../apps/web/components/GuestWorkspace.tsx) reuse the v9.6 team workspace.
- [API tests](../../apps/api/tests/test_team_expert.py) cover role, revision, citation, rule, expiry and isolation boundaries. [Browser test](../../scripts/test-expert-browser.mjs) exercises the issued guest session against the disposable named server in [HANDOVER.md](../../HANDOVER.md#verification-and-code-map).
