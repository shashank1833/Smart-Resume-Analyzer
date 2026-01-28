"""
Version Control Service for Resume Management
Handles version tracking, comparison, and diff generation
"""

import difflib
from datetime import datetime, timezone
from typing import List, Dict, Optional
import logging

logger = logging.getLogger(__name__)

class ResumeVersionControl:
    """Service for managing resume versions"""
    
    def __init__(self, db):
        self.db = db
    
    async def create_version(
        self,
        resume_id: str,
        user_id: str,
        filename: str,
        raw_text: str,
        analysis_data: Optional[Dict] = None
    ) -> Dict:
        """Create a new version of a resume"""
        
        # Get current version number
        versions = await self.db.resume_versions.find(
            {"resume_id": resume_id}
        ).sort("version_number", -1).limit(1).to_list(1)
        
        next_version = 1
        if versions:
            next_version = versions[0]['version_number'] + 1
        
        # Generate change summary if previous version exists
        change_summary = ""
        diff_metadata = {}
        
        if versions:
            prev_version = versions[0]
            change_summary = self._generate_change_summary(
                prev_version['raw_text'],
                raw_text
            )
            diff_metadata = self._calculate_diff_metadata(
                prev_version['raw_text'],
                raw_text
            )
        else:
            change_summary = "Initial version"
            diff_metadata = {
                'word_count': len(raw_text.split()),
                'char_count': len(raw_text),
                'sections_added': 0,
                'sections_removed': 0,
                'sections_modified': 0
            }
        
        # Create version document
        version_doc = {
            'id': f"{resume_id}_v{next_version}",
            'resume_id': resume_id,
            'user_id': user_id,
            'version_number': next_version,
            'filename': filename,
            'raw_text': raw_text,
            'analysis_data': analysis_data,
            'created_at': datetime.now(timezone.utc).isoformat(),
            'change_summary': change_summary,
            'diff_metadata': diff_metadata
        }
        
        await self.db.resume_versions.insert_one(version_doc)
        
        logger.info(f"Created version {next_version} for resume {resume_id}")
        
        return version_doc
    
    async def get_version_history(self, resume_id: str, user_id: str) -> List[Dict]:
        """Get all versions of a resume"""
        versions = await self.db.resume_versions.find(
            {"resume_id": resume_id, "user_id": user_id}
        ).sort("version_number", -1).to_list(100)
        
        return versions
    
    async def get_version(self, version_id: str, user_id: str) -> Optional[Dict]:
        """Get a specific version"""
        version = await self.db.resume_versions.find_one(
            {"id": version_id, "user_id": user_id},
            {"_id": 0}
        )
        return version
    
    async def compare_versions(
        self,
        version1_id: str,
        version2_id: str,
        user_id: str
    ) -> Dict:
        """Compare two versions and generate detailed diff"""
        
        v1 = await self.get_version(version1_id, user_id)
        v2 = await self.get_version(version2_id, user_id)
        
        if not v1 or not v2:
            return None
        
        # Generate text diff
        text_diff = self._generate_text_diff(v1['raw_text'], v2['raw_text'])
        
        # Compare analysis data if both exist
        analysis_diff = {}
        if v1.get('analysis_data') and v2.get('analysis_data'):
            analysis_diff = self._compare_analysis(
                v1['analysis_data'],
                v2['analysis_data']
            )
        
        # Calculate overall changes
        change_stats = self._calculate_change_stats(v1['raw_text'], v2['raw_text'])
        
        return {
            'version1': {
                'id': v1['id'],
                'version_number': v1['version_number'],
                'created_at': v1['created_at'],
                'filename': v1['filename']
            },
            'version2': {
                'id': v2['id'],
                'version_number': v2['version_number'],
                'created_at': v2['created_at'],
                'filename': v2['filename']
            },
            'text_diff': text_diff,
            'analysis_diff': analysis_diff,
            'change_stats': change_stats
        }
    
    def _generate_change_summary(self, old_text: str, new_text: str) -> str:
        """Generate a human-readable summary of changes"""
        old_words = old_text.split()
        new_words = new_text.split()
        
        word_diff = len(new_words) - len(old_words)
        
        # Count line changes
        old_lines = old_text.split('\n')
        new_lines = new_text.split('\n')
        
        matcher = difflib.SequenceMatcher(None, old_lines, new_lines)
        
        additions = 0
        deletions = 0
        modifications = 0
        
        for tag, i1, i2, j1, j2 in matcher.get_opcodes():
            if tag == 'insert':
                additions += (j2 - j1)
            elif tag == 'delete':
                deletions += (i2 - i1)
            elif tag == 'replace':
                modifications += max(i2 - i1, j2 - j1)
        
        summary_parts = []
        
        if word_diff > 0:
            summary_parts.append(f"+{word_diff} words")
        elif word_diff < 0:
            summary_parts.append(f"{word_diff} words")
        
        if additions > 0:
            summary_parts.append(f"+{additions} lines")
        if deletions > 0:
            summary_parts.append(f"-{deletions} lines")
        if modifications > 0:
            summary_parts.append(f"~{modifications} lines modified")
        
        return ", ".join(summary_parts) if summary_parts else "Minor changes"
    
    def _calculate_diff_metadata(self, old_text: str, new_text: str) -> Dict:
        """Calculate detailed diff metadata"""
        return {
            'old_word_count': len(old_text.split()),
            'new_word_count': len(new_text.split()),
            'word_change': len(new_text.split()) - len(old_text.split()),
            'old_char_count': len(old_text),
            'new_char_count': len(new_text),
            'char_change': len(new_text) - len(old_text),
            'similarity_ratio': difflib.SequenceMatcher(None, old_text, new_text).ratio()
        }
    
    def _generate_text_diff(self, old_text: str, new_text: str) -> List[Dict]:
        """Generate line-by-line diff with context"""
        old_lines = old_text.split('\n')
        new_lines = new_text.split('\n')
        
        differ = difflib.Differ()
        diff = list(differ.compare(old_lines, new_lines))
        
        # Format diff for API response
        formatted_diff = []
        for line in diff[:500]:  # Limit to first 500 lines
            if line.startswith('- '):
                formatted_diff.append({'type': 'removed', 'content': line[2:]})
            elif line.startswith('+ '):
                formatted_diff.append({'type': 'added', 'content': line[2:]})
            elif line.startswith('? '):
                continue  # Skip hint lines
            else:
                formatted_diff.append({'type': 'unchanged', 'content': line[2:]})
        
        return formatted_diff
    
    def _calculate_change_stats(self, old_text: str, new_text: str) -> Dict:
        """Calculate high-level change statistics"""
        old_lines = old_text.split('\n')
        new_lines = new_text.split('\n')
        
        matcher = difflib.SequenceMatcher(None, old_lines, new_lines)
        
        stats = {
            'lines_added': 0,
            'lines_removed': 0,
            'lines_modified': 0,
            'similarity_percentage': round(matcher.ratio() * 100, 2)
        }
        
        for tag, i1, i2, j1, j2 in matcher.get_opcodes():
            if tag == 'insert':
                stats['lines_added'] += (j2 - j1)
            elif tag == 'delete':
                stats['lines_removed'] += (i2 - i1)
            elif tag == 'replace':
                stats['lines_modified'] += max(i2 - i1, j2 - j1)
        
        return stats
    
    def _compare_analysis(self, analysis1: Dict, analysis2: Dict) -> Dict:
        """Compare analysis data between versions"""
        
        # Compare skills
        skills1 = set(analysis1.get('technical_skills', []))
        skills2 = set(analysis2.get('technical_skills', []))
        
        tools1 = set(analysis1.get('tools_and_frameworks', []))
        tools2 = set(analysis2.get('tools_and_frameworks', []))
        
        # Compare communication effectiveness (replaces ATS scoring)
        comm1 = analysis1.get('communication_insights', {}).get('overall_assessment', {})
        comm2 = analysis2.get('communication_insights', {}).get('overall_assessment', {})
        
        effectiveness1 = comm1.get('effectiveness', 'Unknown')
        effectiveness2 = comm2.get('effectiveness', 'Unknown')
        
        # Determine improvement
        effectiveness_levels = {'Needs Improvement': 1, 'Moderately Effective': 2, 'Highly Effective': 3, 'Unknown': 0}
        level1 = effectiveness_levels.get(effectiveness1, 0)
        level2 = effectiveness_levels.get(effectiveness2, 0)
        
        return {
            'skills_added': list(skills2 - skills1),
            'skills_removed': list(skills1 - skills2),
            'tools_added': list(tools2 - tools1),
            'tools_removed': list(tools1 - tools2),
            'communication_v1': effectiveness1,
            'communication_v2': effectiveness2,
            'communication_improved': level2 > level1,
            'experience_change': analysis2.get('years_of_experience', 0) - analysis1.get('years_of_experience', 0)
        }
