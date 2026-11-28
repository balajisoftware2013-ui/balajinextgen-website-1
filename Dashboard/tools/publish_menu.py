"""Run from website root: python tools/publish_menu.py CL00010"""
import sys,json,re,urllib.request,datetime,pathlib,os
cid=sys.argv[1].upper()
if not re.fullmatch(r'CL\d{5}',cid): raise SystemExit('Invalid client ID')
api='https://script.google.com/macros/s/AKfycbwHdqrP4IvuVD2ZkupNybrEkiXu3kmuI6-tQoiHgYxoqr1KgUupeFsi3PIoFEbuv6XA/exec'
with urllib.request.urlopen(api+'?action=PUBLIC_MENU&clientId='+cid,timeout=60) as r: j=json.load(r)
d=j.get('data',{})
if not j.get('success') or not all(isinstance(d.get(k),list) for k in ('food','bar')) or not d['food']+d['bar']: raise SystemExit('Invalid/empty menu; existing snapshot unchanged')
fields=set('id name category price variant size unit veg desc description popular imageUrl categoryPhotoUrl categoryImageUrl photoVerified PHOTO_VERIFIED available isAvailable availability status'.split())
clean={k:[{a:b for a,b in x.items() if a in fields and isinstance(b,(str,int,float,bool,type(None)))} for x in d[k] if isinstance(x,dict) and x.get('name')] for k in ('food','bar')}
if not clean['food']+clean['bar']: raise SystemExit('No named items')
info=d.get('info') or {}; clean['info']={k:info[k] for k in ('name','logoUrl','tagline','customerOrderEnabled') if k in info}; clean['info']['customerOrderEnabled']=False
clean['cards']=[];clean['promo']={}
path=pathlib.Path('assets/menu-snapshots')/(cid+'.json');path.parent.mkdir(parents=True,exist_ok=True)
tmp=path.with_suffix('.tmp');tmp.write_text(json.dumps({'clientId':cid,'publishedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'data':clean},ensure_ascii=False,allow_nan=False),encoding='utf-8');os.replace(tmp,path);print(path,len(clean['food']),len(clean['bar']))
