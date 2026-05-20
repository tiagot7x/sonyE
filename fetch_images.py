import urllib.request
import json
import urllib.parse
import re
import time
import os

def get_image(query):
    url = f"https://en.wikipedia.org/w/api.php?action=query&prop=pageimages&format=json&piprop=original&generator=search&gsrsearch={urllib.parse.quote(query)}&gsrlimit=2"
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'Bot-Lens-Images (tix@example.com)'})
        with urllib.request.urlopen(req) as response:
            data = json.loads(response.read().decode())
            pages = data.get('query', {}).get('pages', {})
            for page_id, page_info in pages.items():
                if 'original' in page_info:
                    src = page_info['original']['source']
                    if src.lower().endswith('.jpg') or src.lower().endswith('.png') or src.lower().endswith('.jpeg'):
                        # Avoid random irrelevant images that sometimes pop up
                        if "logo" not in src.lower() and "icon" not in src.lower():
                            return src
    except Exception as e:
        pass
    return None

js_file = '/Users/tix/.gemini/antigravity/scratch/dof-simulator/lenses.js'
with open(js_file, 'r', encoding='utf-8') as f:
    content = f.read()

lines = content.split('\n')
new_lines = []
success_count = 0

for line in lines:
    if '{ id:' in line and 'imageUrl: defaultImg' in line:
        match = re.search(r'name:\s*"([^"]+)"', line)
        brand_match = re.search(r'brand:\s*"([^"]+)"', line)
        if match and brand_match:
            name = match.group(1)
            brand = brand_match.group(1)
            
            # Formats to try
            queries = [
                f"{brand} {name} lens",
                f"{brand} {name.replace('FE ', '')}",
            ]
            
            img_url = None
            for q in queries:
                print(f"Buscando: {q}")
                img_url = get_image(q)
                if img_url:
                    break
                time.sleep(0.3)
            
            if img_url:
                print(f" -> Achou: {img_url}")
                line = line.replace('imageUrl: defaultImg', f'imageUrl: "{img_url}"')
                success_count += 1
            else:
                print(" -> Nada encontrado.")
    new_lines.append(line)

with open(js_file, 'w', encoding='utf-8') as f:
    f.write('\n'.join(new_lines))

print(f"Finalizado! {success_count} imagens encontradas e atualizadas.")
