"""玉の通り道。Blender（コースの形）と three.js（玉の位置）が同じ点を使う"""
import numpy as np, json
from scipy.interpolate import PchipInterpolator
R=.42
def smooth(pts,n):
    p=np.array(pts,float);f=PchipInterpolator(p[:,0],p[:,1]);x=np.linspace(p[0,0],p[-1,0],n);z=f(x)
    # Pchip の角をならす
    k=max(3,int(n*.05)|1);w=np.hanning(k+2)[1:-1];w/=w.sum()
    zz=np.convolve(np.pad(z,k//2,'edge'),w,'valid');zz[0]=z[0];zz[-1]=z[-1]
    t=np.minimum(1,np.minimum(np.arange(n),np.arange(n)[::-1])/k);z=z*(1-t)+zz*t
    return np.stack([x,z],1)
RUN1=smooth([(5.2,2.34),(6.9,2.34),(8.6,1.75),(10.6,1.05),(13,1.0),(16.5,1.0),(18.6,1.5),(20,1.75)],220)
LINE=smooth([(20,1.75),(21.2,1.45),(22.6,1.0),(24.2,1.55),(25.6,2.05),(27,1.45),(28.4,1.25),(30,2.0),(31.2,2.9)],180)
RUN2=smooth([(40.4,1.75),(41.4,1.2),(42.6,1.0),(43.7,1.35),(44.5,1.9)],80)
RUN3=smooth([(53.3,1.7),(54.4,1.0),(55.6,.35),(56.6,.05)],60)
SUSHI=[(46.5,1.55),(48.9,1.75),(51.2,1.6)]
def arc(a,b,h,n=60):
    t=np.linspace(0,1,n);x=a[0]+(b[0]-a[0])*t
    z=a[1]+(b[1]-a[1])*t+4*h*t*(1-t);return np.stack([x,z],1)
def up(c):  # 面の上に半径ぶん浮かせる
    d=np.gradient(c,axis=0);n=np.stack([-d[:,1],d[:,0]],1);n/=np.linalg.norm(n,axis=1)[:,None];return c+n*R
def full():
    o=[]
    a=up(np.vstack([RUN1,LINE[1:]]));a=a[a[:,0]>5.95];o.append(a)
    r2=up(RUN2);o.append(arc(a[-1],r2[0],2.3,130)[1:]);o.append(r2[1:])
    s=[(x,z+R) for x,z in SUSHI];r3=up(RUN3)
    o.append(arc(r2[-1],s[0],1.1)[1:]);o.append(arc(s[0],s[1],1.6)[1:]);o.append(arc(s[1],s[2],1.6)[1:]);o.append(arc(s[2],r3[0],1.2)[1:]);o.append(r3[1:])
    e=np.array([(x,R+.06 if x<60 else R) for x in np.linspace(r3[-1,0]+.1,66.6,60)]);o.append(e)
    return np.vstack(o)
if __name__=='__main__':
    p=full();print(len(p),p[0],p[-1]);json.dump([[round(float(a),3),round(float(b),3)] for a,b in p],open('path.json','w'))
