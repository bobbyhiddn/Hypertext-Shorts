/**
 * The shaders of the neon world (WebGL 2): sky and banded sun, wireframe sea with real reflections,
 * the trench under it, solid chrome letters, illustrations as light, and the glow over everything.
 * Units are metres; y is up and the water's surface is y = 0. Under water the scene is never black:
 * the water around the camera has its own colour, which shifts from cyan to violet with depth.
 */
const H = "#version 300 es\nprecision highp float;\nprecision highp int;\n";

const NOISE = `
float h1(float n){return fract(sin(n)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){return .55*n2(p)+.28*n2(p*2.1+7.)+.17*n2(p*4.3+3.);}
uniform float uT; uniform float uSwell; uniform vec4 uPeak; // x, z, radius, height of a cliff pushed up out of the sea
float wave(vec2 p){float t=uT; float w=uSwell*(.55*sin(p.x*.22+t*.9)+.42*sin(p.y*.31-t*1.2+p.x*.08)+.22*sin(p.x*.6-p.y*.5+t*1.7)+.12*sin(p.y*1.1+t*2.3));
 vec2 q=(p-uPeak.xy)/max(uPeak.z,.01); q.x=q.x<0.?q.x*.42:q.x*2.2; float g=exp(-dot(q,q)); return w*(1.-.8*g)+uPeak.w*g*(.9+.2*n2(p*.5));}
`;

