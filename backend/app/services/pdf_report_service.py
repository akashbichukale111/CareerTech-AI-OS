"""Unified ReportLab A4 PDF Generation Service for Career Clarity & B2B Programs."""

import io
from datetime import datetime, timezone
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from sqlalchemy.orm import Session

from app.db.models import User
from app.services.assessment_service import get_assessment
from app.services.intelligence_service import compute_career_matches, get_skill_gaps, list_roadmaps
from app.services.profile_service import build_profile_dto


def _header_footer(title: str):
    def _draw(canvas, doc):
        canvas.saveState()
        w, h = A4
        canvas.setFillColor(colors.HexColor("#1b1340"))
        canvas.setFont("Helvetica-Bold", 9)
        canvas.drawString(40, h - 28, f"CareerTech AI OS  |  {title}")
        canvas.setFillColor(colors.HexColor("#64748b"))
        canvas.setFont("Helvetica", 8)
        canvas.drawRightString(w - 40, h - 28, datetime.now(timezone.utc).strftime("%Y-%m-%d UTC"))
        canvas.setStrokeColor(colors.HexColor("#cbd5e1"))
        canvas.line(40, h - 34, w - 40, h - 34)
        canvas.line(40, 34, w - 40, 34)
        canvas.drawString(40, 22, "Generated from verified CareerTech AI OS database records. Not a hiring guarantee.")
        canvas.drawRightString(w - 40, 22, f"Page {doc.page}")
        canvas.restoreState()

    return _draw


def _build_pdf(title: str, story_builder) -> bytes:
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        topMargin=48,
        bottomMargin=46,
        leftMargin=40,
        rightMargin=40,
        title=title,
    )
    styles = getSampleStyleSheet()
    h1 = ParagraphStyle("CTH1", parent=styles["Heading1"], fontSize=16, textColor=colors.HexColor("#1b1340"), spaceAfter=6)
    h2 = ParagraphStyle("CTH2", parent=styles["Heading2"], fontSize=12, textColor=colors.HexColor("#4c1d95"), spaceBefore=10, spaceAfter=4)
    body = ParagraphStyle("CTBody", parent=styles["Normal"], fontSize=9.5, leading=13, textColor=colors.HexColor("#1e293b"))

    story = story_builder(h1, h2, body)
    cb = _header_footer(title)
    doc.build(story, onFirstPage=cb, onLaterPages=cb)
    return buf.getvalue()


def _styled_table(rows: list[list[str]], col_widths: list[int]) -> Table:
    tbl = Table(rows, colWidths=col_widths, repeatRows=1)
    tbl.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#4c1d95")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f8fafc")]),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#cbd5e1")),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    return tbl


def generate_clarity_assessment_pdf(db: Session, user: User, assessment_id: str) -> bytes:
    profile = build_profile_dto(db, user)
    assessment = get_assessment(db, user, assessment_id)
    matches = compute_career_matches(db, user)
    gaps = get_skill_gaps(db, user)
    roadmaps = list_roadmaps(db, user)

    def _build(h1, h2, body):
        items = [
            Paragraph("Career Clarity Assessment & Roadmap Report", h1),
            Paragraph(
                f"<b>Name:</b> {profile.display_name or user.email} &nbsp;|&nbsp; "
                f"<b>Target Role:</b> {profile.target_role or 'Not set'} &nbsp;|&nbsp; "
                f"<b>Assessment:</b> {assessment.title} ({assessment.status})",
                body,
            ),
            Spacer(1, 8),
        ]

        if assessment.results:
            items.append(Paragraph("Assessment Dimension Scores", h2))
            items.append(Paragraph(assessment.results.summary, body))
            items.append(Spacer(1, 4))
            rows = [["Dimension", "Score", "Max", "Insight"]]
            for d in assessment.results.dimensions:
                rows.append([d.label, str(d.value), str(d.max), d.description[:90]])
            items.append(_styled_table(rows, [145, 50, 50, 270]))
            items.append(Spacer(1, 6))
            items.append(Paragraph(f"<i>Methodology: {assessment.results.methodology}</i>", body))

        if matches.matches:
            items.append(Paragraph("Top Career Recommendations", h2))
            m_rows = [["Career", "Match %", "Explanation"]]
            for m in matches.matches[:5]:
                m_rows.append([m.title, f"{m.score}%", (m.explanation or "")[:110]])
            items.append(_styled_table(m_rows, [150, 60, 305]))

        if gaps.items:
            items.append(Paragraph("Skill Gap Analysis", h2))
            g_rows = [["Skill", "Current", "Target", "Priority"]]
            for g in gaps.items[:8]:
                g_rows.append([g.name, str(g.current_level), str(g.required_level), g.priority])
            items.append(_styled_table(g_rows, [215, 80, 80, 140]))

        if roadmaps:
            items.append(Paragraph("Active Learning Roadmap", h2))
            r_rows = [["Milestone", "Horizon", "Status"]]
            for ms in roadmaps[0].milestones[:8]:
                r_rows.append([ms.title, ms.horizon, ms.status])
            items.append(_styled_table(r_rows, [275, 130, 110]))

        return items

    return _build_pdf("Career Clarity Report", _build)


