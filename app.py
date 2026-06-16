import os
import re
import time
import io
import csv
from flask import Flask, jsonify, render_template, request, Response

app = Flask(__name__)

# Directory where release notes are stored
RELEASE_NOTES_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'release_notes')

# Ensure the directory exists
os.makedirs(RELEASE_NOTES_DIR, exist_ok=True)

def get_release_metadata(filename):
    """Extract metadata (version, date) and content from file content or filename."""
    filepath = os.path.join(RELEASE_NOTES_DIR, filename)
    version = filename.replace('.md', '')
    date = 'Unknown Date'
    content = ''
    
    # Try to extract version, date, and content from the file
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()
            f.seek(0)
            first_line = f.readline().strip()
            # Match patterns like "# Version 1.2.0 (June 16, 2026)" or "# v1.0.0 - 2026-06-16"
            match = re.search(r'#\s*(?:Version|v)?\s*([0-9a-zA-Z\.\-]+)\s*(?:\((.*?)\)|-\s*(.*))', first_line, re.IGNORECASE)
            if match:
                version = match.group(1)
                date = match.group(2) or match.group(3)
            else:
                # Fallback if first line doesn't match: get file modification time
                mtime = os.path.getmtime(filepath)
                date = time.strftime('%B %d, %Y', time.localtime(mtime))
    except Exception:
        pass
        
    return {
        'version': version,
        'date': date,
        'filename': filename,
        'content': content
    }

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/releases', methods=['GET'])
def get_releases():
    # Simulate a network latency if requested, or default 0.8s for smooth UX spinner presentation
    delay = request.args.get('delay', default=0.8, type=float)
    if delay > 0:
        time.sleep(delay)
        
    try:
        files = [f for f in os.listdir(RELEASE_NOTES_DIR) if f.endswith('.md')]
        # Sort files: we want newer versions first.
        # Simple semantic version sorting fallback or alphabetical descending
        def sort_key(filename):
            version_str = filename.replace('.md', '')
            # Try to extract numeric parts for semver sorting
            parts = re.findall(r'\d+', version_str)
            return [int(p) for p in parts] if parts else [0]
            
        files.sort(key=sort_key, reverse=True)
        
        releases = [get_release_metadata(f) for f in files]
        return jsonify({'success': True, 'releases': releases})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/releases/<version>', methods=['GET'])
def get_release(version):
    # Simulate network latency if requested
    delay = request.args.get('delay', default=0.5, type=float)
    if delay > 0:
        time.sleep(delay)
        
    filename = f"{version}.md"
    filepath = os.path.join(RELEASE_NOTES_DIR, filename)
    
    if not os.path.exists(filepath):
        # Check if version has different formatting
        # Iterate files to match version
        matched_file = None
        for f in os.listdir(RELEASE_NOTES_DIR):
            if f.endswith('.md') and f.replace('.md', '').lower() == version.lower():
                matched_file = f
                break
        if matched_file:
            filepath = os.path.join(RELEASE_NOTES_DIR, matched_file)
        else:
            return jsonify({'success': False, 'error': 'Release not found'}), 404
            
    try:
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()
            
        metadata = get_release_metadata(os.path.basename(filepath))
        return jsonify({
            'success': True,
            'version': metadata['version'],
            'date': metadata['date'],
            'content': content
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/releases', methods=['POST'])
def create_release():
    data = request.get_json()
    if not data or 'version' not in data or 'content' not in data:
        return jsonify({'success': False, 'error': 'Missing version or content'}), 400
        
    version = data['version'].strip()
    # Clean version string for filename compatibility (e.g. replace spaces with dashes, remove bad chars)
    filename_version = re.sub(r'[^\w\.\-]', '_', version)
    
    date = data.get('date', '').strip()
    if not date:
        date = time.strftime('%B %d, %Y')
        
    content = data['content']
    
    # Ensure content starts with standard markdown title if not already present
    title_pattern = rf"^#\s*(?:Version|v)?\s*{re.escape(version)}"
    if not re.match(title_pattern, content.strip(), re.IGNORECASE):
        content = f"# Version {version} ({date})\n\n" + content
        
    filepath = os.path.join(RELEASE_NOTES_DIR, f"{filename_version}.md")
    
    try:
        with open(filepath, 'w', encoding='utf-8') as f:
            f.write(content)
            
        return jsonify({
            'success': True,
            'message': 'Release notes saved successfully',
            'version': version,
            'date': date
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/export/csv', methods=['GET'])
def export_csv():
    try:
        files = [f for f in os.listdir(RELEASE_NOTES_DIR) if f.endswith('.md')]
        # Sort files: we want newer versions first.
        def sort_key(filename):
            version_str = filename.replace('.md', '')
            parts = re.findall(r'\d+', version_str)
            return [int(p) for p in parts] if parts else [0]
            
        files.sort(key=sort_key, reverse=True)
        
        # Create CSV in memory
        output = io.StringIO()
        writer = csv.writer(output)
        # Write headers
        writer.writerow(['Version', 'Release Date', 'Category', 'Change Item / Description'])
        
        for f in files:
            meta = get_release_metadata(f)
            content = meta['content']
            
            # Markdown Bullet Point Parser
            lines = content.split('\n')
            current_category = "General"
            bullet_count = 0
            
            for line in lines:
                line_stripped = line.strip()
                if not line_stripped:
                    continue
                
                # Check for headers: ## or ###
                header_match = re.match(r'^#{2,3}\s*(.*)', line_stripped)
                if header_match:
                    raw_cat = header_match.group(1).strip()
                    # Strip emojis and special characters from category name
                    cleaned_cat = re.sub(r'[^\w\s\&\/\-\.\(\)]', '', raw_cat).strip()
                    if cleaned_cat:
                        current_category = cleaned_cat
                    continue
                
                # Check for bullet points
                bullet_match = re.match(r'^[\*\-\+]\s+(.*)', line_stripped)
                if bullet_match:
                    item_text = bullet_match.group(1).strip()
                    # Clean markdown bold markup e.g. **Title**: value -> Title: value
                    cleaned_item = re.sub(r'\*\*([^*]+)\*\*:', r'\1:', item_text)
                    cleaned_item = cleaned_item.replace('**', '')
                    writer.writerow([meta['version'], meta['date'], current_category, cleaned_item])
                    bullet_count += 1
            
            # Fallback if no bullet points were parsed
            if bullet_count == 0:
                # Write the whole content minus the title line
                clean_lines = [l.strip() for l in lines if l.strip() and not l.strip().startswith('#')]
                full_desc = " ".join(clean_lines)
                writer.writerow([meta['version'], meta['date'], "General Release Notes", full_desc])
                
        # Return CSV response
        response = Response(output.getvalue(), mimetype='text/csv')
        response.headers['Content-Disposition'] = 'attachment; filename=consolidated_changelog.csv'
        return response
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)
