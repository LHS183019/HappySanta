import * as T from 'three'
import type { Hunt } from './hunt'

// Only the camera feed passes through the tape. Render the near-field paper
// afterwards at normal contrast so the ink stays readable on a narrow screen.
export function tape(renderer:T.WebGLRenderer){
  const target=new T.WebGLRenderTarget(1,1,{colorSpace:T.SRGBColorSpace})
  const size=new T.Vector2()
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const u={
    picture:{value:target.texture},size:{value:size},time:{value:0},
    pressure:{value:0},sweep:{value:0},hold:{value:0},ash:{value:0},
    tracking:{value:1},strength:{value:1}
  }
  const pass=new T.ShaderMaterial({
    uniforms:u,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`,
    fragmentShader:`
      uniform sampler2D picture;
      uniform vec2 size;
      uniform float time, pressure, sweep, hold, ash, tracking, strength;
      varying vec2 v;
      float random(vec2 p){
        vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      void main(){
        vec2 q=2.*v-1.;
        float r=dot(q,q);
        float tick=floor(time*21.);
        float grain=random(floor(gl_FragCoord.xy)+tick);
        float y=floor(v.y*size.y*.32);
        float row=random(vec2(y,tick))-.5;
        float wave=sin(83.*v.y+time*11.)*.35+sin(17.*v.y+time*6.)*.7;
        float roll=exp(-130.*pow(abs(fract(v.y-time*.31)-.5),2.));
        float stress=tracking*pressure;
        vec2 uv=.5+.493*q*(1.+.012*r);
        uv.x+=((.34*strength+stress*2.)*row+(wave+roll*1.6)*stress*3.5)/size.x;
        uv.y+=tracking*ash*.002*sin(q.x*25.+time*7.);
        vec2 px=1./size;
        vec2 d=px*vec2(.74+strength*.43+stress*1.94,.19);
        vec3 center=texture2D(picture,uv).rgb;
        vec3 L=texture2D(picture,uv-d).rgb,R=texture2D(picture,uv+d).rgb;
        vec3 blur=texture2D(picture,uv+vec2(0.,px.y)).rgb+texture2D(picture,uv-vec2(0.,px.y)).rgb;
        vec3 col=.44*center+.105*blur+.095*(L+R)+.16*vec3(L.r,center.g,R.b);
        col=mix(center,col,strength);
        col=pow(max(col,vec3(0.)),vec3(.475));
        float gray=dot(col,vec3(.25,.61,.14));
        col=mix(col,vec3(gray),.11+.57*hold);
        float comb=sin(gl_FragCoord.y*3.07+.8*sin(gl_FragCoord.x*.072));
        float pattern=sin(gl_FragCoord.x*2.04+v.y*17.)*sin(gl_FragCoord.y*2.5-v.x*12.);
        col*=.945-.14*r+.035*strength*comb+.022*strength*pattern;
        col+=vec3(.015,.019,.028)+(.052+.059*stress)*(grain-.5)*strength+.008*row;
        col+=r*(vec3(.034,-.01,-.012)*pressure+vec3(.013,.029,.045)*ash);
        col+=vec3(.051,.024,.003)*sweep;
        col+=vec3(.018,.046,.051)*hold;
        gl_FragColor=vec4(col,1.);
      }`
  })
  scene.add(new T.Mesh(new T.PlaneGeometry(2,2),pass))
  renderer.info.autoReset=false
  let last=0
  return (world:T.Scene,eye:T.PerspectiveCamera,t:number,dt:number,h:Hunt,x:number,z:number,still:boolean)=>{
    renderer.info.reset()
    renderer.getDrawingBufferSize(size)
    if(target.width!==size.x||target.height!==size.y)target.setSize(size.x,size.y)
    const [hunter,,c]=h.girls
    const risk=hunter.action==='chase'||hunter.action==='warn'
    const proximity=hunter.visible?Math.max(0,1-Math.hypot(x-hunter.x,z-hunter.z)/12):0
    const aim=risk?.48+.52*proximity:proximity*.32
    u.pressure.value+=(aim-u.pressure.value)*(1-Math.exp(-dt*7))
    u.time.value=still?0:t
    u.strength.value=still?.62:1
    u.tracking.value=still?0:1
    u.ash.value=c.visible?1:0
    u.hold.value=h.freeze?1:0
    u.sweep.value=last!==h.beats&&h.beats&&!still?.82:u.sweep.value*Math.exp(-8*dt)
    last=h.beats
    renderer.setRenderTarget(target)
    renderer.render(world,eye)
    renderer.setRenderTarget(null)
    renderer.render(scene,camera)
    return u.pressure.value
  }
}
