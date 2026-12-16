"""Independent validation before publication. Run from any directory."""
import json,itertools,math
from pathlib import Path
from datetime import date
root=Path(__file__).parent
def check(ok,message):
    if not ok:raise ValueError(message)
def read(file,prefix):
    text=(root/file).read_text().strip()
    check(text.startswith(prefix) and text.endswith(';'),file)
    return json.loads(text[len(prefix):-1])

def validate(data):
    land={f['id'] for f in read('map.js','const LAND=')}
    expected={''.join(group) for n in (3,4,5) for group in itertools.combinations('01234',n)}
    check(set(map(str,range(2000,2025)))<=data['years'].keys(),'Missing historical years')
    check(len(data['sources'])==5,'Incomplete API response')
    for day in data['sources'].values():date.fromisoformat(day)
    for year,d in data['years'].items():
        ids=d['ids'];n=len(ids)
        check(n>=150 and len(set(ids))==n==len(d['names']),'Coverage or duplicate IDs in '+year)
        check('POL' in ids and set(ids)<=land|data['points'].keys(),'Missing location in '+year)
        check(set(d['models'])==expected,'Feature sets in '+year)
        def matrix(rows,width):
            check(len(rows)==n and all(len(r)==width and all(map(math.isfinite,r)) for r in rows),'Invalid numbers in '+year)
        matrix(d['values'],5);matrix(d['z'],5)
        for m in d['models'].values():
            matrix(m['pca'],3);matrix(m['umap'],3)
            for k in range(3,8):
                labels,score=m[str(k)]
                check(len(labels)==n and set(labels)==set(range(k)) and -1<=score<=1,'Invalid clustering in '+year)
    print('Validated',len(data['years'])*80,'models. Latest year:',max(data['years']))
if __name__=='__main__':validate(read('analysis.js','const HISTORY='))
