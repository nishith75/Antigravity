import urllib.request
import xml.etree.ElementTree as ET
from flask import Flask, jsonify, render_template

app = Flask(__name__)

# Namespace for Atom feed
ATOM_NS = {'atom': 'http://www.w3.org/2005/Atom'}

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    url = 'https://docs.cloud.google.com/feeds/bigquery-release-notes.xml'
    try:
        req = urllib.request.Request(
            url, 
            headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}
        )
        with urllib.request.urlopen(req, timeout=10) as response:
            xml_data = response.read()
            
        root = ET.fromstring(xml_data)
        entries = []
        
        for entry in root.findall('atom:entry', ATOM_NS):
            title = entry.find('atom:title', ATOM_NS)
            title_text = title.text if title is not None else 'Unknown Date'
            
            updated = entry.find('atom:updated', ATOM_NS)
            updated_text = updated.text if updated is not None else ''
            
            # Find alternative link if exists, otherwise first link
            link = entry.find('atom:link[@rel="alternate"]', ATOM_NS)
            if link is None:
                link = entry.find('atom:link', ATOM_NS)
            link_href = link.attrib.get('href', '') if link is not None else ''
            
            content = entry.find('atom:content', ATOM_NS)
            content_html = content.text if content is not None else ''
            
            entries.append({
                'date': title_text,
                'updated': updated_text,
                'link': link_href,
                'content': content_html
            })
            
        return jsonify({'success': True, 'data': entries})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, port=5000)
