/**
 * The sea, in GLSL. Nothing here samples a photograph.
 *
 *   velocity ─► divergence ─► pressure ×N ─► projection      incompressible flow (stable fluids)
 *       ├────► carry        advected coordinates + loose pigment
 *       └────► wax          the lettering's own slow field: heat, then flow
 *   ripple                  damped wave equation, reflected by the lettering
 *   pigment                 ink evaluated at the carried coordinates, seen from straight above
 *   voyage                  the same ink on a raymarched sea, for the opening camera move
 *   surface                 light, water, the pearl name, the paper sheet, black silk
 *   post                    shutter blur, halation, frame, grain
 *
 * Carrying coordinates instead of colour is the trick: a dye texture blurs a little every
 * frame, while a carried coordinate keeps the ink's filaments sharp however long you stir.
 */
const base = `#version 300 es
precision highp float;
precision highp sampler2D;
in vec2 uv;
`;
const head = base + `out vec4 o;
`;

export const vertex = `#version 300 es
in vec2 a; out vec2 uv;
void main(){ uv=a*.5+.5; gl_Position=vec4(a,0.,1.); }`;

/** Ink as a function of position. Shared by the flat view and the raymarched one, so they match exactly. */
const inkwell = `
uniform sampler2D noise; uniform float time,aspect,depth,bank;
float n2(vec2 p){ return textureLod(noise,p*.0625,0.).r; }
float h1(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*37.7); }
const mat2 turn=mat2(1.6,1.2,-1.2,1.6);
float fbm3(vec2 p){ float s=0.,a=.57; for(int i=0;i<3;i++){ s+=a*n2(p); p=turn*p+3.1; a*=.5; } return s; }
float fbm5(vec2 p){ float s=0.,a=.516; for(int i=0;i<5;i++){ s+=a*n2(p); p=turn*p+3.1; a*=.5; } return s; }
// Rounded lobes with sharp creases between them: how ink billows in still water.
float billow(vec2 p){ float s=0.,a=.54; for(int i=0;i<5;i++){ s+=a*min(1.,abs(2.*n2(p)-1.)*2.1); p=turn*p+5.3; a*=.47; } return s; }
float ridge(vec2 p){ float s=0.,a=.55; for(int i=0;i<4;i++){ float r=1.-abs(2.*n2(p)-1.); s+=a*r*r*r; p=turn*p+1.7; a*=.52; } return s; }
float wire(vec2 p,float k){ return pow(clamp(1.-abs(2.*n2(p)-1.),0.,1.),k); }
float bead(vec2 p,float s,float keep){
  vec2 g=p*s,i=floor(g),f=fract(g)-.5; float a=h1(i+3.),b=h1(i+11.7),c=h1(i+27.1);
  float r=.035+.17*b*b; return step(1.-keep,c)*smoothstep(r,r*.45,length(f-(vec2(a,b)-.5)*.6));
}
/** p in screen heights from the lower-left corner. wander: 0 in the composed frame, 1 out at sea. */
/** Green and alpha run negative where the pigment is cinnabar instead of azurite and rice. */
vec4 ink(vec2 p,vec3 loose,float wander){
  float t=time*.011;
  vec2 q=vec2(fbm3(p*1.55+vec2(0.,t)),fbm3(p*1.55+vec2(5.2,1.3-t)))-.5;
  vec2 r=vec2(fbm3(p*1.9+3.1*q+vec2(1.7,9.2)+t*1.3),fbm3(p*1.9+3.1*q+vec2(8.3,2.8)-t))-.5;
  vec2 w=p*2.35+2.1*r+1.1*q;
  float lobes=billow(w*1.05+r);
  float smoke=fbm5(p*3.3+1.5*r+.7*q+2.);   // follows the folds loosely, so it breaks up their contour lines
  float body=mix(mix(fbm5(w),lobes,.46),smoke,.40);
  float veins=ridge(w*1.5+r*1.8);
  float hair=ridge(vec2(w.x*2.6+w.y*.9,w.y*6.5)+r*8.);
  // Where the ink gathers: a shoulder on one side, a low bank opposite, open water between.
  float cx=(p.x-aspect*.5)/max(aspect,.9);
  float wob=q.x*1.5+r.y*1.1;
  float right=smoothstep(.13,.50,cx*bank+(.40-abs(p.y-.62))*.24+wob*.46);
  float left=smoothstep(.17,.56,-cx*bank*.80+(.44-p.y)*.52+wob*.46);
  float composed=max(right,left);
  float gather=mix(composed,smoothstep(.50,.72,fbm3(p*.62+q+9.)),wander);
  float open=mix(1.,.62,depth);
  float cloud=smoothstep(.30,.66,body+gather*.19-.12);
  float rice=cloud*gather;
  // Hairline tendrils cross the open water, brightest where they leave a cloud.
  float near=smoothstep(.02,.35,gather+wob*.12)*(1.-.65*gather);
  float tendril=wire(p*1.15+q*3.4+r*1.6,26.)*.75+wire(p*2.3+r*4.2+8.,34.)*.5+wire(p*.8+q*2.6+17.,44.)*.5;
  tendril*=smoothstep(.40,.62,fbm3(p*1.1+q*2.+4.))*(.22+.78*near);
  // Beads thrown off the edges of the cloud.
  float spill=smoothstep(.02,.30,gather)*(1.-smoothstep(.45,.85,gather));
  vec2 bp=p+r*.05; float beads=(bead(bp,17.,.30)+bead(bp+4.3,34.,.26)*.8+bead(bp+9.1,61.,.20)*.6)*spill;
  float blue=smoothstep(.02,.34,r.x+q.y*.5+gather*.12)*(gather*.90+mix(.055,.20,wander))*(.55+.75*smoke);
  float thread=smoothstep(.50,1.15,veins)*.50+smoothstep(.55,1.15,hair)*.46;
  float grain=(n2(p*150.)-.5)*.10+(n2(p*64.+3.)-.5)*.08;
  float fresh=loose.x*(.35+.95*cloud+.7*thread)*mix(1.,.5,depth);
  // Cinnabar is a heavy mineral: it runs as one thread, settles as a bruise, and stays granular.
  vec2 c1=p-vec2(aspect*.5+.60*min(1.,aspect*.62),.37),c2=p-vec2(aspect*.5-.66*min(1.,aspect*.62),.20);
  c1=mat2(.80,.60,-.60,.80)*(c1+(q-r)*.35); c2+=(r-q)*.30; float small=mix(2.3,1.,smoothstep(.45,1.3,aspect)); c1*=small; c2*=small;
  float seat=mix(max(exp(-c1.x*c1.x*26.-c1.y*c1.y*120.),exp(-dot(c2,c2)*150.)*.85),smoothstep(.66,.80,fbm3(p*.55+41.)),wander)*mix(1.,.55,depth);
  float sand=.80+.40*n2(p*118.+7.)*n2(p*53.+2.)*2.;
  float vein=wire(p*.95+q*2.9+r*1.5+31.,30.)+.6*wire(p*2.1+r*4.6+23.,44.);
  float bruise=smoothstep(.52,.92,smoke*.60+lobes*.40+seat*.26)*seat;
  float red=(bruise*.85+bead(p+r*.07+2.7,26.,.14)*smoothstep(.02,.3,seat)*.9)*sand+loose.z*(.22+.60*lobes+.75*thread)*sand;
  float redline=vein*smoothstep(.02,.30,seat+loose.z*.5)*.95;
  float lines=thread*(rice+smoothstep(0.,.5,gather)*.22)*open+tendril*.62*open+fresh*thread;
  return vec4((max(0.,rice*(1.+grain*2.2))*open+fresh+beads*.85*open)*(1.-.75*min(1.,red)),
              (blue+.085*smoothstep(.30,.75,smoke)*(1.-wander))*open+loose.y*(.35+.8*cloud)-red*1.7,
              (body*.92+veins*.075+hair*.045+beads*.35)*max(gather,min(1.,loose.x*2.+red*.7)),
              lines*(1.-min(1.,redline*1.6))-redline*1.25);
}
`;

/** Velocity: self-advection, vorticity confinement, the pointer's stroke and a slow ambient current. */
export const velocity = head + `
uniform sampler2D vel,name; uniform vec2 px; uniform float dt,aspect,time,swirl,scroll,calm;
uniform vec4 stroke; uniform vec3 force; uniform vec4 nameBox; uniform vec4 drop;
float curl(vec2 p){
  return (texture(vel,p+vec2(px.x,0.)).y-texture(vel,p-vec2(px.x,0.)).y)
        -(texture(vel,p+vec2(0.,px.y)).x-texture(vel,p-vec2(0.,px.y)).x);
}
void main(){
  vec2 s=vec2(1./aspect,1.);
  vec2 v=texture(vel,uv-texture(vel,uv).xy*dt*s).xy;
  float c=curl(uv);
  vec2 g=vec2(abs(curl(uv+vec2(0.,px.y)))-abs(curl(uv-vec2(0.,px.y))),
              abs(curl(uv-vec2(px.x,0.)))-abs(curl(uv+vec2(px.x,0.))));
  v+=normalize(g+1e-5)*c*swirl*dt;
  // Distance to the pointer's path this frame, so a fast stroke stays a stroke.
  vec2 p=uv/s, a=stroke.xy/s, b=stroke.zw/s, ab=b-a;
  float h=clamp(dot(p-a,ab)/max(dot(ab,ab),1e-6),0.,1.);
  float d=length(p-a-ab*h);
  v+=force.xy*exp(-d*d/force.z);
  // A dropped bead pushes outward.
  vec2 q=p-drop.xy/s; v+=q*drop.z*exp(-dot(q,q)*90.);
  // The current that keeps the sea awake when nobody is touching it.
  vec2 w=uv*vec2(aspect,1.);
  v+=dt*calm*vec2(sin(w.y*3.1+time*.21)+.6*sin(w.y*6.7-time*.17+w.x*2.),
                  sin(w.x*2.7-time*.19)+.6*cos(w.x*5.9+time*.13-w.y*2.))*.014;
  v.y+=scroll*(.55+.45*sin(uv.x*9.+time*.7))*dt;
  // Wet lettering drags on the water around it.
  vec2 n=(uv-nameBox.xy)/nameBox.zw;
  if(all(greaterThan(n,vec2(0.)))&&all(lessThan(n,vec2(1.)))) v*=1.-.10*texture(name,n).r;
  vec2 e=smoothstep(vec2(0.),px*3.,uv)*smoothstep(vec2(0.),px*3.,1.-uv);
  o=vec4(v*exp(-dt*.55)*e.x*e.y,0.,1.);
}`;

