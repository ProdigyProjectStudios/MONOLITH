Continue working on MONOLITH’s feature/executive-agency-v96 branch.

First inspect the latest branch and its actual running interface. Preserve all
recent work, including the production expansion and any preview authentication
fixes. Verify the branch HEAD before making changes.

OBJECTIVE

Make MONOLITH immediately understandable and useful to agency owners and
their teams while preserving its distinctive v9.6 visual identity.

This phase covers usability, discoverability and role-specific workflows.
Build on existing functionality. Do not replace the application or introduce
disconnected mock workflows.

1. AUDIT THE CURRENT EXPERIENCE

Run browser walkthroughs as a first-time agency director, operations manager,
brand strategist, copywriter, designer, SEO specialist, developer and QA
specialist.

Identify where users struggle to understand:

- What MONOLITH can do.
- What needs their attention.
- Where their work is located.
- What happens when they select an action.
- Whether work is ready, blocked, completed or awaiting approval.
- How to move from an executive insight to the relevant project and action.

Record findings briefly, then implement improvements. Evaluate task completion,
not just whether pages render or buttons respond.

2. PRESERVE AND REPOSITION THE VISUALISATIONS

Keep MONOLITH’s WebGL particle fields, topology, Handoff Atlas, typography,
colours, motion and visual identity.

Make the dashboards useful before users interact with a visualisation:

- Put the most important decisions, work and project status in clear view.
- Explain what each visualisation represents and why it matters.
- Make selecting a visual element reveal useful details and a relevant action.
- Provide accessible, readable alternatives and a graceful non-WebGL fallback.
- Ensure visualisations do not obstruct primary actions or dominate small screens.
- Preserve the ability to explore the full visualisations.

Use the current visual language and components. Avoid generic SaaS layouts,
unnecessary dashboard duplication and a separate frontend.

3. EXECUTIVE INTELLIGENCE

Create a clear management experience that immediately communicates:

- Decisions and approvals requiring attention.
- Projects at risk, the reason and the next available action.
- Resource conflicts and delivery bottlenecks.
- Project profitability and financial exposure.
- Measured results, forecasts and scenario assumptions, clearly labelled.

Connect each recommendation directly to its evidence and the relevant
project, decision, simulation or action. Never present estimated savings as
achieved results.

4. AGENCY OPERATIONS

Make the existing workflows accessible through recognisable specialist
experiences:

- Brand strategy and positioning.
- Brand identity and creative direction.
- Copywriting and content.
- SEO.
- Website development.
- Quality assurance.
- Project and resource management.
- Client communications and approvals.

Each role should find assigned work, relevant project context, deliverables,
dependencies, review history and the next action without needing to understand
the orchestration engine.

Reuse the existing workflows, APIs, permissions and execution architecture.
Make it clear when a capability requires an integration or AI provider that
has not yet been connected.

5. MY WORK AND PROJECT DELIVERY

Provide a role-aware My Work view showing assigned work, items ready to begin,
pending reviews, blockers, deadlines and recent updates. Link directly to
the appropriate task or deliverable.

Make the project lifecycle understandable from intake through launch. Show
progress, ownership, dependencies and what happens next. Improve editing,
feedback and approval flows while keeping evidence and execution details
available when needed.

6. GUIDANCE AND FUTURE INTELLIGENCE

Add concise contextual guidance, useful empty states and clear loading,
success, failure and recovery states. Extend the existing fictional project
into a guided experience that demonstrates real implemented functionality.

Prepare specialist workspaces for a later Expert-Guided Intelligence layer,
including contextual conversations, expert methodology, quality standards and
approved knowledge shared across departments. Provide appropriate extension
points without adding fake AI responses or non-functional controls.

7. VERIFICATION

Test complete user journeys on desktop, tablet and mobile:

- Sign in through the actual browser-facing preview.
- Create a project and add intake materials.
- Find, edit and approve specialist work.
- Understand and resolve a blocker.
- Move from an executive recommendation to an operational action.
- Inspect forecasts and their assumptions.
- Complete the available QA and release workflow.
- Reload and verify persistence and permissions.

Check keyboard accessibility, readable fallbacks, navigation, error recovery
and existing Northstar functionality. Capture representative screenshots and
report any usability problems or technical limitations that remain.

8. COMPLETE AND SHOW THE WORK

Update the roadmap, progress and handover documents. Commit and push completed
work to feature/executive-agency-v96. Do not merge main.

Start the updated app and provide an accessible browser preview link.
Verify the external authentication and workspace API requests, then check
both Executive Intelligence and Agency Operations through that preview.
Do not provide a localhost-only link or publish a permanent deployment.

Report what changed, what was tested and what still requires live credentials,
real users or deployment verification.