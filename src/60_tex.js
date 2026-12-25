/* ===== MATERIALS: every surface is a formula. They are drawn once on the GPU at load into a small texture
   array (cheaper on phones than evaluating noise per pixel per frame, and mip-mapped so nothing shimmers). ===== */
const LAY = {}; ['plaster', 'paper', 'paper2', 'paper3', 'wains', 'tilew', 'concw', 'brick', 'ext', 'wood', 'planks', 'tile', 'btile', 'carpet', 'carpet2', 'conc', 'asphalt', 'roof', 'metal', 'paint', 'woodd', 'fabric', 'sheet', 'rug', 'leather', 'skin', 'denim', 'hair', 'signs', 'photos', 'faceA', 'faceB', 'faceM', 'faceA2', 'faceB2', 'plain', 'plates', 'art', 'post0', 'post1', 'post2', 'plates2', 'plates3'].forEach((n, i) => LAY[n] = i);
const NLAY = 43;
const TEX_FS = `#version 300 es
precision highp float; precision highp int; uniform int uL, uMode; uniform float uPx; in vec2 v; out vec4 o;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13+p.y);}
vec2 h2(vec2 p){return vec2(h1(p),h1(p+17.7));}
float vn(vec2 p,float per){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 a=mod(i,per),b=mod(i+1.,per); return mix(mix(h1(a),h1(vec2(b.x,a.y)),f.x),mix(h1(vec2(a.x,b.y)),h1(b),f.x),f.y);}
float fbm(vec2 p,float per){float s=0.,a=.5; for(int i=0;i<5;i++){s+=a*vn(p,per); p*=2.; per*=2.; a*=.5;} return s;}
float vor(vec2 p,float per){vec2 i=floor(p),f=fract(p); float d=9.,e=9.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),q=g+h2(mod(i+g,per))-f; float k=dot(q,q); if(k<d){e=d;d=k;} else if(k<e)e=k;} return sqrt(e)-sqrt(d);}
float ln(float x,float w){return smoothstep(w,0.,abs(x));}
float box(vec2 p,vec2 b){vec2 d=abs(p)-b; return length(max(d,0.))+min(max(d.x,d.y),0.);}
vec3 C(float r,float g,float b){return vec3(r,g,b)/255.;}
/* dirt is domain-warped, broken up by fine noise and offset per material, so no two surfaces share a stain */
vec2 sd(){return floor(h2(vec2(float(uL)*3.7+1.3,float(uL)*1.9+4.1))*64.)/8.;}
void grime(inout vec3 c,vec2 u,float a){vec2 s=sd(); float w=fbm(u*5.+s.yx,5.),f=fbm(u*28.+s,28.); float g=fbm(u*3.+s+w*1.1,3.)+(f-.48)*.34; c*=1.-a*.62*smoothstep(.46,.86,g); c=mix(c,c*vec3(.84,.74,.56),a*smoothstep(.44,.74,fbm(u*2.+s*1.7+w*.6,2.))); float sp=vn(u*150.+s,150.); c*=1.-a*.35*smoothstep(.86,.97,sp*(.75+f*.5));}
/* full-height wall dirt: damp from the floor, streaks from the ceiling */
void wallDirt(inout vec3 c,vec2 u,float a){vec2 q=sd(); float s=fbm(vec2(u.x*14.+q.x,u.y*1.1+q.y),14.)*.72+fbm(vec2(u.x*48.+q.y,u.y*2.),48.)*.28,f=fbm(u*22.+q,22.); c*=1.-a*.55*smoothstep(.5,.72,s)*smoothstep(.25,1.,u.y+f*.3-.15); float dm=.13+.2*fbm(vec2(u.x*5.+q.x,3.),5.)+.1*(f-.5); c*=1.-a*.5*smoothstep(dm,dm*.35,u.y); c*=1.-a*.16*ln(u.y-dm,.012); c=mix(c,c*vec3(.86,.77,.6),a*.8*smoothstep(.45,.75,fbm(u*vec2(3.,2.)+q,3.))); c*=1.-a*.4*smoothstep(.9,1.,u.y);}
float damask(vec2 p){vec2 f=fract(p)-.5; if(mod(floor(p.x),2.)>.5)f=fract(p+vec2(0.,.5))-.5; float r=length(f*vec2(1.25,.9)),a=atan(f.x,f.y); float d=r-.23-.07*cos(a*4.)-.045*cos(a*8.+r*22.); float k=smoothstep(.02,-.02,d); k*=1.-.75*smoothstep(.02,-.01,abs(r-.12-.03*cos(a*6.))-.016); return k;}
void wood(vec2 u,float seed,out vec3 c,out float h){float g=fbm(vec2(u.x*3.+seed*7.,u.y*.5)*vec2(8.,2.),16.); float r=sin((u.x*26.+g*9.+seed*9.)*2.)*.5+.5; c=mix(C(66.,42.,26.),C(112.,74.,44.),r*.45+g*.6); h=r*.25+g*.3;}
void M(vec2 u,out vec3 c,out float h,out float g){
  float n=fbm(u*8.,8.),n2=fbm(u*24.,24.); c=vec3(.5); h=0.; g=.15;
  if(uL==0){c=C(168.,160.,142.)*(.82+.3*n); grime(c,u,.55); float k=vor(u*3.+n*.35,3.); h=n2*.25-smoothstep(.03,0.,k)*.5; c*=1.-.35*smoothstep(.025,0.,k);}
  else if(uL==1||uL==2||uL==3){ /* wallpaper with skirting board and picture rail */
    vec3 a=uL==1?C(92.,98.,74.):uL==2?C(128.,96.,82.):C(104.,42.,38.),b=uL==1?C(140.,138.,100.):uL==2?C(164.,134.,108.):C(146.,84.,58.);
    float k=uL==2?smoothstep(.3,.5,abs(fract(u.x*8.)-.5)*2.)*.6+.7*damask(vec2(u.x*8.,u.y*12.))*step(.5,fract(u.x*4.)):damask(vec2(u.x*6.,u.y*9.));
    c=mix(a,b,k*.8); h=k*.12+n2*.12; float peel=smoothstep(.63,.66,fbm(u*vec2(3.,3.)+5.,3.)); c=mix(c,C(150.,138.,116.)*(.6+.6*n),peel); h-=peel*.4; wallDirt(c,u,.9); g=.12;
    if(u.y<.055){vec3 w; float q; wood(vec2(u.y*8.,u.x*2.),1.,w,q); c=w*.8; h=.8+.2*sin(u.y*110.); g=.35;} if(abs(u.y-.94)<.012){c=C(74.,50.,32.); h=1.; g=.35;} }
  else if(uL==4){ /* wainscot panels below, plaster above */
    if(u.y<.36){vec3 w;float q; wood(vec2(u.x*1.,u.y*2.),floor(u.x*4.),w,q); c=w*.85; vec2 p=vec2(fract(u.x*4.)-.5,(u.y-.19)/.36*1.44)*vec2(.5,1.); float d=box(p,vec2(.17,.44)); h=q*.3+.6-.6*smoothstep(.0,.03,-d)+.5*smoothstep(.05,.08,-d); g=.42; if(u.y>.335||u.y<.045){h=1.;c*=.85;} wallDirt(c,u,.6);}
    else {c=C(126.,120.,98.)*(.8+.35*n); h=n2*.2; float k=vor(u*vec2(2.,3.)+n*.4,2.); c*=1.-.4*smoothstep(.02,0.,k); h-=.5*smoothstep(.02,0.,k); wallDirt(c,u,.9);} }
  else if(uL==5){ /* tiled wall, plaster on top */
    if(u.y<.66){vec2 p=vec2(u.x*12.,u.y*18.); vec2 f=abs(fract(p)-.5); float k=smoothstep(.5,.455,max(f.x,f.y)); float r=h1(floor(p)+.5); c=mix(C(66.,66.,58.),C(176.,186.,172.)*(.86+.14*r),k); if(floor(p.y)==9.)c=mix(c,C(38.,92.,98.),k*.9); if(r>.965){c*=.35;k*=.2;} h=k*.9; g=mix(.08,.72,k); c*=1.-.6*smoothstep(.5,.75,fbm(u*vec2(6.,3.),6.))*(1.-.5*k); wallDirt(c,u,.7);}
    else{c=C(138.,142.,126.)*(.75+.4*n); h=n2*.25+.5; wallDirt(c,u,1.); c=mix(c,C(40.,46.,36.),.6*smoothstep(.56,.72,fbm(u*6.+2.,6.)));} }
  else if(uL==6||uL==15){c=C(116.,114.,108.)*(.65+.55*n)*(.9+.2*n2); float k=vor(u*2.+n*.5,2.); h=n*.4+n2*.35-smoothstep(.02,0.,k)*.9; c*=1.-.5*smoothstep(.018,0.,k); g=.18+.12*n; if(uL==6){wallDirt(c,u,1.1); float p=ln(fract(u.y*3.+.02)-.02,.006); c*=1.-.5*p; h-=p;} else grime(c,u,.8);}
  else if(uL==7){vec2 p=vec2(u.x*8.,u.y*30.); p.x+=.5*mod(floor(p.y),2.); vec2 f=abs(fract(p)-.5); float k=smoothstep(.5,.44,f.x)*smoothstep(.5,.4,f.y),r=h1(mod(floor(p),vec2(8.,60.))+.5); c=mix(C(92.,88.,80.),mix(C(104.,54.,40.),C(74.,42.,36.),r)*(.7+.6*n2),k); h=k*.8+n2*.3; g=.14; wallDirt(c,u,1.1);}
  else if(uL==8){c=mix(C(150.,132.,104.),C(126.,112.,92.),n)*(.75+.35*n2); h=n2*.6; float p=smoothstep(.6,.63,fbm(u*3.+1.7,3.)); vec2 q=vec2(u.x*8.,u.y*40.); q.x+=.5*mod(floor(q.y),2.); vec2 f=abs(fract(q)-.5); float k=smoothstep(.5,.42,f.x)*smoothstep(.5,.38,f.y); c=mix(c,mix(C(80.,76.,70.),C(112.,62.,46.),k)*(.6+.5*n2),p); h=mix(h+.6,k*.6,p); wallDirt(c,u,1.); if(u.y<.16){c=mix(C(28.,86.,96.),C(180.,170.,140.),step(.5,fract((floor(u.x*24.)+floor(u.y*60.))*.5)))*(.5+.4*n); h=.7; g=.5;} g=max(g,.2);}
  else if(uL==9||uL==10||uL==20){float w=uL==9?10.:uL==10?6.:3.; float i=floor(u.x*w),f=fract(u.x*w); float e=uL==20?1.:floor(u.y*2.+h1(vec2(i,3.))*2.); vec3 a;float q; wood(vec2(u.x*2.,u.y),h1(vec2(i,mod(e,2.)))*3.,a,q); c=a*(uL==20?.62:uL==10?.95:.9)*(.8+.35*h1(vec2(i,mod(e,2.)+8.))); float s=smoothstep(.0,uL==20?.0:.05,min(f,1.-f)); float s2=uL==20?1.:smoothstep(0.,.006,abs(fract(u.y*2.+h1(vec2(i,3.))*2.)-.003)); h=q+s*s2*.6; c*=.3+.7*s*s2; g=uL==20?.5:uL==9?.42*(.5+n):.2; grime(c,u,uL==20?.25:.6);}
  else if(uL==11){vec2 p=u*4.,i=floor(p),f=abs(fract(p)-.5); float k=smoothstep(.5,.485,max(f.x,f.y)),q=mod(i.x+i.y,2.); vec3 a=mix(C(152.,142.,120.),C(48.,56.,54.),q)*(.8+.3*fbm(u*6.+i,6.)); vec2 d=fract(p)-.5; float m=smoothstep(.03,.01,abs(abs(d.x)+abs(d.y)-.36))*(1.-q); a=mix(a,C(34.,88.,92.),m*.8); c=mix(C(40.,36.,30.),a,k); h=k*.7+n*.08; g=mix(.1,.74-.35*smoothstep(.45,.7,n),k); grime(c,u,.55); float cr=vor(u*2.+n*.3,2.); c*=1.-.45*smoothstep(.012,0.,cr);}
  else if(uL==12){vec2 p=u*12.,f=abs(fract(p)-.5); float k=smoothstep(.5,.45,max(f.x,f.y)),r=h1(mod(floor(p),12.)+.5); c=mix(C(46.,46.,42.),C(150.,160.,150.)*(.72+.3*r),k); if(r>.94)c*=.45; h=k*.8; g=mix(.12,.7,k)*(1.-.4*n); grime(c,u,.75);}
  else if(uL==13||uL==14){vec2 p=u*(uL==13?4.:2.); vec2 f=fract(p)-.5; float d=abs(f.x)+abs(f.y),r=length(f); vec3 a=uL==13?C(74.,30.,30.):C(82.,24.,26.),b=uL==13?C(108.,70.,48.):C(150.,112.,62.),e=C(26.,34.,48.); float k=smoothstep(.03,.0,abs(d-.4))+smoothstep(.02,0.,abs(d-.31))*.6; float st=smoothstep(.02,0.,r-.13-.05*cos(atan(f.x,f.y)*8.)); c=mix(a,b,clamp(k,0.,1.)*.8); c=mix(c,e,st*.8); c=mix(c,b,smoothstep(.02,0.,r-.05)); float wv=vn(u*128.,128.); c*=.65+.55*wv; h=wv*.5; g=.04; grime(c,u,.8);}
  else if(uL==16){float s=vor(u*40.,40.); c=C(44.,45.,47.)*(.6+.7*vn(u*90.,90.))*(.75+.5*n); h=smoothstep(0.,.5,s)*.5+n2*.4; float k=vor(u*2.+n*.4,2.); c*=1.-.5*smoothstep(.015,0.,k); h-=smoothstep(.015,0.,k); g=.32;}
  else if(uL==17){c=C(58.,57.,58.)*(.6+.6*n)*(.8+.4*n2); float k=smoothstep(.012,0.,abs(fract(u.y*2.)-.5)-.004); h=n2*.4+k*.8; c*=1.+.35*k; g=.34; grime(c,u,.6);}
  else if(uL==18){float sc=ln(vor(vec2(u.x*3.,u.y*9.)+n*.2,9.),.012); float r=smoothstep(.42,.68,fbm(u*6.+1.,6.)); c=mix(C(92.,94.,96.)*(.8+.25*vn(vec2(u.x*4.,u.y*120.),120.)),C(98.,60.,40.)*(.45+.7*n2),r); h=n2*.5*r+.3-.1*r; c*=1.+.25*sc*(1.-r); c*=1.-.35*ln(r-.12,.12); g=mix(.62,.14,r);}
  else if(uL==19){float r=smoothstep(.6,.66,fbm(u*5.+2.,5.)+.12*n2); c=mix(vec3(.62)*(.88+.18*n),C(94.,52.,30.)*(.5+.8*n2),r); h=.5-.45*r+n*.05+.2*n2*r; c*=1.+.35*ln(r-.06,.06); g=mix(.5,.12,r); c*=1.-.35*smoothstep(.5,.8,fbm(vec2(u.x*20.,u.y*2.),20.));}
  else if(uL==21){float w=abs(sin(u.x*301.6+sin(u.y*603.2)*.8)),pl=vn(u*110.,110.); c=vec3(.6)*(.7+.3*w)*(.82+.32*n)*(.92+.14*pl); h=.3+.45*w+n*.6+.15*pl; g=.05;}
  else if(uL==22){c=C(196.,190.,176.)*(.8+.25*n); float f=fbm(vec2(u.x*5.,u.y*2.),10.); h=f*2.2; c*=.7+.5*f; c=mix(c,C(120.,96.,60.),.55*smoothstep(.58,.75,fbm(u*3.+7.,3.))); g=.08;}
  else if(uL==23){ /* Persian rug, one per texture */
    vec2 p=abs(u-.5)*2.; float e=max(p.x,p.y); vec3 r=C(116.,22.,24.),n0=C(22.,28.,56.),cr=C(186.,158.,110.),tq=C(38.,92.,96.); c=r; vec2 f=fract(u*9.)-.5; float a=atan(f.x,f.y); c=mix(c,cr,.6*smoothstep(.03,0.,length(f)-.13-.05*cos(a*6.))); c=mix(c,n0,smoothstep(.03,0.,length(f)-.06));
    float m=length((u-.5)*vec2(1.6,2.1)); float an=atan(u.x-.5,u.y-.5); float md=m-.34-.03*cos(an*16.); c=mix(c,n0,smoothstep(.01,0.,md)); float md2=m-.25-.04*cos(an*8.); c=mix(c,cr,smoothstep(.01,0.,md2)); c=mix(c,r,smoothstep(.01,0.,m-.2-.03*cos(an*12.))); c=mix(c,tq,smoothstep(.01,0.,m-.1-.02*cos(an*8.)));
    if(e>.74){c=n0; vec2 q=fract(vec2(u.x*16.,u.y*16.))-.5; float b=smoothstep(.04,0.,length(q)-.26-.09*cos(atan(q.x,q.y)*4.)); c=mix(c,e>.86?cr:tq,b*.85); if(abs(e-.86)<.012||abs(e-.745)<.012)c=cr;} if(e>.965)c=cr*(.6+.4*step(.5,fract((u.x+u.y)*60.)));
    float w=vn(u*200.,200.); c*=.6+.6*w; h=w*.5; g=.04; grime(c,u,.6);}
  else if(uL==24){float k=vor(u*22.+n,22.); c=vec3(.42)*(.7+.5*smoothstep(0.,.3,k))*(.8+.3*n); h=smoothstep(0.,.25,k)*.6+n*.6; g=.42;}
  else if(uL==25){float k=vor(u*64.+n*.6,64.),k2=vor(u*17.+n,17.); c=C(188.,141.,115.)*(.9+.14*n); c=mix(c,C(172.,98.,82.),.3*smoothstep(.42,.68,fbm(u*6.+3.,6.))); c*=.9+.12*smoothstep(0.,.35,k); c*=1.-.1*smoothstep(.06,0.,k2); h=smoothstep(0.,.3,k)*.4+smoothstep(0.,.12,k2)*.3; g=.34;}
  else if(uL==26){float w=sin((u.x+u.y)*420.)*.5+.5; c=mix(C(34.,42.,60.),C(66.,78.,100.),w*.6)*(.75+.4*n); h=w*.4+n; g=.07;}
  else if(uL==27){float s=vn(vec2(u.x*90.+n*3.,u.y*5.),90.)*.6+vn(vec2(u.x*200.+n*4.,u.y*9.),200.)*.4; c=C(30.,22.,18.)*(.5+1.1*s); h=s; g=.4;}
  else {c=vec3(.8)*(.92+.12*n); h=n2*.12; g=.3;}
}
void main(){ vec3 c;float h,g; M(v,c,h,g); if(uMode==0){o=vec4(pow(clamp(c,0.,1.),vec3(2.2)),g);} else {vec3 q;float a,b,z; M(v+vec2(uPx,0.),q,a,z); M(v+vec2(0.,uPx),q,b,z); vec2 d=vec2(h-a,h-b)*1.6; o=vec4(clamp(d*.5+.5,0.,1.),fbm(v*4.,4.),clamp(h,0.,1.));} }`;

