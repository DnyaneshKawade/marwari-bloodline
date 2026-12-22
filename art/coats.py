"""Paints the horse of painting.jpg in every coat and writes public/coat. mask.png is the horse without its background.
Run from the repository root: pip install opencv-python-headless scipy numpy && python3 art/coats.py
After a change, raise the number in coatUrl (lib/colours.ts)."""
import cv2,numpy as np
from scipy import ndimage as nd
im=cv2.cvtColor(cv2.imread('art/painting.jpg'),cv2.COLOR_BGR2RGB).astype(np.float32)
H,W=im.shape[:2];Y,X=np.mgrid[:H,:W]
a=cv2.imread('art/mask.png',0)>0
R,G,B=im[...,0],im[...,1],im[...,2];V=im.max(2);sat=(V-im.min(2))/np.maximum(V,1)
def poly(*p):
    m=np.zeros((H,W),np.uint8);cv2.fillPoly(m,[np.array(p,np.int32).reshape(-1,2)],1);return m>0
def soft(m,s):return cv2.GaussianBlur(m.astype(np.float32),(0,0),s)
step=lambda x,lo,hi:np.clip((x-lo)/(hi-lo),0,1)
# leftover paper, seen at the edge only
tan=a&(R>120)&(G/np.maximum(R,1)>.52)&(G/np.maximum(R,1)<.78)&(B/np.maximum(G,1)<.72)
hoof=poly(134,797,186,792,192,860,150,856,136,826)|poly(262,968,268,934,284,914,322,906,334,908,328,940,300,968)|poly(535,900,540,872,552,858,592,852,598,866,590,888,560,900)|poly(758,922,764,898,782,884,818,877,824,890,812,914,785,924)
edge=nd.distance_transform_edt(a)
a&=~(tan&~hoof&(edge<26))
l,n=nd.label(a);a=l==1+np.argmax(nd.sum(a,l,range(1,n+1)))
alpha=soft(a,.8)*np.where(a,1,.9);alpha=np.clip(alpha*1.15-.08,0,1)
hoof&=a
hairzone=a&(poly(85,100,150,108,170,120,192,112,255,114,335,180,384,300,372,350,340,385,300,320,240,250,196,190,196,130,172,150,160,165,140,150,100,150)|poly(776,330,850,320,960,400,970,860,880,800,850,440,822,380,790,368))
hair=np.where(hairzone,1-step(V,48,105),0);hair[poly(805,325,970,325,970,860,860,860,850,430,815,380)&a]=1
red=(R-G)/np.maximum(R,1)>.42;red&=(R>70);white=(sat<.32)&(V>105)
lab=np.zeros((H,W),np.uint8);lab[red]=1;lab[white]=2;lab[~a|(hair>.4)|hoof]=0
lab=cv2.medianBlur(lab,5);lab[~a]=0
i=nd.distance_transform_edt(lab==0,return_distances=False,return_indices=True);near=lab[i[0],i[1]]
isred=near==1
# light and shade, the same scale on red and white
S=np.where(isred,R/205,V/240);S=np.clip(S,0,1.04)
d1=nd.distance_transform_edt(~isred);d2=nd.distance_transform_edt(isred)
border=(d1<5.5)&(d2<5.5)&(edge>5)&~hoof
eye=(((X-127)/15)**2+((Y-192)/13)**2<1);mouth=poly(92,276,118,276,118,312,92,306)
bad=((border&~eye&~mouth)|(hair>.12))&a
u=(np.clip(S,0,1)*255).astype(np.uint8);u[~a]=235
clean=cv2.inpaint(u,bad.astype(np.uint8),5,cv2.INPAINT_TELEA).astype(np.float32)/255
clean=np.where(bad,cv2.GaussianBlur(clean,(0,0),2),clean)
rgb=lambda h:np.array([int(h[k:k+2],16) for k in (1,3,5)],np.float32)
def paint(col,s):  # shade towards a dark warm ink, never flat black
    ink=np.array([24,15,14],np.float32);s=np.clip(s,0,1)[...,None];return col*s+ink*(1-s)
rng=np.random.default_rng(7)
def specks(n,lo,hi,seed=7,blur=.7):
    r=np.random.default_rng(seed);m=np.zeros((H,W),np.float32)
    for _ in range(n):cv2.circle(m,(int(r.integers(60,850)),int(r.integers(90,740))),0 if hi<1.2 else int(r.uniform(lo,hi)),1,-1)
    return cv2.GaussianBlur(m,(0,0),blur)
low=np.where(X<205,step(Y,640,735),step(Y,690,765))*a*(Y>600)
def blob(pts,seed,amp=7):
    m=soft(poly(*pts),7);n=cv2.GaussianBlur(np.random.default_rng(seed).normal(size=(H,W)).astype(np.float32),(0,0),9);n/=n.std();return (m+n*amp/60)>.5
