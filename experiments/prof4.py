import numpy as np, json, sys
exec(open('prof2.py').read().split('for k in sys.argv')[0])
def py_side(c,mode,stat,bands):
    Y=c@[0.299,0.587,0.114] if mode=='Y' else (c[:,:,0]-c[:,:,1])*1.5
    H,W=Y.shape; gy=np.abs(Y[2:,:]-Y[:-2,:]); gy=np.pad(gy,((1,1),(0,0)))
    cols=np.concatenate([np.arange(int(a*W),int(b*W)) for a,b in bands])
    sl=gy[:,cols]; return np.percentile(sl,stat,axis=1) if stat else sl.mean(1)
for bands in [[(.03,.25),(.75,.97)],[(.03,.97)],[(.15,.85)]]:
  for mode in ['Y','RG']:
    for stat in [50,0]:
      out=[]
      for k in ['09','10','11','12','02','04','03','01']:
        c=load(k); H,W=c.shape[:2]; p=py_side(c,mode,stat,bands)
        s,r,r2=align(p,H,int(.02*H),int(.18*H),int(.08*H)); out.append(f'{k}:{s:+.1f}({r:.2f}/{r2:.2f})')
      print(bands[0],mode,stat,' '.join(out))