export const divergence = head + `
uniform sampler2D vel; uniform vec2 px;
void main(){
  o=vec4(.5*(texture(vel,uv+vec2(px.x,0.)).x-texture(vel,uv-vec2(px.x,0.)).x
            +texture(vel,uv+vec2(0.,px.y)).y-texture(vel,uv-vec2(0.,px.y)).y),0.,0.,1.);
}`;

export const pressure = head + `
uniform sampler2D prs,div; uniform vec2 px;
void main(){
  float s=texture(prs,uv+vec2(px.x,0.)).x+texture(prs,uv-vec2(px.x,0.)).x
         +texture(prs,uv+vec2(0.,px.y)).x+texture(prs,uv-vec2(0.,px.y)).x;
  o=vec4((s-texture(div,uv).x)*.25,0.,0.,1.);
}`;

export const project = head + `
uniform sampler2D vel,prs; uniform vec2 px;
void main(){
  vec2 g=vec2(texture(prs,uv+vec2(px.x,0.)).x-texture(prs,uv-vec2(px.x,0.)).x,
              texture(prs,uv+vec2(0.,px.y)).x-texture(prs,uv-vec2(0.,px.y)).x)*.5;
  o=vec4(texture(vel,uv).xy-g,0.,1.);
}`;

/** rg: how far this water has been carried. b: loose rice pigment. a: loose azurite pigment. */
export const carry = head + `
uniform sampler2D vel,car; uniform float dt,aspect,heal; uniform vec4 stroke,drop; uniform vec3 ink;
void main(){
  vec2 s=vec2(1./aspect,1.);
  vec2 v=texture(vel,uv).xy*dt;
  vec4 c=texture(car,uv-v*s);
  c.xy=(c.xy-v)*exp(-dt*heal);
  c.zw*=exp(-dt*vec2(.34,.26));
  vec2 p=uv/s,a=stroke.xy/s,b=stroke.zw/s,ab=b-a;
  float h=clamp(dot(p-a,ab)/max(dot(ab,ab),1e-6),0.,1.);
  float d=length(p-a-ab*h);
  c.zw+=ink.xy*exp(-d*d/ink.z);
  vec2 q=p-drop.xy/s; float r=length(q);
  c.zw+=vec2(.95,.75)*drop.w*smoothstep(.052,.0,r+.012*sin(atan(q.y,q.x)*7.+drop.x*40.));
  o=vec4(c.xy,min(c.zw,vec2(1.4)));
}`;

/**
 * The lettering is thick and slow. b: heat, which only builds while the pointer stays.
 * Cold letters ignore the water; warm ones are pulled along, sag, and set again.
 */
export const wax = head + `
uniform sampler2D vel,wax; uniform float dt,aspect,warm; uniform vec2 finger; uniform vec4 nameBox,red;
void main(){
  vec2 s=vec2(1./aspect,1.);
  float heat=texture(wax,uv).b;
  float k=smoothstep(.30,1.,heat);
  vec2 v=(texture(vel,uv).xy*.42+vec2(0.,-.030))*k*dt;
  vec4 w=texture(wax,uv-v*s);
  w.xy=(w.xy-v)*exp(-dt*mix(.62,.05,k));
  float d=length((uv-finger)/s);
  heat=max(0.,w.b-dt*.15)+warm*dt*1.15*exp(-d*d/.0052);
  // Loose cinnabar shares this field: it travels with the water, but it is heavy and fades last.
  float loose=texture(wax,uv-texture(vel,uv).xy*dt*s*.9).a*exp(-dt*.11);
  vec2 q=(uv-red.xy)/s; float a=atan(q.y,q.x);
  loose+=red.w*smoothstep(red.z,red.z*.2,length(q)*(1.+.22*sin(a*5.+red.x*50.)+.12*sin(a*11.)));
  o=vec4(clamp(w.xy,vec2(-.5),vec2(.5)),min(heat,1.25),min(loose,1.2));
}`;

/** The wave equation. r: height, g: previous height. */
export const ripple = head + `
uniform sampler2D rip,name; uniform vec2 px; uniform float aspect; uniform vec4 stroke,drop,nameBox; uniform float push;
void main(){
  vec2 h=texture(rip,uv).xy;
  float l=texture(rip,uv+vec2(px.x,0.)).x+texture(rip,uv-vec2(px.x,0.)).x
         +texture(rip,uv+vec2(0.,px.y)).x+texture(rip,uv-vec2(0.,px.y)).x-4.*h.x;
  float next=(2.*h.x-h.y+l*.235-h.x*.0035)*.9915;   // the last term keeps the resting level at zero
  vec2 s=vec2(1./aspect,1.),p=uv/s,a=stroke.xy/s,b=stroke.zw/s,ab=b-a;
  float k=clamp(dot(p-a,ab)/max(dot(ab,ab),1e-6),0.,1.);
  float d=length(p-a-ab*k);
  next-=push*exp(-d*d*2600.);
  vec2 q=p-drop.xy/s; next-=drop.w*.55*exp(-dot(q,q)*1500.);
  // Waves break against the brush strokes and come back.
  vec2 n=(uv-nameBox.xy)/nameBox.zw;
  if(all(greaterThan(n,vec2(0.)))&&all(lessThan(n,vec2(1.)))) next*=1.-.55*texture(name,n).r;
  vec2 e=smoothstep(vec2(0.),px*6.,uv)*smoothstep(vec2(0.),px*6.,1.-uv);
  o=vec4(clamp(next,-1.,1.)*mix(.92,1.,e.x*e.y),h.x,0.,1.);
}`;

/** r: rice pigment, g: azurite pigment, b: fold depth, a: filaments. */
export const pigment = head + inkwell + `
uniform sampler2D car,rip,wax; uniform vec2 rpx; uniform float drift;
void main(){
  vec4 c=texture(car,uv);
  vec2 grad=vec2(texture(rip,uv+vec2(rpx.x,0.)).x-texture(rip,uv-vec2(rpx.x,0.)).x,
                 texture(rip,uv+vec2(0.,rpx.y)).x-texture(rip,uv-vec2(0.,rpx.y)).x);
  vec2 p=vec2(uv.x*aspect,uv.y)+c.xy-grad*.10;
  o=ink(vec2(p.x,p.y-drift),vec3(c.zw,texture(wax,uv).a),0.);
}`;

/**
 * The opening shot. The hero is a plane seen from straight above; this moves the camera off that
 * position. Two ridges are height fields. The third is an implicit surface, because it overhangs.
 */
