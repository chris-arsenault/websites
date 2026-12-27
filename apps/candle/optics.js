// Shade only the strip occupied by the plume. The scene's existing screen
// blend adds its light and handles occlusion by the wax and wick.
const vertex = `#version 300 es
layout(location=0) in vec4 slice;
uniform vec4 bounds;
out vec2 sampleAt;
void main() {
  gl_Position = vec4(2.0*(slice.xy-bounds.xy)/bounds.zw-1.0,0.0,1.0);
  sampleAt = slice.zw;
}`;

const fragment = `#version 300 es
precision highp float;
in vec2 sampleAt;
uniform highp sampler2D lowRate, highRate;
uniform float fraction;
uniform vec2 rows;
uniform bool aerosol;
out vec4 light;
void main() {
  if (aerosol) {
    float density = sampleAt.y*exp(-0.5*sampleAt.x*sampleAt.x);
    light = vec4(vec3(197,195,192)*(density/255.0),1.0);
  } else {
    vec2 uv = (vec2(abs(sampleAt.x),sampleAt.y)+0.5)/vec2(textureSize(lowRate,0));
    vec3 radiance = mix(texture(lowRate,uv).rgb,texture(highRate,uv).rgb,fraction);
    float h = max(0.0,rows.x + sampleAt.y*rows.y)/0.95;
    float base = 1.0-exp(-h*h);
    light = vec4(sqrt(max(vec3(0),1.0-exp(-base*radiance))),1.0);
  }
}`;

function renderer(gl) {
  const program = gl.createProgram();
  for (const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader,code);
    gl.compileShader(shader);
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const uniform = name => gl.getUniformLocation(program,name);
  const rows = uniform('rows');
  const bounds = uniform('bounds'), fraction = uniform('fraction'), aerosol = uniform('aerosol');
  gl.uniform1i(uniform('highRate'),1);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);
  gl.blendFunc(gl.ONE,gl.ONE);
  gl.enable(gl.BLEND);
  gl.disable(gl.DITHER);
  // Keep the optical tables in linear light until after interpolation.
  const textures = new WeakMap();
  function bind(unit,profile) {
    gl.activeTexture(unit);
    if (textures.has(profile)) {
      gl.bindTexture(gl.TEXTURE_2D,textures.get(profile));
      return;
    }
    const texture = gl.createTexture();
    textures.set(profile,texture);
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB16F,profile.width,profile.height,0,gl.RGB,gl.FLOAT,profile.data);
  }

  return (ctx,strips,count,left,right,mix) => {
    if (count<2) return;
    let min=Infinity, max=-Infinity;
    for (const points of strips) {
      for (let i=0;i<count*8;i+=8) {
        min=Math.min(min,points[i]);
        max=Math.max(max,points[i+4]);
      }
    }
    const {a,d,e,f}=ctx.getTransform();
    const bottom=Math.max(strips[0][1],(f-ctx.canvas.height)/d);
    const top=Math.min(strips[0][(count-1)*8+1],f/d);
    min=Math.max(min,-e/a);
    max=Math.min(max,(ctx.canvas.width-e)/a);
    if(top<=bottom || max<=min) return;
    // Supersample the light locally on smaller screens and follow the
    // backing pixels through zoom, without supersampling the whole room.
    const density=Math.max(9,a,d);
    const w=Math.min(1536,Math.ceil((max-min)*density));
    const h=Math.min(2048,Math.ceil((top-bottom)*density));
    // Grow in blocks so gusts don't reallocate the drawing buffer each frame.
    const canvas=gl.canvas;
    if(w>canvas.width) canvas.width=Math.ceil(w/128)*128;
    if(h>canvas.height) canvas.height=Math.ceil(h/128)*128;
    gl.viewport(0,0,w,h);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform4f(bounds,min,bottom,max-min,top-bottom);
    gl.uniform1i(aerosol,!left);
    if(left) {
      bind(gl.TEXTURE0,left);
      bind(gl.TEXTURE1,right);
      gl.uniform1f(fraction,mix);
      gl.uniform2f(rows,left.start-4,left.step);
    }
    for(const points of strips) {
      gl.bufferData(gl.ARRAY_BUFFER,points,gl.STREAM_DRAW,0,count*8);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,count*2);
    }
    ctx.drawImage(canvas,0,canvas.height-h,w,h,min,-top,max-min,top-bottom);
  };
}

export let illuminate;
const canvas=document.createElement('canvas');
function init() {
  try {
    const gl=canvas.getContext('webgl2',{failIfMajorPerformanceCaveat:true,alpha:false,antialias:false,depth:false,stencil:false});
    if(!gl) return;
    // Some browsers still offer software GL despite the performance hint.
    // Copying its framebuffer into the scene is slower than direct painting.
    const info=gl.getExtension('WEBGL_debug_renderer_info');
    if(info && /SwiftShader|llvmpipe|softpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))) return;
    illuminate=renderer(gl);
  } catch(error) {
    console.warn('Using Canvas optics',error);
  }
}
canvas.addEventListener('webglcontextlost',event=>{
  event.preventDefault();
  illuminate=undefined;
});
canvas.addEventListener('webglcontextrestored',init);
init();
