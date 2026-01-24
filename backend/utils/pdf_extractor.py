"""
Advanced PDF extraction using pypdf + pdfminer.six hybrid approach
Handles text-based PDFs, scanned PDFs, and complex formatting
"""

import io
import re
import logging
from typing import Optional, Dict
from pypdf import PdfReader
from pdfminer.high_level import extract_text as pdfminer_extract
from pdfminer.layout import LAParams

logger = logging.getLogger(__name__)

class AdvancedPDFExtractor:
    """Advanced PDF text extraction with multiple fallback strategies"""
    
    def __init__(self):
        self.stop_words = {
            'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 
            'of', 'with', 'by', 'from', 'as', 'is', 'was', 'are', 'were', 'been'
        }
    
    def extract_text_hybrid(self, pdf_bytes: bytes) -> Dict[str, any]:
        """
        Extract text using hybrid approach:
        1. Try pypdf (faster, good for standard PDFs)
        2. Fall back to pdfminer (better for complex layouts)
        3. Apply cleanup and noise removal
        
        Returns dict with:
            - text: cleaned extracted text
            - page_count: number of pages
            - extraction_method: which method was used
            - quality_score: estimated extraction quality (0-100)
        """
        result = {
            'text': '',
            'page_count': 0,
            'extraction_method': 'none',
            'quality_score': 0,
            'metadata': {}
        }
        
        try:
            # Method 1: Try pypdf first (faster)
            pypdf_text, pypdf_pages = self._extract_with_pypdf(pdf_bytes)
            pypdf_quality = self._assess_quality(pypdf_text)
            
            result['page_count'] = pypdf_pages
            
            # If pypdf produces good quality, use it
            if pypdf_quality >= 70:
                result['text'] = self._clean_text(pypdf_text)
                result['extraction_method'] = 'pypdf'
                result['quality_score'] = pypdf_quality
                logger.info(f"Extracted {len(pypdf_text)} chars using pypdf (quality: {pypdf_quality})")
                return result
            
            # Method 2: Try pdfminer for better layout handling
            logger.info(f"pypdf quality low ({pypdf_quality}), trying pdfminer...")
            pdfminer_text = self._extract_with_pdfminer(pdf_bytes)
            pdfminer_quality = self._assess_quality(pdfminer_text)
            
            # Use whichever method produces better results
            if pdfminer_quality > pypdf_quality:
                result['text'] = self._clean_text(pdfminer_text)
                result['extraction_method'] = 'pdfminer'
                result['quality_score'] = pdfminer_quality
                logger.info(f"Used pdfminer (quality: {pdfminer_quality})")
            else:
                result['text'] = self._clean_text(pypdf_text)
                result['extraction_method'] = 'pypdf_fallback'
                result['quality_score'] = pypdf_quality
                logger.info(f"Used pypdf despite low quality (quality: {pypdf_quality})")
            
            return result
            
        except Exception as e:
            logger.error(f"PDF extraction failed: {str(e)}", exc_info=True)
            raise Exception(f"Failed to extract PDF: {str(e)}")
    
    def _extract_with_pypdf(self, pdf_bytes: bytes) -> tuple:
        """Extract text using pypdf"""
        try:
            reader = PdfReader(io.BytesIO(pdf_bytes))
            page_count = len(reader.pages)
            
            text = ""
            for page in reader.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n\n"
            
            return text, page_count
        except Exception as e:
            logger.warning(f"pypdf extraction failed: {e}")
            return "", 0
    
    def _extract_with_pdfminer(self, pdf_bytes: bytes) -> str:
        """Extract text using pdfminer with optimized layout parameters"""
        try:
            # Configure layout parameters for better text extraction
            laparams = LAParams(
                line_margin=0.5,      # Space between lines
                word_margin=0.1,      # Space between words
                char_margin=2.0,      # Space between characters
                boxes_flow=0.5,       # How to handle text boxes
                detect_vertical=True, # Detect vertical text
                all_texts=False       # Skip non-text elements
            )
            
            text = pdfminer_extract(
                io.BytesIO(pdf_bytes),
                laparams=laparams
            )
            
            return text
        except Exception as e:
            logger.warning(f"pdfminer extraction failed: {e}")
            return ""
    
    def _assess_quality(self, text: str) -> int:
        """
        Assess extraction quality based on:
        - Length
        - Word/character ratio
        - Presence of common resume sections
        - Readability indicators
        
        Returns score 0-100
        """
        if not text or len(text) < 50:
            return 0
        
        score = 0
        text_lower = text.lower()
        
        # Check length (up to 20 points)
        if len(text) > 200:
            score += min(20, len(text) / 100)
        
        # Check word to character ratio (up to 20 points)
        words = text.split()
        if len(words) > 0:
            avg_word_length = len(text) / len(words)
            if 3 < avg_word_length < 15:  # Normal word length
                score += 20
            elif 15 <= avg_word_length < 25:  # Slightly long
                score += 10
        
        # Check for common resume sections (up to 30 points)
        sections = [
            'experience', 'education', 'skills', 'summary', 
            'work', 'employment', 'objective', 'certification'
        ]
        sections_found = sum(1 for section in sections if section in text_lower)
        score += min(30, sections_found * 7)
        
        # Check for excessive garbage characters (up to 30 points)
        alphanumeric = sum(c.isalnum() or c.isspace() for c in text)
        if len(text) > 0:
            clean_ratio = alphanumeric / len(text)
            score += clean_ratio * 30
        
        return min(100, int(score))
    
    def _clean_text(self, text: str) -> str:
        """
        Clean extracted text:
        - Remove excessive whitespace
        - Fix common OCR errors
        - Normalize spacing
        - Remove noise characters
        """
        if not text:
            return ""
        
        # Remove null bytes and control characters
        text = re.sub(r'[\x00-\x08\x0b-\x0c\x0e-\x1f\x7f]', '', text)
        
        # Replace multiple spaces with single space
        text = re.sub(r' +', ' ', text)
        
        # Replace multiple newlines with max 2
        text = re.sub(r'\n{3,}', '\n\n', text)
        
        # Remove spaces before punctuation
        text = re.sub(r'\s+([,.;:!?])', r'\1', text)
        
        # Fix common spacing issues around hyphens
        text = re.sub(r'(\w)\s*-\s*(\w)', r'\1-\2', text)
        
        # Remove lines that are just noise (single characters, excessive punctuation)
        lines = text.split('\n')
        cleaned_lines = []
        for line in lines:
            line = line.strip()
            # Skip lines with too many special characters
            if len(line) > 0:
                special_char_ratio = sum(not c.isalnum() and not c.isspace() for c in line) / len(line)
                if special_char_ratio < 0.5:  # Less than 50% special characters
                    cleaned_lines.append(line)
        
        text = '\n'.join(cleaned_lines)
        
        # Final cleanup
        text = text.strip()
        
        return text
    
    def extract_metadata(self, pdf_bytes: bytes) -> Dict:
        """Extract PDF metadata"""
        try:
            reader = PdfReader(io.BytesIO(pdf_bytes))
            metadata = {}
            
            if reader.metadata:
                metadata['title'] = reader.metadata.get('/Title', '')
                metadata['author'] = reader.metadata.get('/Author', '')
                metadata['subject'] = reader.metadata.get('/Subject', '')
                metadata['creator'] = reader.metadata.get('/Creator', '')
            
            metadata['page_count'] = len(reader.pages)
            
            return metadata
        except Exception as e:
            logger.warning(f"Metadata extraction failed: {e}")
            return {}

# Global extractor instance
pdf_extractor = AdvancedPDFExtractor()