export const voyage = base + `
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2;
` + inkwell + `
uniform sampler2D car,wax,rip; uniform vec2 rpx; uniform vec3 eye,view; uniform vec4 one,two,three,four,wall,far2,head; uniform float roll; uniform float chop,lift;
float bend(float x,float k){ return .15*sin(x*1.25+k)+.07*sin(x*2.9-k*1.7+time*.13)+.025*sin(x*7.1+k*3.); }
float crest(vec2 p,vec4 c,float k){
  float d=p.y-c.x-bend(p.x,k), w=d<0.?c.z*.52:c.z*1.6;
  return c.y*exp(-d*d/(w*w))*(.84+.16*sin(p.x*2.3+k*4.));
}
float profile(vec2 p,vec4 c,float k){ float d=p.y-c.x-bend(p.x,k),w=d<0.?c.z*.52:c.z*1.6; return exp(-d*d/(w*w)); }
float swell(vec2 p){
  return chop*(sin(p.y*7.3+p.x*1.7+time*.85)*.45+sin(p.y*12.1-p.x*4.3+time*1.25)*.28+sin(p.y*21.+p.x*9.7-time*1.6)*.14+sin(p.x*15.-p.y*17.+time*1.9)*.10);
}
float sea(vec3 p){
  float y=p.y-swell(p.xz);
  if(one.y>.001) y-=crest(p.xz,one,.6); if(two.y>.001) y-=crest(p.xz,two,2.4);
  if(three.y>.001) y-=crest(p.xz,three,1.5); if(four.y>.001) y-=crest(p.xz,four,3.3);
  return y;
}
/** A lap of water on a flat shore: a torn white edge, then lace, then nothing. c.w is how much is left of it. */
float lap(vec2 p,vec4 c,float k,float torn,float fine){
  if(c.w<.01) return 0.;
  float d=p.y-c.x-bend(p.x,k)-(n2(p*vec2(2.6,1.2)+k*7.)-.5)*.16-(n2(p*9.+k)-.5)*.035;
  float edge=smoothstep(-.004,.006,d)*exp(-max(d,0.)*30.);
  float veil=smoothstep(-.004,.02,d)*exp(-max(d,0.)*3.4);
  return c.w*clamp(edge*(.80+.6*fine)+veil*smoothstep(.40,.80,torn*.62+fine*.50+.10*edge)*.95,0.,1.);
}
float ridgeline(vec2 p,vec4 c,float k){ return c.y>.004?profile(p,c,k)*smoothstep(0.,.10,c.y):0.; }
// The flood: a front that spans the horizon. At this size a surf curl would only make it look small.
float tall(float x){ return wall.y*(.93+.05*sin(x*.31+.8)+.030*sin(x*.93+1.+time*.10)+.016*sin(x*2.7-time*.17)); }
/** How far up the wave, how far along its profile. */
vec2 along(vec3 p,float T){
  float d=(p.z-wall.x-bend(p.x,5.)*.55)/T, y=p.y/T;
  float curl=wall.z*(.86+.22*sin(p.x*1.05+.7));
  float over=max(0.,-d-.42); y+=curl*.20*over*over;
  return vec2(y,d+curl*.56*y*y);
}
float third(vec3 p){
  float T=tall(p.x); if(T<.01) return 1e3;
  vec2 a=along(p,T); float w=a.y<0.?.40:1.9;
  if(abs(a.y)>1.5||a.x>1.5) return max(a.x-exp(-a.y*a.y/(w*w)),.02)*T;
  // Buttresses, then churn: mass first, turbulence on top of it.
  float lump=(n2(vec2(p.x*1.15,p.y*.42-time*.03)+2.)-.5)*.22+(n2(vec2(p.x*3.4+p.z,p.y*1.5-time*.10)+7.)-.5)*.085+(n2(vec2(p.x*9.+p.z*3.,p.y*4.6-time*.22)+1.)-.5)*.028;
  return (a.x-exp(-a.y*a.y/(w*w))+lump*smoothstep(1.35,.3,abs(a.y))*wall.w)*T;
}
/** The head of the wave: a roller that leaves the crest, turns over and comes down. Coordinates turn with it. */
vec3 rolled(vec3 p){ vec2 q=vec2(p.y-head.x-.10*sin(p.x*.9+1.),p.z-head.y-bend(p.x,5.)*.8); float c=cos(roll),s=sin(roll); return vec3(p.x,c*q.x-s*q.y,s*q.x+c*q.y); }
float crown(vec3 p){
  vec3 q=rolled(p); float d=length(q.yz)-head.z;
  if(d>.80) return d-.50;
  // Rounded lobes that hang, with sharp folds between them, and smaller ones on those.
  float a=min(1.,abs(2.*n2(vec2(q.x*1.05+3.,q.y*.95+q.z*.55))-1.)*2.4),b=min(1.,abs(2.*n2(vec2(q.x*2.7-q.z*.9,q.y*2.4+6.))-1.)*2.2),c=abs(2.*n2(vec2(q.x*7.1+q.y*2.,q.z*6.6))-1.);
  return d-(a*.40+b*.17+c*.060)*min(1.,head.z);
}
float field(vec3 p){
  float a=sea(p),b=third(p),k=.09;
  if(head.w>.01){ float c=crown(p),m=.34,h=clamp(.5+.5*(b-c)/m,0.,1.); b=mix(b,c,h)-m*h*(1.-h); }
  float h=clamp(.5+.5*(b-a)/k,0.,1.);
  return mix(b,a,h)-k*h*(1.-h);
}
void main(){
  float cp=cos(view.x),sp=sin(view.x),cr=cos(view.y),sr=sin(view.y);
  vec2 q=(uv-.5)*vec2(aspect,1.)*2.*view.z; q=mat2(cr,sr,-sr,cr)*q;
  vec3 rd=normalize(vec3(0.,sp,cp)+vec3(1.,0.,0.)*q.x+vec3(0.,cp,-sp)*q.y);
  float highest=max(max(one.y,two.y),max(three.y,four.y)), top=max(max(highest,wall.y)*1.08+chop+.002,head.w>.01?head.x+head.z*1.6:0.);
  float t=eye.y>top&&rd.y<0.?(top-eye.y)/rd.y:0.;
  bool past=false; float far=46.,spray=0.,calm=highest*1.05+chop; bool hit=false; vec3 p=eye;
  if(!(eye.y>top&&rd.y>=0.)) for(int i=0;i<96;i++){
    p=eye+rd*t; float f=field(p);
    if(wall.w>.05&&p.y>wall.y*.60) spray=max(spray,exp(-f/wall.y*9.)*wall.w);
    if(f<.0009*(1.+t)){ hit=true; break; }
    float go=max(f*.50,.0016*(1.+t));
    // Open air between the swell and the foot of the flood can be crossed in one stride.
    float foot=wall.x-wall.y*(1.37+wall.z*.25)-.16-p.z;
    if(head.w<.01&&p.y>calm&&(foot>0.||wall.y<.01)){
      float down=rd.y<0.?(p.y-calm)/-rd.y:1e3, ahead=wall.y<.01||rd.z<=0.?1e3:foot/rd.z;
      go=max(go,min(down,ahead)*.98);
    }
    t+=go; if(t>far||(p.y>top&&rd.y>0.)){ past=true; break; }
  }
  // A ray that ran out of steps still has to land: on the open sea, or on the front behind it.
  if(!hit){
    float g=rd.y<0.?-eye.y/rd.y:1e3, w=wall.y>.01&&rd.z>0.?(wall.x-wall.y*.45-eye.z)/rd.z:1e3;
    if(g<w){ t=g; hit=g<60.; } else if(!past&&wall.y>.01&&eye.y+rd.y*w<wall.y*.92){ t=w; hit=true; }
    if(hit) p=eye+rd*t;
  }
  // A second front stands behind the first. It is far enough back to be a silhouette with a face.
  bool behind=false; vec2 stain=vec2(0.);
  if((!hit||t>60.)&&far2.y>.01&&rd.z>.01){
    float w=(far2.x-eye.z)/rd.z; vec3 q=eye+rd*w; float x=q.x*.55+7.;
    float high=far2.y*(.86+.10*sin(x*.33)+.055*sin(x*.91+2.+time*.05)+.05*(n2(vec2(x*1.4,time*.03))-.5)+.045*(n2(vec2(x*5.,q.y*2.-time*.2))-.5));
    if(q.y<high){
      vec2 m=vec2(x*.9,q.y*.35-time*.02); float a=q.y/high;
      vec3 n=normalize(vec3((n2(m*1.3+.1)-n2(m*1.3-.1))*3.,.22+.5*a,-1.));
      behind=true; stain=m+vec2(9.,4.);
      o1=vec4(n,smoothstep(.86,1.,a+(n2(vec2(x*7.,q.y*4.))-.5)*.2)*.75); o2=vec4(0.,0.,min(w,46.),smoothstep(.55,1.,a)*.95);
    }
  }
  if(!behind&&(!hit||t>60.)){ o0=vec4(0.); o1=vec4(0.); o2=vec4(0.,0.,99.,spray); return; }
  float e=.0016*(1.+t*1.6); vec2 k=vec2(1.,-1.);
  vec3 n=vec3(0.);
  for(int i=0;i<4+min(0,int(time));i++){ vec3 way=i==0?k.xyy:(i==1?k.yyx:(i==2?k.yxy:k.xxx)); n+=way*field(p+way*e); }
  n=normalize(n);
  if(t>far*.6) n=normalize(mix(n,vec3(0.,1.,0.),smoothstep(far*.6,far,t)));
  vec2 world=vec2(p.x/aspect+.5,p.z+.5);
  vec4 c=textureLod(car,clamp(world,0.,1.),0.); vec2 inside=smoothstep(vec2(0.),vec2(.12),world)*smoothstep(vec2(0.),vec2(.12),1.-world); c*=mix(1.,inside.x*inside.y,smoothstep(.02,.20,1.+view.x*.6366+0.));
  float T=tall(p.x); vec2 a=T>.01?along(p,T):vec2(0.,9.);
  // Water is drawn up the face of the last wave, so its ink is stretched along the climb.
  float face=T>.01?smoothstep(.10,.34,a.x)*smoothstep(1.4,.2,abs(a.y)):0.;
  vec2 flat2=vec2(p.x+aspect*.5,p.z+.5)+c.xy;
  if(lift<1.) flat2-=vec2(textureLod(rip,world+vec2(rpx.x,0.),0.).x-textureLod(rip,world-vec2(rpx.x,0.),0.).x,
                          textureLod(rip,world+vec2(0.,rpx.y),0.).x-textureLod(rip,world-vec2(0.,rpx.y),0.).x)*.10*(1.-lift);
  vec2 up=vec2(p.x*1.25+.18*sin(p.y*2.+p.x),p.y*.52+p.z*.22-time*.020)+vec2(3.,2.);
  float wander=smoothstep(.0,1.1,length(max(abs(vec2(p.x/aspect,p.z))-vec2(.40),0.))+(n2(p.xz*1.7)-.5)*.5)*smoothstep(-1.5708,-1.35,view.x);
  float redIn=textureLod(wax,clamp(world,0.,1.),0.).a*mix(1.,inside.x*inside.y,smoothstep(.02,.20,1.+view.x*.6366));
  float own=0.; vec2 coil=vec2(0.);
  if(head.w>.01){ vec3 q=rolled(p); own=smoothstep(.16,.02,crown(p)); coil=vec2(q.x,atan(q.y,q.z)*head.z); }
  // The open water, the face of the flood, the falling head and the front behind them are the same ink in different places.
  // It is most of what there is to compile, so it is written once, in a loop whose length the compiler cannot know.
  vec4 k0=vec4(0.),k1=vec4(0.),kc=vec4(0.);
  for(int i=0;i<3+min(0,int(time));i++){
    if((i==1&&face<=.01)||(i==2&&own<=.001)||(i>0&&behind)) continue;
    vec4 v=ink(i==0?(behind?stain:flat2):(i==1?up:coil*.8+vec2(5.,9.)),(i==0&&!behind)?vec3(c.zw,redIn):vec3(0.),(i==0&&!behind)?wander:1.);
    if(i==0) k0=v; else if(i==1) k1=v; else kc=v;
  }
  if(behind){ o0=vec4(k0.r*.10,abs(k0.g)*.4+.10,k0.b*.4,abs(k0.a)*.35); return; }
  if(face>.01){
    k1=vec4(k1.r,max(k1.g,0.),k1.b,max(k1.a,0.));
    float marble=wire(up*vec2(3.2,.9)+k1.b*1.2,15.)*.65+wire(up*vec2(6.8,1.5)+k1.b*2.,20.)*.45;
    k0=mix(k0,vec4(k1.r*.16,k1.g*.55+.12,k1.b*.5+marble*.15,k1.a*.35+marble*(.28+.72*smoothstep(.2,.95,a.x))),face);
  }
  // White water: on the lip, and lacing the backs of the two ridges.
  float torn=ridge(vec2(p.x*7.,p.z*7.+p.y*5.)+time*.05);
  float lip=0.;
  if(T>.01){
    float onFace=smoothstep(.75,.0,a.y)*smoothstep(-1.5,-.9,a.y);
    float fall=n2(vec2(p.x*11.,p.y*.85+time*.30))*.6+n2(vec2(p.x*27.,p.y*1.9+time*.55)+5.)*.4;
    float boil=ridge(vec2(p.x*2.6,p.y*2.6+p.z*1.4-time*.16)+3.);
    lip=smoothstep(.80,1.0,a.x+(torn-.5)*.34)                                   // torn crest
       +smoothstep(.50,.76,fall)*smoothstep(.30,1.,a.x)*.62                       // water sheeting off it
       +smoothstep(.34,.80,boil)*smoothstep(.30,.02,a.x)*smoothstep(.05,-.25,a.y)*1.1; // the foot, boiling
    lip*=onFace*wall.w;
  }
  float r3=ridgeline(p.xz,three,1.5), r4=ridgeline(p.xz,four,3.3);
  float fineTorn=ridge(vec2(p.x*19.,p.z*19.+p.y*9.)-time*.07);
  float broken=smoothstep(.46,1.05,torn)*(.25+1.1*smoothstep(.35,.95,fineTorn));
  float foam=clamp(lip+smoothstep(.45,.98,max(r3,r4))*broken,0.,1.);
  foam=max(foam,max(lap(p.xz,one,.6,torn,fineTorn),max(lap(p.xz,two,2.4,torn,fineTorn),lap(p.xz,three,1.5,torn,fineTorn))));
  float thin=T>.01?smoothstep(.52,1.,a.x)*smoothstep(.55,-.1,a.y)*.92:0.;
  if(head.w>.01){
    if(own>.001){
      vec3 q=rolled(p); vec2 g=coil;
      float sheets=ridge(g*vec2(2.3,1.1)+4.),net=ridge(g*vec2(6.2,3.6)+vec2(sheets*1.3,time*.1)),fine=ridge(g*vec2(17.,11.));
      float froth=clamp(smoothstep(.42,.95,sheets)*.70+smoothstep(.50,1.02,net)*.75+smoothstep(.62,1.05,fine)*.35,0.,1.);
      k0=mix(k0,vec4(kc.r*.10,abs(kc.g)*.35+.16,kc.b*.6+net*.12,net*.30),own); 
      // Negative foam marks the head for the light pass. Folds stay dark: nothing reaches into them.
      float open0=smoothstep(.02,.44,(length(q.yz)-head.z)/min(1.,head.z)); foam=mix(foam,-(.12+.88*(.18+.82*froth)*(.25+.75*open0)),own);
      // Where it is thin the light behind comes through: at the leading edge, seen from below.
      thin=mix(max(thin,0.),.80*pow(1.-clamp(abs(dot(n,rd)),0.,1.),1.6)*(.4+.6*sheets),own);
    }
  }
  float rim=max(r3*.92,r4); rim=max(rim,max(ridgeline(p.xz,one,.6),ridgeline(p.xz,two,2.4))*.86); if(rim>.02&&thin<.01) thin=-rim;
  float fade=mix(1.,exp(-t*.11),lift); k0.a*=fade; k0.r*=mix(1.,fade,.6);
  o0=k0; o1=vec4(n,foam*mix(1.,fade,.5)); o2=vec4(world-uv,t,thin);
}`;

