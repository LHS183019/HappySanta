import * as T from 'three'
import {defaults,keys,type Grade} from './grade'
import type { Hunt } from './hunt'

// The world goes through the tape. Composite the lit, antialiased sheet last.
export function tape(renderer:T.WebGLRenderer,grade:Grade=defaults,compare={cut:0},worldScale=()=>1){
  const target=new T.WebGLRenderTarget(1,1,{colorSpace:T.SRGBColorSpace})
  const held=new T.WebGLRenderTarget(1,1,{colorSpace:T.SRGBColorSpace,
    samples:Math.min(renderer.capabilities.maxSamples,4),resolveDepthBuffer:false})
  const size=new T.Vector2()
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const u={
    style:{value:new Float32Array(keys.length)},cut:{value:0},
    page:{value:target.texture},raised:{value:0},picture:{value:target.texture},size:{value:size},time:{value:0},
    penance:{value:0},penanceFront:{value:1}, pressure:{value:0},sweep:{value:0},hold:{value:0},ash:{value:0},
    tracking:{value:1},strength:{value:1}
  }
  const pass=new T.ShaderMaterial({
    uniforms:u,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`,
    fragmentShader:`
      uniform float style[${keys.length}],cut;
      ${keys.map((k,i)=>'#define fx_'+k+' style['+i+']').join('\n')}
      uniform sampler2D picture,page;
      uniform float raised;
      uniform vec2 size;
      uniform float penance, penanceFront, time, pressure, sweep, hold, ash, tracking, strength;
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
        float stress=tracking*pressure*fx_risk;
        vec2 uv=.5+.5*q*(1.+fx_curve*(.05*r-.058));
        // The same advancing edge erodes the HUD dot on the CPU.
        if(penance>0. && fx_warp>0.){
          float depth=penance*(.62+.38*penance);
          float mask=smoothstep(0.,.62,r-penanceFront);
          float t=time*fx_pulse*3.;
          float phase=11.*r-t*2.2+1.6*sin(q.x*4.+q.y*3.+t);
          vec2 drift=vec2(sin(phase+q.y*3.),cos(phase*.78-q.x*4.+t));
          vec2 pull=q*(.052+.028*sin(phase*.57-t));
          uv+=fx_warp*depth*mask*(.048*drift*(1.-.74*abs(q))-pull);
        }
        uv.x+=((4.*fx_shake*strength+stress*1.55)*row+(wave+roll*1.6)*stress*3.5)/size.x;
        uv.y+=tracking*ash*.002*sin(q.x*25.+time*7.)*fx_risk;
        vec2 px=1./size;
        float cell=1.+floor(fx_pixel*11.);
        if(cell>1.)uv=(floor(uv*size/cell)+.5)*cell*px;
        vec2 d=px*vec2(fx_split*(4.4+4.5*r)+stress*2.,0.);
        vec3 center=texture2D(picture,uv).rgb;
        vec3 L=texture2D(picture,uv-d).rgb,R=texture2D(picture,uv+d).rgb;
        vec3 col=mix(center,vec3(L.r,center.g,R.b),strength*min(1.,.19+fx_split*.67+.30*stress));
        if(fx_ghost>0.){
          vec2 echo=vec2((8.+wave*4.)*px.x,px.y);
          col=mix(col,texture2D(picture,uv-echo).rgb,fx_ghost*.45);
        }
        if(fx_glow>0.){
          vec3 light=vec3(0.);
          for(int i=0;i<8;i++){
            float a=float(i)*2.4;
            light+=texture2D(picture,uv+vec2(cos(a),sin(a))*px*(3.+float(i)*1.8)).rgb;
          }
          col+=max(light*.125-.125,vec3(0.))*fx_glow*.63;
        }
        col=pow(max(col,vec3(0.)),vec3(.475))*exp2(fx_exposure*1.55);
        col=(col-.24)*(1.+fx_contrast)+.24;
        float gray=dot(col,vec3(.25,.61,.14));
        col=mix(vec3(gray),col,fx_sat*(1.-.63*hold));
        col*=vec3(1.+.26*fx_warm,1.+.03*fx_warm,1.-.29*fx_warm);
        if(fx_poster>0.||fx_dither>0.){
          float levels=4.+floor(27.*pow(1.-fx_poster,2.));
          vec2 g=floor(uv*size/cell);
          float pat=(mod(g.x+g.y,2.)-.5)*.68+(random(g)-.5)*.65;
          col+=pat*fx_dither*.135;
          col=mix(col,floor(col*levels+.5)/levels,min(1.,fx_poster*2.));
        }
        if(fx_ink>0.){
          vec2 e=px*max(1.35,cell);
          vec3 dx=texture2D(picture,uv+vec2(e.x,0)).rgb-texture2D(picture,uv-vec2(e.x,0)).rgb;
          vec3 dy=texture2D(picture,uv+vec2(0,e.y)).rgb-texture2D(picture,uv-vec2(0,e.y)).rgb;
          col=mix(col,vec3(.012,.018,.026),fx_ink*smoothstep(.01,.13,length(dx)+length(dy)));
        }
        float pen=sin(dot(gl_FragCoord.xy,vec2(1.,.74))+.8*wave);
        float crossLine=sin(dot(gl_FragCoord.xy,vec2(-.8,1.24))+.4*wave);
        col*=1.-fx_hatch*(.47*smoothstep(.52,.98,pen)*(1.-smoothstep(.11,.59,gray))+.44*smoothstep(.64,.99,crossLine)*(1.-smoothstep(.04,.26,gray)));
        float comb=sin(gl_FragCoord.y*3.07+.8*sin(gl_FragCoord.x*.072));
        float pattern=sin(gl_FragCoord.x*2.04+v.y*17.)*sin(gl_FragCoord.y*2.5-v.x*12.);
        col*=.945-.4*fx_edge*r+.146*strength*fx_lines*comb+.147*strength*fx_moire*pattern;
        col+=vec3(.015,.019,.028)+(.185*fx_grain+.045*stress)*(grain-.5)*strength+.03*fx_grain*row;
        col+=r*(vec3(.034,-.01,-.012)*pressure+vec3(.013,.029,.045)*ash);
        col+=vec3(.051,.024,.003)*sweep;
        col+=vec3(.018,.046,.051)*hold;
        if(v.x<cut)col=pow(texture2D(picture,v).rgb,vec3(.454545));
        if(raised>.5){
          float blockSize=v.x<cut?1.:1.+floor(fx_paperPixel*5.);
          vec2 paperUV=(floor(v*size/blockSize)+.5)*blockSize*px;
          vec4 s=texture2D(page,paperUV);
          // Keep MSAA coverage even with a coarsely sampled print.
          vec4 edge=texture2D(page,v);
          if(edge.a<.999||s.a<.999)s=edge;
          vec3 printColor=pow(max(s.rgb/max(.001,s.a),vec3(0.)),vec3(.454545));
          // Bind the receipt to the same film stock without snapping glyphs to the scene grid.
          float weight=v.x<cut?0.:fx_paperStyle;
          vec3 stock=printColor*exp2(fx_exposure*1.55);
          stock=(stock-.24)*(1.+fx_contrast)+.24;
          stock=mix(vec3(dot(stock,vec3(.25,.61,.14))),stock,fx_sat*(1.-.63*hold));
          stock*=vec3(1.+.26*fx_warm,1.+.03*fx_warm,1.-.29*fx_warm);
          float steps=4.+floor(27.*pow(1.-fx_poster,2.));
          stock=mix(stock,floor(stock*steps+.5)/steps,min(1.,fx_poster*2.));
          stock*=.945-.4*fx_edge*r+strength*(.146*fx_lines*comb+.147*fx_moire*pattern);
          stock*=1.-fx_hatch*.34*smoothstep(.52,.98,pen)*(1.-smoothstep(.11,.59,gray));
          stock+=(.185*fx_grain+.045*stress)*(grain-.5)*strength+fx_dither*.07*(random(floor(v*size/cell))-.5);
          stock+=vec3(.018,.046,.051)*hold+vec3(.051,.024,.003)*sweep;
          col=mix(col,mix(printColor,stock,weight),s.a);
        }
        gl_FragColor=vec4(col,1.);
      }`
  })
  scene.add(new T.Mesh(new T.PlaneGeometry(2,2),pass))
  renderer.info.autoReset=false
  let last=0
  return (world:T.Scene,eye:T.PerspectiveCamera,t:number,dt:number,h:Hunt|number,x:number,z:number,still:boolean,foreground?:()=>void,penance=0,reticle?:HTMLElement)=>{
    renderer.info.reset()
    keys.forEach((k,i)=>u.style.value[i]=grade[k]/100)
    u.cut.value=compare.cut
    u.penance.value=penance
    if(penance>0&&grade.warp>0){
      const depth=penance*(.62+.38*penance)
      // Gradual advance, then close the remaining clear centre during the last 21s.
      const finish=Math.max(0,(penance-.72)/.28)
      const front=1.15-(.55+.0087*grade.spread)*depth-.62*finish*finish
      u.penanceFront.value=front
      if(reticle){
        const clear=1-T.MathUtils.smoothstep(-front,0,.62)*Math.min(1,grade.warp/50)
        reticle.style.opacity=String(clear)
        reticle.style.clipPath='circle('+(50*Math.sqrt(clear))+'%)'
      }
    }else if(reticle?.style.opacity){
      reticle.style.removeProperty('opacity')
      reticle.style.removeProperty('clip-path')
    }
    renderer.getDrawingBufferSize(size)
    // Keep the CRT, dither, reticle and all other output coordinates in display pixels.
    const scale=worldScale(),width=Math.max(1,Math.round(size.x*scale)),height=Math.max(1,Math.round(size.y*scale))
    if(target.width!==width||target.height!==height)target.setSize(width,height)
    let aim=0,beats=0
    u.ash.value=u.hold.value=0
    if(typeof h==='number')aim=h
    else{
      const [hunter,,c]=h.girls
      const risk=hunter.action==='chase'||hunter.action==='warn'
      const proximity=hunter.visible?Math.max(0,1-Math.hypot(x-hunter.x,z-hunter.z)/12):0
      aim=risk?.48+.52*proximity:proximity*.32
      beats=h.beats
      u.ash.value=c.visible?1:0
      u.hold.value=h.freeze?1:0
    }
    u.pressure.value+=(aim-u.pressure.value)*(1-Math.exp(-dt*7))
    u.time.value=still?0:t
    u.strength.value=still?.62:1
    u.tracking.value=still?0:1
    u.sweep.value=last!==beats&&beats&&!still?.82:u.sweep.value*Math.exp(-8*dt)
    last=beats
    renderer.setRenderTarget(target)
    renderer.render(world,eye)
    u.raised.value=foreground?1:0
    if(foreground){
      held.setSize(size.x,size.y)
      renderer.setRenderTarget(held)
      const alpha=renderer.getClearAlpha()
      renderer.setClearAlpha(0)
      foreground()
      renderer.setClearAlpha(alpha)
    }
    u.page.value=foreground?held.texture:target.texture
    renderer.setRenderTarget(null)
    renderer.render(scene,camera)
    return u.pressure.value
  }
}
