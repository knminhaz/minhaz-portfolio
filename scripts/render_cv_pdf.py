from __future__ import annotations

import json
from html import escape
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import HRFlowable, ListFlowable, ListItem, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle


ROOT_DIR = Path(__file__).resolve().parents[1]
CV_JSON_PATH = ROOT_DIR / "site.data" / "cv.json"
PUBLICATIONS_JSON_PATH = ROOT_DIR / "site.data" / "publications.json"
OUTPUT_PATH = ROOT_DIR / "assets" / "CV_2026.pdf"


def load_json(path: Path) -> dict:
    with path.open("r", encoding="utf-8") as handle:
        return json.load(handle)


def build_styles():
    styles = getSampleStyleSheet()
    return {
        "name": ParagraphStyle(
            "Name",
            parent=styles["Title"],
            fontName="Helvetica-Bold",
            fontSize=22,
            leading=26,
            alignment=TA_CENTER,
            textColor=colors.HexColor("#14233A"),
            spaceAfter=6,
        ),
        "contact": ParagraphStyle(
            "Contact",
            parent=styles["BodyText"],
            fontName="Helvetica",
            fontSize=9.5,
            leading=12,
            alignment=TA_CENTER,
            textColor=colors.HexColor("#4E617B"),
            spaceAfter=4,
        ),
        "summary": ParagraphStyle(
            "Summary",
            parent=styles["BodyText"],
            fontName="Helvetica",
            fontSize=10.2,
            leading=14,
            alignment=TA_LEFT,
            textColor=colors.HexColor("#20334D"),
            spaceAfter=5,
        ),
        "section": ParagraphStyle(
            "Section",
            parent=styles["Heading2"],
            fontName="Helvetica-Bold",
            fontSize=11,
            leading=13,
            textColor=colors.HexColor("#2156A5"),
            spaceBefore=8,
            spaceAfter=6,
        ),
        "entry_title": ParagraphStyle(
            "EntryTitle",
            parent=styles["BodyText"],
            fontName="Helvetica-Bold",
            fontSize=10.5,
            leading=13,
            textColor=colors.HexColor("#14233A"),
        ),
        "entry_meta": ParagraphStyle(
            "EntryMeta",
            parent=styles["BodyText"],
            fontName="Helvetica-Oblique",
            fontSize=9.2,
            leading=12,
            textColor=colors.HexColor("#4E617B"),
        ),
        "body": ParagraphStyle(
            "Body",
            parent=styles["BodyText"],
            fontName="Helvetica",
            fontSize=9.4,
            leading=12.5,
            textColor=colors.HexColor("#20334D"),
        ),
        "bullet": ParagraphStyle(
            "Bullet",
            parent=styles["BodyText"],
            fontName="Helvetica",
            fontSize=9.2,
            leading=12.2,
            leftIndent=8,
            textColor=colors.HexColor("#20334D"),
        ),
        "small": ParagraphStyle(
            "Small",
            parent=styles["BodyText"],
            fontName="Helvetica",
            fontSize=8.7,
            leading=11.2,
            textColor=colors.HexColor("#4E617B"),
        ),
    }


def paragraph(text: str, style: ParagraphStyle) -> Paragraph:
    return Paragraph(escape(text), style)


def linked_paragraph(label: str, href: str, style: ParagraphStyle) -> Paragraph:
    safe_label = escape(label)
    safe_href = escape(href, quote=True)
    return Paragraph(f'<link href="{safe_href}" color="#2156A5">{safe_label}</link>', style)


def section_header(title: str, styles: dict[str, ParagraphStyle]):
    return [
        Spacer(1, 4),
        Paragraph(escape(title.upper()), styles["section"]),
        HRFlowable(width="100%", thickness=0.6, color=colors.HexColor("#D4DFEC"), spaceBefore=0, spaceAfter=6),
    ]


