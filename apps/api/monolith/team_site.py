"""Offline website proofs. Only fixed templates and validated colours enter CSS or SVG."""

import re
from html import escape

PALETTES = {
    "Editorial": ("#152F32", "#F5F0E4", "#DEA361"),
    "Modern": ("#202248", "#F0EFFF", "#B4ADFF"),
    "Organic": ("#382326", "#FFF2EC", "#ED927C"),
}
HEX = r"#[a-fA-F0-9]{6}\b"
SPEC = re.compile(
    rf"^Visual direction · (Editorial|Modern|Organic) direction · ({HEX}) primary"
    rf" · ({HEX}) background · ({HEX}) accent · (.*)$",
    re.MULTILINE,
)


def direction(creative):
    match = SPEC.search(creative)
    if not match:
        ink = re.search(HEX, creative)
        return "Editorial", ink[0] if ink else "#163E39", "#F5F0E4", "#DEA361", ""
    style, ink, paper, accent, details = match.groups()
    return style, ink, paper, accent, details.partition(" · Headline · ")[2].strip()


def foreground(hex_colour):
    def linear(channel):
        c = int(channel, 16) / 255
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    luminance = sum(
        weight * linear(hex_colour[i : i + 2])
        for weight, i in zip((0.2126, 0.7152, 0.0722), (1, 3, 5))
    )
    return "#fff" if 1.05 / (luminance + 0.05) >= 4.5 else "#000"


def emblem(style):
    if style == "Modern":
        return '<path fill="currentColor" d="M2 32V15L19 4v17zm0 12v-8l21-13V4h8v23zm15 0 18-12V4h9v33l-11 7z"/>'
    if style == "Organic":
        return "".join(
            f'<ellipse cx="24" cy="24" rx="9" ry="22" transform="rotate({i * 22.5} 24 24)"/>'
            for i in range(8)
        )
    return "".join(
        f'<path stroke-width="2" d="M3 {15 + i * 4} C17 {-5 + i * 4} 31 {47 - i * 0.9} 45 {9 + i * 4}"/>'
        for i in range(6)
    )


def sculpture(style):
    # The art is vector geometry, so each page remains a single offline file.
    if style == "Modern":
        shapes = "".join(
            f'<rect x="94" y="94" width="332" height="332" rx="32" transform="rotate({i * 3} 260 260) scale({1 - i / 70:.3f}) translate({i * 5} {i * 6})"/>'
            for i in range(29)
        )
    elif style == "Organic":
        shapes = "".join(
            f'<ellipse cx="260" cy="181" rx="86" ry="153" transform="rotate({i * 12} 260 260)"/>'
            for i in range(30)
        )
    else:
        shapes = "".join(
            f'<path transform="rotate({i * 6} 260 260)" d="M55 260C55 12 465 325 465 260S55 508 55 260Z"/>'
            for i in range(60)
        )
    return f"""<svg class="art" viewBox="0 0 520 520" aria-hidden="true">
<defs><linearGradient id="glass" x2="1" y2=".6">
<stop stop-color="var(--accent)"/><stop offset=".34" stop-color="var(--ink)"/>
<stop offset=".74" stop-color="var(--ink)"/><stop offset="1" stop-color="var(--paper)"/>
</linearGradient><linearGradient id="rim" x2=".8" y2="1">
<stop stop-color="var(--paper)"/><stop offset=".45" stop-color="var(--accent)"/>
<stop offset=".64" stop-color="var(--ink)"/><stop offset="1" stop-color="var(--accent)"/>
</linearGradient></defs>
<g fill="url(#glass)" fill-opacity=".29" stroke="url(#rim)" stroke-width="1.25">{shapes}</g></svg>"""


