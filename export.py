from pathlib import Path
base=Path(__file__).parent
page=(base/'index.html').read_text()
page=page.replace('<link rel="stylesheet" href="style.css">','<style>'+(base/'style.css').read_text()+'</style>')
for file in ['d3.min.js','analysis.js','map.js','app.js']:
    page=page.replace(f'<script src="{file}"></script>','<script>'+(base/file).read_text()+'</script>')
(base.parent/'Parallel-Nations-Timeline.html').write_text(page+'<!-- '+(base/'D3-LICENSE.txt').read_text()+' -->')
