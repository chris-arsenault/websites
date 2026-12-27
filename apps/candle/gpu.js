import {X,Y,Z,cell,sweeps,relaxation,substeps} from './flow.js';

// One invocation per 3D cell, following Flow.solve(). Separate dispatches
// provide a global barrier between sources, advection, buoyancy, each
// colour of the pressure solve and projection.
const code = `
const nx = ${X}u;
const ny = ${Y}u;
const nz = ${Z}u;
const plane = nx*ny;
const size = vec3u(nx,ny,nz);
const offsets = vec3u(1u,nx,plane);
struct Cell { velocityHeat:vec4f, species:vec4f }
struct Feed { flame:vec4f, weight:f32, heat:f32, aerosol:f32, unused:f32 }
@group(0) @binding(0) var<storage, read_write> src:array<Cell>;
@group(0) @binding(1) var<storage, read_write> dst:array<Cell>;
@group(0) @binding(2) var<storage, read> wall:array<u32>;
@group(0) @binding(3) var<storage, read_write> div:array<f32>;
@group(0) @binding(4) var<storage, read_write> p:array<f32>;
@group(0) @binding(5) var<storage, read> feed:array<Feed>;
@group(0) @binding(6) var<uniform> dt:f32;
@group(0) @binding(7) var<storage, read_write> travel:array<vec4f>;
fn idx(v:vec3u)->u32 {return v.x+v.y*nx+v.z*plane;}
fn outer(v:vec3u)->bool {return any(v==vec3u(0)) || any(v>=size-1);}
fn within(x:vec3f)->bool {return all(x>=vec3f(0)) && all(x<vec3f(size-1));}
// The face above v along one axis borders at least one interior cell.
fn face(v:vec3u,k:u32)->bool {
  for(var n=0u;n<3u;n++) {
    if(v[n]>=size[n]-1 || (n!=k && v[n]==0)) {return false;}
  }
  let i=idx(v);
  return wall[i]==0 && wall[i+offsets[k]]==0;
}
fn velocity(at:vec3f,k:u32)->f32 {
  var x=at;
  x[k]-=.5;
  if(!within(x)) {return 0;}
  let i=idx(vec3u(x));
  let f=fract(x);
  let near=mix(mix(src[i].velocityHeat[k],src[i+1].velocityHeat[k],f.x),
    mix(src[i+nx].velocityHeat[k],src[i+nx+1].velocityHeat[k],f.x),f.y);
  let j=i+plane;
  let far=mix(mix(src[j].velocityHeat[k],src[j+1].velocityHeat[k],f.x),
    mix(src[j+nx].velocityHeat[k],src[j+nx+1].velocityHeat[k],f.x),f.y);
  return mix(near,far,f.z);
}
fn stream(x:vec3f)->vec3f {return vec3f(velocity(x,0),velocity(x,1),velocity(x,2));}
fn blend(a:Cell,b:Cell,t:f32)->Cell {
  return Cell(mix(a.velocityHeat,b.velocityHeat,t),mix(a.species,b.species,t));
}
fn slice(i:u32,f:vec3f)->Cell {
  return blend(blend(src[i],src[i+1],f.x),blend(src[i+nx],src[i+nx+1],f.x),f.y);
}
@compute @workgroup_size(4,4,4)
fn release(@builtin(global_invocation_id) v:vec3u) {
  if(outer(v)) {return;}
  let i=idx(v);
  let f=feed[i];
  let t=1-exp(-65*dt*min(1,f.weight));
  let c=src[i];
  src[i].velocityHeat.w=mix(c.velocityHeat.w,f.flame.x,t)+dt*f.heat;
  src[i].species=vec4f(mix(c.species.xyz,f.flame.yzw,t),c.species.w+dt*f.aerosol);
}
// Midpoint backtrace from each cell centre, in cells.
@compute @workgroup_size(4,4,4)
fn trace(@builtin(global_invocation_id) v:vec3u) {
  if(outer(v)) {return;}
  let x=vec3f(v);
  let s=dt/${cell};
  travel[idx(v)]=vec4f(s*stream(x-.5*s*stream(x)),0);
}
@compute @workgroup_size(4,4,4)
fn transport(@builtin(global_invocation_id) v:vec3u) {
  let i=idx(v);
  let x=vec3f(v);
  let damp=exp(-dt*vec2f(2.1,3.5));
  var c=Cell(vec4f(0),vec4f(0));
  if(!outer(v) && wall[i]==0) {
    let q=x-travel[i].xyz;
    if(within(q)) {
      let j=idx(vec3u(q));
      let f=fract(q);
      let a=blend(slice(j,f),slice(j+plane,f),f.z);
      c.velocityHeat.w=a.velocityHeat.w*damp.y;
      c.species=a.species*damp.y;
    }
  }
  for(var k=0u;k<3u;k++) {
    if(face(v,k)) {
      var y=x;
      y[k]+=.5;
      // The face lies midway between two centres. At the open boundary
      // the ghost cell has no path, so use the interior neighbour.
      let m=select(i,i+offsets[k],v[k]==0);
      let n=select(i+offsets[k],i,v[k]+2==size[k]);
      c.velocityHeat[k]=velocity(y-.5*(travel[m].xyz+travel[n].xyz),k)*damp.x;
    }
  }
  dst[i]=c;
}
@compute @workgroup_size(4,4,4)
fn buoyancy(@builtin(global_invocation_id) v:vec3u) {
  if(!face(v,1)) {return;}
  let i=idx(v);
  let T=.5*(dst[i].velocityHeat.w+dst[i+nx].velocityHeat.w);
  dst[i].velocityHeat.y+=dt*9810*T/(293+T);
}
@compute @workgroup_size(4,4,4)
fn divergence(@builtin(global_invocation_id) v:vec3u){
  if(outer(v)){return;}
  let i=idx(v);
  div[i]=dst[i].velocityHeat.x-dst[i-1].velocityHeat.x+
    dst[i].velocityHeat.y-dst[i-nx].velocityHeat.y+
    dst[i].velocityHeat.z-dst[i-plane].velocityHeat.z;
  if(wall[i]!=0) {p[i]=0;}
}
fn relax(v:vec3u,color:u32) {
  let i=idx(v);
  if(((v.x+v.y+v.z)&1)!=color || outer(v) || wall[i]!=0) {return;}
  let open=6-wall[i-1]-wall[i+1]-wall[i-nx]-wall[i+nx]-wall[i-plane]-wall[i+plane];
  if(open==0) {return;}
  let sum=p[i-1]+p[i+1]+p[i-nx]+p[i+nx]+p[i-plane]+p[i+plane];
  p[i]+=${relaxation}*((sum-div[i])/f32(open)-p[i]);
}
@compute @workgroup_size(4,4,4)
fn even(@builtin(global_invocation_id) v:vec3u) {relax(v,0);}
@compute @workgroup_size(4,4,4)
fn odd(@builtin(global_invocation_id) v:vec3u) {relax(v,1);}
@compute @workgroup_size(4,4,4)
fn project(@builtin(global_invocation_id) v:vec3u){
  let i=idx(v);
  for(var k=0u;k<3u;k++) {
    if(face(v,k)) {dst[i].velocityHeat[k]-=p[i+offsets[k]]-p[i];}
  }
}`;

