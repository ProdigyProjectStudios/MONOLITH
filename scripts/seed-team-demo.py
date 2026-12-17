"""Populate a fresh local demo with fictional planning inputs only. No approvals."""

import os
from datetime import UTC, datetime, timedelta

import httpx

fixtures = [
    (
        "Birch & Reed Law",
        "Alex Taylor",
        17,
        "Home,About,Family law,Employment,Property,Fees,Contact",
        (
            "A seven-page launch for a fictional firm. Explain costs before consultation. "
            "Visitors need to compare services and request a call. Avoid guarantees."
        ),
        6400,
        3300,
        [14, 6, 9, 21, 7],
    ),
    (
        "Eastmere Arts",
        "Nia Webb",
        35,
        "Home,Workshops,Visit,Contact",
        "Help families find accessible weekend workshops and plan a visit.",
        3850,
        2540,
        [10, 5, 8, 15, 6],
    ),
    (
        "Moss & Field",
        "Ali Chen",
        38,
        "Home,Collections,Our process,Trade,Enquiries",
        "Create a material-led catalogue for an independent furniture workshop.",
        4200,
        2890,
        [13, 5, 9, 17, 7],
    ),
]


# Hand-written studio studies for this fictional brief. Store them through
# the normal library endpoint without changing the draft or its approval state.
studies = [
    dict(style="Editorial", typography="Serif", photo="tide",
         ink="#152F32", paper="#F5F0E4", accent="#DEA361",
         headline="Where do I start?",
         positioning="For families facing a legal decision, start with the question they came to ask.",
         voice="Measured and candid. Answer in plain language before explaining the process."),
    dict(style="Modern", typography="Sans", photo="form",
         ink="#1B2243", paper="#EFEEFC", accent="#B9AEFF",
         headline="Know the cost upfront.",
         positioning="Explain costs before consultation so visitors can compare services.",
         voice="Direct and precise. Name the fee, the scope and the next step."),
    dict(style="Organic", typography="Italic", photo="ridge",
         ink="#362427", paper="#FFF2EC", accent="#E79471",
         headline="We start by listening.",
         positioning="Invite visitors to request a call and describe their situation in their own words.",
         voice="Personal and unhurried. Offer a conversation without promising a result."),
]


ORIGIN = os.getenv("MONOLITH_SEED_ORIGIN", "http://127.0.0.1:3000").rstrip("/")


def seed():
    with httpx.Client(
        base_url=ORIGIN + "/api/team", trust_env=False, timeout=30
    ) as client:

        def snapshot():
            return client.get(ORIGIN + "/api/team").raise_for_status().json()

        team = snapshot()
        if team["identity"]["role"] != "demo" or team["projects"]:
            raise SystemExit("Requires an empty development demo.")
        for name, owner, days, pages, text, fee, cost, hours in fixtures:
            deadline = datetime.now(UTC).date() + timedelta(days=days)
            response = client.post(
                "projects",
                data={
                    "name": name,
                    "owner": owner,
                    "deadline": deadline.isoformat(),
                    "pages": pages,
                },
                files={
                    "files": ("fictional-brief.txt", "Fictional rehearsal. " + text)
                },
            )
            pid = response.raise_for_status().json()["id"]
            p = next(x for x in snapshot()["projects"] if x["id"] == pid)
            budget = p["budget"]
            budget.update(
                fee=fee,
                extras=200,
                baseline_cost=cost,
                baseline=dict(zip(sorted(budget["rates"]), hours, strict=True)),
            )
            client.post(
                f"projects/{pid}/budget", json={**budget, "revision": p["revision"]}
            ).raise_for_status()
            if name == "Birch & Reed Law":
                client.post(
                    f"projects/{pid}/run", json={"revision": p["revision"] + 1}
                ).raise_for_status()
                for concept in studies:
                    latest = next(x for x in snapshot()["projects"] if x["id"] == pid)
                    client.post(
                        f"projects/{pid}/alternatives",
                        json={"revision": latest["revision"], "step": "brand", "concept": concept},
                    ).raise_for_status()
            print(name, deadline)
        print("Fictional forecasts only. No actuals or human decisions seeded.")


if __name__ == "__main__":
    seed()
