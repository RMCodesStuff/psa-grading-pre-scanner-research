import numpy as np, json, sys
from PIL import Image
exec(open('prof2.py').read().split('for k in sys.argv')[0])
def prof_v(c,mode,stat):
    if mode=='Y': Y=c@[0.299,0.587,0.114]
    elif mode=='RG': Y=(c[:,:,0]-c[:,:,1])*1.5
    H,W=Y.shape
    gx=np.abs(Y[:,2:]-Y[:,:-2]); gx=np.pad(gx,((0,0),(1,1)))
    sl=gx[int(.25*H):int(.75*H)]
    return np.percentile(sl,stat,axis=0) if stat else sl.mean(0)
for mode in ['Y','RG']:
  for stat in [50,70,0]:
    out=[]
    for k in ['09','10','11','12','06','13','02','04']:
        c=load(k); H,W=c.shape[:2]; p=prof_v(c,mode,stat)
        if mode=='RG' and stat==0 and False: pass
        s,r,r2=align(p,W,int(.02*W),int(.20*W),int(.08*W)); out.append(f'{k}:{s:+.1f}({r:.2f}/{r2:.2f})')
    print(mode,stat,' '.join(out))