def add_experience(flow, title: str, entries: list[dict], styles: dict[str, ParagraphStyle]):
    flow.extend(section_header(title, styles))
    for entry in entries:
        header_table = Table(
            [[
                Paragraph(escape(entry.get("org", "")), styles["entry_title"]),
                Paragraph(escape(entry.get("date", "")), styles["entry_meta"]),
            ]],
            colWidths=[122 * mm, 48 * mm],
        )
        header_table.setStyle(TableStyle([
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("ALIGN", (1, 0), (1, 0), "RIGHT"),
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (-1, -1), 0),
            ("TOPPADDING", (0, 0), (-1, -1), 0),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
        ]))
        flow.append(header_table)

        role = entry.get("role", "")
        location = entry.get("location", "")
        meta_line = role if not location else f"{role} | {location}"
        flow.append(Paragraph(escape(meta_line), styles["entry_meta"]))

        bullets = entry.get("bullets", [])
        if bullets:
            flow.append(
                ListFlowable(
                    [
                        ListItem(Paragraph(escape(item), styles["bullet"]))
                        for item in bullets
                    ],
                    bulletType="bullet",
                    leftIndent=10,
                    bulletFontName="Helvetica",
                    bulletFontSize=8,
                    bulletOffsetY=2,
                )
            )

        flow.append(Spacer(1, 6))


def add_education(flow, entries: list[dict], styles: dict[str, ParagraphStyle]):
    flow.extend(section_header("Education", styles))
    for entry in entries:
        header_table = Table(
            [[
                Paragraph(escape(entry.get("institution", "")), styles["entry_title"]),
                Paragraph(escape(entry.get("date", "")), styles["entry_meta"]),
            ]],
            colWidths=[122 * mm, 48 * mm],
        )
        header_table.setStyle(TableStyle([
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("ALIGN", (1, 0), (1, 0), "RIGHT"),
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (-1, -1), 0),
            ("TOPPADDING", (0, 0), (-1, -1), 0),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 0),
        ]))
        flow.append(header_table)

        degree = entry.get("degree", "")
        location = entry.get("location", "")
        degree_line = degree if not location else f"{degree} | {location}"
        flow.append(Paragraph(escape(degree_line), styles["body"]))
        flow.append(Spacer(1, 6))


def add_skills(flow, skills: list[dict], styles: dict[str, ParagraphStyle]):
    flow.extend(section_header("Technical Skills", styles))
    for group in skills:
        title = group.get("category", "")
        items = ", ".join(group.get("items", []))
        flow.append(Paragraph(f"<b>{escape(title)}:</b> {escape(items)}", styles["body"]))
        flow.append(Spacer(1, 4))


def add_simple_section(flow, title: str, items: list[str], styles: dict[str, ParagraphStyle]):
    if not items:
        return
    flow.extend(section_header(title, styles))
    for item in items:
        flow.append(Paragraph(escape(item), styles["body"]))
        flow.append(Spacer(1, 4))


def add_grants(flow, grants: list[dict], styles: dict[str, ParagraphStyle]):
    if not grants:
        return
    flow.extend(section_header("Research Funding", styles))
    for grant in grants:
        flow.append(Paragraph(escape(grant.get("title", "")), styles["entry_title"]))
        meta = " | ".join(part for part in [grant.get("date", ""), grant.get("role", "")] if part)
        if meta:
            flow.append(Paragraph(escape(meta), styles["entry_meta"]))
        flow.append(Spacer(1, 5))


def add_publications(flow, publications: list[dict], publication_metrics: dict, styles: dict[str, ParagraphStyle]):
    if not publications:
        return
    flow.extend(section_header("Selected Publications", styles))
    summary = publication_metrics.get("summary", {})
    snapshot_parts = []
    if summary.get("total"):
        snapshot_parts.append(f'{summary["total"]} publications')
    if summary.get("totalCitations") is not None:
        snapshot_parts.append(f'{summary["totalCitations"]} citations')
    if summary.get("hIndex") is not None:
        snapshot_parts.append(f'h-index {summary["hIndex"]}')
    if summary.get("i10Index") is not None:
        snapshot_parts.append(f'i10-index {summary["i10Index"]}')
    if snapshot_parts:
        flow.append(Paragraph(escape(" | ".join(snapshot_parts)), styles["small"]))
        flow.append(Spacer(1, 4))

    for publication in publications:
        title = publication.get("title", "")
        url = publication.get("publisherUrl", "")
        if url:
            flow.append(linked_paragraph(title, url, styles["entry_title"]))
        else:
            flow.append(Paragraph(escape(title), styles["entry_title"]))

        venue = publication.get("venue", "")
        year = publication.get("year", "")
        meta = " | ".join(part for part in [str(venue), str(year)] if part)
        if meta:
            flow.append(Paragraph(escape(meta), styles["entry_meta"]))
        flow.append(Spacer(1, 5))


