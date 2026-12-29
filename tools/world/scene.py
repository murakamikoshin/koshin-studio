import bpy,bmesh,math,random,sys,os
import numpy as np
sys.path.insert(0,'/home/claude/build3d')
import path as P
from mathutils import Vector,Matrix
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene;D=bpy.data
def lin(h):
    h=h.lstrip('#');c=[int(h[i:i+2],16)/255 for i in(0,2,4)];return tuple((x/12.92 if x<=.04045 else((x+.055)/1.055)**2.4) for x in c)+(1,)
BLUE='#1f49c9'
MAT={}
def mat(name,col,rough=.45,emit=0):
    if name in MAT:return MAT[name]
    m=D.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=lin(col);b.inputs['Roughness'].default_value=rough
    if emit:b.inputs['Emission Color'].default_value=lin(col);b.inputs['Emission Strength'].default_value=emit
    MAT[name]=m;return m
W=mat('white','#f4f6fb');INK=mat('ink','#10182e');RED=mat('red','#e5322d');YEL=mat('yel','#ffc21a');NAVY=mat('navy','#0d1f5e')
CY=mat('cyan','#8fe6ff');RICE=mat('rice','#f7f4ea',.6);TAM=mat('tam','#ffc93c');NORI=mat('nori','#15221c',.6);IKU=mat('iku','#ff5a22',.2);SHA=mat('salm','#ff7a4d')
WOOD=mat('wood','#e9c391',.6);TEAL=mat('teal','#1e6b6b');DOOR=mat('door','#f0872b');GRN=mat('grn','#19b765');CREAM=mat('cream','#ffffff')
G={'a':[],'b':[],'c':[],'d':[]}
def add(o,g,*m):
    if m:
        o.data.materials.clear()
        for x in m:o.data.materials.append(x)
    if o.name not in S.collection.objects:
        try:S.collection.objects.link(o)
        except:pass
    if g:G[g].append(o)
    return o
def mesh(name,v,f):
    me=D.meshes.new(name);me.from_pydata([tuple(map(float,x)) for x in v],[],f);me.update();return D.objects.new(name,me)
def apply(o):
    bpy.ops.object.select_all(action='DESELECT');bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.convert(target='MESH')
    return bpy.context.view_layer.objects.active
def smooth(o,ang=40):
    bpy.ops.object.select_all(action='DESELECT');bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.shade_smooth_by_angle(angle=math.radians(ang))
def rbox(name,sx,sy,sz,r,g,m,loc,seg=4,rot=(0,0,0)):
    bm=bmesh.new();bmesh.ops.create_cube(bm,size=1);bmesh.ops.scale(bm,vec=(sx,sy,sz),verts=bm.verts)
    bmesh.ops.bevel(bm,geom=bm.edges[:],offset=min(r,sx/2.01,sy/2.01,sz/2.01),segments=seg,affect='EDGES',profile=.5)
    me=D.meshes.new(name);bm.to_mesh(me);bm.free();o=D.objects.new(name,me);o.location=loc;o.rotation_euler=rot;add(o,g,m);smooth(o);return o
def join(name,os_,g):
    bpy.ops.object.select_all(action='DESELECT')
    for o in os_:o.select_set(True)
    bpy.context.view_layer.objects.active=os_[0]
    bpy.context.view_layer.update();bpy.ops.object.transform_apply(location=True,rotation=True,scale=True);bpy.ops.object.join();o=bpy.context.view_layer.objects.active;o.name=name
    if g:G[g].append(o)
    return o
