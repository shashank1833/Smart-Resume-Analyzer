import io
import logging
from typing import Optional

logger = logging.getLogger(__name__)

try:
    from docx import Document
    HAS_DOCX = True
except ImportError:
    HAS_DOCX = False
    logger.warning("python-docx not installed. DOCX extraction unavailable.")


def extract_docx(file_bytes: bytes) -> dict:
    """Extract text from DOCX file."""
    if not HAS_DOCX:
        return {
            'text': '',
            'success': False,
            'error': 'python-docx library not installed'
        }

    try:
        doc = Document(io.BytesIO(file_bytes))
        paragraphs = []
        for para in doc.paragraphs:
            if para.text.strip():
                paragraphs.append(para.text)

        for table in doc.tables:
            for row in table.rows:
                row_text = ' | '.join(cell.text.strip() for cell in row.cells if cell.text.strip())
                if row_text:
                    paragraphs.append(row_text)

        text = '\n'.join(paragraphs)

        if not text or len(text) < 50:
            return {
                'text': text,
                'success': False,
                'error': 'Extracted text too short'
            }

        return {
            'text': text,
            'success': True,
            'extraction_method': 'python-docx',
            'quality_score': min(100, len(text) // 10),
            'paragraph_count': len(paragraphs)
        }

    except Exception as e:
        logger.error(f"DOCX extraction failed: {str(e)}")
        return {
            'text': '',
            'success': False,
            'error': str(e)
        }
