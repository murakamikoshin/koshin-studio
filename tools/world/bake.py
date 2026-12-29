import bpy,json,time,math,sys
import numpy as np
bpy.ops.wm.open_mainfile(filepath='/home/claude/build3d/scene.blend')
S=bpy.context.scene;D=bpy.data;G=json.load(open('/home/claude/build3d/groups.json'))
SZ={'a':2048,'b':2048,'c':2048,'d':2048};SP=int(sys.argv[1])
S.cycles.samples=SP;S.cycles.use_adaptive_sampling=False;S.cycles.max_bounces=5
S.render.bake.margin=10;S.render.bake.margin_type='EXTEND';S.render.bake.use_clear=True
def img(n,w,h,fl=False):
    i=D.images.new(n,w,h,float_buffer=fl);return i
def target(objs,im):
    for o in objs:
        for s in o.material_slots:
            nt=s.material.node_tree;nd=nt.nodes.get('BK') or nt.nodes.new('ShaderNodeTexImage');nd.name='BK';nd.image=im;nt.nodes.active=nd
def sel(objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:o.select_set(True)
    bpy.context.view_layer.objects.active=objs[0]
FR=[o for o in D.objects if o.name.startswith('frag_') or o.name=='knob']
for o in FR:o.hide_render=True
for g,names in G.items():
    t=time.time();objs=[D.objects[n] for n in names]
    # スケールを同じにするため、メッシュを単独化
    for o in objs:
        if o.data.users>1:o.data=o.data.copy()
        while o.data.uv_layers:o.data.uv_layers.remove(o.data.uv_layers[0])
        o.data.uv_layers.new(name='UVMap')
    sel(objs);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=.0,area_weight=0)
    bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.average_islands_scale();bpy.ops.uv.pack_islands(rotate=True,margin_method='ADD',margin=.0034,shape_method='AABB')
    bpy.ops.object.mode_set(mode='OBJECT')
    im=img('bake_'+g,SZ[g],SZ[g],True);target(objs,im);sel([o for o in objs if o not in FR])
    bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT','COLOR'})
    if g=='d':   # 扉のかけらは、ばらばらに離して別に焼く（断面にも光が当たるように）
        vis=[o for o in D.objects if o.type=='MESH' and o not in FR and o.name!='floor' and not o.hide_render]
        for o in vis:o.hide_render=True
        keep={o:o.location.copy() for o in FR}
        for o in FR:o.hide_render=False;o.location=(keep[o].x,keep[o].y*3.2,1.5+keep[o].z*3.2)
        S.render.bake.use_clear=False;sel(FR);bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT','COLOR'});S.render.bake.use_clear=True
        for o in FR:o.location=keep[o];o.hide_render=True
        for o in vis:o.hide_render=False
    a=np.array(im.pixels[:],dtype=np.float32).reshape(SZ[g],SZ[g],4);np.save(f'bake_{g}.npy',a);print(g,time.time()-t,flush=True)
fo=D.objects['floor'];im=img('fl',4096,800,True);target([fo],im);sel([fo]);t=time.time()
bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'});np.save('bake_floor.npy',np.array(im.pixels[:],dtype=np.float32).reshape(800,4096,4));print('floor',time.time()-t,flush=True)
for o in FR:o.hide_render=False
# 書き出し：コースは道を滑るものだけ別ノード、ほかはそのまま
D.objects.remove(fo)
for o in D.objects:
    if o.type=='LIGHT':continue
one=D.materials.new('m')
import re
stat=[]
for g,names in G.items():
    m=D.materials.new('g_'+g)
    for o in [D.objects[n] for n in names]:o.data.materials.clear();o.data.materials.append(m)
    st=[D.objects[n] for n in names if not re.match(r'L_|ring_|stickman|star_|sushi_|frag_|knob|tnt',n)]
    if len(st)>1:
        sel(st);bpy.ops.object.join();st[0].name='static_'+g
sel([o for o in D.objects if o.type=='MESH'])
bpy.ops.export_scene.gltf(filepath='world.glb',export_format='GLB',use_selection=True,export_yup=True,export_apply=False,export_animations=False,export_materials='EXPORT',export_image_format='NONE',export_tangents=False)
print(sum(len(o.data.polygons) for o in D.objects if o.type=='MESH'),'polys')
