# Sorgenti in $NILO4D_DATA (predefinito ./data): GeoJSON di Natural Earth e pacchetto npm three-globe estratto in package/
import json,os,numpy as np
from PIL import Image,ImageFilter
Image.MAX_IMAGE_PIXELS=None
from shapely.geometry import shape,box,LineString
from shapely.ops import unary_union,linemerge
L0,L1,B0,B1=-12,50,15,58
D=os.environ.get('NILO4D_DATA','data')+'/'
out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets','');os.makedirs(out,exist_ok=True)
def crop(im,w):
    W,H=im.size
    c=im.crop((round((L0+180)/360*W),round((90-B1)/180*H),round((L1+180)/360*W),round((90-B0)/180*H)))
    return c.resize((w,round(w*(B1-B0)/(L1-L0))),Image.BICUBIC)
t=Image.open(D+'package/example/img/earth-topology.png').convert('L');crop(t,352).save(out+'height.png',optimize=True)
m=Image.open(D+'package/example/img/earth-blue-marble.jpg').convert('RGB');print(m.size)
# riempi il mare con i colori di terra vicini, poi sfoca: cosi' la costa vettoriale resta netta
a=np.array(crop(m,620)).astype(float)
land=unary_union([shape(f['geometry']).buffer(0) for f in json.load(open(D+'ne_50m_land.json'))['features']]).intersection(box(L0-1,B0-1,L1+1,B1+1))
lakes=unary_union([shape(f['geometry']).buffer(0) for f in json.load(open(D+'ne_50m_lakes.json'))['features'] if f['properties']['name'] in('Lake Van','Dead Sea','Lake Urmia','Lake Ladoga','Lake Balaton','Lake Geneva','Lago di Garda','Lake Garda','Lake Constance','Lake Tuz')or False]).intersection(box(L0,B0,L1,B1))
from PIL import ImageDraw
h,w=a.shape[:2];mk=Image.new('L',(w,h),0);d=ImageDraw.Draw(mk)
P=lambda c:[((x-L0)/(L1-L0)*w,(B1-y)/(B1-B0)*h) for x,y,*_ in c]
polys=lambda g:[p for p in getattr(g,'geoms',[g]) if p.geom_type=='Polygon']
for p in polys(land):
    d.polygon(P(p.exterior.coords),fill=255)
    for i in p.interiors:d.polygon(P(i.coords),fill=0)
M=(np.array(mk.filter(ImageFilter.MinFilter(3)))>128).astype(float)
def bl(x,r):return np.array(Image.fromarray(np.clip(x,0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(float)
res=np.zeros_like(a);done=np.zeros((h,w))
for r in(1.5,4,10,30,80):
    wt=bl(M*255,r)/255
    for k in range(3):
        v=bl(a[...,k]*M,r)/np.maximum(wt,1e-3)
        res[...,k]+=np.where((done==0)&(wt>.25),v,0)
    done=np.where(wt>.25,1,done)
res[done==0]=(150,140,100)
from PIL import ImageEnhance
Image.fromarray(np.clip(res,0,255).astype('uint8')).save(out+'biome.jpg',quality=82)
enc=lambda c:[round(v*1000) for x,y,*_ in c for v in(x,y)]
s=land.simplify(.02)
LA=[[enc(p.exterior.coords)]+[enc(i.coords) for i in p.interiors] for p in polys(s) if p.area>.004]
names={'Rosetta Branch':'N','Damietta Branch':'N','Nile':'N','Atbara':'r','Tigris':'r','Dicle':'r','Euphrates':'r','Firat':'r','Al Furat':'r','Shatt al Arab':'r','Jordan':'r','Danube':'r','Donau':'r','Rhine':'r','Rhein':'r','Rhin':'r','Rhône':'r','Po':'r','Tevere':'r','Seine':'r','Loire':'r','Elbe':'r','Ebro':'r','Guadalquivir':'r','Kiz?lirmak':'r','Dnipro':'r','Thames':'r','Garonne':'r','Oder':'r','Vistula':'r','Dniester':'r','Tajo':'r','Tejo':'r','Murat':'r','Evros':'r','Waal':'r'}
R=[]
for f in json.load(open(D+'ne_10m_rivers_lake_centerlines.json'))['features']:
    k=names.get(f['properties']['name'])
    if not k or not f['geometry']:continue
    g=shape(f['geometry']).intersection(box(L0,B0,L1,B1)).simplify(.004 if k=='N' else .03)
    for l in getattr(g,'geoms',[g]):
        if l.geom_type=='LineString' and len(l.coords)>1:R.append([k,enc(l.coords)])
json.dump(dict(land=LA,lakes=[[enc(p.exterior.coords)] for p in polys(lakes.simplify(.02)) if p.area>.01],rivers=R),open(out+'vector.json','w'),separators=(',',':'))