CSS = """
*{box-sizing:border-box}
body{margin:0;color:var(--text);background:var(--ink);font:1rem/1.6 system-ui,sans-serif;overflow-wrap:anywhere}
header,main,footer{padding-inline:6vw}
header,nav,.brand,.cta{display:flex;align-items:center}
header{flex-wrap:wrap;justify-content:space-between;gap:16px;padding-block:25px;border-bottom:1px solid color-mix(in srgb,currentColor 18%,transparent)}
nav{gap:10px 24px;flex-wrap:wrap;font-size:.925rem}
a{color:inherit;text-underline-offset:6px}
nav a:not(:hover,[aria-current]){text-decoration:none}
a:focus-visible{outline:2px solid currentColor;outline-offset:6px}
.brand,h1,h2{font-family:Georgia,serif;font-weight:400;line-height:1.04;letter-spacing:-.05em}
.brand{font-size:clamp(22px,2.1vw,36px);gap:12px}
.brand svg{flex:none;width:38px;height:38px}
main{display:grid;grid-template-columns:1.12fr 1fr;gap:2vw;align-items:center;min-height:70vh;padding-block:5vw;isolation:isolate}
h1{font-size:clamp(3rem,6.6vw,7.8rem);margin:.29em 0;text-wrap:balance}
.Modern :is(.brand,h1,h2){font-family:system-ui,sans-serif;font-weight:550;letter-spacing:-.065em}
.Modern h1{font-size:clamp(2.6rem,6vw,7rem)}
.Organic :is(.brand,h1,h2){font-style:italic}
main p{max-width:49ch;font-size:clamp(1.05rem,1.35vw,1.4rem);text-wrap:pretty;line-height:1.65}
small{font-size:.77rem;letter-spacing:.18em;text-transform:uppercase}
.cta{width:fit-content;padding:14px 23px;text-decoration:none;gap:36px;margin-top:32px;background:var(--paper);color:var(--paper-text);font-weight:550}
.Modern .cta{border-radius:8px}.Organic .cta{border-radius:40px}
.cta:hover{box-shadow:0 0 0 2px var(--ink),0 0 0 3px currentColor}
.art{display:block;width:100%;max-width:720px;justify-self:center;overflow:visible;background:radial-gradient(closest-side,color-mix(in srgb,var(--accent) 23%,transparent),transparent);filter:drop-shadow(0 22px 22px #0003)}
footer{background:var(--paper);color:var(--paper-text);padding-block:52px}
h2{font-size:clamp(2rem,4vw,5rem);margin:0}
form{display:flex;gap:10px;align-items:end;flex-wrap:wrap}
label{display:grid;max-width:100%;gap:6px}
input,button{padding:12px 18px;font:inherit;width:100%;min-width:0;border:1px solid currentColor}
input{background:transparent;color:inherit}
button{color:var(--text);background:var(--ink);width:auto}
@media(max-width:680px){
header{padding-block:18px}nav{gap:8px 18px}
main{grid-template-columns:minmax(0,1fr);padding-block:38px 12px}
.art{max-width:300px}h1{margin-top:16px}.cta{margin-top:24px}
}
"""


def typography(creative):
    match = SPEC.search(creative)
    return match[5].split(" · ")[0] if match else ""


def render(name, pages, seo, copy, design, typeface=""):
    # Only an explicit pairing can change a legacy template.
    override = {
        "Serif / Sans": "font-family:Georgia,serif;font-style:normal;font-weight:400",
        "Italic / Sans": "font-family:Georgia,serif;font-style:italic;font-weight:400",
        "Sans / Sans": "font-family:system-ui,sans-serif;font-style:normal;font-weight:550",
    }.get(typeface)
    type_css = ("body[class] :is(.brand,h1,h2){" + override + "}") if override else ""
    style, ink, paper, accent, headline = design
    files = ["index.html"] + [f"page-{n}.html" for n in range(2, len(pages) + 1)]
    labels = list(map(escape, pages))
    variables = (
        f":root{{--ink:{ink};--paper:{paper};--accent:{accent};"
        f"--text:{foreground(ink)};--paper-text:{foreground(paper)}}}"
    )
    art = sculpture(style)
    mark = emblem(style)
    result = {}
    for i, (file, page, listing, line) in enumerate(
        zip(files, labels, seo, copy, strict=True)
    ):
        nav = "".join(
            f'<a href="{url}"'
            + (' aria-current="page"' if url == file else "")
            + f">{label}</a>"
            for label, url in zip(labels, files)
        )
        title, _, desc = escape(listing).partition("|")
        heading = escape(headline) if i == 0 and headline else page
        result[file] = f"""<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title.strip()}</title><meta name="description" content="{desc.strip()}">
<style>{variables}{CSS}{type_css}</style></head>
<body class="{style}"><header><div class="brand"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" aria-hidden="true">{mark}</svg>{escape(name)}</div>
<nav aria-label="Main">{nav}</nav></header>
<main><div><small>{i + 1:02}　/　{page}</small><h1>{heading}</h1><p>{escape(line)}</p>
<a class="cta" href="#contact">Get in touch <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 14L14 2M2 2H14V14" stroke="currentColor" stroke-width="1.5" fill="none"/></svg></a></div>{art}</main>
<footer id="contact"><h2>Get in touch</h2><p>Preview only. Enquiries are disabled.</p>
<form inert><label>Email address<input type="email" required autocomplete="email"></label>
<button disabled>Send enquiry</button></form></footer></body></html>"""
    return result


def study(style):
    return render(
        "Willow Advisory",
        ["Home", "About", "Contact"],
        [
            "Willow Advisory | Book a consultation",
            "About Willow | Our approach",
            "Contact Willow | Arrange a call",
        ],
        [
            "A first conversation can change how you see the path ahead. Book a consultation to talk through your next step.",
            "Start with your questions. We’ll explain the options in plain language so you can decide what to do next.",
            "Request a call at a time that suits you. We’ll start with your questions.",
        ],
        (style, *PALETTES[style], "Clarity starts here."),
    )
