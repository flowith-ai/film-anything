"""Wright Flyer / render with blender -b -t 4 -P shots/fly.py (cwd = film)."""
from math import *
import os,json,struct,bpy,numpy as np
from mathutils import Vector,Euler,Quaternion
E=os.environ
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene;r=s.render
r.engine='CYCLES';r.resolution_x=int(E.get('W',720)); r.resolution_y=r.resolution_x*9//16;r.resolution_percentage=100
r.fps=30;r.use_persistent_data=True;r.use_motion_blur=True;r.motion_blur_shutter=.47
s.cycles.samples=int(E.get('SPP',6));s.cycles.max_bounces=4;s.cycles.diffuse_bounces=2;s.cycles.use_denoising=True;s.cycles.use_adaptive_sampling=False
if E.get('GPU'):
 p=bpy.context.preferences.addons['cycles'].preferences;p.compute_device_type='OPTIX';p.get_devices()
 for d in p.devices:d.use=d.type=='OPTIX'
 assert any(d.use for d in p.devices);s.cycles.device='GPU';s.cycles.denoiser='OPTIX'
s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
r.image_settings.file_format='JPEG';r.image_settings.quality=98
# Read original vertex buffer without losing the indices used to identify connected shells.
f=open('source/wright-flyer-1903.glb','rb');f.seek(12);n=struct.unpack('<I',f.read(4))[0];f.read(4);d=json.loads(f.read(n));f.read(8);buf=f.read();v=np.frombuffer(buf,'<f',130436*3).reshape(-1,3)[:,[0,2,1]].copy();v[:,1]*=-1
faces=np.frombuffer(buf,'<I',449940,offset=d['bufferViews'][3]['byteOffset']).reshape(-1,3)
par=list(range(len(v)))
def root(i):
 while i!=par[i]:par[i]=par[par[i]];i=par[i]
 return i
by={}
for i,x in enumerate(v.round(5)):par[i]=by.setdefault(tuple(x),i)
for a,b,c in faces.tolist():par[root(b)]=root(a);par[root(c)]=root(a)
groups={}
for i in range(len(v)):groups.setdefault(root(i),[]).append(i)
ids=np.zeros(len(v),dtype=np.int32)
for i,g in enumerate(sorted(groups.values(),key=len,reverse=True)):ids[g]=i
ix=ids[faces[:,0]]
def obj(n,dat=None,pos=(0,0,0)):
 ob=bpy.data.objects.new(n,dat);s.collection.objects.link(ob);ob.location=pos;return ob
def mesh(n,v,f):
 me=bpy.data.meshes.new(n);me.from_pydata(v.tolist(),[],f.tolist());me.update();me.polygons.foreach_set('use_smooth',np.ones(len(f),dtype=bool));return obj(n,me)
def setup(m):
 global nt
 m.use_nodes=True;nt=m.node_tree;nt.nodes.clear()
def node(typ,**props):
 a=nt.nodes.new('ShaderNode'+typ)
 for k,val in props.items():setattr(a,k,val)
 return a
def link(a,b):nt.links.new(a,b)
def put(a,k,x):
 if hasattr(x,'node'):link(x,a.inputs[k])
 else:a.inputs[k].default_value=x
def mathn(op,a,b=0):
 o=node('Math',operation=op);put(o,0,a);put(o,1,b);return o.outputs[0]
def ramp(x,vals):
 o=node('ValToRGB');put(o,0,x);cr=o.color_ramp;cr.elements.remove(cr.elements[1]);
 for i,(at,col) in enumerate(vals):
  e=cr.elements.new(at) if i else cr.elements[0];e.position=at;e.color=(*col,1)
 return o.outputs[0]
def noise(x,scale,detail=3):
 a=node('TexNoise');put(a,'Vector',x);put(a,'Scale',scale);put(a,'Detail',detail);return a.outputs[0]
def mix(x,y,k):
 a=node('MixRGB');put(a,0,k);put(a,1,x);put(a,2,y);return a.outputs[0]
