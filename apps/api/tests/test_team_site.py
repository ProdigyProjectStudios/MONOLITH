"""Website proofs use bounded, local design tokens and escaped copy."""

import pytest
from monolith.team_agents import site
from monolith.team_site import PALETTES, direction, study


@pytest.mark.parametrize("style", PALETTES)
def test_study_is_an_offline_site(style):
    docs = study(style)
    assert list(docs) == ["index.html", "page-2.html", "page-3.html"]
    for file, page in docs.items():
        assert f'<a href="{file}" aria-current="page">' in page
        assert page.count('aria-current="page"') == 1
        assert "<script" not in page and "https:" not in page
        assert "<form inert>" in page and "<button disabled>" in page
        assert len(page.encode()) < 200000
    assert "<h1>Clarity starts here.</h1>" in docs["index.html"]
    assert "<h1>About</h1>" in docs["page-2.html"]


def test_only_structured_colours_and_escaped_headlines_reach_the_build():
    def node(text):
        return {"versions": [{"text": text}]}

    spec = (
        "Use #abcDEF first.\nVisual direction · Modern direction · #FEFEFE primary · "
        "#030303 background · #902F51 accent · Sans serif headlines · "
        "Voice · Headline · <script>unsafe()</script>"
    )
    docs = site(
        {
            "name": "A & B",
            "pages": ["<Home>"],
            "nodes": {
                "creative": node(spec),
                "copy": node("<img src=x>"),
                "seo": node('Hello | "quoted"'),
            },
        }
    )
    html = docs["index.html"]
    assert 'class="Modern"' in html
    assert "--ink:#FEFEFE" in html and "--text:#000;--paper-text:#fff" in html
    assert "<script" not in html and "<img" not in html
    assert "<h1>&lt;script&gt;unsafe()&lt;/script&gt;</h1>" in html
    assert "A &amp; B" in html and "&lt;Home&gt;" in html
    assert direction("Use #163E39 for mastheads.")[1] == "#163E39"
    assert direction(spec.replace("#FEFEFE", "url(bad)"))[0] == "Editorial"


def test_only_allowlisted_type_pairings_change_the_rendered_website():
    from monolith.team_site import typography, render
    spec = "Visual direction · Modern direction · #112233 primary · #FAFAFA background · #AA7733 accent · Italic / Sans · Clear"
    def build(value):
        return render("Name", ["About"], ["Page | Words"], ["Body"], direction(spec), typography(value))["index.html"]
    assert "font-family:Georgia,serif;font-style:italic" in build(spec)
    assert "url(bad)" not in build(spec.replace("Italic / Sans", "url(bad)"))