def coat(body,mane,points=None,patch=None,white=None,muzzle=None,dapple=0,fleck=None,grey=0,ground=None):
    shape=np.broadcast_to(rgb(body),im.shape).copy()
    s=clean
    if patch: shape=np.where(isred[...,None],rgb(patch),rgb(body));s=S.copy();s=np.where(hair>.12,clean,s)
    if dapple:
        d=np.zeros((H,W),np.float32);r=np.random.default_rng(3)
        for _ in range(300):cv2.ellipse(d,(int(r.integers(170,840)),int(r.integers(230,640))),(int(r.integers(5,11)),int(r.integers(5,9))),0,0,360,1,-1)
        d=cv2.GaussianBlur(d,(0,0),3.2)[...,None];shape=shape*(1-dapple*d)+255*dapple*d
    if grey: d=np.clip(specks(5200,0,1,5,.9)*2.6,0,1)[...,None]*isred[...,None]*grey;shape=shape*(1-d)+245*d
    if fleck: d=np.clip(specks(2600,0,1,9,.8)*2.6,0,1)[...,None]*.8;shape=shape*(1-d)+rgb(fleck)*d
    if points: k=low[...,None]*.93;shape=shape*(1-k)+rgb(points)*k
    if muzzle: k=np.clip(1.5-np.hypot(X-86,Y-290)/34,0,1)[...,None];shape=shape*(1-k)+rgb(muzzle)*k
    if white is not None:
        w=soft(white&a,.7)[...,None];shape=shape*(1-w)+rgb('#f6f1ea')*w
        ln=np.clip(soft(cv2.morphologyEx((white&a).astype(np.uint8),cv2.MORPH_GRADIENT,np.ones((3,3),np.uint8))>0,.7),0,1)*(edge>4);s=s*(1-.7*ln)
    o=paint(shape,s)
    tex=.78+.5*step(V,8,70) if mane!='#16110f' else np.ones((H,W),np.float32)
    strands=cv2.GaussianBlur(V,(0,0),.6)-cv2.GaussianBlur(V,(0,0),4);dark=np.clip(tex+strands/90,.45,1.12)
    ink=np.minimum(im.mean(2),46)[...,None]*np.array([1,.86,.8],np.float32);base=ink if mane=='#16110f' else np.clip(rgb(mane)*dark[...,None],0,255)
    if mane!='#16110f': base=base*(1-(step(3.2-edge,0,3)*.55)[...,None])
    o=o*(1-hair[...,None])+base*hair[...,None]
    e=soft(eye,1.5)[...,None];o=o*(1-e)+im*e
    m=soft(mouth,1.5)[...,None]*.8;o=o*(1-m)+im*m
    h=soft(hoof,.8)[...,None];o=o*(1-h)+im*h
    return np.dstack([np.clip(o,0,255),alpha*255]).astype(np.uint8)
K='#16110f'
bald=blob((150,150,176,118,196,128,190,150,165,178,150,200,142,232,130,262,130,310,60,312,60,270,100,170),2,3)
belly=blob((420,560,470,540,520,556,560,580,540,622,500,660,440,660,410,620),4)
legsw=(np.where(X<205,Y>640+8*np.sin(X/9),Y>668+9*np.sin(X/8)))&(Y>600)
C={'bay':coat('#a8592c',K,points='#2a1a16',muzzle='#3a231b'),'chestnut':coat('#b9552a','#8f3d1a'),
'piebald':coat('#f8f4ee',K,patch='#332c2c'),'skewbald':coat('#f8f4ee',K,patch='#c23c35'),
'grey':coat('#a9b0bd','#4d5260',points='#6b7180',muzzle='#5a5d69',dapple=.3),
'sanjab':coat('#f5f2ee','#6d717e',patch='#8b90a0',grey=.85),
'chamba':coat('#a8592c',K,white=bald|belly|legsw),
'white':coat('#fbf6ef','#efe5d6',muzzle='#efb9ab'),
'dun':coat('#d6b27a','#3f2d20',points='#5b412d',muzzle='#5f4836'),
'dark-bay':coat('#6a3a28',K,points='#231614',muzzle='#2b1a17'),'brown':coat('#70513c',K,points='#33241d',muzzle='#8a6448'),
'black':coat('#423b3a',K),'flea-bitten':coat('#ece8e2','#c3bbb2',fleck='#8a4a2a',muzzle='#8c827d'),'palomino':coat('#dba652','#f7e9cb'),'other':coat('#b3a4a0','#6e5c5c')}
for k,v in C.items():
    o=cv2.cvtColor(v,cv2.COLOR_RGBA2BGRA);q=[cv2.IMWRITE_WEBP_QUALITY,82]
    full=o[74:974,46:962];w=lambda n:cv2.resize(full,(n,round(n*900/916)),interpolation=cv2.INTER_AREA)
    cv2.imwrite(f'public/coat/{k}.webp',full,q);cv2.imwrite(f'public/coat/{k}-s.webp',w(320),q)
    cv2.imwrite(f'public/coat/{k}-head.webp',cv2.resize(o[74:374,56:356],(150,150),interpolation=cv2.INTER_AREA),q)
