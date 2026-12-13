import * as T from './vendor/three.module.min.js';

// Renk ve logaritmik derinlik aynı kareden gelir. Yüzeyler arasındaki
// kısa mesafeli gölgeleri göz uzayında hesapla, sonra tek kez ton eşle.
export function createLens(renderer,camera,lowPower){
  if(lowPower || !renderer.extensions.has('EXT_color_buffer_float'))return null;
  const target=new T.WebGLRenderTarget(1,1,{
    type:T.HalfFloatType,depthTexture:new T.DepthTexture(1,1),
    minFilter:T.LinearFilter,magFilter:T.LinearFilter
  });
  const px=new T.Vector2(), size=new T.Vector2(),plane=new T.Vector2();
  const screen=new T.Scene(), ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const shader=new T.ShaderMaterial({
    depthTest:false,depthWrite:false,
    uniforms:{
      frame:{value:target.texture},depthBuffer:{value:target.depthTexture},
      logFar:{value:Math.log2(camera.far+1)},px:{value:px},plane:{value:plane}
    },
    vertexShader:`varying vec2 tex;
      void main(){tex=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      uniform sampler2D frame,depthBuffer;
      uniform vec2 px,plane;
      uniform float logFar;
      varying vec2 tex;
      float noise(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
      vec3 pointAt(vec2 uv){
        float z=exp2(texture2D(depthBuffer,uv).r*logFar)-1.;
        return vec3((uv*2.-1.)*plane,-1.)*z;
      }
      float occlusion(vec3 p){
        vec3 n=normalize(cross(dFdx(p),dFdy(p)));
        float dist=-p.z;
        if(dist>90.||dist<.15)return 0.;
        float radius=clamp(dist*.075,.28,1.05);
        vec2 span=min(vec2(.09),radius/(dist*2.*plane));
        float theta=6.283185*noise(floor(gl_FragCoord.xy));
        vec2 dir=vec2(cos(theta),sin(theta));
        float ao=0.;
        for(int i=0;i<14;i++){
          float f=(float(i)+1.)/14.;
          vec2 pos=tex+dir*(span*f*f+px*1.5);
          vec3 delta=pointAt(clamp(pos,px,1.-px))-p;
          float len=max(.0001,length(delta));
          float horizon=max(0.,dot(delta,n)/len-.11);
          ao+=horizon*(1.-smoothstep(.03,radius,len));
          dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
        }
        return min(.56,ao*.196)*(1.-smoothstep(38.,90.,dist));
      }
      float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
      void main(){
        vec3 p=pointAt(tex);
        float ao=occlusion(p);
        vec3 c=texture2D(frame,tex).rgb;
        vec3 l=texture2D(frame,tex-vec2(px.x,0.)).rgb;
        vec3 r=texture2D(frame,tex+vec2(px.x,0.)).rgb;
        vec3 t=texture2D(frame,tex+vec2(0.,px.y)).rgb;
        vec3 b=texture2D(frame,tex-vec2(0.,px.y)).rgb;
        // Eğimli kenar boyunca süzme. Düz yüzeylerde ince dokuyu koru.
        vec2 edge=vec2(luma(t-b),luma(l-r));
        float contrast=length(edge);
        vec2 stepUV=.62*px*edge/max(.001,contrast);
        vec3 aa=(texture2D(frame,tex+stepUV).rgb+texture2D(frame,tex-stepUV).rgb)*.5;
        c=mix(c,aa,.64*smoothstep(.085,.5,contrast));
        c=max(vec3(0.),c+.08*(c-.25*(t+b+l+r)));
        c*=1.-ao;
        vec2 v=tex*2.-1.;
        c*=1.-.098*dot(v,v);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        gl_FragColor.rgb=mix(vec3(luma(gl_FragColor.rgb)),gl_FragColor.rgb,1.045);
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(noise(gl_FragCoord.yx)-.5)*.009;
      }`
  });
  screen.add(new T.Mesh(new T.PlaneGeometry(2,2),shader));
  return scene=>{
    renderer.getDrawingBufferSize(size);
    const scale=Math.min(1,Math.sqrt(2600000/(size.x*size.y)));
    target.setSize(Math.round(size.x*scale),Math.round(size.y*scale));
    px.set(1/target.width,1/target.height);
    plane.set(1/camera.projectionMatrix.elements[0],1/camera.projectionMatrix.elements[5]);
    renderer.setRenderTarget(target);
    renderer.render(scene,camera);
    renderer.setRenderTarget(null);
    renderer.render(screen,ortho);
  };
}
