import numpy as np, json, sys
from PIL import Image
def load(k):
    im=np.asarray(Image.open(f'raw/{k}.png').convert('RGB')).astype(float); J=json.load(open(f'raw/{k}.json'))
    M,CW,CH=J['M'],J['CW'],J['CH']; c=im[M:M+CH,M:M+CW]
    if CW>CH: c=np.rot90(c)
    return c
def prof(c):
    Y=c@[0.299,0.587,0.114]; H,W=Y.shape
    gx=np.abs(Y[:,2:]-Y[:,:-2]); gx=np.pad(gx,((0,0),(1,1)))
    gy=np.abs(Y[2:,:]-Y[:-2,:]); gy=np.pad(gy,((1,1),(0,0)))
    px=np.percentile(gx[int(.25*H):int(.75*H)],50,axis=0)
    py=np.percentile(gy[:,int(.15*W):int(.85*W)],50,axis=1)
    return px,py
def align(p,N,lo,hi,maxs):
    a=p[:hi+maxs+2]; b=p[::-1][:hi+maxs+2]
    best=None; res=[]
    for s in range(-maxs,maxs+1):
        i=np.arange(lo,hi); j=i-s
        ok=(j>=lo//2)&(j<hi+maxs); i,j=i[ok],j[ok]
        x=a[i]-a[i].mean(); y=b[j]-b[j].mean()
        r=(x*y).sum()/np.sqrt((x*x).sum()*(y*y).sum()+1e-9); res.append(r)
    res=np.array(res); k=int(res.argmax())
    if 0<k<len(res)-1:
        d=(res[k-1]-res[k+1])/(2*(res[k-1]-2*res[k]+res[k+1])); 
    else: d=0
    second=np.sort(res)[-1] if len(res)<3 else max([res[m] for m in range(len(res)) if abs(m-k)>4] or [0])
    return k-maxs+d, res[k], second
for k in sys.argv[1:]:
    c=load(k); H,W=c.shape[:2]; px,py=prof(c)
    sx,rx,r2x=align(px,W,int(.02*W),int(.25*W),int(.08*W))
    sy,ry,r2y=align(py,H,int(.02*H),int(.20*H),int(.08*H))
    print(k,W,H,f'LR shift {sx:+.1f}px ({100*sx/W:+.2f}%W) r={rx:.2f} 2nd={r2x:.2f} | TB shift {sy:+.1f}px ({100*sy/H:+.2f}%H) r={ry:.2f} 2nd={r2y:.2f}')
