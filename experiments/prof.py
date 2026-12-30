import numpy as np, json, sys
from PIL import Image
def load(k):
    im=np.asarray(Image.open(f'raw/{k}.png').convert('RGB')).astype(float); J=json.load(open(f'raw/{k}.json'))
    M,CW,CH=J['M'],J['CW'],J['CH']; c=im[M:M+CH,M:M+CW]; return c
def profiles(c):
    Y=c@[0.299,0.587,0.114]; H,W=Y.shape
    gx=np.abs(Y[:,2:]-Y[:,:-2]); gx=np.pad(gx,((0,0),(1,1)))
    gy=np.abs(Y[2:,:]-Y[:-2,:]); gy=np.pad(gy,((1,1),(0,0)))
    px=np.percentile(gx[int(.25*H):int(.75*H)],50,axis=0)   # long vertical lines
    py=np.percentile(gy[:,int(.15*W):int(.85*W)],50,axis=1) # long horizontal lines
    return px,py
for k in sys.argv[1:]:
    c=load(k); H,W=c.shape[:2]; px,py=profiles(c)
    def peaks(p,n):
        out=[]
        for i in range(2,len(p)-2):
            if p[i]>=p[i-1] and p[i]>p[i+1] and p[i]>6: out.append((i,round(p[i],1)))
        return out
    print(k,W,H)
    L=[(i,v) for i,v in peaks(px,W) if i<0.25*W]; R=[(W-i,v) for i,v in peaks(px,W) if i>0.75*W]
    T=[(i,v) for i,v in peaks(py,H) if i<0.25*H]; B=[(H-i,v) for i,v in peaks(py,H) if i>0.75*H]
    print(' L',L[:14]); print(' R',sorted(R)[:14]); print(' T',T[:14]); print(' B',sorted(B)[:14])
