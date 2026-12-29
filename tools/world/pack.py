"""焼いた光のノイズを消して webp にし、模型を圧縮する。  python3 pack.py <bake の置き場> <出力先>"""
import sys,subprocess,numpy as np
from pyoidn import denoise
from PIL import Image
src,out=sys.argv[1],sys.argv[2]
for g in 'abcd':
    a=np.ascontiguousarray(np.load(f'{src}/bake_{g}.npy')[::-1,:,:3]).astype(np.float32);a=denoise(np.maximum(a,0),hdr=True)
    s=np.where(a<=.0031308,a*12.92,1.055*np.clip(a,1e-9,None)**(1/2.4)-.055)
    Image.fromarray((np.clip(s,0,1)*255+.5).astype('uint8')).save(f'{out}/t_{g}.webp',quality=88,method=6)
f=np.ascontiguousarray(np.load(f'{src}/bake_floor.npy')[::-1,:,:3]).astype(np.float32);f=denoise(np.maximum(f,0),hdr=True);ref=np.median(f[:,:60],axis=(0,1));f=np.clip(f/ref,0,1)
Image.fromarray((f**(1/2.2)*255+.5).astype('uint8')).save(f'{out}/t_floor.webp',quality=88,method=6)
subprocess.run(['npx','gltfpack','-i',f'{src}/world.glb','-o',f'{out}/world.glb','-cc','-kn','-km','-kv','-vtf'],check=True)