/** Light, water, the name, the paper and the silk. Runs at full resolution, but only reads textures. */
export const surface = head + `
uniform sampler2D pig,geo,pos,car,rip,wax,name,noise;
uniform vec2 res,ppx,rpx,sheet,seam; uniform vec3 eye,view,tint,lamp;
uniform float time,aspect,depth,nameOn,scale,film,silk,settle,written,quiet,loom,lift,sunk,gild,dawn; uniform vec4 nameBox,boat; uniform vec3 reach; uniform vec2 lean; uniform float boatFar;
float nz(vec2 p){ return textureLod(noise,p*.0625,0.).r; }
float n2(vec2 p){ return textureLod(noise,p*4.,0.).r; }
vec4 letters(vec2 u,float lod){
  vec2 n=(u-nameBox.xy)/nameBox.zw;
  if(any(lessThan(n,vec2(.002)))||any(greaterThan(n,vec2(.998)))) return vec4(0.,1.,0.,1.);
  return textureLod(name,n,lod);
}
float raised(vec2 u){ return letters(u,1.6).r*.30+letters(u,3.1).r*.70; }
vec2 h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
/** Shell cut into slivers. x: distance to the nearest cut. yz: which sliver. w: how far along it, for the bow of the shell. */
vec4 shell(vec2 p){
  vec2 n=floor(p),f=fract(p),mg=vec2(0.),mr=vec2(0.); float md=8.;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 c=vec2(float(i),float(j)),r=c+h2(n+c)*.84+.08-f; float d=dot(r,r); if(d<md){ md=d; mr=r; mg=c; } }
  float edge=8.;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 c=mg+vec2(float(i),float(j)),r=c+h2(n+c)*.84+.08-f; vec2 d=r-mr; if(dot(d,d)>1e-5) edge=min(edge,dot(.5*(mr+r),normalize(d))); }
  return vec4(edge,n+mg,mr.x);
}
// The same shoreline the raymarched laps use, so the name goes exactly where the water has been.
float bend(float x,float k){ return .15*sin(x*1.25+k)+.07*sin(x*2.9-k*1.7+time*.13)+.025*sin(x*7.1+k*3.); }
/** How much of the name the sea has taken here: two laps that slide back, then one that does not. */
float taken(vec2 p){
  if(reach.x>2.&&reach.y>2.&&reach.z>2.) return 0.;
  float n=(nz(p*2.6)-.5)*.10+(nz(p*11.)-.5)*.05;
  float a=smoothstep(-.03,.05,p.y+n-reach.x-bend(p.x,.6)),b=smoothstep(-.03,.05,p.y+n-reach.y-bend(p.x,2.4)),c=smoothstep(-.03,.06,p.y+n-reach.z-bend(p.x,1.5));
  return 1.-(1.-.48*a)*(1.-.54*b)*(1.-c);
}
/** One tall window, somewhere up and to the left, with a cross bar. */
float pane(vec2 p){
  p=mat2(.966,-.259,.259,.966)*p; vec2 d=abs(p)-vec2(.105,.215);
  float box=smoothstep(.030,-.030,max(d.x,d.y))*(.45+1.3*smoothstep(-.25,.30,p.y));
  return box*(1.-.85*smoothstep(.009,.003,abs(p.x)))*(1.-.85*smoothstep(.009,.003,abs(p.y-.05)));
}
vec3 sky(vec3 d){
  float h=d.y;
  float cloud=nz(d.xz/(abs(h)+.16)*1.1+time*.01)*.6+nz(d.xz/(abs(h)+.16)*2.7-time*.014)*.4;
  vec3 air=mix(vec3(.036,.047,.062),vec3(.007,.010,.016),smoothstep(0.,.5,h));
  float band=exp(-abs(h-loom-.02)*mix(8.5,4.6,smoothstep(.0,.4,loom)))*(.26+.74*exp(-(d.x-.12)*(d.x-.12)*2.0));
  return air*(.7+.6*cloud)+vec3(.46,.54,.60)*band*(.40+.95*cloud)*(1.-.45*smoothstep(.25,.62,loom));
}
float silky(vec2 p){ // cubic filtering: the derivative of this is what you see
  vec2 t=p*64.-.5,i=floor(t),f=fract(t); vec2 a=f*f*f,b=(1.-f)*(1.-f)*(1.-f);
  vec2 w0=b/6.,w1=(4.-6.*f*f+3.*a)/6.,w3=a/6.,w2=1.-w0-w1-w3,g0=w0+w1,g1=w2+w3,h0=w1/g0-.5+0.,h1b=w3/g1+1.5;
  vec4 c=vec4(i.xyxy)+vec4(h0,h1b); c/=1024.;
  return mix(mix(textureLod(noise,c.zw,0.).r,textureLod(noise,c.xw,0.).r,g0.x),mix(textureLod(noise,c.zy,0.).r,textureLod(noise,c.xy,0.).r,g0.x),g0.y);
}
float drape(vec2 p){
  float t=time*.045;
  float a=silky(p*vec2(1.15,.65)+vec2(t,-t*.7)),b=silky(p*vec2(2.6,1.2)+a*1.8+vec2(-t*.8,t));
  float f=p.x*1.5+p.y*.65+(a-.5)*4.2+(b-.5)*1.1;
  return (.5+.5*sin(f*4.4))*.68+(.5+.5*sin(f*10.7+a*9.))*.15+(.5+.5*sin(f*23.+b*13.))*.022;
}
vec3 satin(vec2 p){
  // Three samples of one fold. Written as a loop of a length the compiler cannot know, so it is compiled once.
  float e=.006,h=0.; vec2 d=vec2(0.);
  for(int i=0;i<3+min(0,int(time));i++){ float v=drape(p+(i==1?vec2(e,0.):(i==2?vec2(0.,e):vec2(0.)))); if(i==0) h=v; else if(i==1) d.x=(v-h)/e; else d.y=(v-h)/e; }
  vec3 n=normalize(vec3(-d*.46,1.));
  float wide=pow(clamp(dot(n,normalize(vec3(-.62,.40,.68))),0.,1.),9.),tight=pow(clamp(dot(n,normalize(vec3(-.50,.55,.72))),0.,1.),70.);
  float back=pow(clamp(dot(n,normalize(vec3(.80,-.25,.42))),0.,1.),14.);
  float weave=.94+.12*n2(p*vec2(9.,3.));
  return (vec3(.0045,.0052,.0075)+vec3(.135,.155,.188)*wide+vec3(.62,.68,.74)*tight*.70+vec3(.040,.072,.110)*back)*weave;
}
/** Everything but the cloth. */
vec3 scene(){
#ifdef LITE
  const bool movie=false;
#else
  bool movie=film>.5;
#endif
  vec2 s=vec2(1./aspect,1.);
  vec4 N=vec4(0.,1.,0.,0.),P=vec4(0.,0.,1.5,0.); vec3 rd=vec3(0.,-1.,0.);
  if(movie){
    N=textureLod(geo,uv,0.); P=textureLod(pos,uv,0.);
    float cp=cos(view.x),sp=sin(view.x),cr=cos(view.y),sr=sin(view.y);
    vec2 q=mat2(cr,sr,-sr,cr)*((uv-.5)*vec2(aspect,1.)*2.*view.z);
    rd=normalize(vec3(0.,sp,cp)+vec3(1.,0.,0.)*q.x+vec3(0.,cp,-sp)*q.y);
  }
  float water=1.;
  if(movie){ // the silhouette of the flood is softened over neighbouring rays, like spray
    vec2 px=.75/vec2(textureSize(geo,0)); water=0.;
    for(int i=0;i<4;i++) water+=length(textureLod(geo,uv+px*vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.),0.).xyz)*.25;
    water=smoothstep(.30,.86,water);
  }
  vec3 geoN=movie?normalize(N.xyz+vec3(0.,1e-3,0.)):vec3(0.,1.,0.);
  vec2 W=uv+P.xy, Wc=clamp(W,0.,1.); vec2 io=movie?smoothstep(vec2(0.),vec2(.10),W)*smoothstep(vec2(0.),vec2(.10),1.-W):vec2(1.); float here=mix(1.,io.x*io.y,smoothstep(.02,.20,1.-abs(rd.y)));
  vec4 c=textureLod(car,Wc,0.)*here;
  vec2 g=vec2(textureLod(rip,Wc+vec2(rpx.x,0.),0.).x-textureLod(rip,Wc-vec2(rpx.x,0.),0.).x,
              textureLod(rip,Wc+vec2(0.,rpx.y),0.).x-textureLod(rip,Wc-vec2(0.,rpx.y),0.).x)*here;
  float hgt=textureLod(rip,Wc,0.).x*here;
  float air0=1.-lift; vec4 k=textureLod(pig,uv+lean*.35*air0*float(!movie),0.);
  // Folds are lit from their own depth, measured per unit of height so quality never changes the light.
  vec2 e=ppx*1.25; float unit=1./(2.5*ppx.y);
  vec2 b=vec2(textureLod(pig,uv+vec2(e.x,0.),0.).b-textureLod(pig,uv-vec2(e.x,0.),0.).b,
              textureLod(pig,uv+vec2(0.,e.y),0.).b-textureLod(pig,uv-vec2(0.,e.y),0.).b)*unit;
  b/=1.+length(b)*.085; b*=exp(-max(0.,P.z-1.6)*.45);
  float lam=clamp(.46+dot(b,vec2(.052,-.070)),0.,1.);
  // Look toward the light: whatever stands taller on the way casts a soft shadow here.
  float block=0.; vec2 to=vec2(-.60,.80)*s;
  for(int i=1;i<=5;i++) block+=max(0.,textureLod(pig,uv+to*float(i)*.0080,1.).b-k.b-.018*float(i));
  float shadow=exp(-block*1.7);
  vec3 black=vec3(.0125,.0150,.0215), azure=vec3(.105,.255,.400), rice=vec3(.930,.890,.805), shade=vec3(.042,.050,.066);
  float R=clamp(k.r,0.,1.2), B=clamp(k.g,0.,1.1), T=clamp(k.a,0.,1.4), C=clamp(-k.g,0.,1.3), V=clamp(-k.a,0.,1.4);
  // A second, softer body of ink hangs below the first.
  // Pointing somewhere shifts it more than what floats above it, which is all depth is.
  vec4 under=textureLod(pig,uv+(vec2(.022,-.034)+lean*1.9)*air0,4.2);
  vec3 cinnabar=vec3(.600,.112,.058);
  vec3 col=black+vec3(.004,.013,.026)*smoothstep(0.,.5,B)+vec3(.001,.004,.009)*(1.-depth);
  col+=azure*max(under.g,0.)*.10+vec3(.110,.018,.010)*max(-under.g,0.)*.85+vec3(.075,.085,.095)*under.r*.55;
  col=mix(col,azure*(.10+.95*lam)*shadow,clamp(B*.60,0.,.78)*(1.-.35*R));
  float density=1.-exp(-R*R*2.3);
  vec3 body=mix(shade,rice,smoothstep(.17,.97,(lam*.80+R*.34)*mix(.46,1.,shadow)));
  body=mix(body,azure*(.30+.9*lam),clamp(B*.62*(1.-R*.72)+.25*(1.-shadow),0.,.62));
  col=mix(col,body,density*.96);
  col+=mix(azure*1.15,rice,clamp(R*1.4+.42,0.,1.))*T*T*(.20+.60*lam)*mix(.55,1.,shadow);
  // Cinnabar covers like paint, not like dye. Its grains catch the light one at a time.
  float mineral=1.-exp(-C*C*2.6), speck=n2(uv*vec2(aspect,1.)*3.1)*n2(uv*vec2(aspect,1.)*7.3+.3);
  vec3 painted=cinnabar*(.10+.92*lam*mix(.55,1.,shadow)+.35*smoothstep(.36,.62,speck)*lam);
  col=mix(col,painted,mineral*.90); col=mix(col,painted*1.05,clamp(V*V*1.5,0.,.82)*(1.-mineral));
  // Water sits on top of the ink: broad sheen, then a tight glint.
  vec3 wn=normalize(vec3(-g*9.,1.)), half3=normalize(vec3(-.35,.55,1.));
  float spec=max(0.,pow(clamp(dot(wn,half3),0.,1.),46.)-pow(half3.z,46.));
  col+=vec3(.46,.58,.68)*spec*1.15+vec3(.10,.16,.22)*hgt*.55;
  if(air0>.001&&depth<.99&&sheet.x>1.){
    // The skin of the water. Still liquid is a mirror, and a mirror needs something to reflect.
    vec2 fp=uv*vec2(aspect,1.); float t1=time*.055;
    vec2 q1=fp*2.7+vec2(t1,-t1*.7),q2=fp*7.9+vec2(-t1*1.6,t1);
    vec2 slope0=vec2(nz(q1+vec2(.35,0.))-nz(q1-vec2(.35,0.)),nz(q1+vec2(0.,.35))-nz(q1-vec2(0.,.35)))*.26
               +vec2(nz(q2+vec2(.4,0.))-nz(q2-vec2(.4,0.)),nz(q2+vec2(0.,.4))-nz(q2-vec2(0.,.4)))*.085-g*1.5;
    vec2 rp=fp-vec2(aspect*.5-.33*min(1.,aspect*.62),.83)+slope0-lean*3.;
    rp*=mix(1.8,1.,smoothstep(.45,1.3,aspect)); float win=pane(rp), halo=exp(-dot(rp,rp)*5.5);
    col+=(vec3(.078,.098,.116)*win+vec3(.012,.020,.028)*halo)*air0*(1.-depth)*(.75+.5*nz(fp*1.7+9.));
    // Dust and drowned light far below the surface.
    vec2 dp=(fp+lean*3.2)*46.+vec2(0.,time*.06); vec2 di=floor(dp),df=fract(dp)-.5,dh=h2(di);
    col+=vec3(.42,.52,.60)*smoothstep(.10,.0,length(df-(dh-.5)*.7))*step(.93,h2(di+7.).x)*(.25+.75*dh.y)*.30*air0*(1.-R)*(1.-depth);
  }
  // Reading depth: darker, tinted per chapter, with a lamp that follows the pointer.
  float glow=exp(-dot((uv-lamp.xy)/s,(uv-lamp.xy)/s)*9.)*lamp.z*mix(.30,1.,depth);
  col*=(1.-.42*depth)*(1.+glow*1.5);
  col+=(tint*depth*(.35+.9*smoothstep(.2,1.,abs(uv.x-.5)*2.))+vec3(.020,.042,.060)*glow)*(1.-silk);
  col*=1.-.74*(1.-depth)*quiet*air0*smoothstep(.17,.03,uv.y);
  float lit=1.;
#ifndef LITE
  if(movie){
    // Out of the plane, the sea needs a sky to reflect, a light behind it and air in front of it.
    float near=exp(-max(0.,P.z-1.5)*.22);
    vec2 wp=vec2((W.x-.5)*aspect,W.y-.5);
    vec2 fine=vec2(nz(wp*23.+time*.35)-nz(wp*23.+vec2(.6,0.)+time*.35),nz(wp*23.+time*.35)-nz(wp*23.+vec2(0.,.6)+time*.35))*.55*near
             +vec2(nz(wp*7.-time*.12)-nz(wp*7.+vec2(.6,0.)-time*.12),nz(wp*7.-time*.12)-nz(wp*7.+vec2(0.,.6)-time*.12))*.35;
    vec3 n=normalize(geoN+vec3(fine.x,0.,fine.y)*smoothstep(.0,.25,1.-geoN.y+(1.-abs(rd.y))*.6)*lift-vec3(b.x,0.,b.y)*.010);
    float fres=.02+.98*pow(1.-clamp(dot(n,-rd),0.,1.),5.);
    vec3 r=reflect(rd,n); r.y=abs(r.y);
    float tilt=(smoothstep(.02,.30,1.-geoN.y)+smoothstep(.98,.60,abs(rd.y)))*lift;
    vec3 key=normalize(vec3(-.45,.62,.34));
    float sun=clamp(dot(geoN,key),0.,1.);
    col*=mix(1.,.40+1.05*sun,clamp(tilt,0.,1.));
    col+=sky(r)*fres*clamp(tilt,0.,1.);
    float behind=pow(clamp(dot(rd,normalize(vec3(.16,.16,1.))),0.,1.),3.);
    float through=max(P.w,0.)*max(P.w,0.)*water;
    // The first two waves are drawn by their crests: a line of cold light, broken by the water.
    float rim=clamp(-P.w,0.,1.)*water*mix(.80,1.,smoothstep(.30,1.05,P.z)); vec2 rp=vec2(W.x*aspect,W.y);
    float broken=smoothstep(.30,.70,nz(rp*13.+time*.25)*.6+nz(rp*29.-time*.2)*.4);
    col*=1.-.45*smoothstep(.10,.75,rim)*(1.-smoothstep(.80,1.,rim));
    float flare=.30+1.25*smoothstep(.35,.75,nz(vec2(rp.x*2.6-time*.10,3.))*.6+nz(vec2(rp.x*9.+time*.2,7.))*.4);
    float cut2=pow(rim,14.)*(.5+.5*nz(rp*47.+time*.4));
    col+=vec3(.60,.70,.74)*pow(rim,700.)*flare*.85+vec3(.30,.41,.48)*pow(rim,70.)*broken*flare*.42+vec3(.10,.16,.20)*cut2*broken*.55+vec3(.010,.026,.040)*pow(rim,3.);
    col+=(vec3(.020,.070,.105)*through+vec3(.26,.40,.47)*through*through*through*P.w)*(.30+1.1*behind)*(.45+1.1*nz(vec2(wp.x*2.1,P.z)+4.));
    col+=vec3(.55,.62,.66)*pow(clamp(dot(n,normalize(key-rd)),0.,1.),90.)*.60*near*clamp(tilt,0.,1.)*smoothstep(.95,.45,abs(rd.y))*smoothstep(.40,.72,nz(wp*57.+time*.3)*.7+nz(wp*131.)*.3);
    float bubbles=.55+.9*nz(vec2(W.x*aspect,W.y)*38.)*nz(vec2(W.x*aspect,W.y)*91.+3.)*1.6;
    float froth=.45+.95*nz(vec2(W.x*aspect,W.y)*61.+time*.3)*(.55+nz(vec2(W.x*aspect,W.y)*140.));
    // Below 0, foam belongs to the falling head: white water, lit by the white water under it.
    float isHead=smoothstep(.0,.10,-N.w), white0=isHead>.0?clamp((-N.w-.12)/.88,0.,1.):0.;
    col=mix(col,vec3(.80,.83,.82)*(.20+.62*sun+.55*behind)*froth,clamp(max(N.w,0.)*bubbles,0.,.95));
    if(isHead>.0){
      vec3 hn=normalize(geoN+vec3(fine.x,fine.y,0.)*.5); float fill=clamp(dot(hn,normalize(vec3(-.42,-.50,-.76))),0.,1.), edge0=pow(1.-clamp(abs(dot(geoN,rd)),0.,1.),2.4);
      vec3 mass=mix(vec3(.009,.016,.024),vec3(.042,.078,.096),fill)+vec3(.12,.20,.23)*edge0*.8;
      mass=mix(mass,vec3(.86,.90,.90)*(.09+1.02*fill*fill+.50*edge0)*(.55+.45*froth),smoothstep(.10,.62,white0));
      col=mix(col,mass,isHead);
    }
    float air=(1.-exp(-max(0.,P.z-1.7)*.088))*lift;
    vec3 haze=sky(normalize(vec3(rd.x*.6,loom+.015,1.)));
    // Air lies on the water: thick at the foot of the flood, clear up its face.
    float climb=clamp((eye.y+rd.y*P.z)/6.,0.,1.);
    col=mix(col,haze*mix(.62,.20,smoothstep(.0,.30,climb)),air*water*mix(1.,.62,smoothstep(.0,.5,climb)));
    vec3 above=sky(rd);
    if(P.z>50.) above+=vec3(.52,.58,.60)*P.w*P.w*(.26+.55*nz(vec2(rd.x*22.+time*.5,rd.y*30.-time*.6))*nz(vec2(rd.x*51.-time*.3,rd.y*64.-time*1.1))*2.4+.55*smoothstep(.66,.86,nz(vec2(rd.x*150.+time,rd.y*170.-time*2.))));
    col=mix(above,col,water);
    lit=water;
    if(boat.z>0.){
      vec2 q=(uv-boat.xy)*vec2(aspect,1.)/boat.z; float ca=cos(boat.w),sa=sin(boat.w); q=mat2(ca,-sa,sa,ca)*q;
      float px=1.4/(res.y*boat.z);
      float deck=.10*q.x*q.x*4.+.02, keel=-.115+.40*q.x*q.x;
      float hull=max(max(q.y-deck,keel-q.y),abs(q.x)-.56);
      vec2 b1=q-vec2(-.13,.03); float cabin=max(length(b1*vec2(1.,1.35))-.19,-b1.y);
      vec2 b2=q-vec2(.27,.06); float man=min(length(b2-vec2(0.,.255))-.036,max(abs(b2.x+b2.y*.10)-.040+.05*b2.y,max(-b2.y,b2.y-.225)));
      vec2 b3=q-vec2(.27,.20); float along3=clamp(dot(b3,vec2(.72,-.69)),-.30,.52); float oar=length(b3-vec2(.72,-.69)*along3)-.010;
      float shape=min(min(hull,cabin),min(man,oar));
      float cover=smoothstep(px,-px,shape)*step(boatFar,max(P.z,.01)+.25);
      float mirror=smoothstep(.10,-.04,max(max(abs(q.x)-.50+.5*abs(q.y+.12),q.y+.10),-.42-q.y))*.55*step(boatFar-2.,P.z);
      col*=1.-mirror*(.6+.4*nz(vec2(q.x*3.,q.y*22.+time*2.)));
      col=mix(col,vec3(.006,.008,.012)+vec3(.30,.36,.40)*smoothstep(.030,.0,abs(shape))*smoothstep(-.02,.14,q.y)*.55,cover);
    }
  }
#endif
  // Raden: shell slivers inlaid in lacquer. Its own substance, its own light, its own slow time.
  if(nameOn>.001){
    vec4 x=textureLod(wax,Wc,0.)*here;
    vec2 wp=vec2((W.x-.5)*aspect,W.y-.5), home=vec2(nameBox.x*aspect,nameBox.y);
    float soft=smoothstep(.25,1.,x.b), gone=taken(wp), melt=smoothstep(.018,.17,length(x.xy)), torn=max(melt,gone*.8);
    // What the water loosens it also drags out, down the slope of the shore.
    vec2 np=W*vec2(aspect,1.);
    vec2 fray=vec2(nz(np*24.)-.5,nz(np*24.+9.)-.5)*.020*torn+vec2(nz(np*9.+3.)-.5,-.55*nz(np*vec2(19.,3.)))*vec2(.05,.13)*gone*gone;
    vec2 at=W+(x.xy+fray)*s-g*.009*s;
    vec4 raw=letters(at,0.);
    float m=mix(raw.r,letters(at,2.5).r,max(torn,soft*.75));
    float edge=mix(.5,.32+.34*nz(np*32.+.6),torn);
    float w=max(fwidth(m)*.75,.02), age=written-raw.g;
    float on=smoothstep(edge-w,edge+w,m)*smoothstep(-.004,.012,age)*nameOn*lit;
    float under2=letters(W+x.xy*s+vec2(-.0045,.0085)*s,3.2).r*smoothstep(written+.02,written-.05,raw.g);
    col*=1.-.66*under2*(1.-gone)*nameOn*(1.-on);
    if(on>.001){
      vec2 pe=vec2(1.6)/res*scale;
      vec2 slope=vec2(raised(at+vec2(pe.x,0.))-raised(at-vec2(pe.x,0.)),raised(at+vec2(0.,pe.y))-raised(at-vec2(0.,pe.y)));
      // Slivers are laid along the slant of the hand, and move with the wax when it moves.
      vec2 lp=at*vec2(aspect,1.)-home, sp=vec2(dot(lp,vec2(.50,.866)),dot(lp,vec2(-.866,.50)));
      sp.y+=(nz(lp*3.4)-.5)*.055; vec2 cut=vec2(13.,46.)*clamp(1.45/(nameBox.z*aspect),1.,2.7);
      vec4 cell=shell(sp*cut); vec2 id=h2(cell.yz+3.), id2=h2(cell.yz+61.);
      // Fresh lacquer is wet and whole. It breaks into slivers just behind the brush, and melts whole again under a warm hand.
      float whole=max(soft,1.-smoothstep(.02,.11,age));
      float leave=smoothstep(id.x*.94-.20,id.x*.94+.02,gone);
      float seamW=.018+leave*.62, aa=cut.y/res.y*.55+.010;
      float set0=smoothstep(seamW-aa,seamW+aa,cell.x), set1=mix(set0,1.,whole*(1.-smoothstep(.0,.06,gone)));
      vec2 lean2=(id2-.5)*vec2(1.25,1.25)*(1.-whole);
      float stria=nz(vec2(dot(lp,normalize(id-.5+vec2(.01)))*150.,cell.y*3.))-.5;
      vec3 nn=normalize(vec3(-slope*mix(3.2,7.5,soft)+lean2*.52+vec2(.50,.866)*cell.w*.20*(1.-whole)-g*2.2+stria*.05*(1.-whole),1.));
      vec2 sway=vec2(sin(time*.23),cos(time*.19))*.10;
      vec3 key=normalize(mix(vec3(-.48+sway.x,.62+sway.y,.66),vec3((lamp.xy-W)*vec2(aspect,1.)*1.5,.55),lamp.z*.85));
      vec3 mid=normalize(key+vec3(0.,0.,1.));
      float dl=clamp(dot(nn,key),0.,1.), hi=pow(clamp(dot(nn,mid),0.,1.),mix(58.,64.,soft));
      float near2=mix(1.,.62+.75*exp(-dot((lamp.xy-W)/s,(lamp.xy-W)/s)*5.),lamp.z);
      // Structure, not pigment: the colour follows the angle of each sliver to the light.
      float phase=id.y*.85+dot(nn.xy,key.xy)*1.35+stria*.32+nz(lp*4.+x.xy*3.)*.8+time*.012;
      vec3 nacre=.5+.5*cos(6.2831853*(phase+vec3(.02,.35,.66)));
      nacre=mix(vec3(dot(nacre,vec3(.33))),nacre,.80);
      vec3 pearl=mix(vec3(.400,.450,.480),vec3(.970,.955,.915),smoothstep(.10,.84,dl));
      pearl*=mix(vec3(1.),.56+.74*nacre,mix(.62,.34,whole));
      pearl*=mix(.80+.34*id.y,1.,whole)*near2;
      pearl+=(vec3(1.,.98,.94)*.35+nacre*.80)*hi*mix(1.05,.50,soft)*near2+vec3(.46,.58,.68)*spec*.8;
      // The bevel where a sliver was filed, and the lacquer that fills the cut.
      pearl*=mix(1.,.78+.44*smoothstep(seamW,seamW+.16,cell.x),1.-whole);
      pearl+=vec3(.9,.95,1.)*exp(-max(age,0.)*34.)*.55;
      if(movie) pearl*=mix(1.,.55+.45*clamp(geoN.y,0.,1.),lift);
      vec3 lacquer=vec3(.020,.022,.028)+vec3(.10,.12,.14)*hi*.5;
      col=mix(col,mix(lacquer,pearl,set1),on*mix(1.,set1,smoothstep(.0,.25,gone)));
    }
    // Loosened slivers go out as silt.
    float silt=letters(at+vec2(nz(np*13.)-.5,-.03)*vec2(.05,1.)*gone,3.6).r*gone*(1.-gone);
    col+=vec3(.34,.40,.44)*silt*.75*smoothstep(.42,.75,nz(np*vec2(40.,17.)+time*.1))*nameOn*lit;
  }
#ifndef LITE
  // Gold leaf adrift on black lacquer: one chapter only.
  if(gild>.001){
    vec2 fp=vec2(uv.x*aspect,uv.y); vec2 ld=(lamp.xy-uv)/s; float pool=exp(-dot(ld,ld)*3.2);
    col*=1.-.80*gild; col+=vec3(.115,.070,.026)*pool*.42*gild;
    vec4 leaf=shell(fp*36.+(textureLod(car,uv,0.).xy*36.)+vec2(0.,time*.03)); vec2 lh=h2(leaf.yz+17.),lt=h2(leaf.yz+5.);
    float flake=step(.935,lh.x)*smoothstep(.10+.25*lt.x,.15+.25*lt.x,leaf.x);
    vec3 ln=normalize(vec3((lt-.5)*1.3+vec2(sin(time*.5+lh.y*40.),cos(time*.4+lh.x*70.))*.16,1.)),lk=normalize(vec3(ld*1.6,.55)+vec3(0.,0.,1.));
    float glint=pow(clamp(dot(ln,lk),0.,1.),26.);
    col=mix(col,vec3(.34,.215,.085)*(.10+.75*pool)+vec3(1.,.80,.44)*glint*(.25+1.6*pool),flake*gild*.92);
  }
  // A sheet of rice paper, soaked along its edges.
  float y=1.-uv.y;
  if(sheet.x<1.15&&sheet.y>-.15){
    vec2 wa=vec2(uv.x*aspect,(y-sheet.x)), wb=vec2(uv.x*aspect,(y-sheet.y));
    float soak=(n2(wa*.23)+.5*n2(wa*.61+.3)+.25*n2(wa*1.7)-.875);
    float soakB=(n2(wb*.23+.5)+.5*n2(wb*.61+.8)+.25*n2(wb*1.7)-.875);
    float tug=clamp(c.y*.9,-.045,.045), topE=y-sheet.x+soak*.085+tug-g.y*.05, bot=sheet.y-y+soakB*.085-tug+g.y*.05;
    float ins=min(topE,bot), on=smoothstep(-.0015,.0025,ins);
    vec2 fp=vec2(uv.x*res.x,(uv.y*res.y+sheet.x*res.y))/scale;
    float fibre=n2(fp*vec2(.0011,.0085))*.5+n2(fp*vec2(.0080,.0014)+.4)*.5;
    float strand=pow(1.-abs(2.*n2(fp*vec2(.00055,.0009)+.2*n2(fp*.0006))-1.),42.)*.5+pow(1.-abs(2.*n2(fp*vec2(.0012,.0007)+.7)-1.),60.)*.5;
    float tooth=n2(fp*.0125), light=n2(fp*.0125+vec2(.0009,-.0012));
    vec3 paper=vec3(.886,.868,.822)-(fibre-.5)*.050+(light-tooth)*.10-strand*.045*vec3(.8,.9,1.);
    float wet=exp(-max(ins,0.)*24.)*(.62+.8*(soak+.4)), ring=exp(-pow((ins-.030-.02*soak)/.0065,2.))*.20;
    paper=mix(paper,vec3(.10,.115,.14),clamp(wet*.86+ring,0.,.96));
    paper=mix(paper,vec3(.16,.19,.23),clamp(c.z*.34+c.w*.20,0.,.42)*smoothstep(0.,.1,ins));
    paper+=g.x*.03*(1.-smoothstep(0.,.12,ins));
    col=mix(col,paper,on);
  }
  // Between chapters a lit crest crosses with the content, as in the opening.
  if(seam.y>.001){
    float wx=uv.x*aspect, d=y-seam.x+.040*sin(wx*3.2+time*.22)+.017*sin(wx*8.5-time*.31)+(nz(vec2(wx*4.,time*.09))-.5)*.10;
    float v=nz(vec2(wx*14.+time*.3,d*30.-time*.5))*.6+nz(vec2(wx*31.,d*60.+time*.4))*.4;
    float bright=exp(-abs(d)*24.)*smoothstep(.34,.72,v)*.55+exp(-abs(d+(v-.5)*.030)*105.)*.62;
    col*=1.-.40*seam.y*smoothstep(.0,.05,d)*smoothstep(.40,.05,d);
    col+=vec3(.36,.53,.64)*bright*seam.y+vec3(.030,.060,.080)*exp(-abs(d)*7.)*seam.y;
  }
  if(dawn>.001){ // night lifts off the water from below, and a low sun finds the ripples
    float rise0=dawn*1.35-uv.y*.95, band=smoothstep(-.10,.75,rise0);
    float glit=smoothstep(.55,.80,nz(vec2(uv.x*aspect*9.,uv.y*46.-time*.35))*.6+nz(vec2(uv.x*aspect*23.,uv.y*90.+time*.5))*.4+g.y*3.);
    float path=exp(-pow((uv.x-.30)*aspect*1.6,2.)*(1.2+5.*uv.y));
    col=mix(col,col*.72+vec3(.060,.098,.118),band*.75);
    col+=(vec3(.62,.22,.12)*path*.55+vec3(.24,.32,.36)*.30)*glit*band*dawn;
  }
#endif
  return col;
}
void main(){
  // Under water another pass has the picture, and this one only brings the cloth.
  vec3 col=vec3(0.); if(sunk<.5) col=scene();
#ifndef LITE
  if(silk>.001){
    float hem=silk*1.45-(1.-uv.y)*.30-(nz(vec2(uv.x*aspect*2.4,uv.y*1.2+time*.05))-.5)*.55;
    col=mix(col,satin(vec2(uv.x*aspect,uv.y))*settle,smoothstep(.0,.42,hem));
  }
#endif
  o=vec4(max(col,0.),1.);
}`;