def cyl(name,r,h,loc,g,m,v=20,r2=None,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cone_add(vertices=v,radius1=r,radius2=r if r2 is None else r2,depth=h,location=loc,rotation=rot);o=bpy.context.object;o.name=name;add(o,g,m);smooth(o);return o
def sph(name,r,loc,g,m,sub=3):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=r,location=loc);o=bpy.context.object;o.name=name;add(o,g,m);bpy.ops.object.shade_smooth();return o
# ---------- 1. 立体の KOSHIN STUDIO ----------
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
from shapely.geometry import Polygon
from shapely.ops import unary_union
FT=TTFont('/home/claude/murakamikoshin/koshin-font/build/KoshinPop-Black.ttf');GS=FT.getGlyphSet();CM=FT.getBestCmap();UPM=FT['head'].unitsPerEm
class Flat(BasePen):
    """輪郭を折れ線にする"""
    def __init__(s,gs):super().__init__(gs);s.c=[]
    def _moveTo(s,p):s.c.append([p])
    def _lineTo(s,p):s.c[-1].append(p)
    def _curveToOne(s,a,b,c):
        p=s.c[-1][-1]
        for i in range(1,17):
            t=i/16;u=1-t;s.c[-1].append((u**3*p[0]+3*u*u*t*a[0]+3*u*t*t*b[0]+t**3*c[0],u**3*p[1]+3*u*u*t*a[1]+3*u*t*t*b[1]+t**3*c[1]))
    def _qCurveToOne(s,a,c):
        p=s.c[-1][-1]
        for i in range(1,13):
            t=i/12;u=1-t;s.c[-1].append((u*u*p[0]+2*u*t*a[0]+t*t*c[0],u*u*p[1]+2*u*t*a[1]+t*t*c[1]))
def outline(ch):
    """字の輪郭を 1 つの面にまとめる。恒紳ポップは線を重ねて字を作っているので、重なりを足し合わせて、
    継ぎ目の小さな切れ込みを埋める（そのまま立体にすると、継ぎ目がヒビになる）"""
    pen=Flat(GS);GS[CM[ord(ch)]].draw(pen)
    ps=[Polygon(c).buffer(0) for c in pen.c if len(c)>2]
    sg=lambda c:sum(c[i][0]*c[(i+1)%len(c)][1]-c[(i+1)%len(c)][0]*c[i][1] for i in range(len(c)))
    cs=[c for c in pen.c if len(c)>2];big=max(cs,key=lambda c:abs(sg(c)));o=sg(big)>0
    solid=unary_union([p for p,c in zip(ps,cs) if (sg(c)>0)==o]);hole=[p for p,c in zip(ps,cs) if (sg(c)>0)!=o]
    if hole:solid=solid.difference(unary_union(hole))
    solid=solid.buffer(26,quad_segs=10).buffer(-8,quad_segs=10).simplify(.6)   # 切れ込みを埋めて、少し太らせる
    return max(solid.geoms,key=lambda g:g.area) if solid.geom_type=='MultiPolygon' else solid
def word(t,z,h,width,cap=None):
    os_=[];k=h*1.32/UPM
    for i,c in enumerate(t):
        pg=outline(c);cu=D.curves.new(f'L_{t}_{i}','CURVE');cu.dimensions='2D';cu.fill_mode='BOTH';cu.extrude=.30;cu.bevel_depth=.13;cu.bevel_resolution=4;cu.offset=-.012
        for ring in [pg.exterior]+list(pg.interiors):
            pts=list(ring.coords)[:-1];sp=cu.splines.new('POLY');sp.points.add(len(pts)-1);sp.use_cyclic_u=True
            for p,q in zip(sp.points,pts):p.co=(q[0]*k,q[1]*k,0,1)
        o=D.objects.new(f'L_{t}_{i}',cu);S.collection.objects.link(o);o=apply(o);o.name=f'L_{t}_{i}';os_.append(o)
    ws=[];hs=[]
    for o in os_:
        v=np.array([x.co[:] for x in o.data.vertices]);lo,hi=v.min(0),v.max(0);ws.append(hi[0]-lo[0]);hs.append(hi[1]-lo[1])
        for x in o.data.vertices:x.co=(x.co.x-(lo[0]+hi[0])/2,-(x.co.z),x.co.y-lo[1])
    if cap and max(hs)>cap:   # 上のレールを突き抜けないように、いちばん背の高い字がちょうど届く大きさにする
        f=cap/max(hs);ws=[w*f for w in ws]
        for o in os_:
            for x in o.data.vertices:x.co=x.co*f
    gap=(width-sum(ws))/(len(ws)-1);x=-width/2
    for i,(o,w) in enumerate(zip(os_,ws)):
        o.location=(x+w/2-1.05,0,z);x+=w+gap;add(o,'a',W);smooth(o,50)
        bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0005);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(o.data);bm.free()
