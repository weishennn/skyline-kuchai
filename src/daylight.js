// Depth-aware contact shading shared by the overhead, angled and first-person
// cameras. Reconstruct points in camera space so the radius stays in cm.
import * as T from 'three'

export function daylight(renderer, mobile = false) {
  if (!renderer) return () => {}
  const target = new T.WebGLRenderTarget(1, 1, {
    samples: Math.min(mobile ? 2 : 4, renderer.capabilities.maxSamples),
    colorSpace: T.SRGBColorSpace,
    depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
  })
  const uniforms = {
    picture: { value: target.texture },
    distances: { value: target.depthTexture },
    inverse: { value: new T.Matrix4() },
    pixel: { value: new T.Vector2() },
    projection: { value: new T.Vector2() },
    perspective: { value: false },
  }
  const material = new T.ShaderMaterial({
    uniforms,
    defines: { AO_TAPS: mobile ? 16 : 24 },
    depthTest: false,
    depthWrite: false,
    vertexShader: `varying vec2 v;
      void main(){
        v=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader: `
    varying vec2 v;
    uniform sampler2D picture,distances;
    uniform mat4 inverse;
    uniform vec2 pixel,projection;
    uniform bool perspective;
    vec3 cameraPoint(vec2 uv,float depth){
      vec4 p=inverse*vec4(vec3(uv,depth)*2.-1.,1.);
      return p.xyz/p.w;
    }
    vec3 point(vec2 uv){
      return cameraPoint(uv,texture2D(distances,uv).r);
    }
    // A one-sided difference near silhouettes avoids pulling foreground
    // normals towards the background, especially on narrow chair legs.
    vec3 tangentAt(vec3 p,vec2 offset){
      vec3 a=point(v+offset)-p, b=p-point(v-offset);
      return abs(a.z)<abs(b.z)?a:b;
    }
    void main(){
      vec4 image=texture2D(picture,v);
      float depth=texture2D(distances,v).r;
      if(depth<.999996&&image.a>.96){
        vec3 p=cameraPoint(v,depth);
        vec3 normal=normalize(cross(tangentAt(p,vec2(pixel.x,0.)),tangentAt(p,vec2(0.,pixel.y))));
        float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        vec2 ray=vec2(sin(jitter*6.283),cos(jitter*6.283));
        vec2 reach=projection*(perspective?1./max(60.,-p.z):1.);
        float occ=0.;
        for(int k=0;k<AO_TAPS;k++){
          float fraction=(float(k)+jitter)/float(AO_TAPS);
          float r=1.1+37.*fraction*fraction;
          vec2 where=v+ray*reach*r;
          vec3 delta=point(where)-p;
          float len=length(delta);
          float alignment=dot(delta,normal)/(len+.15);
          float shade=max(0.,alignment-.065);
          occ+=shade*(1.-smoothstep(3.,68.,len));
          ray=mat2(-.737369,-.675490,.675490,-.737369)*ray;
        }
        float visibility=exp(-occ*(2.688/float(AO_TAPS)));
        image.rgb*=visibility;
        image.rgb=pow(max(image.rgb,vec3(0.)), vec3(1.047))*1.045;
        // Soft shoulder on bright surfaces. Preserve the dark walnut grain.
        image.rgb-=max(vec3(0.),image.rgb-.74)*.16;
        image.rgb*=1.-.096*dot(v-.5,v-.5);
      }
      if(image.a>0.) image.rgb/=image.a;
      gl_FragColor=image;
      #include <colorspace_fragment>
      gl_FragColor.rgb*=gl_FragColor.a;
    }`,
  })
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const screen = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  screen.frustumCulled = false
  scene.add(screen)
  return (world, view) => {
    const { width, height } = renderer.domElement
    if (target.width !== width || target.height !== height) target.setSize(width, height)
    uniforms.pixel.value.set(1 / width, 1 / height)
    uniforms.inverse.value.copy(view.projectionMatrixInverse)
    uniforms.projection.value.set(
      view.projectionMatrix.elements[0] / 2,
      view.projectionMatrix.elements[5] / 2,
    )
    uniforms.perspective.value = !!view.isPerspectiveCamera
    renderer.setRenderTarget(target)
    renderer.render(world, view)
    renderer.setRenderTarget(null)
    renderer.render(scene, camera)
  }
}