/**
 * The blow. b runs 0 to 1: the head of the wave falls (to .42), breaks on the glass (to .60), and then we are under it.
 * Premultiplied, drawn over the finished frame.
 */
export const blow = head + `
uniform sampler2D noise; uniform float time,aspect,b,silk; uniform vec2 res;
float n2(vec2 p){ return textureLod(noise,p*.0625,0.).r; }
const mat2 turn=mat2(1.6,1.2,-1.2,1.6);
float fbm(vec2 p){ float s=0.,a=.52; for(int i=0;i<5;i++){ s+=a*n2(p); p=turn*p+3.1; a*=.5; } return s; }
float ridge(vec2 p){ float s=0.,a=.55; for(int i=0;i<4;i++){ float r=1.-abs(2.*n2(p)-1.); s+=a*r*r; p=turn*p+1.7; a*=.52; } return s; }
float h1(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*37.7); }
vec2 bubble(vec2 p,float keep){ // x: body, y: glint
  vec2 i=floor(p),f=fract(p)-.5; float a=h1(i+3.),c=h1(i+27.1),r=.05+.24*a*a; vec2 q=f-(vec2(h1(i+9.),h1(i+15.))-.5)*(.9-2.*r);
  float d=length(q); float on=step(1.-keep,c);
  return on*vec2(smoothstep(r,r*.90,d)*(.10+.90*smoothstep(r*.45,r,d)),smoothstep(r*.42,.0,length(q-r*vec2(-.34,.40))));
}
/** Drops thrown at us: long in the direction they travel. */
float thrown(vec2 p,float keep){ vec2 i=floor(p),f=fract(p)-.5; float a=h1(i+3.),r=.03+.12*a*a; vec2 q=(f-(vec2(h1(i+9.),h1(i+15.))-.5)*.6)*vec2(1.,.34); return step(1.-keep,h1(i+27.1))*smoothstep(r,r*.35,length(q)); }
void main(){
  vec2 p=vec2((uv.x-.5)*aspect,uv.y-.5);
  vec3 col=vec3(0.); float alpha=0.;
  // One. The head takes the light before it takes us, and its spray gets here first.
  float fall=clamp(b/.50,0.,1.);
  if(b<.56){
    alpha=.42*smoothstep(.30,1.,fall)*smoothstep(.55,-.6,p.y);
    float spray=0.,run=fall*fall*2.6+time*.12;
    for(int i=0;i<4;i++){ float z=fract(float(i)*.25+fall*1.5+time*.03); vec2 c=p-vec2(.05,.42); float a=atan(c.x,-c.y); vec2 sp=vec2(a*mix(30.,9.,z),length(c)*mix(26.,5.,z)-run*3.)+vec2(float(i)*7.3,0.); spray+=thrown(sp,.20)*z*smoothstep(.0,.25,z)*smoothstep(1.,.70,z); }
    spray=clamp(spray*smoothstep(.10,.55,fall),0.,.8); col=vec3(.62,.69,.70)*spray; alpha=max(alpha,spray);
  }
  // Two. The glass goes white: foam flung outward from the point of impact, then torn open from the middle.
  float inn=smoothstep(.40,.50,b), out0=smoothstep(.53,.70,b);
  if(inn>.001&&out0<1.){
    float t=clamp((b-.40)/.30,0.,1.); vec2 c=p-vec2(.06,-.04); float r=length(c);
    vec2 g=c*mix(4.6,1.35,sqrt(t)); float burst=fbm(g+vec2(0.,-t*2.)), jets=n2(c/(r+.05)*2.2+vec2(7.,r*1.4-t*3.))*.6+n2(c/(r+.03)*5.+vec2(2.,r*3.-t*5.))*.4;
    vec2 w=g+vec2(burst,fbm(g*1.3+9.))*1.5; float curd=ridge(w*2.1), lace=ridge(w*6.3+3.), froth=n2(w*31.)*.6+n2(w*67.+2.)*.4;
    float cover=smoothstep(.02,.34,inn*2.2-.45+(jets-.5)*.7*(1.-inn)+(burst-.5)*1.5*(1.-inn))*(1.-smoothstep(-.10,.16,out0*1.25-.18-curd*.42-lace*.24+(.35-r)*.25));
    float light=(.22+.36*smoothstep(.30,.95,curd)+.34*smoothstep(.38,1.,lace))*(.62+.80*froth);
    vec3 f=vec3(.90,.95,.94)*light*(1.16-.45*r)*mix(1.12,.80,t);
    col=mix(col,f,cover); alpha=mix(alpha,1.,cover); float hole=(1.-cover)*step(.5,b); 
    col=mix(col,vec3(.012,.040,.050),hole*out0); alpha=mix(alpha,1.,hole);
  }
  // Three. Under it. Everything goes up except us.
  float under=smoothstep(.55,.68,b);
  if(under>.001){
    float t=clamp((b-.56)/.44,0.,1.), up=t*2.6+time*.10, dim=pow(1.-t,1.35);
    vec2 q=p+vec2(n2(p*2.+up)-.5,n2(p*2.+9.-up)-.5)*.10;
    float a=atan(q.x,1.05-q.y), shafts=n2(vec2(a*9.+time*.10,.5))*.6+n2(vec2(a*23.-time*.13,3.))*.4;
    vec3 w=mix(vec3(.002,.008,.012),vec3(.040,.155,.180),smoothstep(-.75,.80,q.y))*dim;
    w+=vec3(.10,.28,.31)*smoothstep(.46,.80,shafts)*smoothstep(-.6,.7,q.y)*dim*.9;
    float plume=fbm(vec2(q.x*2.1,q.y*1.5-up*1.4)), curl=ridge(vec2(q.x*4.4+plume*2.,q.y*3.2-up*2.3));
    float cloud=smoothstep(.40+.34*t,.86,plume*.72+curl*.30+q.y*.16);
    w=mix(w,vec3(.62,.76,.76)*(.30+.55*curl)*mix(1.,.35,t),cloud*(1.-smoothstep(.45,.95,t))*.88);
    for(int i=0;i<4;i++){ float z=float(i), k=mix(34.,6.5,z/3.); vec2 g=q*k+vec2(z*5.3+sin(q.y*6.+up*3.+z)*.25,-up*k*(.42+.16*z)); vec2 o2=bubble(g,.30-.055*z)*(1.-.18*z); w+=(vec3(.17,.30,.32)*o2.x+vec3(.80,.92,.92)*o2.y)*(1.-smoothstep(.55,.98,t)); }
    float keep=b<.70?under*(1.-.75*smoothstep(.25,.6,max(col.r,col.g))*(1.-smoothstep(.62,.70,b))):under; col=mix(col,w,keep); alpha=mix(alpha,1.,under);
  }
  if(silk>.001){ float hem=silk*1.45-(1.-uv.y)*.30-(n2(vec2(uv.x*aspect*2.4,uv.y*1.2+time*.05))-.5)*.55, over=smoothstep(.0,.42,hem); col*=1.-over; alpha*=1.-over; }
  o=vec4(col,alpha);
}`;

