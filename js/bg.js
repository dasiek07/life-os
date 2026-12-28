'use strict';
/* ==========================================================================
   BACKGROUND — one WebGL canvas: slow mist (drawn tiny, stretched soft) and a
   star field you travel through. Everything runs on the graphics chip, at a
   capped frame rate, and stops when the window is hidden.
   ========================================================================== */
const BG = (() => {
  const c = $('#stars'), gl = c.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
  if (!gl) { document.documentElement.classList.add('nogl'); c.remove(); return { set() {}, warp() {}, intro() { return false; }, land() {}, react() {}, zen() {} }; }
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(o)); return o; };
  const prog = (v, f, at) => { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, v)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f)); at.forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p, u }; };
  const QUAD = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
  const MIST = prog(QUAD, `precision highp float;varying vec2 v;uniform float t,asp,aur,lv,bt;uniform vec3 c1,c2;uniform vec2 m;
    float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+17.1;a*=.5;}return s;}
    void main(){vec2 p=(v-.5)*vec2(asp,1.);vec3 col;
      if(aur>.5){float s=0.;for(int i=0;i<3;i++){float k=float(i);float y=.02+.16*k-.12+(fb(vec2(p.x*1.4+k*7.+t*.05,t*.07+k*3.))-.5)*.85;float d=p.y-y;s+=(d>0.?exp(-d*4.2):exp(d*26.))*(.35+.65*n(vec2(p.x*5.+k*9.+t*.22,t*.1)))*(.5-.1*k);}
        col=mix(c1,c2,clamp(p.y+.5+.3*sin(t*.08),0.,1.))*s*.62;}
      else{vec2 q=vec2(fb(p*1.5+vec2(0.,t*.045)),fb(p*1.5+vec2(5.2-t*.04,1.3)));
        float f=fb(p*1.9+q*2.1+vec2(t*.035,-t*.025));float d=smoothstep(.36,.86,f);
        col=mix(c1,c2,smoothstep(.3,.7,q.x))*d*(.55+.75*q.y);
        col+=c1*.10*exp(-dot(p,p)*3.);}
      vec2 g=p-m;col+=c1*.11*exp(-dot(g,g)*9.);
      vec2 la=(p-vec2(-asp*.42,-.62))*vec2(.8,1.15),lb=(p-vec2(asp*.5,.58))*vec2(.9,1.3);col+=vec3(.46,.29,.20)*(.10+.42*lv)*exp(-dot(la,la)*3.6)+vec3(.30,.20,.17)*(.05+.26*lv)*exp(-dot(lb,lb)*4.2);
      gl_FragColor=vec4(sqrt(col*(1.+bt)),1.);}`, ['a']);
  const SHOW = prog(QUAD, `precision highp float;varying vec2 v;uniform sampler2D x;uniform float g;uniform vec3 b;uniform vec2 r;
    void main(){vec3 s=texture2D(x,v).rgb;float d=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;gl_FragColor=vec4(b+s*s*g+d/200.,1.);}`, ['a']);
  const STAR = prog(`attribute vec4 a;attribute float e;uniform float tr,ro,sk,asp,px,t,g;uniform vec2 par;varying float l;
    void main(){float z=fract(a.z-tr),zz=z+e*sk,k=1./(zz*2.1+.22);float s=sin(ro),o=cos(ro);vec2 p=mat2(o,s,-s,o)*a.xy*k+par*(1.2-zz);
      gl_Position=vec4(p.x/asp,p.y,0.,1.);float tw=.62+.38*sin(t*(.6+a.w*2.4)+a.w*40.);
      l=smoothstep(0.,.12,z)*smoothstep(1.,.75,z)*(.25+.75*a.w)*tw*g*(1.-e);gl_PointSize=(1.1+a.w*a.w*2.2)*(1.75-z)*px;}`,
    `precision mediump float;varying float l;uniform float pt;void main(){float d=pt>.5?length(gl_PointCoord-.5)*2.:0.;gl_FragColor=vec4(vec3(.92,.95,1.)*l*(1.-d*d)*step(d,1.),1.);}`, ['a', 'e']);
  const LINE = prog('attribute vec3 a;varying float l;void main(){l=a.z;gl_Position=vec4(a.xy,0.,1.);gl_PointSize=2.4;}', 'precision mediump float;varying float l;void main(){gl_FragColor=vec4(vec3(.85,.9,1.)*l,1.);}', ['a']);
  // start animation: a ring of light that ignites from the point of "now", and dust that falls into orbit around it
  const HALO = prog(QUAD, `precision highp float;varying vec2 v;uniform float asp,R,t,core,ring,sweep,sh,sa,a0,gr,arm;uniform vec2 c;
    void main(){vec2 p=vec2((v.x-.5)*asp,v.y-.5)-c;float r=length(p),an=atan(p.x,p.y),u=fract(an/6.2831853-a0+2.);
      float on=smoothstep(sweep,sweep-.05,u),d=r-R,ad=abs(d)/R;
      float n=(sin(an*5.+t*.9)+sin(an*9.-t*1.5)+sin(an*17.+t*2.1))/3.;
      float ln=exp(-ad*ad*9000.),near=exp(-ad*(26.+9.*n)),far=(d>0.?exp(-ad*(4.4+1.5*n)):exp(-ad*9.));
      float dn=smoothstep(.9,1.14,sweep),ed=mix(smoothstep(0.,.12,u)*smoothstep(sweep,sweep-.14,u),1.,dn),el=mix(smoothstep(0.,.03,u),1.,dn);
      vec3 col=(vec3(1.)*ln*1.25*on*el+(vec3(.80,.87,1.)*near*.55+vec3(.42,.52,.86)*far*.30)*ed)*ring;
      vec2 hp=R*vec2(sin(6.2831853*(a0+sweep)),cos(6.2831853*(a0+sweep)));float hd=length(p-hp)/R;
      col+=vec3(.9,.95,1.)*(.0011/(hd*hd+.0009)+exp(-hd*13.)*.45)*ring*(1.-smoothstep(1.,1.12,sweep));
      col+=(vec3(1.)*exp(-r*r*5200.)*1.3+vec3(.70,.80,1.)*exp(-r*30.)*.75+vec3(.4,.5,.9)*exp(-r*8.)*.22)*core;
      col+=vec3(.75,.85,1.)*exp(-abs(p.y)*240.)*exp(-abs(p.x)*5.5)*core*.6;
      if(gr>.001&&r<R*.985){float k=r/R,gv=.5+.5*sin(k*235.),wx=smoothstep(.985,.955,k)*smoothstep(1.03-.52*gr,1.05-.52*gr,k),bd=1.-.75*(smoothstep(.012,.0,abs(k-.835))+smoothstep(.012,.0,abs(k-.69)));
        float sp=an-t*.55,shn=pow(abs(cos(sp)),26.)+.6*pow(abs(cos(sp+1.15)),60.)+.35*pow(abs(cos(an+.7)),14.);
        col+=(vec3(.95,.80,.69)*shn*.40+vec3(.10,.10,.13))*(.30+.70*gv)*wx*bd*ring;col+=vec3(.72,.57,.49)*exp(-abs(k-.5)*190.)*.5*gr*ring;}
      if(arm>.001){float th=mix(1.75,.62,arm);vec2 pv=R*vec2(1.34,1.02),ne=R*.90*vec2(sin(th),cos(th)),el=mix(ne,pv,.13)+R*vec2(.035,-.02)*0.,pa=p-ne,ba=pv-ne;float hh=clamp(dot(pa,ba)/dot(ba,ba),0.,1.),dl=length(pa-ba*hh)/R;
        float al=smoothstep(0.,.35,arm)*ring;col+=(vec3(.95,.93,.92)*exp(-dl*170.)*.62+vec3(.72,.57,.49)*exp(-dl*26.)*.10)*al;col+=vec3(1.,.9,.82)*exp(-length(pa)/R*44.)*.9*al;float pr=abs(length(p-pv)/R-.085);col+=vec3(.9)*exp(-pr*110.)*.45*al;}
      float q=abs(r-sh);col+=vec3(.62,.72,1.)*(exp(-q*70.)*.5+exp(-q*12.)*.12)*sa;
      col+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;
      gl_FragColor=vec4(max(col,0.),1.);}`, ['a']);
  const DUST = prog(`attribute vec4 a;uniform float q,R,t,asp,g,px;uniform vec2 c;varying float l;
    void main(){float k=clamp(q*1.7-a.z*.7,0.,1.);k=1.-pow(1.-k,3.);float r=mix(.75+a.y*1.1,R*(1.+(a.y-.42)*.34*a.w),k);
      float an=a.x*6.2831853+(1.-k)*(2.6+a.w*2.)+t*(.16+.22*a.w);vec2 p=c+r*vec2(sin(an),cos(an));gl_Position=vec4(p.x*2./asp,p.y*2.,0.,1.);
      l=g*smoothstep(0.,.2,k)*(.2+.8*a.w*a.w);gl_PointSize=(1.2+2.4*a.w*a.w)*px;}`,
    `precision mediump float;varying float l;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.88,.93,1.)*l*(1.-d*d)*step(d,1.),1.);}`, ['a']);
  // start animation: a hundred lines of sound. One string is struck, opens into a canyon of
  // waves, the canyon rolls up into a black hole with its bent light, and that turns into a record.
  const SONG = prog(`attribute vec3 a;uniform float t,asp,R,lv,bt,m1,m2,m3,grow,g;uniform vec2 c;varying vec4 l;
    float st(float m,float j){return smoothstep(0.,1.,clamp(m*1.45-j*.45,0.,1.));}
    void main(){float u=a.x,j=a.y,s=a.z,e=sin(3.14159*u),b=lv*.8+bt;
      vec2 p0=vec2((u-.5)*asp*1.12*grow,pow(e,1.6)*((.012+.12*b)*(sin(u*17.-t*8.)*.6+sin(u*29.+t*11.)*.4)+(j-.5)*(.02+.16*grow*grow)*sin(u*7.+t*1.6+j*5.)));
      float q=fract(j*1.0001-t*.055),d=mix(.32,4.2,q),X=(u-.5)*7.,up=s>.5?-1.:1.,hh=(sin(X*1.7+d*2.1+s*3.)+sin(X*3.1-d*1.3+t*.7)*.55+sin(X*6.3+d*4.+t*1.9)*.22)*(.07+.30*b)*(.12+smoothstep(.15,1.9,abs(X)));
      vec2 p1=vec2(X/d*.42,up*(-.40+abs(hh))/d*.62);float f1=smoothstep(0.,.08,q)*smoothstep(1.,.45,q);
      float th=-1.5708+(u-.5)*6.28318,inc=1.38*(1.-m3),sn=sin(th),cs=cos(th),k3=st(m3,j),rd=R*mix(1.2+j*j*1.75,.52+.47*j,k3)*(1.+.05*bt*(1.-m3));
      // the far half of the disc is seen bent up over the hole, some of the light goes all the way round
      float bk=smoothstep(0.,.27,sn)*sin(inc),sec=step(.86,s)*(1.-k3);rd=mix(rd,R*(1.05+.07*j),sec);
      vec2 p2=vec2(rd*cs,rd*sn*mix(mix(cos(inc),.90,bk),1.,sec)+.010*b*sin(th*7.+t*3.+j*9.)*(1.-m3)*(1.-sec));p2=mat2(.985,.17,-.17,.985)*p2;
      float f2=(.5+.5*sin(th*2.-t*2.4+j*21.))*(1.+.85*cs*sin(inc))*mix(1.,.6,bk)*smoothstep(1.05,.6,j)+.14+.12*sec;f2=mix(f2,.35+.65*pow(abs(cos(th-t*.6)),18.),k3);
      float k1=st(m1,j),k2=st(m2,j);vec2 p=mix(mix(p0,p1,k1),p2,k2)+c;
      l.a=g*mix(mix(.05+.20*pow(e,.7)*grow,f1*(.40+.6*b),k1),mix(.62,.36,m3)*f2,k2);
      vec3 pas=.62+.38*cos(6.28318*(j*.75+u*.22+t*.035+vec3(.62,.30,.0)));l.rgb=mix(vec3(.86,.91,1.),pas,.72-.35*m3);
      gl_Position=vec4(p.x*2./asp,p.y*2.,0.,1.);}`, 'precision mediump float;varying vec4 l;void main(){gl_FragColor=vec4(l.rgb*l.a,1.);}', ['a']);
  // focus mode: a dark disc in the dark, and a wave for every beat that is heard
  const WN = 12, ZENP = prog(QUAD, `precision highp float;varying vec2 v;uniform float asp,R,t,k,lv,bt;uniform vec3 col;uniform vec4 w[${WN}];
    void main(){vec2 p=vec2((v.x-.5)*asp,v.y-.5);float r=length(p),an=atan(p.y,p.x);vec3 o=vec3(0.);
      float Rr=R*(1.+.012*bt)+.0022*lv*(sin(an*6.+t*2.)+sin(an*11.-t*2.7));
      for(int i=0;i<${WN};i++){vec4 q=w[i];if(q.y<=0.)continue;float wb=(sin(an*3.+q.z+q.w*1.1)*.5+sin(an*5.-q.z*1.7-q.w*.8)*.32+sin(an*12.+q.z*3.+q.w*2.2)*.09)*(.006+.030*q.w)*(.4+q.y);
        float d=r-q.x-wb,f=q.y*exp(-q.w*.62)*smoothstep(4.2,2.6,q.w),wd=mix(2600.,380.,min(1.,q.w*.42));
        float ln=exp(-d*d*wd*6.),bd=d<0.?exp(d*(13.-2.*min(q.w,3.))):exp(-d*70.);
        o+=mix(col,vec3(1.),.55*exp(-q.w*1.1))*(ln*.85+bd*(.13+.10*sin(d*(210.-34.*q.w))))*f;}
      float out1=smoothstep(Rr-.001,Rr+.002,r);o*=out1;
      float rim=exp(-abs(r-Rr)*420.),gl2=r>Rr?exp(-(r-Rr)*13.):exp(-(Rr-r)*30.)*.55;
      o+=mix(col,vec3(1.),.45)*rim*(.42+.5*bt)+col*gl2*(.10+.34*bt+.12*lv);
      o+=(1.-out1)*vec3(.016,.016,.021)*(1.+.8*smoothstep(R*.3,R,r));
      o+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/210.;
      gl_FragColor=vec4(max(o*k,0.),1.);}`, ['a']);
  const buf = d => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); if (d) gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); return b; };
  const quad = buf([-1, -1, 3, -1, -1, 3]), N = 1600, sd = [];
  for (let i = 0; i < N; i++) { const x = (Math.random() - .5) * 9.5, y = (Math.random() - .5) * 5.4, z = Math.random(), s = Math.pow(Math.random(), 2.2); sd.push(x, y, z, s, 0, x, y, z, s, 1); }
  const DN = 1300, dust = buf([...Array(DN * 4)].map(() => Math.random()));
  const SL = 100, SK = 168, songB = buf((() => { const o = new Float32Array(SL * SK * 6); let n = 0; for (let i = 0; i < SL; i++) { const s = Math.random(), j = (i + .5) / SL; for (let q = 0; q < SK; q++) { o[n++] = q / SK; o[n++] = j; o[n++] = s; o[n++] = (q + 1) / SK; o[n++] = j; o[n++] = s; } } return o; })());
  const stars = buf(sd), dyn = buf(), tex = gl.createTexture(), fbo = gl.createFramebuffer();
  const COL = { black: [[.20, .235, .36], [.34, .30, .43]], graphite: [[.25, .26, .29], [.34, .34, .37]], midnight: [[.10, .20, .46], [.27, .24, .56]], warm: [[.36, .25, .17], [.40, .28, .25]], ocean: [[.05, .34, .42], [.12, .26, .50]], forest: [[.12, .36, .22], [.24, .36, .16]], plum: [[.34, .16, .52], [.20, .18, .54]], wine: [[.46, .10, .20], [.36, .12, .34]], rose: [[.50, .24, .36], [.42, .28, .44]], slate: [[.24, .32, .44], [.30, .34, .46]], gold: [[.46, .32, .08], [.40, .22, .10]], indigo: [[.18, .20, .66], [.36, .18, .62]] };
  const BASE = { black: [.012, .012, .019], graphite: [.05, .05, .057], midnight: [.012, .02, .045], warm: [.035, .028, .02], ocean: [.007, .040, .058], forest: [.015, .042, .026], plum: [.034, .018, .066], wine: [.050, .014, .026], rose: [.054, .026, .042], slate: [.038, .053, .076], gold: [.042, .031, .010], indigo: [.018, .022, .098] };
  const SPEED = { drift: .010, aurora: .006, warp: .06, web: 0 };
  let W = 0, H = 0, mw = 0, mh = 0, mode = 'drift', theme = 'black', gain = 1, live = true, raf = 0, last = 0, T0 = 0, tr = 0, ro = 0, odd = 0;
  let px = 0, py = 0, tx = 0, ty = 0, wEnd = 0, wDur = 1, wAmp = 0, shoot = null, nextShoot = performance.now() + 5000, avg = 16, net = [], cnt = 1, spd = 1, shOn = true, I = null, rk = .4, bt = 0, lamp = 0, ZN = null;
  const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, eo = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3), mix = (a, b, x) => a + (b - a) * x, eio = x => { x = Math.min(1, Math.max(0, x)); return x < .5 ? 4 * x * x * x : 1 - Math.pow(2 - 2 * x, 3) / 2; };
  function intro(o) { if (!W) size(); I = { t0: performance.now(), R: o.R, a0: o.a0, land: 0, rec: o.kind === 'rec', song: o.kind === 'song' }; T0 = Math.max(T0, 1); run(); return true; }
  // the ring flies to where the ring of the page is (px), and turns into it
  function land(x, y, r, ms) { if (!I || I.land) return; const n = performance.now(); I.land = n; I.ms = ms; I.to = [(x - W / 2) / H, (H / 2 - y) / H, r / H]; I.at = (n - I.t0) / 1000; }
  function drawSong(now, asp) {
    const h = (now - I.t0) / 1000, e = I.land ? Math.min(1, (now - I.land) / I.ms) : 0, m = e < .5 ? 8 * e * e * e * e : 1 - Math.pow(2 - 2 * e, 4) / 2, lv = AU.on ? AU.level() : .35 + .2 * Math.sin(h * 2.1), beat = AU.on ? AU.pulse() : Math.exp(-((h + .1) % .88) * 4) * .7;
    const skip = I.land ? ss(0, .6, e) : 0, m1 = Math.max(ss(1.25, 2.6, h), skip), m2 = Math.max(ss(2.9, 4.5, h), skip), m3 = Math.max(ss(5, 6.35, h), skip), c = I.land ? [I.to[0] * m, I.to[1] * m] : [0, 0], R = I.land ? mix(I.R, I.to[2], m) : I.R * mix(.62, 1, m3), out = 1 - ss(.5, .96, e);
    const u = SONG.u; gl.useProgram(SONG.p); attr(songB, [3]);
    [['t', h], ['asp', asp], ['R', R], ['lv', lv], ['bt', beat], ['m1', m1], ['m2', m2], ['m3', m3], ['grow', eo((h - .1) / 1.2)], ['g', out * mix(1, .8, m3)]].forEach(([k, v]) => gl.uniform1f(u[k], v)); gl.uniform2f(u.c, c[0], c[1]); gl.drawArrays(gl.LINES, 0, SL * SK * 2);
    // light on top: the spark at the start, a shock at every change, the ring at the end
    const sh0 = h > 4.95 ? 4.95 : h > 2.95 ? 2.95 : h > 1.3 ? 1.3 : .1, shk = eo((h - sh0) / 1.7), H2 = HALO.u; gl.useProgram(HALO.p); attr(quad, [2]);
    [['asp', asp], ['R', R], ['t', h], ['core', eo(h / .3) * (1 - ss(.35, 1.5, h)) * 1.2 * (1 - skip)], ['ring', ss(5.2, 6.4, I.land ? Math.max(h, 6.4) : h) * out * (1 + .25 * beat)], ['sweep', 1.2], ['sh', shk * 1.15], ['sa', (1 - shk) * (sh0 > 4 ? 1.3 : .7) * out], ['gr', 0], ['arm', 0], ['a0', I.a0]].forEach(([k, v]) => gl.uniform1f(H2[k], v)); gl.uniform2f(H2.c, c[0], c[1]); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (m3 > 0) { gl.useProgram(DUST.p); attr(dust, [4]); const d = DUST.u; [['q', ss(4.9, 6.6, Math.max(h, I.land ? 6.6 : 0))], ['R', R], ['t', h], ['asp', asp], ['g', .75 * out * m3], ['px', H / 1080]].forEach(([k, v]) => gl.uniform1f(d[k], v)); gl.uniform2f(d.c, c[0], c[1]); gl.drawArrays(gl.POINTS, 0, DN); }
    if (e >= 1) { I = null; odd = 0; }
  }
  /* ---------- focus mode ---------- */
  const hex = s => [1, 3, 5].map(i => (parseInt(s.slice(i, i + 2), 16) || 0) / 255);
  function zen(on, col) {
    if (on) { ZN = ZN || { t0: performance.now(), w: [], read: AU.reader(), last: 0, k: 0 }; ZN.end = 0; if (col) ZN.to = hex(col); ZN.col = ZN.col || ZN.to; run(); }
    else if (ZN) ZN.end = performance.now();
  }
  function drawZen(now, dt, asp) {
    const z = ZN, s = (now - z.t0) / 1000; z.k = z.end ? Math.max(0, 1 - (now - z.end) / 420) : ss(0, 1.1, s); if (z.end && !z.k) { ZN = null; odd = 0; run(); return; }
    z.col = z.col.map((c, i) => c + (z.to[i] - c) * Math.min(1, dt / 500)); const calm = !T.run, lv = AU.level(); bt = AU.pulse();
    const put = v => { if (z.w.length >= WN) z.w.shift(); z.w.push({ t: now, v, s: Math.random() * 6.28 }); z.last = now; };
    z.read().forEach(([ago, v]) => { if (!calm && v >= .38 && now - z.last > 110) put(Math.min(1, .25 + v * .75)); });
    if (now - z.last > (calm ? 3600 : AU.on ? 3000 : 1900)) put(calm ? .22 : .5); // nobody is playing: a slow breath instead
    const R = .235 * mix(.7, 1, eo(s / 1.3)), a = new Float32Array(WN * 4); z.w = z.w.filter(w => now - w.t < 4200); z.w.forEach((w, i) => { const g = (now - w.t) / 1000; a.set([R + g * .235 + g * g * .012, w.v, w.s, g], i * 4); });
    gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.useProgram(ZENP.p); attr(quad, [2]); const u = ZENP.u;
    [['asp', asp], ['R', R], ['t', s], ['k', z.k], ['lv', lv], ['bt', calm ? 0 : bt]].forEach(([k, v]) => gl.uniform1f(u[k], v)); gl.uniform3fv(u.col, z.col); gl.uniform4fv(u['w[0]'], a); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function drawIntro(now, asp, t) {
    if (I.song) return drawSong(now, asp);
    const s = I.land ? I.at : (now - I.t0) / 1000, h = (now - I.t0) / 1000, e = I.land ? Math.min(1, (now - I.land) / I.ms) : 0, m = e < .5 ? 8 * e * e * e * e : 1 - Math.pow(2 - 2 * e, 4) / 2;
    const c = I.land ? [I.to[0] * m, I.to[1] * m] : [0, 0], R = I.land ? mix(I.R, I.to[2], m) : I.R * mix(.86, 1, eo((h - .7) / 1.6)), out = 1 - ss(.55, 1, e);
    const lit = eo(s / .55), core = lit * (1 + .12 * Math.sin(h * 7)) * mix(1, .16, ss(.62, 1.5, h)) * (1 - ss(0, .5, e)), two = I.rec && h > 3.15, sh0 = two ? 3.15 : .62, shk = eo((h - sh0) / (two ? 1.7 : 1.3));
    gl.useProgram(HALO.p); attr(quad, [2]); const u = HALO.u;
    gl.uniform1f(u.asp, asp); gl.uniform1f(u.R, R); gl.uniform1f(u.t, h); gl.uniform1f(u.core, core); gl.uniform1f(u.ring, ss(.66, .95, Math.max(s, I.land ? 1 : 0)) * out); gl.uniform1f(u.sweep, I.land ? 1.2 : 1.16 * ss(.7, 2.15, h)); gl.uniform1f(u.sh, shk * 1.15); gl.uniform1f(u.sa, h > sh0 ? (1 - shk) * 1.1 * out : 0); const e2 = 1 - ss(0, .45, e); gl.uniform1f(u.gr, I.rec ? ss(1.45, 2.7, h) * e2 : 0); gl.uniform1f(u.arm, I.rec ? eio((h - 2) / 1.15) * e2 : 0); gl.uniform1f(u.a0, I.a0); gl.uniform2f(u.c, c[0], c[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.useProgram(DUST.p); attr(dust, [4]); const d = DUST.u;
    gl.uniform1f(d.q, Math.min(1, Math.max(0, (s - .5) / 1.9))); gl.uniform1f(d.R, R); gl.uniform1f(d.t, h); gl.uniform1f(d.asp, asp); gl.uniform1f(d.g, .8 * out); gl.uniform1f(d.px, H / 1080); gl.uniform2f(d.c, c[0], c[1]);
    gl.drawArrays(gl.POINTS, 0, DN);
    if (e >= 1) { I = null; odd = 0; }
  }
  const attr = (b, l) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); let o = 0; const st = l.reduce((a, n) => a + n, 0) * 4; l.forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, st, o); o += n * 4; }); if (l.length < 2) gl.disableVertexAttribArray(1); };
  function lines(l, type) { attr(dyn, [3]); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(l), gl.DYNAMIC_DRAW); gl.useProgram(LINE.p); gl.drawArrays(type, 0, l.length / 3); }
  function draw(now, dt) {
    if (!W) return; if (ZN) return drawZen(now, dt, W / H);
    if (!I) { const l = AU.level(); bt = rk ? AU.pulse() * rk * rk : 0; lamp = Math.min(1.7, l * rk * 2.5) + bt * .9; }
    const asp = W / H, t = T0 / 1000 + 40, k = COL[theme] || COL.black, w = now < wEnd ? Math.pow((wEnd - now) / wDur, 1.7) * wAmp : 0, plain = mode === 'none';
    px += (tx - px) * Math.min(1, dt * .004); py += (ty - py) * Math.min(1, dt * .004);
    gl.disable(gl.BLEND);
    const hush = I ? (I.land ? ss(0, 1, (now - I.land) / I.ms) : 0) : 1, dim = I ? Math.max(hush, .85 * ss(.45, 1.3, (now - I.t0) / 1000)) : 1;
    odd ^= 1; if (!plain && hush > 0 && (odd || !live)) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, mw, mh); gl.useProgram(MIST.p); attr(quad, [2]); const u = MIST.u;
      gl.uniform1f(u.t, (T0 * spd / 1000 + 40) * 1.6); gl.uniform1f(u.asp, asp); gl.uniform1f(u.aur, mode === 'aurora' ? 1 : 0); gl.uniform1f(u.lv, lamp); gl.uniform1f(u.bt, bt * 1.5); gl.uniform3fv(u.c1, k[0]); gl.uniform3fv(u.c2, k[1]); gl.uniform2f(u.m, px * asp / 2, py / 2);
      gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    gl.viewport(0, 0, W, H); gl.useProgram(SHOW.p); attr(quad, [2]);
    gl.uniform1f(SHOW.u.g, plain ? 0 : hush * gain * (1 - Math.min(.85, w))); gl.uniform3fv(SHOW.u.b, BASE[theme] || BASE.black); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (plain && !w && !I) return;
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    if (mode !== 'web' || w) {
      tr = (tr + dt / 1000 * ((SPEED[mode] || 0) * spd + w * .85 + bt * .22)) % 1; ro += dt / 1000 * (mode === 'warp' ? .012 : .007);
      gl.useProgram(STAR.p); attr(stars, [4, 1]); const u = STAR.u, sk = w * .1 + (mode === 'warp' ? .006 : 0), sn = Math.min(N, Math.round(1100 * cnt));
      gl.uniform1f(u.tr, tr); gl.uniform1f(u.ro, ro); gl.uniform1f(u.asp, asp); gl.uniform1f(u.t, t); gl.uniform1f(u.px, H / 1080 * (1 + bt * .7)); gl.uniform1f(u.g, (.55 + .35 * gain) * (1 + w * .4 + bt * 1.3) * dim); gl.uniform2f(u.par, -px * .07, -py * .07); gl.uniform1f(u.sk, sk);
      if (sk > .001) { gl.uniform1f(u.pt, 0); gl.drawArrays(gl.LINES, 0, sn * 2); }
      gl.uniform1f(u.sk, 0); gl.uniform1f(u.pt, 1); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 40, 0); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 40, 16); gl.drawArrays(gl.POINTS, 0, sn);
    }
    if (I) { drawIntro(now, asp, t); return; }
    if (mode === 'web') {
      const l = [], pt = [], D = .3;
      for (const p of net) { p[0] += p[2] * dt; p[1] += p[3] * dt; if (Math.abs(p[0]) > asp + .1) p[0] *= -.99; if (Math.abs(p[1]) > 1.1) p[1] *= -.99; pt.push(p[0] / asp, p[1], .6); }
      for (let i = 0; i < net.length; i++) { const a = net[i], near = Math.hypot(a[0] - px * asp, a[1] - py); if (near < .5) l.push(a[0] / asp, a[1], .34 * (1 - near / .5), px, py, 0); for (let j = i + 1; j < net.length; j++) { const b = net[j], q = Math.hypot(a[0] - b[0], a[1] - b[1]); if (q < D) { const s = (1 - q / D) * .3; l.push(a[0] / asp, a[1], s, b[0] / asp, b[1], s); } } }
      if (l.length) lines(l, gl.LINES); lines(pt, gl.POINTS);
    }
    if (live && shOn && !shoot && now > nextShoot) { const s = Math.random() < .5 ? 1 : -1; shoot = { t: now, x: -s * (.2 + Math.random() * .7), y: .95 - Math.random() * .5, dx: s * (.5 + Math.random() * .3), dy: -.32 - Math.random() * .2 }; nextShoot = now + 5000 + Math.random() * 9000; }
    if (shoot) { const q = (now - shoot.t) / 800; if (q > 1) shoot = null; else { const x = shoot.x + shoot.dx * q, y = shoot.y + shoot.dy * q; lines([x, y, Math.sin(Math.PI * q), x - shoot.dx * .28, y - shoot.dy * .28, 0], gl.LINES); } }
  }
  // the ring's satellites and pulse move together with the background, not on every
  // screen refresh: otherwise the whole page is put together again 144 times a second
  const eqb = document.querySelectorAll('#musBtn i');
  function orbits(now) {
    if (AU.on) AU.bands().forEach((v, i) => { eqb[i].style.transform = `scaleY(${(.22 + .78 * Math.min(1, v * 1.15)).toFixed(2)})`; });
    for (const e of document.getElementsByClassName('osat')) e.style.transform = `rotate(${(now / 1000 * +e.dataset.v % 360).toFixed(2)}deg)`;
    const q = now % 2600 / 2600; for (const e of document.getElementsByClassName('ohalo')) { e.style.transform = `scale(${(.5 + 1.6 * q * (2 - q)).toFixed(3)})`; e.style.opacity = (.8 * (1 - q)).toFixed(3); }
  }
  // while a page is being scrolled the background steps back, so the scrolling gets the time
  const touch = matchMedia('(pointer:coarse)').matches; let calm = 0; ['scroll', 'touchmove'].forEach(n => addEventListener(n, () => { calm = performance.now() + 180; }, { capture: true, passive: true }));
  function loop(now) {
    raf = requestAnimationFrame(loop); if (document.hidden) { last = now; return; }
    const warping = now < wEnd, step = I ? 5 : ZN ? 12 : warping ? 14 : !document.hasFocus() ? 50 : now < calm ? 66 : avg > 26 ? 40 : touch ? 33 : 20; if (now - last < step - 2) return;
    const dt = Math.min(80, now - last); last = now; avg += (Math.min(60, dt) - avg) * .02; T0 += dt; const was = I; draw(now, dt); if (!I && !ZN) orbits(now); if (was && !I && !live) run();
  }
  function size() {
    W = c.width = Math.max(1, innerWidth); H = c.height = Math.max(1, innerHeight); mw = Math.max(8, Math.round(W / 8)); mh = Math.max(8, Math.round(H / 8));
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, mw, mh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(a => gl.texParameteri(gl.TEXTURE_2D, a[0], a[1]));
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const a = W / H; net = [...Array(Math.round(46 * a))].map(() => [(Math.random() * 2 - 1) * a, Math.random() * 2 - 1, (Math.random() - .5) * 9e-5, (Math.random() - .5) * 9e-5]);
    odd = 0; draw(performance.now(), 0);
  }
  function run() { cancelAnimationFrame(raf); if (live || I || ZN || performance.now() < wEnd) raf = requestAnimationFrame(loop); else { odd = 0; draw(performance.now(), 0); } }
  function set(m, on, th, g, o = {}) { cnt = o.stars || 1; spd = o.speed || 1; shOn = o.shoot !== false; rk = (o.react == null ? 4 : o.react) / 10; mode = m; theme = th || 'black'; gain = g || 1; live = on && m !== 'still' && m !== 'none'; if (!W) size(); odd = 0; run(); if (!live) draw(performance.now(), 0); }
  // a burst of speed: the start animation, and a tiny push when you change tabs
  function warp(amp, ms) { if (!live && amp < 1) return; const n = performance.now(); if (n < wEnd && wAmp > amp) return; wAmp = amp; wDur = ms; wEnd = n + ms; if (!live) { run(); setTimeout(run, ms + 30); } }
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(size, 100); });
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { tx = e.clientX / innerWidth * 2 - 1; ty = 1 - e.clientY / innerHeight * 2; } }, { passive: true });
  c.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(raf); }); c.addEventListener('webglcontextrestored', () => location.reload());
  return { set, warp, intro, land, zen, react(v) { rk = v / 10; } };
})();