word('STUDIO',0,2.1,10.9,cap=2.155);word('KOSHIN',2.34,2.1,11.7)
# ---------- コース ----------
def ribbon(name,c,prof,g,m,y=0):
    """断面 prof（y,z）を道 c に沿って押し出す"""
    c=np.asarray(c);d=np.gradient(c,axis=0);n=np.stack([-d[:,1],d[:,0]],1);n/=np.linalg.norm(n,axis=1)[:,None]
    v=[];k=len(prof)
    for i in range(len(c)):
        for py,pz in prof:v.append((c[i,0]+n[i,0]*pz,y+py,c[i,1]+n[i,1]*pz))
    f=[(i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j) for i in range(len(c)-1) for j in range(k)]
    f+=[tuple(range(k)),tuple(((len(c)-1)*k+j) for j in reversed(range(k)))]
    o=mesh(name,v,f);add(o,g,m);bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bm.to_mesh(o.data);bm.free();smooth(o,35);return o
U=[(-.62,-.17),(.62,-.17),(.66,-.13),(.66,.1),(.62,.14),(.54,.14),(.5,.1),(.47,0),(-.47,0),(-.5,.1),(-.54,.14),(-.62,.14),(-.66,.1),(-.66,-.13)]
FLAT=[(-.66,-.18),(.66,-.18),(.7,-.14),(.7,-.04),(.66,0),(-.66,0),(-.7,-.04),(-.7,-.14)]
r1=P.RUN1;pl=np.array([(x,2.34) for x in np.linspace(-7.5,5.2,40)])
ribbon('plank',np.vstack([pl,r1[r1[:,0]<=6.6][1:]]),FLAT,'a',W)
ribbon('run1',r1[r1[:,0]>=6.5],U,'b',W)
wob=P.LINE.copy()
ribbon('line',wob,[(-.3,-.16),(.3,-.16),(.34,-.12),(.34,-.03),(.3,0),(-.3,0),(-.34,-.03),(-.34,-.12)],'b',INK)
ribbon('run2',P.RUN2,U,'b',W);ribbon('run3',P.RUN3,U,'d',W)
def pil(x,c,g):
    z=np.interp(x,c[:,0],c[:,1])-.17
    if z<.2:return
    cyl('pil',.085,z,(x,0,z/2),g,W,16);cyl('pilb',.26,.09,(x,0,.045),g,W,24)