/** Shared by everything that needs the colour of the air or the water. */
const ATMOS = NOISE + `
uniform float uDay,uUnder,uBeat,uSunY,uDim,uShaft,uBelow,uDeep; uniform vec3 uCam; uniform vec4 uLight; uniform vec4 uRip[4];
// The part of the frame kept for captions (y 1300 to 1500 of 1920). uCap: how firmly things stay out of it,
// canvas height, whether a caption is showing. shelf() is 1 below its edge, still() is the calm patch behind the words.
uniform vec4 uCap;
float shelf(){ return uCap.x*smoothstep(.640,.672,1.-gl_FragCoord.y/uCap.y); }
float still(){ float y=1.-gl_FragCoord.y/uCap.y; return uCap.z*smoothstep(.635,.680,y)*(1.-smoothstep(.80,.93,y)); }
bool gone(){ return h2(floor(gl_FragCoord.xy/uCap.y*960.))<shelf()*1.01; }
vec3 sky(vec3 d){
  float y=max(d.y,0.);
  vec3 a=mix(vec3(1.,.16,.46),vec3(1.,.55,.30),uDay);
  vec3 b=mix(vec3(.26,.04,.42),vec3(.86,.20,.50),uDay);
  vec3 c=mix(vec3(.045,.018,.15),vec3(.13,.07,.36),uDay);
  vec3 col=mix(a,b,smoothstep(0.,.16,y)); col=mix(col,c,smoothstep(.09,.52,y));
  col*=mix(.62,1.,uDay)*mix(1.,.16,uDim);
  float cl=smoothstep(.52,.80,fbm(vec2(d.x/(y+.09)*.55+uT*.02,3.2/(y+.09)*.35)));
  col+=cl*mix(vec3(.55,.07,.42),vec3(1.,.42,.35),uDay)*.35*smoothstep(.02,.10,y)*smoothstep(.55,.12,y)*(1.-uDim*.8);
  vec2 g=vec2(atan(d.x,-d.z)*90.,asin(clamp(d.y,-1.,1.))*90.); vec2 id=floor(g);
  float s=step(.965,h2(id)); vec2 q=fract(g)-.5-(vec2(h2(id+3.),h2(id+9.))-.5)*.6;
  col+=s*exp(-dot(q,q)*70.)*(.6+.4*sin(uT*3.+h2(id)*40.))*smoothstep(.10,.4,y)*(1.-uDay*.75)*vec3(.8,.92,1.)*1.6;
  float R=mix(.185,.215,uDay);
  if(d.z<0.){
    vec2 p=vec2(d.x/-d.z,d.y/-d.z)-vec2(0.,uSunY);
    float r=length(p), disc=smoothstep(R,R-.0025,r), v=(p.y+R)/(2.*R), k=(1.-v)*9.;
    float w=mix(.02,.62,smoothstep(.75,0.,v)); float bands=smoothstep(w,w+.05,fract(k-uT*.12)); if(v>.72)bands=1.;
    vec3 sc=mix(vec3(1.,.06,.50),mix(vec3(1.,.42,.22),vec3(1.,.84,.30),smoothstep(.45,.95,v)),smoothstep(.02,.55,v));
    float on=(1.-uDim*.9);
    col=mix(col,sc*mix(1.02,1.12,uDay),disc*bands*on);
    col+=vec3(1.,.28,.42)*exp(-max(r-R,0.)*9.)*(.30+.10*uBeat)*(1.-disc*.85)*on*smoothstep(-.35,.0,uSunY+.2);
  }
  return col;
}
vec3 deepcol(vec3 d,float depth){
  float k=clamp(depth/uDeep,0.,1.), near=clamp(depth/70.,0.,1.);
  vec3 up=mix(vec3(.10,.62,.86),vec3(.12,.11,.50),k), mid=mix(vec3(.10,.16,.50),vec3(.12,.03,.30),k), dn=mix(vec3(.10,.03,.27),vec3(.06,.012,.16),k);
  vec3 c=mix(mid,up,smoothstep(-.05,.85,d.y)); c=mix(c,dn,smoothstep(.1,-.85,d.y));
  vec3 L=normalize(vec3(0.,1.,-.42)); float u=max(dot(d,L),0.), az=atan(d.x,(1.05-u)+.15);
  float sh=pow(n2(vec2(az*7.+uT*.10,uT*.13)),2.5)*1.3+pow(n2(vec2(az*17.-uT*.17,3.)),3.)*.8;
  float bm=pow(max(0.,1.-abs(d.x)*3.2),2.)*(.55+.45*n2(vec2(d.x*26.+uT*.25,uT*.3)));
  c+=bm*mix(vec3(.10,.42,.62),vec3(.42,.06,.42),k)*.55*(1.-uBelow*.5);
  c+=sh*vec3(.35,.85,1.)*smoothstep(-.35,.95,u)*mix(.85,.16,k);
  c+=vec3(1.,.35,.62)*pow(u,mix(10.,120.,near))*mix(.38,1.5,near)*(1.-uBelow);
  // one shaft of light coming down the middle
  float sf=exp(-pow(d.x/.055,2.))+.35*exp(-pow(d.x/.16,2.)); c=max(c+uShaft*sf*vec3(.75,.95,1.)*(.55+.45*smoothstep(-.8,.7,d.y))*.8,vec3(.03,.03,.12)); // below 0 the middle goes darker, for words that cross it
  // light from underneath, where there should be none
  float b=max(dot(d,normalize(vec3(0.,-1.,-.55))),0.); c+=uBelow*(vec3(1.,.72,.30)*pow(b,5.)*.75+vec3(1.,.93,.74)*pow(b,40.)*1.5+vec3(.55,.16,.10)*smoothstep(.5,-.7,d.y)*.35);
  return c*mix(1.,.30,uDim);
}
vec3 fogit(vec3 c,vec3 wp){
  vec3 v=wp-uCam; float d=length(v);
  if(uUnder>.5){ float f=1.-exp(-d*.0165); return mix(c,deepcol(v/d,-uCam.y),f);}
  float f=1.-exp(-d*.0050); return mix(c,mix(vec3(.62,.10,.36),vec3(1.,.48,.38),uDay)*.8*mix(1.,.15,uDim),f*f);
}
float gl(float x,float w){ float f=fwidth(x); float d=abs(fract(x-.5)-.5); return smoothstep(w+f,w-f*.2,d)*clamp(1.-f*1.4,0.,1.);}
`;

const FULL = H + "in vec2 p; out vec2 uv; void main(){uv=p*.5+.5; gl_Position=vec4(p,.99999,1.);}";
const MODEL = H + "in vec2 p; uniform mat4 VP,M; out vec2 uv; out vec3 wp; void main(){uv=p*.5+.5; vec4 w=M*vec4(p*.5,0.,1.); wp=w.xyz; gl_Position=VP*w;}";