def mat(name,c,dark,rough,metal=0,scale=9,bump=.00025):
 m=bpy.data.materials.new(name);setup(m);out=node('OutputMaterial');bs=node('BsdfPrincipled');link(bs.outputs[0],out.inputs[0]);p=node('TexCoord').outputs['Object'];coord=p
 if name=='Ash':
  v1=node('VectorMath',operation='MULTIPLY');put(v1,0,p);put(v1,1,(6,6,.26));coord=v1.outputs[0]
 col=ramp(noise(coord,scale),[(.26,dark),(.74,c)])
 if name=='Muslin':
  a=node('SeparateXYZ');put(a,0,p);fold=mathn('ABSOLUTE',mathn('SINE',mathn('MULTIPLY',a.outputs[0],pi/.298)),0);stripe=ramp(fold,[(0,(.36,.31,.25)),(.045,(.53,.43,.36)),(.06,(.99,.96,.9)),(.13,(1,1,1)),(.24,(.87,.84,.8)),(.65,(.99,.99,.99))]);mult=node('MixRGB',blend_type='MULTIPLY');put(mult,0,.68);put(mult,1,col);put(mult,2,stripe);col=mult.outputs[0];put(bs,'Sheen Weight',.16)
  trans=node('BsdfTranslucent');put(trans,0,col);mx=node('MixShader');put(mx,0,.23);put(mx,1,bs.outputs[0]);put(mx,2,trans.outputs[0]);put(out,0,mx.outputs[0])
 put(bs,'Base Color',col);put(bs,'Roughness',rough);put(bs,'Metallic',metal)
 b=node('Bump');put(b,'Height',noise(coord,410 if name=='Muslin' else 63));put(b,'Strength',.37);put(b,'Distance',bump);put(bs,'Normal',b.outputs[0]);return m
mats=[mat('Ash',(.51,.213,.062),(.132,.036,.007),.32,.04,17),mat('Muslin',(.91,.78,.52),(.62,.456,.27),.74,0,6),mat('Gunmetal',(.16,.159,.15),(.028,.023,.019),.26,.85),mat('Brass',(.64,.31,.08),(.28,.12,.02),.26,.8),mat('Walnut',(.43,.147,.025),(.134,.025,.004),.32,0,32)]
rig=obj('Flyer');props=[]
for j,g in enumerate([None,67,69]):
 mask=(ix!=67)&(ix!=69) if not j else ix==g
 ind,rev=np.unique(faces[mask].flatten(),return_inverse=True);vv=v[ind];center=(vv.min(0)+vv.max(0))*.5 if j else np.zeros(3)
 ob=mesh(['Airframe','Port','Starboard'][j],vv-center,rev.reshape(-1,3));ob.parent=rig;ob.location=center
 for m in mats:ob.data.materials.append(m)
 part=ix[mask];mi=np.zeros(len(part),np.int32);mi[(part>=2)&(part<=28)]=2;mi[np.isin(part,[19,20,21,22,11,16,8,25,24])]=3;mi[np.isin(part,[0,1,10,12,29,40])]=1;mi[np.isin(part,[18,23,56,58,78,87])]=0;mi[np.isin(part,[67,69])]=4
 ob.data.polygons.foreach_set('material_index',mi)
 if j:props.append(ob)