def add_personal_info(flow, personal_info: dict, styles: dict[str, ParagraphStyle]):
    if not personal_info:
        return
    flow.extend(section_header("Personal Information", styles))
    rows = []
    for key, value in personal_info.items():
        label = key.replace("_", " ").title()
        rows.append([
            Paragraph(f"<b>{escape(label)}</b>", styles["body"]),
            Paragraph(escape(str(value)), styles["body"]),
        ])
    table = Table(rows, colWidths=[52 * mm, 118 * mm], hAlign="LEFT")
    table.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 0),
        ("RIGHTPADDING", (0, 0), (-1, -1), 0),
        ("TOPPADDING", (0, 0), (-1, -1), 1.5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
        ("LINEBELOW", (0, 0), (-1, -2), 0.35, colors.HexColor("#E2EAF4")),
    ]))
    flow.append(table)


def add_references(flow, references: list[dict], styles: dict[str, ParagraphStyle]):
    if not references:
        return
    flow.extend(section_header("References", styles))
    for reference in references:
        flow.append(Paragraph(escape(reference.get("name", "")), styles["entry_title"]))
        role = reference.get("role", "")
        dept = reference.get("dept", "")
        institution = reference.get("institution", "")
        line = "<br/>".join(
            escape(part)
            for part in [role, dept, institution]
            if part
        )
        flow.append(Paragraph(line, styles["body"]))
        email = reference.get("email", "")
        if email:
            flow.append(linked_paragraph(email, f"mailto:{email}", styles["small"]))
        flow.append(Spacer(1, 6))


def build_document():
    cv = load_json(CV_JSON_PATH)
    publications_data = load_json(PUBLICATIONS_JSON_PATH) if PUBLICATIONS_JSON_PATH.exists() else {"summary": {}}
    styles = build_styles()

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    doc = SimpleDocTemplate(
        str(OUTPUT_PATH),
        pagesize=A4,
        leftMargin=18 * mm,
        rightMargin=18 * mm,
        topMargin=15 * mm,
        bottomMargin=15 * mm,
        title=f'{cv["header"]["name"]} - Curriculum Vitae',
        author=cv["header"]["name"],
        subject="Academic curriculum vitae",
    )

    flow = []

    header = cv.get("header", {})
    flow.append(Paragraph(escape(header.get("name", "")), styles["name"]))

    contact_bits = [header.get("email", ""), header.get("phone", ""), header.get("address", "")]
    contact_line = " | ".join(bit for bit in contact_bits if bit)
    if contact_line:
        flow.append(Paragraph(escape(contact_line), styles["contact"]))

    links = header.get("links", [])
    if links:
        link_markup = " | ".join(
            f'<link href="{escape(link["url"], quote=True)}" color="#2156A5">{escape(link["label"])}</link>'
            for link in links
            if link.get("label") and link.get("url")
        )
        flow.append(Paragraph(link_markup, styles["contact"]))

    flow.append(Spacer(1, 5))
    flow.append(HRFlowable(width="100%", thickness=0.7, color=colors.HexColor("#D4DFEC"), spaceBefore=0, spaceAfter=8))

    summary = cv.get("summary", "")
    if summary:
      flow.extend(section_header("Professional Summary", styles))
      flow.append(Paragraph(escape(summary), styles["summary"]))

    add_experience(flow, "Professional Experience", cv.get("experience", []), styles)
    add_education(flow, cv.get("education", []), styles)
    add_simple_section(flow, "Certifications", cv.get("certifications", []), styles)
    add_skills(flow, cv.get("skills", []), styles)
    add_grants(flow, cv.get("grants", []), styles)
    add_publications(flow, cv.get("publications", []), publications_data, styles)
    add_personal_info(flow, cv.get("personalInfo", {}), styles)
    add_references(flow, cv.get("references", []), styles)

    doc.build(flow)


if __name__ == "__main__":
    build_document()
    print(f"Wrote {OUTPUT_PATH}")
