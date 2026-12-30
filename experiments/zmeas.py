import sys, numpy as np
from PIL import Image
f=sys.argv[1]; mode=sys.argv[2]
a=np.asarray(Image.open(f).convert('RGB')).astype(float)
R,G,B=a[...,0],a[...,1],a[...,2]
if mode=='front':
    m=(R+G)/2-B          # gold border high, pink inner mid, background ~0
    out_t, in_hi, in_lo = 50, None, None
else:
    m=B-(R+G)/2          # blue border strongly blue
    out_t=None
import scipy.ndimage as nd
m=nd.uniform_filter(m,3)
def cross(p, t, start, stop, step, rising):
    rng=range(start,stop,step)
    for i in rng:
        a0,a1=p[i],p[i+step]
        if (rising and a0<t<=a1) or (not rising and a0>t>=a1):
            return i+step*(t-a0)/(a1-a0)
    return np.nan
np.save('zard/m_'+mode+'.npy',m)
print(m.shape)