# Sculpt low wind-combed ridges, leaving the sand flat along the runway.
q=np.r_[np.linspace(-310,-21,106)[:-1],np.linspace(-21,21,255),np.linspace(21,310,106)[1:]]
w=np.r_[np.linspace(-120,-40,51)[:-1],np.linspace(-40,25,400),np.linspace(25,310,120)[1:]]
x,y=np.meshgrid(q,w);a=.44*x+.26*y+1.4*np.sin(.16*x-.12*y);z=(.038*np.sin(a)+.017*np.sin(.73*y-.18*x)+.008*np.cos(2*x+1.6*y+.72*np.sin(3*y)))
u=.12*x+.09*y+1.21*np.sin(.05*x-.07*y);z+=np.clip((np.abs(x)-5)*.109,0,1)**2*(1.7*(1-np.abs(np.sin(u)))+.54*np.sin(.132*y-.086*x)+.19*np.cos(.23*x+.19*y)+.12*np.cos(.52*y-.21*x))
z+=np.clip((np.hypot(x,y)-28)*.03,0,1)*(3.2+2.25*np.sin(.048*x+.069*y)+2.63*np.cos(.071*x-.037*y))
top=np.arange(x.size).reshape(x.shape)[:-1,:-1].ravel();ground=mesh('Kill Devil Hills',np.c_[x.ravel(),y.ravel(),z.ravel()],top[:,None]+np.array([0,1,len(q)+1,len(q)]));sand=mat('Sand',(.78,.56,.32),(.46,.274,.137),.88,0,.7,.003);ground.data.materials.append(sand)
bs=next(o for o in nt.nodes if o.type=='BSDF_PRINCIPLED');pos=node('TexCoord').outputs['Object'];sep=node('SeparateXYZ');put(sep,0,pos);wave=mathn('SINE',mathn('ADD',mathn('MULTIPLY',mathn('ADD',sep.outputs[1],mathn('MULTIPLY',sep.outputs[0],.42)),38),mathn('MULTIPLY',noise(pos,1.3),14)))
b=node('Bump');put(b,'Height',wave);put(b,'Strength',.69);put(b,'Distance',.007);put(b,'Normal',bs.inputs['Normal'].links[0].from_socket);put(bs,'Normal',b.outputs[0]);fo=node('LightPath').outputs['Ray Length'];mx=node('MixShader');put(mx,0,mathn('SUBTRACT',1,mathn('POWER',.989,mathn('MAXIMUM',0,mathn('SUBTRACT',fo,14)))));put(mx,1,bs.outputs[0]);em=node('Emission');put(em,0,(1.47,1.31,1.07,1));put(mx,2,em.outputs[0]);put(next(o for o in nt.nodes if o.type=='OUTPUT_MATERIAL'),0,mx.outputs[0])
s.world=bpy.data.worlds.new('Air');setup(s.world);bg=node('Background');put(node('OutputWorld'),0,bg.outputs[0]);tc=node('TexCoord').outputs['Normal'];sp=node('SeparateXYZ');put(sp,0,tc)
sky=ramp(mathn('ADD',.12,mathn('MULTIPLY',sp.outputs[2],-1)),[(0,(1.63,1.37,1.02)),(.12,(1.65,1.43,1.07)),(.22,(.38,.83,1.21)),(.42,(.08,.32,.68)),(.85,(.07,.26,.54))]);day=mix((.23,.34,.54,1),sky,node('LightPath').outputs['Is Camera Ray']);mixsky=node('MixRGB');put(mixsky,1,(.014,.019,.024,1));put(mixsky,2,day);put(bg,'Color',mixsky.outputs[0]);
def light(name,typ,pos,col,sz):
 l=bpy.data.lights.new(name,typ);l.color=col;o=obj(name,l,pos);o.rotation_euler=(-Vector(pos)).to_track_quat('-Z','Y').to_euler()
 if typ=='AREA':l.shape='RECTANGLE';l.size=sz;l.size_y=sz*.27
 else:l.angle=.056
 return o
sun=light('Sun','SUN',(-7,1.2,2.1),(1,.715,.412),0);rim=light('Long strip','AREA',(-4,3,3),(1,.68,.36),5);fill=light('Silk','AREA',(1,-5,2),(.59,.75,1),4);edge=light('Edge','AREA',(6,2,.8),(1,.87,.61),3)
cam=obj('Camera',bpy.data.cameras.new('Optics'));s.camera=cam;cd=cam.data;cd.dof.use_dof=True;cd.clip_end=800;cd.dof.aperture_blades=9
def smooth(t):
 u=max(0,min(1,t));return u*u*(3-2*u)
