import {X,Y,Z,cell} from './flow.js';

// One invocation per 3D cell. Separate dispatches provide a global
// barrier between advection, divergence, each Jacobi sweep and projection.
const code = `
const nx = ${X}u;
const ny = ${Y}u;
const nz = ${Z}u;
const plane = nx*ny;
struct Cell { velocityHeat:vec4f, species:vec4f }
@group(0) @binding(0) var<storage, read> src:array<Cell>;
@group(0) @binding(1) var<storage, read_write> dst:array<Cell>;
@group(0) @binding(2) var<storage, read> wall:array<u32>;
@group(0) @binding(3) var<storage, read_write> div:array<f32>;
@group(0) @binding(4) var<storage, read_write> p:array<f32>;
@group(0) @binding(5) var<storage, read_write> q:array<f32>;
@group(0) @binding(6) var<uniform> dt:f32;
fn idx(v:vec3u)->u32 {return v.x+v.y*nx+v.z*plane;}
fn outer(v:vec3u)->bool {return any(v==vec3u(0)) || any(v>=vec3u(nx-1,ny-1,nz-1));}
fn blend(a:Cell,b:Cell,t:f32)->Cell {
  return Cell(mix(a.velocityHeat,b.velocityHeat,t),mix(a.species,b.species,t));
}
fn slice(i:u32,f:vec3f)->Cell {
  return blend(blend(src[i],src[i+1],f.x),blend(src[i+nx],src[i+nx+1],f.x),f.y);
}
@compute @workgroup_size(4,4,4)
fn transport(@builtin(global_invocation_id) v:vec3u) {
  let i=idx(v);
  p[i]=0;
  let prev=vec3f(v)-src[i].velocityHeat.xyz*dt/${cell};
  if(outer(v)||wall[i]!=0 || any(prev<vec3f(0))||any(prev>=vec3f(f32(nx-1),f32(ny-1),f32(nz-1)))){
    dst[i]=Cell(vec4f(0),vec4f(0));return;
  }
  let j=idx(vec3u(prev));
  let f=fract(prev);
  let a=blend(slice(j,f),slice(j+plane,f),f.z);
  let damp=exp(-dt*vec4f(2.1,2.1,2.1,3.5));
  dst[i]=Cell(a.velocityHeat*damp,a.species*damp.w);
}
@compute @workgroup_size(4,4,4)
fn divergence(@builtin(global_invocation_id) v:vec3u){
  if(outer(v)){return;}
  let i=idx(v);
  div[i]=0.5*(dst[i+1].velocityHeat.x-dst[i-1].velocityHeat.x+
    dst[i+nx].velocityHeat.y-dst[i-nx].velocityHeat.y+
    dst[i+plane].velocityHeat.z-dst[i-plane].velocityHeat.z);
}
@compute @workgroup_size(4,4,4)
fn pressure(@builtin(global_invocation_id) v:vec3u){
  let i=idx(v);
  if(outer(v)||wall[i]!=0){q[i]=0;return;}
  q[i]=(p[i-1]+p[i+1]+p[i-nx]+p[i+nx]+p[i-plane]+p[i+plane]-div[i])/6;
}
fn component(i:u32,d:u32,u:f32)->f32 {
  return select(u-0.5*(p[i+d]-p[i-d]),0.,wall[i+d]!=0||wall[i-d]!=0);
}
@compute @workgroup_size(4,4,4)
fn project(@builtin(global_invocation_id) v:vec3u){
  let i=idx(v);
  if(outer(v)||wall[i]!=0){return;}
  let u=dst[i].velocityHeat;
  dst[i].velocityHeat=vec4f(component(i,1,u.x),component(i,nx,u.y),component(i,plane,u.z),u.w);
}`;

export async function gpuFlow() {
  const adapter = await navigator.gpu?.requestAdapter();
  if (!adapter) return null;
  const device = await adapter.requestDevice();
  const B=GPUBufferUsage, count=X*Y*Z;
  const buffer=(size,usage)=>device.createBuffer({size,usage});
  const input=buffer(count*32,B.STORAGE|B.COPY_DST);
  const output=buffer(input.size,B.STORAGE|B.COPY_SRC);
  const walls=buffer(count*4,B.STORAGE|B.COPY_DST);
  const time=buffer(4,B.UNIFORM|B.COPY_DST);
  const read=buffer(input.size,B.COPY_DST|B.MAP_READ);
  const [div,p,q]=[0,1,2].map(()=>buffer(count*4,B.STORAGE));
  const module=device.createShaderModule({code});
  const errors=(await module.getCompilationInfo()).messages.filter(m=>m.type==='error');
  if(errors.length) throw Error(errors.map(m=>m.lineNum+' '+m.message).join('\n'));
  const types=['read-only-storage','storage','read-only-storage','storage','storage','storage','uniform'];
  const layout=device.createBindGroupLayout({entries:types.map((type,binding)=>({
    binding,visibility:GPUShaderStage.COMPUTE,buffer:{type}
  }))});
  const groups=[[p,q],[q,p]].map(pair=>device.createBindGroup({layout,entries:
    [input,output,walls,div,...pair,time].map((buffer,binding)=>({binding,resource:{buffer}}))}));
  const pipelineLayout=device.createPipelineLayout({bindGroupLayouts:[layout]});
  const pipelines=await Promise.all(['transport','divergence','pressure','project'].map(entryPoint=>
    device.createComputePipelineAsync({layout:pipelineLayout,compute:{module,entryPoint}})));
  let lost=false;
  device.lost.then(()=>{lost=true;});
  return async (flow,dt)=>{
    if(lost) throw Error('WebGPU device lost');
    device.queue.writeBuffer(input,0,flow.data);
    device.queue.writeBuffer(walls,0,flow.blocked);
    device.queue.writeBuffer(time,0,new Float32Array([dt]));
    const encoder=device.createCommandEncoder();
    const pass=encoder.beginComputePass();
    function run(i,swap=0) {
      pass.setPipeline(pipelines[i]);
      pass.setBindGroup(0,groups[swap]);
      pass.dispatchWorkgroups(X/4,Y/4,Z/4);
    }
    run(0);run(1);
    for(let i=0;i<8;i++) run(2,i%2);
    run(3);
    pass.end();
    encoder.copyBufferToBuffer(output,0,read,0,read.size);
    device.queue.submit([encoder.finish()]);
    await read.mapAsync(GPUMapMode.READ);
    flow.data.set(new Float32Array(read.getMappedRange()));
    read.unmap();
  };
}