export const PROGRAMS: Record<string, [string, string]> = {
  sky: [FULL, H + ATMOS + `
in vec2 uv; out vec4 o; uniform mat4 iVP;
void main(){ vec4 a=iVP*vec4(uv*2.-1.,1.,1.); vec3 d=normalize(a.xyz/a.w-uCam); o=vec4(uUnder>.5?deepcol(d,-uCam.y):sky(vec3(d.x,abs(d.y),d.z)),1.);}`],

  sea: [H + NOISE + `
in vec2 p; uniform mat4 VP; uniform vec3 uCam; out vec3 wp;
void main(){ vec2 q=sign(p)*pow(abs(p),vec2(2.2))*260.; q+=floor(uCam.xz); wp=vec3(q.x,wave(q),q.y); gl_Position=VP*vec4(wp,1.);}`,
  H + ATMOS + `
in vec3 wp; out vec4 o; uniform sampler2D refl; uniform vec2 res;
void main(){
  vec3 v=wp-uCam; float d=length(v); vec3 dir=v/d; float e=.35;
  vec3 n=normalize(vec3(wave(wp.xz-vec2(e,0.))-wave(wp.xz+vec2(e,0.)),2.*e,wave(wp.xz-vec2(0.,e))-wave(wp.xz+vec2(0.,e))));
  float g=max(gl(wp.x/2.,.018),gl(wp.z/2.,.018)), hot=max(gl(wp.x/2.,.09),gl(wp.z/2.,.09))*.18;
  float ring=exp(-pow((length(wp.xz-vec2(0.,-6.))-mod(uT*1.583,4.)*26.)/3.2,2.));
  float rip=0.; for(int i=0;i<4;i++){ float a=uT-uRip[i].z; if(a>0.) rip+=uRip[i].w*exp(-pow((length(wp.xz-uRip[i].xy)-a*11.)/(.7+a*.8),2.))*exp(-a*1.3); }
  vec3 gc=mix(mix(vec3(1.,.12,.72),vec3(.10,.85,1.),smoothstep(-.4,1.1,wave(wp.xz))),vec3(1.,.8,.4),uDay*.55);
  float on=mix(1.,.10,uDim); vec2 lq=wp.xz-uLight.xy; float li=uLight.w*exp(-dot(lq,lq)/(uLight.z*uLight.z));
  if(uUnder<.5){
    vec2 suv=gl_FragCoord.xy/res; suv+=n.xz*vec2(.10,.16)*smoothstep(2.,30.,d);
    vec3 rf=texture(refl,clamp(suv,.002,.998)).rgb*(1.-.9*still()); float fr=mix(.30,1.,pow(1.-max(dot(-dir,n),0.),3.));
    float cliff=smoothstep(1.2,4.,wp.y); vec3 c=vec3(.012,.006,.05)+rf*fr*.82*(1.-cliff);
    c+=gc*(g*1.15+hot)*(.55+.9*ring+.25*uBeat+1.2*cliff)*exp(-d*.010)*on;
    c+=vec3(.55,.95,1.)*rip*(1.6*g+.35);
    c+=li*(vec3(.55,.90,1.)*(g*1.7+hot*2.)+vec3(.30,.45,.62)*(.30+.7*pow(max(n.x*.6+n.y*.8,0.),6.)));
    o=vec4(fogit(c,wp),1.);
  } else {
    float win=smoothstep(.55,.80,max(dir.y,0.)+n.x*.25+n.z*.25);
    vec3 c=mix(vec3(.05,.20,.48),vec3(.42,.40,.78),win);
    c+=vec3(1.,.55,.5)*pow(max(dot(normalize(vec3(0.,1.,-.42)),normalize(dir+vec3(n.x,0.,n.z)*.6)),0.),26.)*1.1;
    c+=gc*(g+hot*1.5)*(.9+.6*ring)*on; o=vec4(fogit(c,wp),1.);
  }
}`],

  wall: [H + NOISE + `
in vec2 p; uniform mat4 VP; uniform vec3 uCam; uniform float side; uniform vec4 uOpen; out vec3 wp; out vec2 q;
float cliff(vec2 q){ float n=fbm(q*vec2(.045,.06)+side*13.); float m=n2(q*vec2(.16,.20)+side*5.); return 11.+(n*2.-.6)*-13.+m*3.2;}
void main(){ float y0=floor(uCam.y/2.)*2.; q=vec2(floor(uCam.z/2.)*2.-(p.x*.5+.5)*110.+26.,min(y0+p.y*84.,-2.5));
 float open=0.; open+=uOpen.y*exp(-pow((q.y-uOpen.x)/uOpen.z,4.)); // the trench widens around a place in it
 float x=max(cliff(q),7.5)+smoothstep(-16.,0.,q.y)*20.+open; wp=vec3(side*x,q.y,q.x); gl_Position=VP*vec4(wp,1.);}`,
  H + ATMOS + `
in vec3 wp; in vec2 q; out vec4 o;
void main(){ vec3 n=normalize(cross(dFdx(wp),dFdy(wp))), v=wp-uCam; if(dot(n,v)>0.)n=-n;
  float g=max(gl(q.x/2.,.022),gl(q.y/2.,.022)), dg=gl((q.x+q.y)/2.,.012)*.35, k=clamp(-wp.y/uDeep,0.,1.);
  float lit=max(dot(n,normalize(vec3(0.,1.,-.3))),0.), low=max(dot(n,normalize(vec3(0.,-1.,-.2))),0.);
  vec3 base=mix(vec3(.03,.10,.26),vec3(.07,.015,.17),k)*(.5+1.8*lit)+uBelow*vec3(.75,.36,.12)*(low+.12);
  float ca=pow(1.-abs(sin(q.x*.5+sin(q.y*.4+uT)*1.6+uT*.6)),7.)*lit; base+=ca*vec3(.2,.8,1.)*.5*(1.-k);
  vec3 lc=mix(mix(vec3(.10,.90,1.),vec3(1.,.10,.78),smoothstep(.16,.60,k)),vec3(1.,.72,.30),uBelow*.75);
  float run=exp(-pow(mod(q.y+uT*22.,64.)-32.,2.)/9.);
  o=vec4(fogit((base+lc*(g+dg)*(.62+.35*uBeat+2.0*run))*mix(1.,.35,uDim),wp),1.);}`],

  // solid letters: a stack of slices; slice 0 is a chrome face with a lit edge
  letter: [MODEL, H + ATMOS + `
in vec2 uv; in vec3 wp; out vec4 o; uniform sampler2D tx; uniform float layer,amt,draw,chrome,clipY; uniform vec3 cA,cB,cE;
void main(){ vec4 s=texture(tx,uv); if(clipY>.5&&wp.y<-.8)discard; if(s.r<.5||uv.x>draw||gone())discard; vec3 c; float v=uv.y;
  if(layer<.001){ float hz=.48+.05*sin(uv.x*9.+uT*.7);
    vec3 top=mix(vec3(1.,.95,1.),cA,smoothstep(.95,hz,v)), bot=mix(cB*1.25,vec3(.10,.02,.22),smoothstep(.05,hz,v));
    c=mix(cA*.42,v>hz?top:bot,chrome); float sw=exp(-pow((uv.x+uv.y*.35-mod(uT*.42,2.2)+.3)*9.,2.)); c+=sw*.8*chrome; c=mix(c,cE*2.6,s.g);
  } else c=mix(cE,cB*.16,pow(layer,.45));
  o=vec4(fogit(c*amt,wp),1.);}`],

  // an illustration made of light: no frame, the brighter cuts float nearer, printed in from the top
  holo: [MODEL, H + ATMOS + `
in vec2 uv; in vec3 wp; out vec4 o; uniform sampler2D tx; uniform float slice,reveal,amt; uniform float clipY;
void main(){ if(clipY>.5&&wp.y<0.)discard; vec3 s=texture(tx,vec2(uv.x,1.-uv.y)).rgb; float l=max(s.r,max(s.g,s.b));
  float lo=slice<.5?.10:.30+slice*.13, k=smoothstep(lo,lo+.14,l)*(slice<.5?.95:.42);
  vec2 qe=abs(uv-.5)*2.; float e=1.-smoothstep(.66,1.,pow(pow(qe.x,3.5)+pow(qe.y,3.5),1./3.5)); // no straight edges, so it never reads as a framed picture
  float y=1.-uv.y, on=smoothstep(reveal+.02,reveal-.10,y+.05*n2(uv*30.)), edge=exp(-pow((y-reveal)*26.,2.));
  vec3 c=pow(s,vec3(.95))*k*1.25*(.86+.14*sin(uv.y*900.))*on+edge*vec3(.3,1.,1.)*.45*e*step(slice,.5);
  float dark=e*smoothstep(.0,.9,on)*step(slice,.5)*.72*min(amt,1.); // quiet the scene behind it so the cuts read
  o=vec4(c*e*amt*exp(-length(wp-uCam)*.006),dark)*(1.-shelf());}`],

  // written light: verses, quotes and signs, typed in place (premultiplied canvas)
  text: [MODEL, H + ATMOS + `
in vec2 uv; in vec3 wp; out vec4 o; uniform sampler2D tx; uniform float amt,gain,clipY;
void main(){ if(clipY>.5&&wp.y<0.)discard; vec4 s=texture(tx,vec2(uv.x,1.-uv.y)); float f=amt*exp(-length(wp-uCam)*(uUnder>.5?.004:.001)); o=vec4(s.rgb*gain*f,s.a*f)*(1.-shelf());}`],

  // a real card, front or back, in the shape of its own picture. It is solid down to its bottom edge: it never dissolves
  // into the caption shelf (that left the edge speckled), so scenes stand their cards clear of the words.
  card: [MODEL, H + ATMOS + `
in vec2 uv; in vec3 wp; out vec4 o; uniform sampler2D tx; uniform float amt,lit,clipY,asp; uniform vec3 cE;
void main(){ if(clipY>.5&&wp.y<0.)discard; vec2 a=abs(uv-.5); vec2 R=vec2(.045,.045*asp); vec2 q=max(a-(.5-R),0.)/R; if(length(q)>1.)discard;
  vec3 s=pow(texture(tx,vec2(uv.x,1.-uv.y)).rgb,vec3(1.25)); float ed=max(smoothstep(.482,.5,a.x),smoothstep(.488,.5,a.y));
  o=vec4(fogit((s*amt+cE*ed*lit*2.2+cE*lit*.10),wp),1.);}`],

  // a soft ball of light that always faces the camera
  glow: [H + "in vec2 p; uniform mat4 VP; uniform vec3 pos,right,upv; uniform float size; out vec2 uv; void main(){uv=p; gl_Position=VP*vec4(pos+(right*p.x+upv*p.y)*size,1.);}",
    H + "in vec2 uv; out vec4 o; uniform vec3 col; void main(){float r=length(uv); float k=max(0.,1.-r); o=vec4(col*(pow(k,3.)+.9*exp(-r*r*46.)),0.);}"],

  particles: [H + NOISE + `
in vec3 p; uniform mat4 VP; uniform vec3 uCam; uniform float px,rise; out float a; out float hue;
void main(){ vec3 B=vec3(46.,60.,60.); vec3 q=p*B+vec3(sin(uT*.3+p.y*40.)*1.2,uT*(.5+p.x*.8)*rise,0.); q=mod(q-uCam+B*.5,B)-B*.5+uCam; gl_Position=VP*vec4(q,1.); float d=length(q-uCam);
 gl_PointSize=clamp(px*(.05+.12*fract(p.x*91.))/max(d,.5),1.,px*.02); a=smoothstep(30.,8.,d)*smoothstep(1.,4.,d)*step(q.y,-.5); hue=fract(p.z*57.);}`,
  H + "in float a; in float hue; out vec4 o; void main(){ vec2 q=gl_PointCoord-.5; float k=smoothstep(.5,.05,length(q)); o=vec4((hue<.2?vec3(1.,.3,.8):vec3(.5,.95,1.))*k*a*.75,0.);}"],

  // the floor of the deep, which breaks up tile by tile from t0
  tile: [H + `
in vec2 p; in vec2 c; uniform mat4 VP; uniform float uT,t0,y0,cz; out vec2 uv; out vec3 wp; out float k;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){ uv=p; float d0=t0+length(c-vec2(0.,-10.))*.022+h(c)*.55; float s=max(uT-d0,0.); k=s; float a=s*(h(c+4.)-.5)*5.;
 vec3 l=vec3(p.x*2.*cos(a),p.x*2.*sin(a),p.y*2.); wp=vec3(c.x,y0-16.*s*s,c.y+cz)+l; gl_Position=VP*vec4(wp,1.);}`,
  H + ATMOS + `
in vec2 uv; in vec3 wp; in float k; out vec4 o; void main(){ vec2 a=abs(uv); float e=max(a.x,a.y), f=fwidth(e), g=smoothstep(.93-f,.96,e);
 vec3 c=vec3(.06,.015,.15)+g*mix(vec3(1.,.12,.75),vec3(1.,.75,.3),smoothstep(0.,.5,k))*(1.3+2.*exp(-k*4.)*step(.001,k)); o=vec4(fogit(c,wp),1.);}`],

  // Tiamat: a long scaled body of light, coiling. amt flickers it out like a sign switched off
  serpent: [H + NOISE + `
in vec2 p; uniform mat4 VP; uniform vec3 org; out vec2 q; out vec3 wp; out vec3 nn;
vec3 c(float u){ return org+vec3(6.4*sin(u*8.2+uT*.35),23.-u*46.+1.6*sin(u*13.-uT*.8),4.5*cos(u*6.8+uT*.3));}
void main(){ float u=p.x*.5+.5; vec3 a=c(u), T=normalize(c(u+.004)-c(u-.004)), N=normalize(cross(T,vec3(0.,.2,1.))), B=cross(T,N); float th=p.y*3.14159265;
 float r=1.75*smoothstep(-.02,.10,u)*(1.-smoothstep(.45,1.,u)*.93)+.03; nn=N*cos(th)+B*sin(th); wp=a+nn*r; q=vec2(u*64.,(p.y*.5+.5)*10.); gl_Position=VP*vec4(wp,1.);}`,
  H + ATMOS + `
in vec2 q; in vec3 wp; in vec3 nn; out vec4 o; uniform float amt,grow;
void main(){ if(q.x/64.>grow||gone())discard; vec3 v=normalize(uCam-wp); float f=pow(1.-max(dot(v,normalize(nn)),0.),2.);
 vec2 s=vec2(q.x,q.y+.5*mod(floor(q.x),2.)); vec2 w=fract(s)-vec2(0.,.5); float sc=length(vec2(w.x*.9,w.y*1.5)); float e=smoothstep(.10,.02,abs(sc-.70));
 float tip=exp(-pow((q.x/64.-grow)*40.,2.)); vec3 c=vec3(.012,.03,.10)+(vec3(1.,.10,.62)*f*1.5+e*mix(vec3(.15,1.6,1.35),vec3(2.4,1.5,.45),step(.72,fract(q.y*.1+.12)))*(1.5+.7*uBeat)+tip*vec3(2.))*amt; o=vec4(mix(fogit(c,wp),c,.45*amt),1.);}`],

  // a stone well: rings of blocks, seen from inside
  well: [H + NOISE + `
in vec2 p; uniform mat4 VP; uniform vec4 well; uniform float bottom; out vec2 q; out vec3 wp; // centre x, top y, centre z, radius
void main(){ float a=p.x*3.14159265, y=mix(bottom,well.y,p.y*.5+.5); float r=well.w+.25*n2(vec2(a*6.,y*.5)); wp=vec3(well.x+sin(a)*r,y,well.z+cos(a)*r); q=vec2(a/3.14159265*14.,y/1.9); gl_Position=VP*vec4(wp,1.);}`,
  H + ATMOS + `
in vec2 q; in vec3 wp; out vec4 o; uniform vec4 well; uniform float amt;
void main(){ vec2 s=vec2(q.x+.5*mod(floor(q.y),2.),q.y); float g=max(gl(s.x,.025),gl(s.y,.035)); float id=h2(floor(s)); float dy=well.y-wp.y; float rim=exp(-dy*.9);
 float run=exp(-pow(mod(wp.y+uT*18.,40.)-20.,2.)/7.);
 vec3 c=vec3(.035,.035,.11)*(.6+id)+vec3(.10,.42,.60)*exp(-dy*.06)*.35*(.5+id)+g*mix(vec3(.20,.85,1.),vec3(1.,.70,.32),smoothstep(6.,46.,dy))*(.55+.25*uBeat+1.6*run)+rim*vec3(1.,.8,.45)*1.5; o=vec4(fogit(c*amt,wp),1.);}`],

  // a fishing net hanging from its floats
  net: [H + NOISE + `
in vec2 p; uniform mat4 VP; uniform vec3 org; uniform float haul; out vec2 q; out vec3 wp;
void main(){ q=p; float r=length(p); float sag=(1.-r*r*.55); vec3 l=vec3(p.x*7.*(1.-.35*haul),-sag*8.*(.7+.5*haul)+.5*sin(p.x*5.+uT*1.3)*(1.-r),p.y*7.*(1.-.35*haul)); wp=org+l; gl_Position=VP*vec4(wp,1.);}`,
  H + ATMOS + `
in vec2 q; in vec3 wp; out vec4 o; uniform float amt; void main(){ if(length(q)>1.||gone())discard; vec2 s=vec2(q.x+q.y,q.x-q.y)*7.; float g=max(gl(s.x,.06),gl(s.y,.06)); float rim=smoothstep(.95,.985,length(q));
 vec2 id=floor(s); float fish=step(.62,h2(id+2.))*exp(-dot(fract(s)-.5,fract(s)-.5)*26.)*(.6+.4*sin(uT*5.+h2(id)*30.));
 o=vec4((vec3(1.,.80,.42)*(g*.8+rim*1.5)+vec3(.55,.95,1.)*fish*1.7)*amt*exp(-length(wp-uCam)*.012),0.);}`],

  line: [H + "in vec3 p; uniform mat4 VP; out vec3 wp; void main(){wp=p; gl_Position=VP*vec4(p,1.);}", H + ATMOS + "in vec3 wp; out vec4 o; uniform vec3 col; void main(){o=vec4(fogit(col,wp)*step(.001,col.r+col.g)*(1.-.8*still()),0.);}"],

  down: [FULL, H + "in vec2 uv; out vec4 o; uniform sampler2D s; uniform float thr; uniform vec2 px; void main(){vec3 c=vec3(0.);for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2)c+=texture(s,uv+px*vec2(float(i),float(j))*.5).rgb*.25; float l=max(c.r,max(c.g,c.b)); c*=smoothstep(thr,thr+.7,l); o=vec4(min(c,vec3(6.)),1.);}"],
  blur: [FULL, H + "in vec2 uv; out vec4 o; uniform sampler2D s; uniform vec2 d; void main(){vec3 c=texture(s,uv).rgb*.227; c+=(texture(s,uv+d*1.385).rgb+texture(s,uv-d*1.385).rgb)*.316; c+=(texture(s,uv+d*3.231).rgb+texture(s,uv-d*3.231).rgb)*.0703; o=vec4(c,1.);}"],
  // the four sizes of glow added up once, at half size, so the last pass stays cheap
  glowsum: [FULL, H + "in vec2 uv; out vec4 o; uniform sampler2D b0,b1,b2,b3; void main(){o=vec4(texture(b0,uv).rgb*.55+texture(b1,uv).rgb*.50+texture(b2,uv).rgb*.42+texture(b3,uv).rgb*.34,1.);}"],
  comp: [FULL, H + `
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
in vec2 uv; out vec4 o; uniform sampler2D s,g; uniform float uT,ca,flash,smear,fade,calm; uniform vec3 flashCol;
void main(){ vec2 c=uv-.5; float r=dot(c,c); vec2 k=c*(ca*(.4+r*3.)); vec3 col=vec3(texture(s,uv+k).r,texture(s,uv).g,texture(s,uv-k).b)+texture(g,uv).rgb; float cy=1.-uv.y; // a quieter band behind the caption
  if(smear>.01){ vec3 a=vec3(0.); for(int i=1;i<=7;i++){ vec2 u=.5+c*(1.-smear*float(i)*.020); a+=texture(s,u).rgb+texture(g,u).rgb; } col=mix(col,a/7.,min(.65,smear*.65)); }
  col*=1.-calm*(1.-min(flash,1.))*smoothstep(.635,.690,cy)*(1.-smoothstep(.79,.90,cy)); col+=flash*flashCol; col=col*(1.+col*.10)/(1.+col*.52); col=pow(max(col,0.),vec3(.88));
  col=mix(vec3(dot(col,vec3(.3,.55,.15))),col,1.16); col*=1.-r*.62; col*=.965+.035*sin(gl_FragCoord.y*2.0944); col+=(h2(gl_FragCoord.xy+fract(uT)*91.)-.5)*.028; o=vec4(col*fade,1.);}`],
};