for x in (8.2,10.4,12.6,16.4,18.6):pil(x,P.RUN1,'b')
for x in (20.4,23.4,26.2,29.4,30.9):pil(x,P.LINE,'b')
for x in (40.9,43.0,44.2):pil(x,P.RUN2,'b')
for x in (53.7,54.6):pil(x,P.RUN3,'d')
# ---------- 2. iPhone ----------
def phone(tag,x,y,g,body,scr=True,yaw=0,h=6.3):
    w=h*.485;t=.34;lean=math.radians(-7)
    b=rbox('ph_'+tag,w,t,h,.0,g,body,(0,0,0));me=b.data;bm=bmesh.new();bmesh.ops.create_cube(bm,size=1);bmesh.ops.scale(bm,vec=(w,t,h),verts=bm.verts)
    ed=[e for e in bm.edges if abs((e.verts[0].co-e.verts[1].co).normalized().y)>.9];bmesh.ops.bevel(bm,geom=ed,offset=.52,segments=10,affect='EDGES',profile=.5)
    ed=[e for e in bm.edges if len(e.link_faces)==2 and e.calc_face_angle()>1.2];bmesh.ops.bevel(bm,geom=ed,offset=.07,segments=3,affect='EDGES',profile=.5)
    bm.to_mesh(me);bm.free();smooth(b,40)
    M=Matrix.Translation((x,y,h/2*math.cos(lean)+.02))@Matrix.Rotation(yaw,4,'Z')@Matrix.Rotation(lean,4,'X');b.matrix_world=M
    # 画面
    sw,sh,r=w-.26,h-.26,.42;pts=[]
    for cx,cz,a0 in((sw/2-r,sh/2-r,0),(-sw/2+r,sh/2-r,90),(-sw/2+r,-sh/2+r,180),(sw/2-r,-sh/2+r,270)):
        for k in range(9):a=math.radians(a0+k*90/8);pts.append((cx+r*math.cos(a),-t/2-.012,cz+r*math.sin(a)))
    s=mesh('screen_'+tag,pts,[tuple(range(len(pts)))]);uv=s.data.uv_layers.new(name='UVMap')
    for l in s.data.loops:
        c=s.data.vertices[l.vertex_index].co;uv.data[l.index].uv=((c.x+sw/2)/sw,(c.z+sh/2)/sh)
    if scr:add(s,None,mat('scr','#0a0a18',.2));SCREENS.append(s)
    else:add(s,g,mat('blank','#e3e9f5',.3))
    s.matrix_world=M
    isl=rbox('isl',.72,.03,.2,.1,g,INK if scr else W,(0,0,0),5);isl.matrix_world=M@Matrix.Translation((0,-t/2-.02,sh/2-.3))
SCREENS=[]
phone('dm',14.6,2.1,'b',NAVY)
phone('ld',22.4,2.3,'b',NAVY,yaw=math.radians(4))
# ---------- 3. なぞってラン：方眼紙・トゲ・棒人間 ----------
pm=D.materials.new('paper');pm.use_nodes=True;nt=pm.node_tree;bs=nt.nodes['Principled BSDF'];bs.inputs['Roughness'].default_value=.8
co=nt.nodes.new('ShaderNodeNewGeometry');sp=nt.nodes.new('ShaderNodeSeparateXYZ');nt.links.new(co.outputs['Position'],sp.inputs[0])
def grid(axis):
    a=nt.nodes.new('ShaderNodeMath');a.operation='PINGPONG';a.inputs[1].default_value=.25;nt.links.new(sp.outputs[axis],a.inputs[0])
    b=nt.nodes.new('ShaderNodeMath');b.operation='LESS_THAN';b.inputs[1].default_value=.018;nt.links.new(a.outputs[0],b.inputs[0]);return b
gx,gz=grid('X'),grid('Z');mx=nt.nodes.new('ShaderNodeMath');mx.operation='MAXIMUM';nt.links.new(gx.outputs[0],mx.inputs[0]);nt.links.new(gz.outputs[0],mx.inputs[1])
mi=nt.nodes.new('ShaderNodeMix');mi.data_type='RGBA';nt.links.new(mx.outputs[0],mi.inputs['Factor']);mi.inputs[6].default_value=lin('#fafcff');mi.inputs[7].default_value=lin('#b9dcf2');nt.links.new(mi.outputs[2],bs.inputs['Base Color'])
prof=[(1.7,.02)]+[(3.4-1.3*math.cos(a)*1.0+0-.0 if False else 2.2+1.2*math.sin(a),.02+1.2*(1-math.cos(a))) for a in np.linspace(0,math.pi/2,14)]+[(3.4+.05*i,1.22+.6*i) for i in range(1,8)]
v=[(x,y,z) for y,z in prof for x in np.linspace(20.9,31.3,2)];n=len(prof)
pp=mesh('paper',v,[(i*2,i*2+1,i*2+3,i*2+2) for i in range(n-1)]);so=pp.modifiers.new('s','SOLIDIFY');so.thickness=.05;add(pp,None,pm);pp=apply(pp);pp.name='paper';G['b'].append(pp);smooth(pp,30)
def star(x,z,y,r,name,rot=0):
    out=[]
    for m,k,dy in((INK,1.17,.05),(RED,1,-.07)):
        pts=[];N=9
        for i in range(N*2):a=rot+i*math.pi/N;q=r*k*(1 if i%2==0 else .56+.0*k);pts.append((q*math.cos(a),q*math.sin(a)))
        th=.16;v=[(a,-th/2+dy,b) for a,b in pts]+[(a,th/2+dy,b) for a,b in pts];n=len(pts)
        o=mesh(name+m.name,v,[tuple(range(n)),tuple(reversed(range(n,2*n)))]+[(i,n+i,n+(i+1)%n,(i+1)%n) for i in range(n)])
        bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.recalc_face_normals(bm,faces=bm.faces);bmesh.ops.bevel(bm,geom=bm.edges[:],offset=.025,segments=2,affect='EDGES');bm.to_mesh(o.data);bm.free();add(o,None,m);out.append(o)
    o=join(name,out,'b');bpy.ops.object.origin_set(type='GEOMETRY_ORIGIN') if False else None;o.location=(x,y,z);return o