export async function gpuFlow() {
  const adapter = await navigator.gpu?.requestAdapter();
  if (!adapter) return null;
  const device = await adapter.requestDevice();
  const B=GPUBufferUsage, count=X*Y*Z;
  const buffer=(size,usage)=>device.createBuffer({size,usage});
  const cells=[0,1].map(()=>buffer(count*32,B.STORAGE|B.COPY_SRC|B.COPY_DST));
  const feed=buffer(count*32,B.STORAGE|B.COPY_DST);
  const walls=buffer(count*4,B.STORAGE|B.COPY_DST);
  const time=buffer(4,B.UNIFORM|B.COPY_DST);
  const read=buffer(count*32,B.COPY_DST|B.MAP_READ);
  const travel=buffer(count*16,B.STORAGE);
  const div=buffer(count*4,B.STORAGE), p=buffer(count*4,B.STORAGE|B.COPY_DST);
  const module=device.createShaderModule({code});
  const errors=(await module.getCompilationInfo()).messages.filter(m=>m.type==='error');
  if(errors.length) throw Error(errors.map(m=>m.lineNum+' '+m.message).join('\n'));
  const types=['storage','storage','read-only-storage','storage','storage','read-only-storage','uniform','storage'];
  const layout=device.createBindGroupLayout({entries:types.map((type,binding)=>({
    binding,visibility:GPUShaderStage.COMPUTE,buffer:{type}
  }))});
  const groups=[cells,[cells[1],cells[0]]].map(pair=>device.createBindGroup({layout,entries:
    [...pair,walls,div,p,feed,time,travel].map((buffer,binding)=>({binding,resource:{buffer}}))}));
  const pipelineLayout=device.createPipelineLayout({bindGroupLayouts:[layout]});
  const [release,trace,transport,buoyancy,divergence,even,odd,project]=await Promise.all(
    ['release','trace','transport','buoyancy','divergence','even','odd','project'].map(entryPoint=>
      device.createComputePipelineAsync({layout:pipelineLayout,compute:{module,entryPoint}})));
  let lost=false, last;
  device.lost.then(()=>{lost=true;});
  return async (flow,dt)=>{
    if(lost) throw Error('WebGPU device lost');
    const steps=substeps(dt);
    device.queue.writeBuffer(cells[0],0,flow.data);
    device.queue.writeBuffer(walls,0,flow.blocked);
    device.queue.writeBuffer(feed,0,flow.feed);
    device.queue.writeBuffer(time,0,new Float32Array([dt/steps]));
    const encoder=device.createCommandEncoder();
    // Pressure carries over between steps of the same air only.
    if(last!==flow) encoder.clearBuffer(p);
    last=flow;
    const pass=encoder.beginComputePass();
    function run(pipeline) {
      pass.setPipeline(pipeline);
      pass.dispatchWorkgroups(X/4,Y/4,Z/4);
    }
    for(let n=0;n<steps;n++) {
      pass.setBindGroup(0,groups[n%2]);
      for(const stage of [release,trace,transport,buoyancy,divergence]) run(stage);
      for(let i=0;i<sweeps;i++) { run(even); run(odd); }
      run(project);
    }
    pass.end();
    encoder.copyBufferToBuffer(cells[steps%2],0,read,0,read.size);
    device.queue.submit([encoder.finish()]);
    await read.mapAsync(GPUMapMode.READ);
    flow.data.set(new Float32Array(read.getMappedRange()));
    read.unmap();
  };
}
