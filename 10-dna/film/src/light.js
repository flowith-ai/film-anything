// Warm museum light. The ribbon, heme, iron, oxygen and red cells share a depth buffer.
function bench(data){
 const obj=shapeKit(),{flatten}=V;
 const bin=document.createElement('canvas'); const res=Math.min(1,devicePixelRatio||1);bin.width=1920*res;bin.height=1080*res;
 const g=bin.getContext('webgl2',{antialias:true,premultipliedAlpha:true,alpha:true,preserveDrawingBuffer:true});
 if(!g)throw Error('Enable WebGL 2 to draw the molecular plates.');
 const program=g.createProgram();function source(mode,code){let s=g.createShader(mode);g.shaderSource(s,'#version 300 es\nprecision highp float;\n'+code);g.compileShader(s);if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));g.attachShader(program,s)}
 source(g.VERTEX_SHADER,`
 layout(location=0) in vec3 pos;layout(location=1) in vec3 nor;layout(location=2) in vec3 tex;
 uniform vec3 origin,center;uniform float zoom;uniform mat3 spin;
 out vec3 vN,vP,uv;
 void main(){vec3 q=spin*(pos-origin);vec3 p=q*zoom+center;gl_Position=vec4(p.x/960.-1.,p.y/540.-1.,-p.z/4400.,1.);
 vN=spin*nor;vP=pos;uv=tex;}`);
 source(g.FRAGMENT_SHADER,`
 in vec3 vN,vP,uv;out vec4 pixel;uniform int kind;
 float sat(float t){return clamp(t,0.,1.);}
 float grain(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 void main(){
 vec3 N=normalize(vN),E=vec3(0,0,1),L=normalize(vec3(-.53,.82,.45)),B=normalize(vec3(.6,.48,-.7));
 float nl=dot(N,L),rim=pow(1.-abs(N.z),3.), diffuse=sat(.46+.54*nl),back=sat(dot(N,B));
 float sp=sat(dot(N,normalize(L+E))),sp2=sat(dot(N,normalize(B+E)));
 float ao=clamp(uv.z,.23,1.);vec3 c;
 if(kind<2){
   vec3 dark=kind==0?vec3(.25,.010,.071):vec3(.065,.135,.20);
   vec3 mid=kind==0?vec3(.805,.077,.125):vec3(.2,.387,.48);
   vec3 bright=kind==0?vec3(1.,.395,.29):vec3(.64,.796,.80);
   c=mix(dark,mid,smoothstep(.0,.68,diffuse)); c=mix(c,bright,smoothstep(.55,1.22,diffuse));
   c+=vec3(1.,.73,.61)*(.23*pow(sp,18.)+.21*pow(sp2,30.)+.065*rim+.15*pow(back,4.));
   float weave=sin(uv.y*6.283*21.)* (1.-smoothstep(.004,.028,fwidth(uv.y)));
   c+=.024*weave +.013*(grain(floor(vec2(uv.x*3200.,uv.y*135.)))-.5);
   c*=.22+.82*pow(ao,.81);c+=.045*rim;
 }else if(kind==5){
   float radius=length(vP.xy);float lip=smoothstep(.62,1.,radius);
   vec3 shadow=vec3(.32,.003,.055), scarlet=vec3(.905,.051,.09),trans=vec3(1.,.335,.186);
   c=mix(shadow,scarlet,pow(diffuse,.86)); c=mix(c,trans,smoothstep(.68,1.19,diffuse));
   c*=mix(.77,1.,lip);c+=vec3(.96,.47,.35)*(.30*pow(sp,27.)+.17*pow(sp,6.)+.42*pow(sp2,39.)+.35*rim+.48*back*back);
   c+=vec3(.95,.16,.08)*.12*(1.-smoothstep(.0,.5,radius));
   c+=vec3(.09,.024,.012)*(grain(floor(vP.xy*490.))-.5)*(.38+.6*sp);
 }else if(kind==4){
   c=mix(vec3(.22,.47,.54),vec3(.97,.998,1.),diffuse)+pow(sp,22.)*.48+.16*rim;
 }else{
   c=mix(vec3(.36,.127,.030),vec3(.95,.499,.099),diffuse)+vec3(1.,.94,.76)*(.62*pow(sp,12.)+.4*pow(sp2,6.)+.28*rim);
   if(kind==3)c+=vec3(.12,.13,.087);
 }
 pixel=vec4(c,1.);
 }`);
 g.linkProgram(program);if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program));g.useProgram(program);
 g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);g.clearColor(0,0,0,0);
 const loc=Object.fromEntries(['origin','center','spin','zoom','kind'].map(k=>[k,g.getUniformLocation(program,k)]));
 function put(x){const vao=g.createVertexArray();g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array(x.v),g.STATIC_DRAW);
   for(let i=0;i<3;i++){g.vertexAttribPointer(i,3,g.FLOAT,false,36,i*12);g.enableVertexAttribArray(i)}
   g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ELEMENT_ARRAY_BUFFER,new Uint32Array(x.f),g.STATIC_DRAW);return {vao,n:x.f.length,path:x.path,stride:x.stride};}
 const chains={};for(const c of ['A','B']){const all={ribbon:obj.curve(data[c]),...obj.ligands(data[c])};chains[c]=Object.fromEntries(Object.entries(all).map(([k,v])=>[k,put(v)]));}
 const rbc=put(obj.disc());function paint(buf,kind,rot,zoom,origin,center,a=0,b=1){
   g.bindVertexArray(buf.vao);g.uniform3fv(loc.center,[center[0],1080-center[1],center[2]||0]);g.uniform3fv(loc.origin,origin);g.uniformMatrix3fv(loc.spin,false,flatten(rot));g.uniform1f(loc.zoom,zoom);g.uniform1i(loc.kind,kind);
   let stride=buf.stride||3,k=Math.floor(a*buf.n/stride)*stride;g.drawElements(g.TRIANGLES,Math.max(0,Math.round(b*buf.n/stride)*stride-k),g.UNSIGNED_INT,k*4);
 }
 return {bin,chains,rbc,paint,clear(){g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT)}};
}