star(25.7,4.35,.1,.62,'star_0',.1);star(28.6,3.9,.1,.7,'star_1',.3);star(24.0,.62,.1,.42,'star_2',.2);star(27.6,.55,.1,.4,'star_3')
def tube(pts,r,name='t'):
    cu=D.curves.new(name,'CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=3;cu.use_fill_caps=True;sp_=cu.splines.new('POLY');sp_.points.add(len(pts)-1)
    for p,q in zip(sp_.points,pts):p.co=(q[0],q[2] if len(q)>2 else 0,q[1],1)
    o=D.objects.new(name,cu);S.collection.objects.link(o);return apply(o)
def circ(cx,cy,r,n=28):return [(cx+r*math.cos(i*2*math.pi/n),cy+r*math.sin(i*2*math.pi/n)) for i in range(n+1)]
q=.055
parts=[tube(circ(-.36,.3,.28),q),tube(circ(.4,.3,.28),q),tube([(-.36,.3),(-.12,.72),(.3,.72),(.05,.3),(-.36,.3)],q*.8),tube([(.4,.3),(.27,.88),(.4,.9)],q*.8),
 tube([(-.16,.8),(.12,1.35)],q*1.1),tube([(.1,1.25),(.25,1.0),(.36,.9)],q),tube([(-.16,.8),(.14,.62),(.05,.26)],q),tube([(-.16,.8),(.06,.5),(-.06,.34)],q),tube(circ(.24,1.6,.22),q)]
for p in parts:add(p,None,INK)
st=join('stickman',parts,'b');smooth(st,60);st.location=(26.6,0,1.62)
# ---------- 4. INFINITY REFLECTION：輪 ----------
fp=P.full();lo,hi=31.6,40.2
seg=fp[(fp[:,0]>lo)&(fp[:,0]<hi)];N=9
for i in range(N):
    k=int((i+.5)/N*len(seg));p=seg[k];d=seg[min(k+1,len(seg)-1)]-seg[k-1];a=math.atan2(d[1],d[0])
    R_=1.05+.75*math.sin(math.pi*(i+.5)/N)
    bpy.ops.mesh.primitive_torus_add(major_radius=R_,minor_radius=.055 if i%2 else .085,major_segments=72,minor_segments=10)
    o=bpy.context.object;o.name=f'ring_{i}';o.rotation_euler=(0,math.pi/2-a,0);o.location=(p[0],0,p[1]);add(o,'b',CY if i%2 else W);bpy.ops.object.shade_smooth()
# ---------- 5. 寿司 ----------
def tex_salmon():
    m=D.materials.new('salmon');m.use_nodes=True;n=m.node_tree;b=n.nodes['Principled BSDF'];b.inputs['Roughness'].default_value=.3
    tc=n.nodes.new('ShaderNodeTexCoord');mp=n.nodes.new('ShaderNodeMapping');mp.inputs['Rotation'].default_value=(0,0,.55);w=n.nodes.new('ShaderNodeTexWave');w.inputs['Scale'].default_value=1.15;w.inputs['Distortion'].default_value=1.2;w.inputs['Detail'].default_value=1
    r=n.nodes.new('ShaderNodeValToRGB');r.color_ramp.elements[0].position=.80;r.color_ramp.elements[0].color=lin('#ff7442');r.color_ramp.elements[1].position=.93;r.color_ramp.elements[1].color=lin('#ffd9c4')
    n.links.new(tc.outputs['Object'],mp.inputs[0]);n.links.new(mp.outputs[0],w.inputs['Vector']);n.links.new(w.outputs['Fac'],r.inputs[0]);n.links.new(r.outputs[0],b.inputs['Base Color']);return m
SAL=tex_salmon()
def ricebed(L,Wd,H):
    o=rbox('rice',L,Wd,H,.24,None,RICE,(0,0,H/2),5);sb=o.modifiers.new('s','SUBSURF');sb.levels=1;t=D.textures.new('v','VORONOI');t.noise_scale=.13;dm=o.modifiers.new('d','DISPLACE');dm.texture=t;dm.strength=-.07;dm.mid_level=.5;o=apply(o);smooth(o,180);return o
def slab(L,Wd,H,z,m,drop=.16):
    o=rbox('slab',L,Wd,H,H*.42,None,m,(0,0,0),4);sb=o.modifiers.new('s','SUBSURF');sb.levels=1;sb.subdivision_type='SIMPLE';o=apply(o)
    bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.subdivide_edges(bm,edges=[e for e in bm.edges if e.calc_length()>.3],cuts=5,use_grid_fill=True)
    for v in bm.verts:
        u=v.co.x/(L/2);w=v.co.y/(Wd/2);v.co.z+=z-drop*(abs(u)**2.6)-drop*.7*(abs(w)**3)
    bm.to_mesh(o.data);bm.free();smooth(o,60);return o
def nigiri(kind):
    if kind=='iku':
        ps=[ricebed(1.5,1.0,.62)]
        o=rbox('nori',1.86,1.3,.86,.0,None,NORI,(0,0,0));bm=bmesh.new();bmesh.ops.create_cube(bm,size=1);bmesh.ops.scale(bm,vec=(1.86,1.3,.86),verts=bm.verts);bmesh.ops.bevel(bm,geom=[e for e in bm.edges if abs((e.verts[0].co-e.verts[1].co).normalized().z)>.9],offset=.55,segments=10,affect='EDGES',profile=.5)
        for f_ in [f_ for f_ in bm.faces if abs(f_.normal.z)>.9]:bm.faces.remove(f_)
        bm.to_mesh(o.data);bm.free();o.location=(0,0,.43);so=o.modifiers.new('s','SOLIDIFY');so.thickness=.07;o=apply(o);smooth(o,40);add(o,None,NORI);ps.append(o)
        for ix in range(7):
            for iy in range(5):
                x=(ix-3)*.23+(.11 if iy%2 else 0);y=(iy-2)*.2
                if (x/.82)**4+(y/.54)**4>1:continue
                ps.append(sph('e',.145,(x,y,.8+.1*(1-(x/.9)**2)*(1-(y/.6)**2)+random.uniform(-.02,.03)),None,IKU,2))
        return join('iku',ps,None),.98
    ps=[ricebed(1.75,1.0,.72)]
    if kind=='tam':
        ps.append(slab(2.1,1.12,.36,.86,TAM,.05));b=rbox('band',.42,1.2,1.12,.05,None,NORI,(0,0,.53));ps.append(b);top=1.07
    else:ps.append(slab(2.35,1.2,.27,.83,SAL,.2));top=.96
    return join(kind,ps,None),top
for i,(k,(x,z)) in enumerate(zip(('sal','tam','iku'),P.SUSHI)):
    o,top=nigiri(k);h=z-top;o.name=f'sushi_{i}';o.location=(x,0,h);G['c'].append(o)
    cyl('ped',.95,h,(x,0,h/2),'c',W,48)
# げた（寿司をのせる台）と、奥の寿司
gt=[rbox('geta',7.6,2.3,.22,.07,None,WOOD,(49,2.75,.62)),rbox('g1',.3,1.9,.52,.05,None,WOOD,(46.6,2.75,.27)),rbox('g2',.3,1.9,.52,.05,None,WOOD,(51.4,2.75,.27))];join('geta',gt,'c')
for i,(k,x,r) in enumerate((('tam',46.4,1.25),('sal',47.9,1.35),('iku',49.45,1.45),('sal',50.8,1.7),('tam',52.0,1.8))):
    o,_=nigiri(k);o.name=f'back_{i}';o.location=(x,2.75,.73);o.rotation_euler=(0,0,r);G['c'].append(o)
# ---------- 6. ドパガキ：部屋・扉 ----------
tiles=[]
cm=[mat('t1','#eef3f3'),mat('t2','#2b7f7d')]
for ix in range(6):
    for iy in range(6):
        t=.9;tiles.append(rbox('tl',t,t,.06,.0,None,cm[(ix+iy)%2],(54.65+.0+ix*t+.0,-1.55+iy*t,.03),1))
fl=join('tiles',tiles,'d')
rbox('wall_b',5.55,.25,4.3,.05,'d',TEAL,(57.2,3.5,2.15),2)
def wl(y0,y1,z0,z1,n):rbox(n,.28,y1-y0,z1-z0,.03,'d',TEAL,(60,(y0+y1)/2,(z0+z1)/2),2)
DW,DH=1.0,3.0
wl(-1.75,-DW-.12,0,4.3,'w1');wl(DW+.12,3.6,0,4.3,'w2');wl(-DW-.12,DW+.12,DH+.12,4.3,'w3')
fr=[rbox('f1',.4,.14,DH+.14,.03,None,YEL,(60,-DW-.05,DH/2+.07),2),rbox('f2',.4,.14,DH+.14,.03,None,YEL,(60,DW+.05,DH/2+.07),2),rbox('f3',.4,2*DW+.24,.14,.03,None,YEL,(60,0,DH+.07),2)];join('frame',fr,'d')
sg=rbox('sign',.14,1.15,.42,.05,None,GRN,(59.8,0,3.62),3);cu=D.curves.new('ex','FONT');cu.body='EXIT';cu.size=.34;cu.extrude=.02;cu.align_x='CENTER';cu.align_y='CENTER';o=D.objects.new('ex',cu);S.collection.objects.link(o);o=apply(o);o.rotation_euler=(math.pi/2,0,-math.pi/2);o.location=(59.71,0,3.62);add(o,None,W);join('sign',[sg,o],'d')
# 扉は最初から割れた形で作り、くっつけて置く
NY,NZ=4,6;gp={}
for i in range(NY+1):
    for j in range(NZ+1):
        y=-DW+.02+i*(2*DW-.04)/NY;z=.08+j*(DH-.1)/NZ
        if 0<i<NY:y+=random.uniform(-.15,.15)
        if 0<j<NZ:z+=random.uniform(-.15,.15)
        gp[i,j]=(y,z)
n=0
for i in range(NY):
    for j in range(NZ):
        c=[gp[i,j],gp[i+1,j],gp[i+1,j+1],gp[i,j+1]];cy=sum(a for a,_ in c)/4;cz=sum(b for _,b in c)/4
        v=[(-.08,a-cy,b-cz) for a,b in c]+[(.08,a-cy,b-cz) for a,b in c]
        o=mesh(f'frag_{n}',v,[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]);o.location=(60,cy,cz);add(o,'d',DOOR);n+=1
kn=sph('knob',.1,(59.83,.72,1.45),'d',YEL,2)
# TNT
bx=[rbox('b',1,1,1,.05,None,RED,(56.2,2.4,.56),2)];bx+=[rbox('b2',1.03,1.03,.3,.02,None,W,(56.2,2.4,.56),2)]
cu=D.curves.new('tn','FONT');cu.body='TNT';cu.font=font if False else cu.font;cu.size=.34;cu.extrude=.01;cu.align_x='CENTER';cu.align_y='CENTER';o=D.objects.new('tn',cu);S.collection.objects.link(o);o=apply(o);o.rotation_euler=(math.pi/2,0,0);o.location=(56.2,1.88,.56);add(o,None,INK);bx.append(o);j=join('tnt',bx,'d')
# ---------- 7. まだ何も描いていない iPhone と Web サイト ----------
phone('blank',66.9,1.9,'d',W,False,yaw=math.radians(6),h=5.0)
bw=[rbox('win',6.4,.3,4.2,.16,None,W,(72.0,3.1,2.12),5),rbox('bar',6.0,.06,.5,.12,None,mat('blank2','#d5def0'),(72.0,2.93,3.82),4),rbox('hero',6.0,.06,1.5,.1,None,mat('blank','#e3e9f5'),(72.0,2.93,2.68),4)]
for k in range(3):bw.append(rbox('cd',1.88,.06,1.35,.1,None,mat('blank','#e3e9f5'),(69.94+k*2.06,2.93,1.08),4))
for k in range(3):bw.append(cyl('dot',.09,.05,(69.35+k*.3,2.88,3.82),None,W,20,rot=(math.pi/2,0,0)))
join('window',bw,'d')
# ---------- 床・光 ----------
fm=D.materials.new('floor');fm.use_nodes=True;n=fm.node_tree;b=n.nodes['Principled BSDF'];b.inputs['Roughness'].default_value=.9
ge=n.nodes.new('ShaderNodeNewGeometry');sx=n.nodes.new('ShaderNodeSeparateXYZ');gt_=n.nodes.new('ShaderNodeMath');gt_.operation='GREATER_THAN';gt_.inputs[1].default_value=60;mi=n.nodes.new('ShaderNodeMix');mi.data_type='RGBA';mi.inputs[6].default_value=lin(BLUE);mi.inputs[7].default_value=lin('#ffffff')
n.links.new(ge.outputs['Position'],sx.inputs[0]);n.links.new(sx.outputs['X'],gt_.inputs[0]);n.links.new(gt_.outputs[0],mi.inputs['Factor']);n.links.new(mi.outputs[2],b.inputs['Base Color'])
FX0,FX1,FY0,FY1=-12,80,-8,10
fo=mesh('floor',[(FX0,FY0,0),(FX1,FY0,0),(FX1,FY1,0),(FX0,FY1,0)],[(0,1,2,3)]);uv=fo.data.uv_layers.new(name='UVMap')
for l,u in zip(fo.data.loops,((0,0),(1,0),(1,1),(0,1))):uv.data[l.index].uv=u
add(fo,None,fm)
su=D.lights.new('sun','SUN');su.energy=2.35;su.angle=math.radians(9);so=D.objects.new('sun',su);so.rotation_euler=Vector((.42,.62,-1)).to_track_quat('-Z','Y').to_euler();S.collection.objects.link(so)
w=D.worlds.new('w');w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.80,.90,1,1);w.node_tree.nodes['Background'].inputs[1].default_value=.55;S.world=w
S.render.engine='CYCLES';S.cycles.device='CPU';S.view_settings.view_transform='Standard'
bpy.context.view_layer.update()
bpy.ops.wm.save_as_mainfile(filepath='/home/claude/build3d/scene.blend')
print('OK',{k:len(v) for k,v in G.items()})
import json;json.dump({k:[o.name for o in v] for k,v in G.items()},open('/home/claude/build3d/groups.json','w'))