/* text and picture atlases (canvas-drawn), 4x8 cells of signs, 4x2 cells of photos */
const SIGNS = [['MOTEL', '#ff3355'], ['BARAN', '#ff3355'], ['متل باران', '#ff3355'], ['پذیرش', '#ffd9a0'], ['دفتر', '#ffd9a0'], ['خروج', '#ff4433'], ['ورود ممنوع', '#ff4433'], ['زیرزمین', '#ffd9a0'], ['0', '#e8c878'], ['1', '#e8c878'], ['2', '#e8c878'], ['3', '#e8c878'], ['4', '#e8c878'], ['5', '#e8c878'], ['6', '#e8c878'], ['7', '#e8c878'], ['8', '#e8c878'], ['9', '#e8c878'], ['10', '#e8c878'], ['11', '#e8c878'], ['12', '#e8c878'], ['13', '#ff5040'], ['14', '#e8c878'], ['15', '#e8c878'], ['ساکت!', '#c81e1e'], ['clock', ''], ['آشپزخانه', '#ffd9a0'], ['رختشورخانه', '#ffd9a0'], ['گاز', '#ffcc33'], ['paper', ''], ['label', ''], ['blood', '']];
const signUV = i => { const x = i % 4, y = (i / 4) | 0; return [x / 4, y / 8, (x + 1) / 4, (y + 1) / 8]; };
function drawSigns(c, S) {
  const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, S, S); const w = S / 4, h = S / 8, r = makeRng(5);
  SIGNS.forEach(([t, col], i) => {
    const x = (i % 4) * w, y = ((i / 4) | 0) * h; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip();
    if (t === 'clock') { g.fillStyle = '#1a120c'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8ceb0'; g.beginPath(); g.ellipse(w / 2, h / 2, w * .46, h * .46, 0, 0, TAU); g.fill(); g.strokeStyle = '#111'; g.lineWidth = S / 200; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * w * .38, h / 2 + Math.sin(a) * h * .38); g.lineTo(w / 2 + Math.cos(a) * w * .43, h / 2 + Math.sin(a) * h * .43); g.stroke(); } g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w * .36, h * .28); g.moveTo(w / 2, h / 2); g.lineTo(w * .72, h * .4); g.stroke(); }
    else if (t === 'paper' || t === 'label') { g.fillStyle = t === 'paper' ? '#cbbf9c' : '#b9b09a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3a3226'; g.lineWidth = S / 420; for (let k = 1; k < 7; k++) { g.beginPath(); for (let q = 0; q < 30; q++) g.lineTo(w * .08 + q / 30 * w * (.6 + r() * .25), h * k / 7 + (r() - .5) * h * .04); g.stroke(); } }
    else if (t === 'blood') { g.fillStyle = '#5a0a08'; for (let k = 0; k < 60; k++) { g.beginPath(); g.ellipse(w * r(), h * r(), w * .05 * r(), h * .12 * r(), 0, 0, TAU); g.fill(); } }
    else { let f = h * .74; g.font = '900 ' + f + 'px Tahoma,Arial,sans-serif'; const m = g.measureText(t).width; if (m > w * .92) f *= w * .92 / m; g.font = '900 ' + f + 'px Tahoma,Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(t, w / 2, h * .53); }
    g.restore();
  });
}
function drawPhotos(c, S) {
  const g = c.getContext('2d'), w = S / 4, h = S / 2, r = makeRng(9);
  for (let i = 0; i < 8; i++) {
    g.save(); g.translate((i % 4) * w, ((i / 4) | 0) * h); g.beginPath(); g.rect(0, 0, w, h); g.clip(); const bg = g.createLinearGradient(0, 0, 0, h), pic = i < 4;
    bg.addColorStop(0, pic ? '#8f8672' : ['#3c4a4c', '#5a4a30', '#2a3444', '#4a3a34'][i - 4]); bg.addColorStop(1, pic ? '#4c4638' : ['#1a2420', '#2a1c10', '#101820', '#1e1412'][i - 4]); g.fillStyle = bg; g.fillRect(0, 0, w, h);
    const person = (x, y, s, child, vio) => { g.fillStyle = vio ? '#cfc6b4' : '#2c2720'; g.beginPath(); g.ellipse(x, y + s * .95, s * .5, s * .62, 0, 0, TAU); g.fill(); g.fillStyle = '#b7a888'; g.beginPath(); g.ellipse(x, y, s * .23, s * .3, 0, 0, TAU); g.fill(); g.fillStyle = '#231d16'; g.beginPath(); g.ellipse(x, y - s * .15, s * .25, s * .2, 0, PI, TAU); g.fill(); g.fillStyle = '#1a1510'; g.fillRect(x - s * .13, y - s * .02, s * .08, s * .035); g.fillRect(x + s * .05, y - s * .02, s * .08, s * .035); if (r() < .5) g.fillRect(x - s * .1, y + s * .13, s * .2, s * .02); };
    if (i === 0) { person(w * .32, h * .4, w * .42); person(w * .68, h * .43, w * .4, 0, 1); person(w * .5, h * .62, w * .28); } else if (i === 1) person(w * .5, h * .4, w * .6); else if (i === 2) { person(w * .34, h * .42, w * .46); person(w * .66, h * .44, w * .44, 0, 1); } else if (i === 3) { g.fillStyle = '#39352c'; g.fillRect(w * .05, h * .3, w * .5, h * .4); person(w * .66, h * .44, w * .5); }
    else if (i === 4) { g.fillStyle = '#7a8a86'; g.beginPath(); g.moveTo(0, h * .6); g.lineTo(w * .3, h * .3); g.lineTo(w * .5, h * .5); g.lineTo(w * .75, h * .25); g.lineTo(w, h * .55); g.lineTo(w, h); g.lineTo(0, h); g.fill(); g.fillStyle = '#26332c'; g.fillRect(0, h * .7, w, h * .3); }
    else if (i === 5) { g.fillStyle = '#c9a240'; g.beginPath(); g.arc(w * .5, h * .5, w * .2, PI, 0); g.fill(); g.fillRect(w * .3, h * .5, w * .4, h * .2); g.fillRect(w * .16, h * .3, w * .05, h * .4); g.fillRect(w * .79, h * .3, w * .05, h * .4); }
    else if (i === 6) { g.fillStyle = '#0a0d12'; g.fillRect(w * .43, h * .28, w * .14, h * .6); g.fillStyle = '#c8bca8'; g.beginPath(); g.ellipse(w * .5, h * .25, w * .06, h * .055, 0, 0, TAU); g.fill(); }
    else { for (let k = 0; k < 9; k++) { g.fillStyle = ['#8a3a30', '#a86a3a', '#c89a5a'][k % 3]; g.beginPath(); g.arc(w * (.3 + r() * .4), h * (.3 + r() * .3), w * .1, 0, TAU); g.fill(); } g.fillStyle = '#6a7a8a'; g.fillRect(w * .4, h * .6, w * .2, h * .2); }
    for (let k = 0; k < 500; k++) { g.fillStyle = r() < .5 ? 'rgba(0,0,0,.12)' : 'rgba(255,240,200,.06)'; g.fillRect(r() * w, r() * h, 2, 2); } g.restore();
  }
}
/* Faces are painted in the same front-facing coordinates the head sculpture uses (see 62_chars.js):
   x -0.115..0.115 m, y from chin-ish -0.145 up to 0.115 m. */
const FX = .115, FY0 = -.145, FY1 = .115;
function drawFace(c, S, who, closed) {
  if (who === 1) return drawAria(c, S, closed);
  const g = c.getContext('2d'), r = makeRng(31 + who), X = x => (x + FX) / (2 * FX) * S, Y = y => (FY1 - y) / (FY1 - FY0) * S, U = S / (2 * FX), man = who === 2;
  const skin = man ? [168, 160, 146] : who ? [198, 150, 122] : [186, 138, 108]; const rgb = (k, a = 1) => `rgba(${skin.map(v => clamp(v * k, 0, 255) | 0)},${a})`;
  g.fillStyle = rgb(1); g.fillRect(0, 0, S, S); const blob = (x, y, rx, ry, col, a = 1) => { g.save(); g.translate(X(x), Y(y)); g.scale(rx * U, ry * U); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, col); q.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); g.globalAlpha = a; g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore(); };
  for (let i = 0; i < 2600; i++) { const a = r(), k = r() < .5 ? .82 : 1.1; g.fillStyle = rgb(k, .07); g.beginPath(); g.arc(r() * S, r() * S, S * .004 * (.5 + a), 0, TAU); g.fill(); }
  if (!man) {
    for (const s of [-1, 1]) { blob(s * .047, -.022, .035, .03, 'rgba(190,84,66,0.32)'); blob(s * .032, .018, .03, .02, 'rgba(90,46,40,0.5)'); blob(s * .034, .0, .024, .012, 'rgba(110,60,66,0.4)'); blob(s * .1, -.02, .035, .09, rgb(.62, .7)); }
    blob(0, -.028, .02, .018, 'rgba(190,90,70,0.35)'); blob(0, .075, .07, .03, rgb(1.12, .35)); blob(0, .012, .008, .04, rgb(1.18, .5));
    /* stubble */ for (let i = 0; i < 5200; i++) { const a = r() * TAU, q = Math.sqrt(r()), x = Math.cos(a) * q * .085, y = -.082 + Math.sin(a) * q * .062; const m = Math.hypot(x / .03, (y + .062) / .016); if (y > -.05 + Math.abs(x) * .55 || m < 1) continue; g.fillStyle = `rgba(28,20,18,${who ? .25 : .42})`; g.fillRect(X(x), Y(y), S / 420, S / 260); }
    if (!who) for (let i = 0; i < 700; i++) { const x = (r() - .5) * .058, y = -.047 - Math.abs(x) * .22 - r() * .006; g.strokeStyle = 'rgba(24,17,14,.75)'; g.lineWidth = S / 380; g.beginPath(); g.moveTo(X(x), Y(y)); g.lineTo(X(x * 1.06), Y(y - .005)); g.stroke(); }
    for (const s of [-1, 1]) {
      const ex = s * .032, ey = .016; /* eye: 27 mm wide almond */
      const lid = () => { g.beginPath(); g.moveTo(X(ex - .0145), Y(ey - .001 - (s > 0 ? .001 : 0))); g.quadraticCurveTo(X(ex), Y(ey + .0125), X(ex + .0145), Y(ey - (s < 0 ? .002 : 0))); g.quadraticCurveTo(X(ex), Y(ey - .0095), X(ex - .0145), Y(ey - .001)); g.closePath(); };
      if (!closed) {
        g.save(); lid(); g.clip(); g.fillStyle = '#d9cfc6'; g.fillRect(X(ex - .02), Y(ey + .02), .04 * U, .04 * U); blob(ex - s * .012, ey, .008, .008, 'rgba(180,70,60,0.5)'); blob(ex + s * .012, ey, .007, .008, 'rgba(180,80,70,0.35)'); const ir = .0066; const q = g.createRadialGradient(X(ex), Y(ey + .001), 0, X(ex), Y(ey + .001), ir * U); q.addColorStop(0, '#120a06'); q.addColorStop(.38, '#160c07'); q.addColorStop(.45, who ? '#5a7050' : '#5e3a1c'); q.addColorStop(.85, who ? '#33452f' : '#38200f'); q.addColorStop(1, '#0c0806'); g.fillStyle = q; g.beginPath(); g.arc(X(ex), Y(ey + .001), ir * U, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.arc(X(ex - .002), Y(ey + .0035), .0012 * U, 0, TAU); g.fill(); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(X(ex - .02), Y(ey + .013), .04 * U, .0065 * U); g.restore();
        g.strokeStyle = 'rgba(20,12,10,.95)'; g.lineWidth = .0017 * U; g.beginPath(); g.moveTo(X(ex - .015), Y(ey - .0012)); g.quadraticCurveTo(X(ex), Y(ey + .013), X(ex + .015), Y(ey - .001)); g.stroke(); g.strokeStyle = 'rgba(90,44,36,.7)'; g.lineWidth = .0009 * U; g.beginPath(); g.moveTo(X(ex - .0145), Y(ey - .0012)); g.quadraticCurveTo(X(ex), Y(ey - .0105), X(ex + .0145), Y(ey - .001)); g.stroke(); g.strokeStyle = 'rgba(80,40,32,.55)'; g.beginPath(); g.moveTo(X(ex - .016), Y(ey + .004)); g.quadraticCurveTo(X(ex), Y(ey + .019), X(ex + .017), Y(ey + .004)); g.stroke();
      } else { g.strokeStyle = 'rgba(24,14,12,.9)'; g.lineWidth = .0018 * U; g.beginPath(); g.moveTo(X(ex - .0145), Y(ey)); g.quadraticCurveTo(X(ex), Y(ey - .01), X(ex + .0145), Y(ey)); g.stroke(); }
      /* eyebrow */ for (let i = 0; i < 230; i++) { const t = r(), x = ex + s * lerp(-.017, .021, t), y = .036 + Math.sin(t * PI * .75) * .0055 - t * .002 + (r() - .5) * lerp(.007, .003, t); g.strokeStyle = 'rgba(22,15,12,.8)'; g.lineWidth = S / 360; g.beginPath(); g.moveTo(X(x), Y(y)); g.lineTo(X(x + s * .0055), Y(y + .0022 - t * .003)); g.stroke(); }
      blob(s * .0095, -.0335, .005, .0032, 'rgba(40,14,12,0.95)');
    }
    /* lips */ const lip = (up) => { g.beginPath(); g.moveTo(X(-.025), Y(-.0625)); if (up) { g.quadraticCurveTo(X(-.012), Y(-.053), X(-.004), Y(-.0535)); g.lineTo(X(0), Y(-.0555)); g.lineTo(X(.004), Y(-.0535)); g.quadraticCurveTo(X(.012), Y(-.053), X(.025), Y(-.0625)); } else g.quadraticCurveTo(X(0), Y(-.0805), X(.025), Y(-.0625)); g.quadraticCurveTo(X(0), Y(-.0645), X(-.025), Y(-.0625)); g.closePath(); };
    g.fillStyle = 'rgba(142,72,64,.85)'; lip(1); g.fill(); g.fillStyle = 'rgba(168,92,80,.8)'; lip(0); g.fill(); g.strokeStyle = 'rgba(50,18,16,.95)'; g.lineWidth = .0016 * U; g.beginPath(); g.moveTo(X(-.026), Y(-.0622)); g.quadraticCurveTo(X(0), Y(-.0655), X(.026), Y(-.0622)); g.stroke(); blob(0, -.083, .018, .005, rgb(.55, .7)); blob(0, -.045, .004, .008, rgb(.7, .5));
    if (who) { g.fillStyle = 'rgba(70,40,30,.9)'; g.beginPath(); g.arc(X(.041), Y(-.034), .0014 * U, 0, TAU); g.fill(); }
  } else {
    /* the Night Manager: skin grown over burnt eyes, a stitched-thin mouth that opens far too wide */
    for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(${r() < .5 ? '96,58,66' : '70,76,92'},.22)`; g.lineWidth = S / 300 * (.5 + r()); let x = (r() - .5) * .2, y = r() * .24 - .14; g.beginPath(); g.moveTo(X(x), Y(y)); for (let k = 0; k < 6; k++) { x += (r() - .5) * .02; y += (r() - .5) * .024; g.lineTo(X(x), Y(y)); } g.stroke(); }
    for (const s of [-1, 1]) {
      blob(s * .034, .014, .034, .032, 'rgba(26,12,14,0.95)'); blob(s * .034, .014, .022, .02, 'rgba(84,34,32,0.9)'); blob(s * .034, .013, .012, .009, 'rgba(150,110,100,0.8)'); blob(s * .055, -.05, .03, .045, 'rgba(48,40,40,0.75)'); blob(s * .1, -.02, .04, .12, rgb(.5, .8));
      g.strokeStyle = 'rgba(30,8,8,.95)'; g.lineWidth = .0014 * U; g.beginPath(); g.moveTo(X(s * .034 - .017), Y(.012)); g.quadraticCurveTo(X(s * .034), Y(.007), X(s * .034 + .017), Y(.013)); g.stroke(); for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(X(s * .034 + k * .0045), Y(.0155)); g.lineTo(X(s * .034 + k * .0045 + .001), Y(.005)); g.stroke(); }
      for (let k = 0; k < 14; k++) { g.strokeStyle = 'rgba(40,14,14,.5)'; g.lineWidth = S / 420; g.beginPath(); const a = r() * TAU; g.moveTo(X(s * .034 + Math.cos(a) * .018), Y(.012 + Math.sin(a) * .016)); g.lineTo(X(s * .034 + Math.cos(a) * .04), Y(.012 + Math.sin(a) * .036)); g.stroke(); } blob(s * .008, -.034, .006, .006, 'rgba(18,8,8,1)');
      g.strokeStyle = rgb(.5, .5); g.lineWidth = S / 260; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(X(s * .012), Y(.05 + k * .012)); g.quadraticCurveTo(X(s * .035), Y(.056 + k * .013), X(s * .06), Y(.046 + k * .012)); g.stroke(); }
    }
    const q = g.createLinearGradient(0, Y(-.05), 0, Y(-.09)); q.addColorStop(0, '#2a0c0c'); q.addColorStop(1, '#0c0304'); g.fillStyle = q; g.beginPath(); g.moveTo(X(-.05), Y(-.058)); g.quadraticCurveTo(X(0), Y(-.066), X(.05), Y(-.058)); g.quadraticCurveTo(X(0), Y(-.09), X(-.05), Y(-.058)); g.fill();
    for (let k = -8; k <= 8; k++) { g.fillStyle = `rgb(${178 + r() * 30},${160 + r() * 24},${118 + r() * 20})`; const x = k * .0052, d = 1 - Math.abs(k) / 11; g.fillRect(X(x - .0021), Y(-.0635 - .002 * d), .0042 * U, (.004 + .004 * d) * U); g.fillRect(X(x - .002), Y(-.0725 - .003 * d), .004 * U, .0045 * d * U); }
    for (let k = -5; k <= 5; k++) { g.strokeStyle = 'rgba(20,10,10,.8)'; g.lineWidth = S / 340; g.beginPath(); g.moveTo(X(k * .009), Y(-.053)); g.lineTo(X(k * .0092), Y(-.045 - r() * .004)); g.stroke(); } blob(0, -.1, .05, .02, 'rgba(60,44,44,0.6)');
  }
}