def state(t):
 def e(a,b):return .45*((t-a)/(b-a))+.55*smooth((t-a)/(b-a))
 # camera positions and targets in aircraft coordinates
 lift=smooth((t-6.16)/2.12);height=1.164+lift*1.5+.095*sin(3*t)*lift+.17*smooth((t-8.5)/3)
 rig.location=(0,-4.7*(t-6),height);rig.rotation_euler=(-.063*lift+.012*lift*sin(t*3),.043*lift*sin(t*2.1),0)
 for i,pr in enumerate(props):
  ti=max(0,t-3.7);pr.rotation_euler.y=(-1)**i*(.6+9.6*min(1.75,ti)**2+33.6*max(0,ti-1.75))
 roll=0;fd=0
 if t<2.5:
  u=e(0,2.5);p=(7.64-u*.52,-2.27+.25*u,1.39+.14*u);target=(5.21-u*.89,-.55,1.47);lens=68;ap=2.8;roll=.27
 elif t<3.5:
  u=e(2.5,3.5);p=(5.3-.94*u,-.44+.21*u,.12);target=(1.7,-.27,.4-u*.22);lens=49;ap=1.35;roll=-.095
 elif t<5:
  u=e(3.5,5);p=(-3.51+.66*u,2.7+.6*u,.04+.37*u);target=(-1.55,1.25,.36);lens=64-8*u;ap=1.35;roll=.16-.12*u
 elif t<6:
  u=e(5,6);p=(.38+.56*u,5.5+.76*u,.73+.45*u);target=(0,0,.27);lens=33;ap=2
 elif t<7.5:
  u=e(6,7.5);p=(3.71+.95*u,-3.53+.41*u,.29-height+.25*u);target=(0,-1.53,-.78-.23*u);lens=42;ap=2.5
 else:
  u=e(7.5,12);az=radians(58-29*u);dist=15.7+5.1*(1-max(0,1-u)**2.6);p=(dist*sin(az),-dist*cos(az),2.44-2.3*u);target=(1.3-.55*u,-.5,.04+.83*u);lens=48;ap=4.2
 cam.location=rig.location+Vector(p);cam.rotation_euler=((Vector(target)-Vector(p)).to_track_quat('-Z','Y')@Quaternion((0,0,1),roll)).to_euler();cd.lens=lens;cd.dof.aperture_fstop=ap;cd.dof.focus_distance=fd or (Vector(target)-Vector(p)).length
 for ob in (rig,cam,*props):
  for attr in ('location','rotation_euler'):ob.keyframe_insert(attr,frame=round(t*30))
 cd.keyframe_insert('lens',frame=round(t*30));cd.dof.keyframe_insert('aperture_fstop',frame=round(t*30));cd.dof.keyframe_insert('focus_distance',frame=round(t*30))
for k in range(-1,362):state(k/30)
# Stop shutter samples crossing an edit, but keep blade and aircraft motion.
for cut in [75,105,150,180,225]:
 for index,offset in [(cut-1,.35),(cut,-.35)]:
  s.frame_set(index)
  for attr in ('location','rotation_euler'):cam.keyframe_insert(attr,frame=index+offset)
  cd.keyframe_insert('lens',frame=index+offset)
  for attr in ('aperture_fstop','focus_distance'):cd.dof.keyframe_insert(attr,frame=index+offset)
for ob in [rig,cam,*props,cd]:
 act=ob.animation_data.action
 for curve in act.layers[0].strips[0].channelbag(ob.animation_data.action_slot).fcurves:
  for pt in curve.keyframe_points:pt.interpolation='LINEAR'
s.frame_start=0;s.frame_end=359
outdir=E.get('FRAMES','plates');os.makedirs(outdir,exist_ok=True)
for k in (map(int,E['TEST'].split(',')) if 'TEST' in E else range(int(E.get('START',0)),int(E.get('END',360)),int(E.get('STEP',1)))):
 r.filepath=os.path.abspath(outdir+'/%04d.jpg'%k)
 if E.get('KEEP') and os.path.isfile(r.filepath):continue
 s.frame_set(k);t=k/30;r.use_motion_blur=True;outside=k>=180
 ground.hide_render=not outside;put(mixsky,0,int(outside));sun.data.energy=6.2 if outside else 0
 for ob,pow,base in [(rim,650 if k<75 else 1750,(-3+6*smooth(t/2.5),3,3.3)),(fill,190 if k<105 else 480,(-4,4,2) if k>=105 else (2,-5,2.5)),(edge,210 if k<75 else 1150,(6,1,2.5))]:
  ob.location=rig.location+Vector(base);ob.rotation_euler=(-Vector(base)).to_track_quat('-Z','Y').to_euler();ob.data.energy=0 if outside else pow
 print('Frame',k,flush=True);bpy.ops.render.render(write_still=True)
