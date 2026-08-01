import io
import logging
from typing import Optional

logger = logging.getLogger(__name__)

try:
    from reportlab.lib.pagesizes import letter, A4
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib.units import inch
    from reportlab.lib.colors import HexColor
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, HRFlowable
    from reportlab.lib.enums import TA_LEFT, TA_CENTER
    HAS_REPORTLAB = True
except ImportError:
    HAS_REPORTLAB = False
    logger.warning("reportlab not installed. PDF generation unavailable.")


def generate_resume_pdf(
    name: str,
    contact: dict,
    summary: str,
    skills: list,
    experience: list,
    education: list,
    projects: list = None,
    certifications: list = None,
    achievements: list = None
) -> Optional[bytes]:
    """Generate ATS-friendly PDF resume."""

    if not HAS_REPORTLAB:
        logger.error("reportlab not installed")
        return None

    try:
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=letter,
            rightMargin=0.75 * inch,
            leftMargin=0.75 * inch,
            topMargin=0.5 * inch,
            bottomMargin=0.5 * inch
        )

        styles = getSampleStyleSheet()

        name_style = ParagraphStyle(
            'ResumeName',
            parent=styles['Heading1'],
            fontSize=20,
            textColor=HexColor('#1a1a2e'),
            spaceAfter=4,
            alignment=TA_CENTER,
            fontName='Helvetica-Bold'
        )

        contact_style = ParagraphStyle(
            'ContactInfo',
            parent=styles['Normal'],
            fontSize=9,
            textColor=HexColor('#555555'),
            alignment=TA_CENTER,
            spaceAfter=8,
            fontName='Helvetica'
        )

        section_style = ParagraphStyle(
            'SectionHeader',
            parent=styles['Heading2'],
            fontSize=12,
            textColor=HexColor('#2d3436'),
            spaceBefore=12,
            spaceAfter=4,
            fontName='Helvetica-Bold',
            borderWidth=0,
            borderPadding=0,
        )

        body_style = ParagraphStyle(
            'BodyText',
            parent=styles['Normal'],
            fontSize=10,
            textColor=HexColor('#333333'),
            leading=14,
            spaceAfter=4,
            fontName='Helvetica'
        )

        bullet_style = ParagraphStyle(
            'BulletText',
            parent=body_style,
            leftIndent=20,
            bulletIndent=8,
            spaceAfter=2,
        )

        entry_title_style = ParagraphStyle(
            'EntryTitle',
            parent=body_style,
            fontSize=10,
            fontName='Helvetica-Bold',
            spaceAfter=2,
        )

        entry_subtitle_style = ParagraphStyle(
            'EntrySubtitle',
            parent=body_style,
            fontSize=9,
            textColor=HexColor('#666666'),
            spaceAfter=2,
        )

        elements = []

        elements.append(Paragraph(name.upper(), name_style))

        contact_parts = []
        if contact.get('email'):
            contact_parts.append(contact['email'])
        if contact.get('phone'):
            contact_parts.append(contact['phone'])
        if contact.get('location'):
            contact_parts.append(contact['location'])
        if contact.get('linkedin'):
            contact_parts.append(contact['linkedin'])
        if contact.get('github'):
            contact_parts.append(contact['github'])
        if contact_parts:
            elements.append(Paragraph(' | '.join(contact_parts), contact_style))

        elements.append(HRFlowable(width="100%", thickness=1, color=HexColor('#2d3436')))
        elements.append(Spacer(1, 6))

        if summary:
            elements.append(Paragraph('PROFESSIONAL SUMMARY', section_style))
            elements.append(HRFlowable(width="100%", thickness=0.5, color=HexColor('#cccccc')))
            elements.append(Spacer(1, 4))
            elements.append(Paragraph(summary, body_style))
            elements.append(Spacer(1, 4))

        if skills:
            elements.append(Paragraph('TECHNICAL SKILLS', section_style))
            elements.append(HRFlowable(width="100%", thickness=0.5, color=HexColor('#cccccc')))
            elements.append(Spacer(1, 4))
            skill_text = ' | '.join(skills)
            elements.append(Paragraph(skill_text, body_style))
            elements.append(Spacer(1, 4))

        if experience:
            elements.append(Paragraph('PROFESSIONAL EXPERIENCE', section_style))
            elements.append(HRFlowable(width="100%", thickness=0.5, color=HexColor('#cccccc')))
            elements.append(Spacer(1, 4))
            for exp in experience:
                title = exp.get('title', '')
                company = exp.get('company', '')
                dates = exp.get('dates', '')
                header = f"{title}"
                if company:
                    header += f" at {company}"
                elements.append(Paragraph(header, entry_title_style))
                if dates:
                    elements.append(Paragraph(dates, entry_subtitle_style))
                bullets = exp.get('bullets', [])
                for bullet in bullets:
                    elements.append(Paragraph(f"• {bullet}", bullet_style))
                if not bullets and exp.get('raw'):
                    for line in exp['raw'].split('\n'):
                        line = line.strip()
                        if line and len(line) > 10:
                            elements.append(Paragraph(f"• {line}", bullet_style))
                elements.append(Spacer(1, 4))

        if education:
            elements.append(Paragraph('EDUCATION', section_style))
            elements.append(HRFlowable(width="100%", thickness=0.5, color=HexColor('#cccccc')))
            elements.append(Spacer(1, 4))
            for edu in education:
                inst = edu.get('institution', '')
                degree = edu.get('degree', '')
                dates = edu.get('dates', '')
                if inst:
                    elements.append(Paragraph(inst, entry_title_style))
                if degree:
                    elements.append(Paragraph(degree, entry_subtitle_style))
                if dates:
                    elements.append(Paragraph(dates, entry_subtitle_style))
                elements.append(Spacer(1, 4))

        if projects:
            elements.append(Paragraph('PROJECTS', section_style))
            elements.append(HRFlowable(width="100%", thickness=0.5, color=HexColor('#cccccc')))
            elements.append(Spacer(1, 4))
            for proj in projects:
                pname = proj.get('name', '')
                desc = proj.get('description', '')
                techs = proj.get('technologies', [])
                if pname:
                    elements.append(Paragraph(pname, entry_title_style))
                if desc:
                    elements.append(Paragraph(desc, body_style))
                if techs:
                    elements.append(Paragraph(f"Technologies: {', '.join(techs)}", entry_subtitle_style))
                elements.append(Spacer(1, 4))

        if certifications:
            elements.append(Paragraph('CERTIFICATIONS', section_style))
            elements.append(HRFlowable(width="100%", thickness=0.5, color=HexColor('#cccccc')))
            elements.append(Spacer(1, 4))
            for cert in certifications:
                elements.append(Paragraph(f"• {cert}", bullet_style))
            elements.append(Spacer(1, 4))

        if achievements:
            elements.append(Paragraph('ACHIEVEMENTS', section_style))
            elements.append(HRFlowable(width="100%", thickness=0.5, color=HexColor('#cccccc')))
            elements.append(Spacer(1, 4))
            for ach in achievements:
                elements.append(Paragraph(f"• {ach}", bullet_style))

        doc.build(elements)
        pdf_bytes = buffer.getvalue()
        buffer.close()
        return pdf_bytes

    except Exception as e:
        logger.error(f"PDF generation failed: {str(e)}")
        return None