def generate_institution_pdf(db: Session, user: User, institution_id: str) -> bytes:
    from app.modules.institutions.service import get_dashboard

    dash = get_dashboard(db, user, institution_id)
    inst = dash["institution"]
    m = dash["metrics"]

    def _build(h1, h2, body):
        items = [
            Paragraph(f"Institutional Career & Employability Report — {inst['name']}", h1),
            Paragraph(
                f"<b>Type:</b> {inst['institutionType']} &nbsp;|&nbsp; "
                f"<b>Email:</b> {inst['officialEmail']} &nbsp;|&nbsp; "
                f"<b>Role Scope:</b> {dash['myRole']}",
                body,
            ),
            Spacer(1, 8),
            Paragraph("Institutional Overview Metrics", h2),
            _styled_table(
                [
                    ["Metric", "Value"],
                    ["Total Enrolled Students", str(m["enrolledStudents"])],
                    ["Active Students", str(m["activeStudents"])],
                    ["Departments / Courses / Batches", f"{m['departmentCount']} / {m['courseCount']} / {m['batchCount']}"],
                    ["Assessment Campaigns / Completers", f"{m['assessmentCampaigns']} / {m['assessmentCompleters']}"],
                    ["Campus Programs / Participants", f"{m['campusPrograms']} / {m['programParticipants']}"],
                    ["Job-Ready Students (Score >= 70 + Resume)", str(m["jobReadyStudents"])],
                    ["Verified Placed Students", str(m["verifiedPlacedStudents"])],
                ],
                [340, 175],
            ),
        ]

        if dash["departmentAnalytics"]:
            items.append(Paragraph("Department Comparison (with Privacy Safeguards)", h2))
            d_rows = [["Department", "Students", "Avg Readiness", "Job-Ready"]]
            for d in dash["departmentAnalytics"]:
                d_rows.append([
                    d["name"],
                    str(d["studentCount"]),
                    "Suppressed (<3)" if d["privacySuppressed"] else f"{d['avgReadiness'] or 0}%",
                    "Suppressed (<3)" if d["privacySuppressed"] else str(d["jobReadyCount"] or 0),
                ])
            items.append(_styled_table(d_rows, [215, 90, 105, 105]))

        return items

    return _build_pdf(f"Institution Report - {inst['name']}", _build)


def generate_enterprise_pdf(db: Session, user: User, org_id: str) -> bytes:
    from app.modules.enterprise_workforce.service import get_dashboard

    dash = get_dashboard(db, user, org_id)
    org = dash["organization"]
    m = dash["metrics"]

    def _build(h1, h2, body):
        items = [
            Paragraph(f"Enterprise Workforce Intelligence Report — {org['name']}", h1),
            Paragraph(
                f"<b>Industry:</b> {org['industry']} &nbsp;|&nbsp; "
                f"<b>Size:</b> {org['sizeRange']} &nbsp;|&nbsp; "
                f"<b>Role Scope:</b> {dash['myRole']}",
                body,
            ),
            Spacer(1, 8),
            Paragraph("Aggregate Workforce Capabilities & Programs", h2),
            _styled_table(
                [
                    ["Metric", "Count"],
                    ["Employees in Scope", str(m["totalEmployees"])],
                    ["Departments / Job Roles", f"{m['departmentsCount']} / {m['jobRolesCount']}"],
                    ["Verified Skills (Assessment / Manager / Project)", str(m["verifiedSkillsCount"])],
                    ["Self-Declared Skills (Unverified)", str(m["declaredSkillsCount"])],
                    ["Active Individual Development Plans (IDPs)", str(m["activeDevelopmentPlans"])],
                    ["Open Internal Mobility Opportunities", str(m["openInternalOpportunities"])],
                    ["Active Reskilling Programs", str(m["reskillingPrograms"])],
                ],
                [355, 160],
            ),
            Spacer(1, 6),
            Paragraph(
                "<i>Privacy Note: Private outplacement records and individual employee confidential notes are excluded from aggregate reports.</i>",
                body,
            ),
        ]
        return items

    return _build_pdf(f"Enterprise Workforce Report - {org['name']}", _build)


def generate_incubator_pdf(db: Session, user: User, incubator_id: str) -> bytes:
    from app.modules.incubators.service import get_dashboard

    dash = get_dashboard(db, user, incubator_id)
    inc = dash["incubator"]
    m = dash["metrics"]

    def _build(h1, h2, body):
        items = [
            Paragraph(f"Incubator Cohort & Startup Report — {inc['name']}", h1),
            Paragraph(
                f"<b>Type:</b> {inc['orgType']} &nbsp;|&nbsp; "
                f"<b>Location:</b> {inc['operatingLocation']} &nbsp;|&nbsp; "
                f"<b>Role Scope:</b> {dash['myRole']}",
                body,
            ),
            Spacer(1, 8),
            Paragraph("Portfolio & Cohort Metrics", h2),
            _styled_table(
                [
                    ["Metric", "Value"],
                    ["Total Applications / Accepted", f"{m['totalApplications']} / {m['acceptedStartups']}"],
                    ["Active Startups / Cohorts", f"{m['activeStartups']} / {m['activeCohorts']}"],
                    ["Mentor Network / Sessions", f"{m['mentorNetwork']} / {m['mentorshipSessions']}"],
                    ["Avg Self-Tracked MVP Progress", f"{m['mvpCompletionAvg']}%"],
                    ["Avg Pitch & Readiness Checklist", f"{m['fundingReadinessAvg']}%"],
                ],
                [340, 175],
            ),
        ]
        if dash["startups"]:
            items.append(Paragraph("Startups in Scope", h2))
            s_rows = [["Startup", "Industry", "Stage", "MVP %", "Readiness %"]]
            for s in dash["startups"][:25]:
                s_rows.append([s["name"], s["industry"], s["stage"], f"{s['mvpCompletionPct']}%", f"{s['fundingReadinessPct']}%"])
            items.append(_styled_table(s_rows, [160, 110, 95, 70, 80]))
        return items

    return _build_pdf(f"Incubator Report - {inc['name']}", _build)
