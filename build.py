"""Run python build.py offline or python build.py --refresh to update the site."""
from pathlib import Path
from datetime import datetime,timezone
from urllib.request import urlopen,Request
import csv,io,json,itertools,zipfile,time,sys,tempfile,re
import numpy as np
from scipy.optimize import linear_sum_assignment
from sklearn.cluster import KMeans
from sklearn.decomposition import PCA
from sklearn.metrics import silhouette_score
from sklearn.preprocessing import StandardScaler
from threadpoolctl import threadpool_limits
from umap import UMAP

ROOT=Path(__file__).resolve().parent
CODES=['NY.GDP.PCAP.PP.KD','SP.DYN.LE00.IN','SP.DYN.IMRT.IN','IT.NET.USER.ZS','SL.UEM.TOTL.ZS']
MINIMUM=150
BASE='https://api.worldbank.org/v2/'
FILES={'countries.json':BASE+'country?format=json&per_page=400',
       **{c+'.zip':BASE+'en/indicator/'+c+'?downloadformat=csv' for c in CODES}}

def require(ok,msg):
    if not ok: raise ValueError(msg)

def download(folder):
    for file,url in FILES.items():
        for attempt in range(4):
            try:
                with urlopen(Request(url,headers={'User-Agent':'ParallelNations/1.0'}),timeout=75) as r: body=r.read()
                if file.endswith('.zip'): zipfile.ZipFile(io.BytesIO(body)).close()
                else: json.loads(body)
                (folder/file).write_bytes(body)
                break
            except (OSError,ValueError,zipfile.BadZipFile):
                if attempt==3: raise
                time.sleep(2**attempt)

def read(folder):
    meta,items=json.loads((folder/'countries.json').read_bytes())
    require(meta['pages']==1 and len(items)==int(meta['total']),'Incomplete country list')
    countries={r['id']:r for r in items if r['region']['id']!='NA'}
    columns=[]; releases={}
    for code in CODES:
        with zipfile.ZipFile(folder/(code+'.zip')) as archive:
            file=next(f for f in archive.namelist() if f.startswith('API_') and f.endswith('.csv'))
            rows=list(csv.reader(io.StringIO(archive.read(file).decode('utf-8-sig'))))
        start=next(i for i,r in enumerate(rows) if r[:2]==['Country Name','Country Code'])
        releases[code]=next(r[1] for r in rows[:start] if r and r[0]=='Last Updated Date')
        col={}
        for r in rows[start+1:]:
            if not r or r[1] not in countries: continue
            require(r[3]==code and r[1] not in col,'Bad indicator or duplicate country')
            col[r[1]]={int(y):float(v) for y,v in zip(rows[start],r) if y.isdigit() and int(y)>=2000 and v.strip()}
        columns.append(col)
    panel={}
    for year in range(2000,datetime.now(timezone.utc).year+1):
        ids=sorted((i for i in countries if all(year in c.get(i,{}) for c in columns)),key=lambda i:countries[i]['name'])
        print(year,len(ids),flush=True)
        if len(ids)<MINIMUM: continue
        values=np.array([[c[i][year] for c in columns] for i in ids])
        require(np.isfinite(values).all() and (values[:,:3]>0).all() and (values[:,3:]>=0).all() and (values[:,3:]<=100.01).all() and values[:,1].max()<130 and values[:,2].max()<1000,'Invalid data in '+str(year))
        require(all(re.fullmatch('[A-Z0-9]{3}',i) and '<' not in countries[i]['name'] and '>' not in countries[i]['name'] for i in ids),'Invalid codes or names')
        panel[year]=(ids,values)
    require(set(range(2000,2025))<=panel.keys(),'Historical coverage dropped below floor')
    return countries,panel,releases

def align(a,b,k):
    counts=np.zeros((k,k),int)
    np.add.at(counts,(a,b),1)
    old,new=linear_sum_assignment(-counts)
    return old[np.argsort(new)][b]

def fit(ids,raw,countries,previous):
    x=raw.copy()
    x[:,[0,2]]=np.log(x[:,[0,2]])
    z=StandardScaler().fit_transform(x)
    out=dict(ids=ids,names=[countries[i]['name'] for i in ids],values=raw.round(5).tolist(),z=z.round(7).tolist(),models={})
    base={}
    for size in [5,4,3]:
        for subset in itertools.combinations(range(5),size):
            features=z[:,subset]
            pca=PCA(n_components=3).fit(features)
            coords=UMAP(n_components=3,n_neighbors=12,n_epochs=150,compatibility_layout=True,n_jobs=1,random_state=42).fit_transform(features)
            model=dict(pca=pca.transform(features).round(4).tolist(),variance=round(100*pca.explained_variance_ratio_.sum(),1),umap=coords.astype(float).round(4).tolist())
            for k in range(3,8):
                labels=KMeans(n_clusters=k,random_state=42,n_init=30).fit_predict(features)
                if size==5:
                    if previous:
                        lookup=dict(zip(previous['ids'],previous['models']['01234'][k][0]))
                        common=[n for n,i in enumerate(ids) if i in lookup]
                        counts=np.zeros((k,k),int)
                        np.add.at(counts,([lookup[ids[n]] for n in common],labels[common]),1)
                        a,b=linear_sum_assignment(-counts)
                        labels=a[np.argsort(b)][labels]
                    base[k]=labels
                else: labels=align(base[k],labels,k)
                model[k]=[labels.tolist(),round(silhouette_score(features,labels),3)]
            out['models'][''.join(map(str,subset))]=model
    return out

def main():
    with tempfile.TemporaryDirectory() as temp:
        folder=ROOT/'snapshots'
        if '--refresh' in sys.argv:
            folder=Path(temp)
            download(folder)
        countries,panel,releases=read(folder)
        result={'updated':datetime.now(timezone.utc).date().isoformat() if '--refresh' in sys.argv else (folder/'checked.txt').read_text().strip(),'sources':releases,'minimum':MINIMUM,'years':{},'points':{}}
        prev=None
        for y,(ids,raw) in panel.items():
            print('Building',y,flush=True)
            prev=fit(ids,raw,countries,prev)
            result['years'][y]=prev
            for i in ids:
                row=countries[i]
                if row['longitude'] and row['latitude']:
                    result['points'][i]=[float(row['longitude']),float(row['latitude'])]
        output=ROOT/'analysis.js.tmp'
        output.write_text('const HISTORY='+json.dumps(result,separators=(',',':'),allow_nan=False)+';')
        output.replace(ROOT/'analysis.js')
        if '--refresh' in sys.argv:
            for file in FILES: (ROOT/'snapshots'/file).write_bytes((folder/file).read_bytes())
            (ROOT/'snapshots'/'checked.txt').write_text(result['updated'])
if __name__=='__main__':
    with threadpool_limits(1):main()
