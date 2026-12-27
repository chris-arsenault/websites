// Moving local volume centred on the wick bed. Coordinates in mm, y up.
// Each cell packs velocity, excess temperature, vapour, oxygen deficit,
// suspended carbon and visible aerosol. CPU and WebGPU share the sources,
// obstacle mask, layout, boundary conditions and trilinear transport.
export const X=32, Y=48, Z=16, cell=2.5, bottom=-14;
const layer=X*Y, count=layer*Z;
const stride=8;
const offsets = [1,X,layer];
const inside = [];
for (let z=1; z<Z-1; z++) for (let y=1; y<Y-1; y++) {
  for (let x=1; x<X-1; x++) inside.push(x+y*X+z*layer);
}
const interior = Int32Array.from(inside);

function interpolate(src,x,y,z,out,p) {
  if (x<0 || y<0 || z<0 || x>=X-1 || y>=Y-1 || z>=Z-1) {
    out.fill(0,p,p+stride);
    return;
  }
  const i = ((x|0)+(y|0)*X+(z|0)*layer)*stride;
  x-=x|0; y-=y|0; z-=z|0;
  const a=(1-x)*(1-y), b=x*(1-y), c=(1-x)*y, d=x*y;
  const s=X*stride;
  for(let n=0; n<stride; n++) {
    const k=i+n, j=k+layer*stride;
    out[p+n] = (1-z)*(a*src[k]+b*src[k+8]+c*src[k+s]+d*src[k+s+8])+
      z*(a*src[j]+b*src[j+8]+c*src[j+s]+d*src[j+s+8]);
  }
}

export class Flow {
  constructor() {
    this.data=new Float32Array(count*stride);
    this.next=new Float32Array(this.data.length);
    this.blocked=new Uint32Array(count);
    this.div=new Float32Array(count);
    this.p=new Float32Array(count);
    this.tmp=new Float32Array(count);
    this.origin=78;
    this.probe=new Float32Array(stride);
  }

  sample(x,y,z) {
    interpolate(this.data,x/cell+X/2,(y-this.origin-bottom)/cell,z/cell+Z/2,this.probe,0);
    return this.probe;
  }

  // Impulse along an entire stroke segment, including long, fast swipes.
  // The finite depth of the brush generates shear away from the cursor.
  gust(x0,y0,x1,y1,speed) {
    const dx=x1-x0, dy=y1-y0, length=Math.hypot(dx,dy);
    if (!length) return;
    const magnitude=Math.min(1850,speed*1.55)*Math.min(1,length/12);
    for (let n=0;n<interior.length;n++) {
      const i=interior[n];
      const x=(i%X-X/2)*cell-x0, y=((i/X|0)%Y)*cell+bottom+this.origin-y0;
      const z=((i/layer|0)-Z/2)*cell;
      const t=Math.max(0,Math.min(1,(x*dx+y*dy)/(length*length)));
      const r2=(x-t*dx)**2+(y-t*dy)**2+z*z;
      if (r2>1400 || this.blocked[i]) continue;
      const impulse=magnitude*Math.exp(-r2/280)/length;
      this.data[i*8]+=impulse*dx;
      this.data[i*8+1]+=impulse*dy;
    }
  }

  sources(wax,fires,dt) {
    const src=this.data;
    this.origin=fires.reduce((sum,f)=>sum+f.y,0)/fires.length;
    for (let n=0; n<interior.length; n++) {
      const i=interior[n], p=i*8;
      const x=(i%X-X/2)*cell, y=((i/X|0)%Y)*cell+bottom+this.origin;
      const z=((i/layer|0)-Z/2)*cell;
      this.blocked[i] = y<=wax.at(x,z) || y<=14 && x*x+z*z<144;
      if(this.blocked[i]) { src.fill(0,p,p+8); continue; }
      // Relax to the resolved inner chemistry only within each flame.
      // Outside the reaction sheet these quantities travel with the air.
      for (const f of fires) {
        const h=y-f.source;
        if (!f.lit) {
          if(f.cool<6 && Math.abs(h-11)<2 && (x-f.x-f.wick.dx)**2+(z-f.z-f.wick.dz)**2<12) {
            src[p+3]+=dt*2300*Math.exp(-f.cool/2);
            src[p+7]+=dt*65*Math.exp(-f.cool/1.38);
          }
          continue;
        }
        if (h<4 || h>f.tip+6) continue;
        const center=f.path[Math.min(f.path.length-1,Math.round(h))];
        const r=Math.hypot(x-center.x,z-center.z);
        if (r>10) continue;
        const row=f.a.rows[Math.max(0,Math.round((h-4)*4)-1)];
        let k=0;
        while (k<row.radius.length-1 && row.radius[k]*1000<r) k++;
        const mix=Math.min(1,dt*65)*Math.min(1,(10-r)/4);
        src[p+3]+=mix*(row.temperature[k]-293-src[p+3]);
        src[p+4]+=mix*(row.vapor[k]-src[p+4]);
        src[p+5]+=mix*(.232-row.oxygen[k]-src[p+5]);
        src[p+6]+=mix*(row.soot[k]-src[p+6]);
        if (Math.abs(h-f.tip)<2 && r<3.2) src[p+7]+=dt*20*f.smoke*1e10;
      }
      src[p+1]+=dt*9810*src[p+3]/(293+src[p+3]);
    }
  }

  advance(dt) {
    const a=this.data, b=this.next, mask=this.blocked, div=this.div;
    const decay=Math.exp(-2.1*dt), cooling=Math.exp(-3.5*dt);
    for(let n=0;n<interior.length;n++){
      const i=interior[n], p=i*8;
      if(mask[i]) { b.fill(0,p,p+8); continue; }
      interpolate(a,i%X-a[p]*dt/cell, (i/X|0)%Y-a[p+1]*dt/cell,
        (i/layer|0)-a[p+2]*dt/cell,b,p);
      for(let k=0;k<8;k++) b[p+k]*=k<3 ? decay : cooling;
    }
    // Pressure projection of the advected velocity. Zero normal velocity
    // at solid faces, atmospheric pressure at the outer ghost cells.
    let p=this.p, q=this.tmp;
    p.fill(0);
    for(let n=0;n<interior.length;n++) {
      const i=interior[n], j=i*8;
      div[i]=.5*(b[j+8]-b[j-8]+b[j+X*8+1]-b[j-X*8+1]+b[j+layer*8+2]-b[j-layer*8+2]);
    }
    for(let step=0;step<8;step++){
      for(let n=0;n<interior.length;n++){
        const i=interior[n];
        q[i]=mask[i]?0:(p[i-1]+p[i+1]+p[i-X]+p[i+X]+p[i-layer]+p[i+layer]-div[i])/6;
      }
      [p,q]=[q,p];
    }
    for(let n=0;n<interior.length;n++){
      const i=interior[n];
      if(mask[i]) continue;
      for(let k=0;k<3;k++) {
        const d=offsets[k];
        b[i*8+k]=mask[i+d]||mask[i-d]?0:b[i*8+k]-.5*(p[i+d]-p[i-d]);
      }
    }
    this.data=b;
    this.next=a;
  }
}