/** The lens and the film stock. */
export const post = head + `
uniform sampler2D img; uniform vec2 res,smear; uniform float time,bars,dip,zoom,film,aspect,edge; uniform sampler2D noise; uniform vec3 soak;
float hash(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*37.7); }
float n2(vec2 p){ return textureLod(noise,p*.0625,0.).r; }
const mat2 turn=mat2(1.6,1.2,-1.2,1.6);
float fbm(vec2 p){ float s=0.,a=.52; for(int i=0;i<5;i++){ s+=a*n2(p); p=turn*p+3.1; a*=.5; } return s; }
/** How far behind the wet edge this point of the paper is. Paper takes ink in lobes, and unevenly along each of them. */
float wetted(vec2 p){
  float r=length(p), loose=smoothstep(.0,.40,r);
  vec2 bent=p+(vec2(fbm(p*3.1+1.),fbm(p*3.1+17.))-.5)*.34*loose;
  return soak.z-r+(fbm(bent*2.1+3.)-.5)*.72*loose+(fbm(bent*8.+7.)-.5)*.15*(.35+.65*loose)+(fbm(p*31.)-.5)*.030;
}
void main(){
  // soak: where the first drop fell and how far it has spread. Negative once the paper is gone.
  bool paper=soak.z>=0.; float wet=0.; vec2 from=vec2(0.), look=uv;
  if(paper){
    from=(uv-soak.xy)*vec2(aspect,1.); wet=wetted(from);
    // The sea is still settling where the ink has only just arrived.
    look+=normalize(from+1e-4)*vec2(1./aspect,1.)*sin(wet*34.)*exp(-max(wet,0.)*7.)*.012;
  }
  vec2 d=smear+(uv-.5)*zoom; vec3 col;
  if(dot(d,d)>2e-6){
    float j=hash(gl_FragCoord.xy+fract(time)*17.); col=vec3(0.);
    for(int i=0;i<10;i++) col+=textureLod(img,look+d*((float(i)+j)*.1-.5),0.).rgb;
    col*=.1;
  } else col=textureLod(img,look,0.).rgb;
  float lum=dot(col,vec3(.3,.6,.1));
  vec3 halo=textureLod(img,look,4.6).rgb*.55+textureLod(img,look,6.2).rgb*.45;
  col+=max(vec3(0.),halo-.07)*vec3(.27,.25,.25)*(1.-smoothstep(.45,.80,lum))*(1.-edge);
  vec2 v=(uv-.5)*vec2(min(aspect,1.8)/1.6,1.); col*=1.-film*.62*smoothstep(.22,.95,dot(v,v)*2.4);
  col*=1.-dip;
  float bar=min(uv.y,1.-uv.y); col*=smoothstep(bars-.0012,bars+.0012,bar+(bars<.0005?1.:0.));
  col+=(hash(gl_FragCoord.xy+fract(time)*61.)-.5)*mix(.018,.030,film);
  if(paper){
    float reach=.034+.110*smoothstep(0.,.9,soak.z), ahead=max(-wet,0.)/reach;
    // Water runs ahead of the pigment, uneven like the paper itself, and leaves a pale wash with a darker hem.
    float tooth=fbm(from*24.+5.)-.5, grain=n2(from*92.)-.5;
    ahead*=1.+tooth*1.1;
    float wash=.78*exp(-ahead*2.7)+.13*smoothstep(1.35,.70,ahead), hem=exp(-pow((ahead-1.02)/.17,2.))*.055;
    vec3 sheet=vec3(.8824,.8627,.8157)*mix(vec3(1.),vec3(.255,.315,.395),clamp((wash+hem)*(1.+grain*.35+tooth*.5),0.,1.));
    // Behind the edge the ink is solid first, then thins until the sea shows through it.
    float thin=smoothstep(.02,.46,wet+(fbm(from*4.6+11.)-.5)*.42);
    vec3 inked=mix(vec3(.012,.015,.022),col,thin);
    col=mix(sheet,inked,smoothstep(-.016,.020,wet+(grain+tooth)*.022));
  }
  o=vec4(col,1.);
}`;

/** Tileable gradient noise, 16 cells across, computed once at start instead of shipping a texture. */
export const seedNoise = head + `
vec2 g(vec2 c){
  c=mod(c,16.);
  vec3 p=fract(vec3(c.xyx)*vec3(.1031,.1030,.0973)); p+=dot(p,p.yzx+33.33);
  float a=fract((p.x+p.y)*p.z)*6.2831853;
  return vec2(cos(a),sin(a));
}
void main(){
  vec2 p=uv*16.,i=floor(p),f=fract(p),w=f*f*f*(f*(f*6.-15.)+10.);
  float n=mix(mix(dot(g(i),f),dot(g(i+vec2(1.,0.)),f-vec2(1.,0.)),w.x),
              mix(dot(g(i+vec2(0.,1.)),f-vec2(0.,1.)),dot(g(i+vec2(1.,1.)),f-vec2(1.,1.)),w.x),w.y);
  o=vec4(vec3(clamp(.5+n*.74,0.,1.)),1.);
}`;
