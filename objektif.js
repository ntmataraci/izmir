import * as T from './vendor/three.module.min.js';

// Sinema merceği. Sahne kayan noktalı (HDR) bir hedefe, gerekirse ekrandan düşük çözünürlükte çizilir;
// sonra sırayla: yarım çözünürlükte temas gölgesi (AO), ışık taşması (bloom), güneş huzmeleri ve
// tam ekran son geçiş (üst ölçekleme, kenar yumuşatma, keskinlik, renk düzeni, ton eşleme).
// Derinlik ters-Z (reverse depth) ya da logaritmik olabilir; pointAt ikisini de çözer.
export function createLens(renderer, camera, lowPower) {
  if (lowPower || !renderer.extensions.has('EXT_color_buffer_float')) return null;
  const reversed = !!renderer.capabilities.reverseDepthBuffer;
  const depth = new T.DepthTexture(1, 1, T.FloatType);
  const target = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthTexture: depth, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
  const half = (type = T.HalfFloatType) => new T.WebGLRenderTarget(1, 1, { type, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
  const aoRT = half(T.UnsignedByteType), rayRT = half();
  const LEVELS = 5, down = Array.from({ length: LEVELS }, () => half()), up = Array.from({ length: LEVELS - 1 }, () => half());

  const ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadScene = new T.Scene();
  const tri = new T.BufferGeometry();
  tri.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  tri.setAttribute('uv', new T.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
  const quad = new T.Mesh(tri); quad.frustumCulled = false; quadScene.add(quad);
  const vs = 'varying vec2 tex; void main(){ tex=uv; gl_Position=vec4(position.xy,0.,1.); }';
  const pass = (uniforms, fragmentShader) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms, vertexShader: vs, fragmentShader, toneMapped: false });
  const px = new T.Vector2(), plane = new T.Vector2(), size = new T.Vector2(), clip = new T.Vector2(camera.near, camera.far);
  const common = {
    frame: { value: target.texture }, depthBuffer: { value: depth }, px: { value: px }, plane: { value: plane },
    clip: { value: clip }, logFar: { value: Math.log2(camera.far + 1) }
  };
  const glsl = `
    uniform sampler2D frame; uniform highp sampler2D depthBuffer; uniform vec2 px,plane,clip; uniform float logFar; varying vec2 tex;
    float noise(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
    float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
    float viewZ(vec2 uv){
      float d=texture2D(depthBuffer,uv).r;
      ${reversed ? 'return clip.x*clip.y/(d*(clip.y-clip.x)+clip.x);' : 'return exp2(d*logFar)-1.;'}
    }
    vec3 pointAt(vec2 uv){ return vec3((uv*2.-1.)*plane,-1.)*viewZ(uv); }`;

  // Temas gölgesi: 10 örnekli sarmal; normal, komşu derinliklerden (kenarda taşmayan yön seçilir).
  const aoMat = pass(common, glsl + `
    void main(){
      vec3 p=pointAt(tex); float dist=-p.z;
      if(dist>85.||dist<.15){ gl_FragColor=vec4(1.); return; }
      vec3 r=pointAt(tex+vec2(px.x,0.))-p,l=p-pointAt(tex-vec2(px.x,0.)),t=pointAt(tex+vec2(0.,px.y))-p,b=p-pointAt(tex-vec2(0.,px.y));
      vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
      float radius=clamp(dist*.08,.32,1.3);
      vec2 span=min(vec2(.12),radius/(dist*2.*plane));
      float th=6.283185*noise(floor(gl_FragCoord.xy)); vec2 dir=vec2(cos(th),sin(th)); float ao=0.;
      for(int i=0;i<10;i++){
        float f=(float(i)+.7)/10.;
        vec3 d=pointAt(clamp(tex+dir*(span*f*f+px*1.4),px,1.-px))-p; float len=max(.0001,length(d));
        ao+=max(0.,dot(d,n)/len-.12)*(1.-smoothstep(.03,radius,len));
        dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
      }
      gl_FragColor=vec4(1.-min(.68,ao*.32)*(1.-smoothstep(45.,85.,dist)));
    }`);

  // Bloom: yalnız eşiği aşan parlaklık; Karis ağırlığı tek piksellik titreşimi keser.
  const src = { value: null }, step = { value: new T.Vector2() }, low = { value: null }, threshold = { value: 1 };
  const brightMat = pass({ ...common, src, step, threshold }, glsl + `
    uniform sampler2D src; uniform vec2 step; uniform float threshold;
    vec3 tap(vec2 o){ vec3 c=min(texture2D(src,tex+o*step).rgb,vec3(24.)); float l=max(c.r,max(c.g,c.b));
      c*=max(0.,l-threshold)/max(l,.001); return c/(1.+luma(c)); }
    void main(){ vec3 c=(tap(vec2(-1.))+tap(vec2(1.,-1.))+tap(vec2(-1.,1.))+tap(vec2(1.)))*.25; gl_FragColor=vec4(c/max(.05,1.-luma(c)),1.); }`);
  const downMat = pass({ src, step }, `uniform sampler2D src; uniform vec2 step; varying vec2 tex;
    void main(){ vec3 c=texture2D(src,tex).rgb*4.; for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.); c+=texture2D(src,tex+o*step).rgb; } gl_FragColor=vec4(c/8.,1.); }`);
  const upMat = pass({ src, step, low }, `uniform sampler2D src,low; uniform vec2 step; varying vec2 tex;
    void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);
      c+=texture2D(low,tex+o*step).rgb*2.; c+=texture2D(low,tex+vec2(i<2?o.x*2.:0.,i<2?0.:o.x*2.)*step).rgb; }
      gl_FragColor=vec4(texture2D(src,tex).rgb+c/12.,1.); }`);

  // Güneş huzmeleri: gökyüzü maskesinden güneşe doğru ışınsal bulanıklık.
  const sun = { value: new T.Vector3() }, sunCol = { value: new T.Color() };
  const rayMat = pass({ ...common, sun }, glsl + `
    uniform vec3 sun;
    void main(){
      vec2 d=(sun.xy-tex)/18.; vec2 uv=tex+d*noise(gl_FragCoord.xy); float s=0.,w=1.;
      for(int i=0;i<18;i++){ vec2 q=(uv-sun.xy)/vec2(plane.y/plane.x,1.);
        s+=w*step(clip.y*.55,viewZ(clamp(uv,0.,1.)))*exp(-dot(q,q)*5.); w*=.94; uv+=d; }
      gl_FragColor=vec4(s/11.);
    }`);

  const look = {
    ao: { value: aoRT.texture }, bloom: { value: up[0].texture }, rays: { value: rayRT.texture },
    bloomAmount: { value: .5 }, rayAmount: { value: 0 }, sun, sunCol,
    lift: { value: new T.Vector3() }, gain: { value: new T.Vector3(1, 1, 1) }, sat: { value: 1.1 }, contrast: { value: 1.05 },
    outPx: { value: new T.Vector2() }, sharp: { value: .3 }, focus: { value: new T.Vector3(0, 0, 0) }, vignette: { value: .16 }
  };
  const finalMat = pass({ ...common, ...look }, glsl + `
    uniform sampler2D ao,bloom,rays; uniform float bloomAmount,rayAmount,sat,contrast,sharp,vignette; uniform vec3 sun,sunCol,lift,gain,focus; uniform vec2 outPx;
    vec3 at(vec2 o){ return texture2D(frame,tex+o*px).rgb; }
    float pl(vec3 c){ return sqrt(luma(c/(1.+c))); }
    void main(){
      // FXAA (HDR'da algısal parlaklıkla) ve kenar olmayan yerde keskinlik.
      vec3 m=at(vec2(0.)),nw=at(vec2(-.5,.5)),ne=at(vec2(.5)),sw=at(vec2(-.5)),se=at(vec2(.5,-.5));
      float lm=pl(m),a=pl(nw),b=pl(ne),d=pl(sw),e=pl(se),lo=min(lm,min(min(a,b),min(d,e))),hi=max(lm,max(max(a,b),max(d,e)));
      vec3 c=m;
      if(hi-lo>max(.03,hi*.11)){
        vec2 dir=vec2(-((a+b)-(d+e)),(a+d)-(b+e)); dir.x=(d+e)-(a+b);
        dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+max((a+b+d+e)*.03,.008)),-6.,6.);
        vec3 A=.5*(at(dir*-.1667)+at(dir*.1667)),B=A*.5+.25*(at(dir*-.5)+at(dir*.5));
        float lb=pl(B),la=pl(A); c=(lb<lo||lb>hi)?A:B;
        // Tek parlak nokta (yıldız, uzak lamba) kenar değildir: yön aranırsa × biçimini alır.
        if(la<lo||la>hi)c=(m+nw+ne+sw+se)*.2;
      }else { vec3 mn=min(m,min(min(nw,ne),min(sw,se))),mx=max(m,max(max(nw,ne),max(sw,se))); c=clamp(m+sharp*(m*4.-nw-ne-sw-se),mn*.8,mx*1.12); }
      float z=viewZ(tex);
      // Alan derinliği yalnız istendiğinde (focus.z>0): fotoğraf ve ara sahneler.
      if(focus.z>0.){
        float blur=clamp((abs(z-focus.x)-focus.y)/max(focus.x,1.),0.,1.)*focus.z;
        if(blur>.04){ vec3 s=c; float w=1.; float th=6.28*noise(gl_FragCoord.xy);
          for(int i=0;i<14;i++){ float r=sqrt((float(i)+.5)/14.); th+=2.39996; vec2 o=vec2(cos(th),sin(th))*r*blur*9.;
            float zz=viewZ(tex+o*px); float k=zz<z-1.&&abs(zz-focus.x)<focus.y?0.:1.; s+=at(o)*k; w+=k; } c=s/w; }
      }
      vec2 q=px*1.; float occ=(texture2D(ao,tex+q).r+texture2D(ao,tex-q).r+texture2D(ao,tex+vec2(q.x,-q.y)).r+texture2D(ao,tex+vec2(-q.x,q.y)).r)*.25;
      // Parlak (doğrudan güneş alan) yüzeyde temas gölgesi zayıflar.
      c*=mix(occ,1.,.45*smoothstep(.6,2.4,luma(c)));
      c+=texture2D(bloom,tex).rgb*bloomAmount;
      if(rayAmount>0.)c+=sunCol*texture2D(rays,tex).r*rayAmount;
      vec2 v=tex*2.-1.; c*=1.-vignette*dot(v,v)*(.55+.45*dot(v,v)*.5);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      c=gl_FragColor.rgb;
      float l=luma(c); c=mix(vec3(l),c,sat);
      c=c*gain+lift*(1.-l)*(1.-l);
      c=clamp(c,0.,1.); c=mix(c,c*c*(3.-2.*c),contrast-1.);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(noise(gl_FragCoord.yx+.37)-.5)*.0065;
    }`);
  finalMat.toneMapped = true;

  const draw = (mat, rt) => { quad.material = mat; renderer.setRenderTarget(rt); renderer.render(quadScene, ortho); };
  let scale = 1, w = 0, h = 0; const v3 = new T.Vector3();
  function resize() {
    renderer.getDrawingBufferSize(size); look.outPx.value.set(1 / size.x, 1 / size.y);
    const s = scale * Math.min(1, Math.sqrt(2600000 / (size.x * size.y)));
    const nw = Math.max(16, Math.round(size.x * s)), nh = Math.max(16, Math.round(size.y * s));
    if (nw === w && nh === h) return;
    w = nw; h = nh; target.setSize(w, h); px.set(1 / w, 1 / h);
    aoRT.setSize(w >> 1, h >> 1); rayRT.setSize(Math.max(8, w >> 2), Math.max(8, h >> 2));
    down.forEach((r, i) => r.setSize(Math.max(2, w >> i + 1), Math.max(2, h >> i + 1)));
    up.forEach((r, i) => r.setSize(Math.max(2, w >> i + 1), Math.max(2, h >> i + 1)));
  }
  // Gökyüzü bilgisinden ruh hali: altın saatte sıcak ışık + mor gölge, gece mavi gölge + güçlü ışık taşması.
  function mood(sky, cam) {
    const u = sky?.material?.uniforms; if (!u) { look.rayAmount.value = 0; return; }
    const night = u.zenith.value.r + u.zenith.value.g + u.zenith.value.b < .35, cloud = u.overcast.value;
    const warm = night ? 0 : T.MathUtils.clamp((u.sunCol.value.r - u.sunCol.value.b) * 1.25, 0, 1) * (1 - cloud);
    look.bloomAmount.value = night ? .62 : .2 + .16 * warm; threshold.value = night ? .75 : 1.6;
    look.sat.value = 1.08 + .07 * warm - .08 * cloud; look.contrast.value = night ? 1.06 : 1.1;
    look.lift.value.set(.008 + .010 * warm, .008 + .003 * warm, night ? .022 : .012 + .008 * warm);
    look.gain.value.set(1 + .035 * warm, 1, night ? 1.03 : 1 - .03 * warm);
    v3.copy(u.sunDir.value).multiplyScalar(1000).add(cam.position).project(cam);
    const facing = v3.set(v3.x, v3.y, 0) && u.sunDir.value.dot(cam.getWorldDirection(new T.Vector3()));
    v3.copy(u.sunDir.value).multiplyScalar(1000).add(cam.position).project(cam);
    sun.value.set(v3.x * .5 + .5, v3.y * .5 + .5, 0); sunCol.value.copy(u.sunCol.value);
    const edge = Math.max(Math.abs(v3.x), Math.abs(v3.y));
    look.rayAmount.value = facing > 0 && edge < 1.8 ? (night ? .05 : .32 + .4 * warm) * (1 - cloud) * (1 - T.MathUtils.smoothstep(edge, 1, 1.8)) : 0;
  }
  const lens = (scene, cam = camera, sky = lens.sky) => {
    resize();
    clip.set(cam.near, cam.far); common.logFar.value = Math.log2(cam.far + 1);
    plane.set(1 / cam.projectionMatrix.elements[0], 1 / cam.projectionMatrix.elements[5]);
    renderer.setRenderTarget(target); renderer.render(scene, cam);
    mood(sky, cam);
    const auto = renderer.shadowMap.autoUpdate, need = renderer.shadowMap.needsUpdate; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = false;
    draw(aoMat, aoRT);
    src.value = target.texture; step.value.set(px.x, px.y); draw(brightMat, down[0]);
    for (let i = 1; i < LEVELS; i++) { src.value = down[i - 1].texture; step.value.set(1 / down[i - 1].width, 1 / down[i - 1].height); draw(downMat, down[i]); }
    for (let i = LEVELS - 2; i >= 0; i--) { src.value = down[i].texture; low.value = (i === LEVELS - 2 ? down[LEVELS - 1] : up[i + 1]).texture; step.value.set(.5 / low.value.image.width, .5 / low.value.image.height); draw(upMat, up[i]); }
    if (look.rayAmount.value > 0) draw(rayMat, rayRT);
    draw(finalMat, null);
    renderer.shadowMap.autoUpdate = auto; renderer.shadowMap.needsUpdate = need;
  };
  lens.sky = null;
  // focus(m, aralık, güç): güç 0 → kapalı
  lens.setFocus = (dist = 0, range = 4, strength = 0) => look.focus.value.set(dist, range, strength);
  Object.defineProperty(lens, 'scale', { get: () => scale, set: v => { scale = T.MathUtils.clamp(v, .4, 1); look.sharp.value = .16 + .3 * (1 - scale); } });
  lens.look = look; lens.min = .62;
  return lens;
}
