from PIL import Image; import numpy as np, io
tot={}
for l in (0,1,2):
  P=np.array(Image.open(f'site/img/park{l}.webp').convert('RGBA')); F=np.array(Image.open(f'site/img/face{l}.webp').convert('RGBA'))
  a=P[...,3]>0; f=F.astype(int); ink=a&(f[...,0]==128)&(f[...,1]==128); lamp=a&(f[...,0]+f[...,1]<3)
  base=P.copy()
  key=(P[...,0].astype(int)<<16)|(P[...,1].astype(int)<<8)|P[...,2]
  # quantise to 253 colours by merging (kmeans-less: PIL)
  im=Image.fromarray(P[a][:,:3].reshape(1,-1,3)); q=im.quantize(255,method=Image.Quantize.MEDIANCUT,dither=0,kmeans=3); idx=np.array(q).reshape(-1)+1
  pal=np.array(q.getpalette()).reshape(-1,3); err=np.abs(pal[idx-1]-P[a][:,:3].astype(int)).max(1); print('lvl',l,'err mean',err.mean().round(2),'p99',np.percentile(err,99))
  out=np.zeros(P.shape[:2]+(3,),np.uint8); out[...,0][a]=idx
  # normal: x,z in [-1,1] -> 14x14 grid -> code
  nx=np.clip(np.round(f[...,0]/255*14),0,14).astype(int); nz=np.clip(np.round(f[...,1]/255*14),0,14).astype(int); code=3+nx*15+nz; code[ink]=1; code[lamp]=0
  out[...,1][a]=code[a]; out[...,2][a]=F[...,2][a]
  b=io.BytesIO(); Image.fromarray(out).save(b,'WEBP',lossless=True,quality=80,method=6); c=io.BytesIO(); Image.fromarray(out).save(c,'PNG',optimize=True)
  tot[l]=(b.tell(),c.tell(),P.shape[0]*P.shape[1]*4)
import os
print(tot, 'webp',sum(t[0] for t in tot.values())/1e6,'png',sum(t[1] for t in tot.values())/1e6,'MB; gpu',sum(t[2] for t in tot.values())/1e6,'was',2*sum(t[2] for t in tot.values())/1e6,'files were',sum(os.path.getsize(f'site/img/{n}{l}.webp') for n in('park','face') for l in(0,1,2))/1e6)
