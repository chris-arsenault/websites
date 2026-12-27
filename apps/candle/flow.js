// Moving local volume centred on the wick bed. Coordinates in mm, y up.
// Each cell packs velocity, excess temperature, vapour, oxygen deficit,
// suspended carbon and visible aerosol. Velocity components sit on the
// upper x, y and z faces of the cell and everything else at its centre,
// so the pressure solve sees the same divergence that it removes. CPU and
// WebGPU share the sources, obstacle mask, layout and numerical scheme.
export const X=32, Y=48, Z=16, cell=2.5, bottom=-14;
export const substep=1/60, sweeps=8, relaxation=1.6;
const layer=X*Y, count=layer*Z;
const stride=8;
const offsets = [1,X,layer];
const inside = [];
for (let z=1; z<Z-1; z++) for (let y=1; y<Y-1; y++) {
  for (let x=1; x<X-1; x++) inside.push(x+y*X+z*layer);
}
const interior = Int32Array.from(inside);
const ghost = new Uint8Array(count).fill(1);
for (const i of inside) ghost[i]=0;
const colors = [0,1].map(c=>interior.filter(i=>((i%X+(i/X|0)%Y+(i/layer|0))&1)===c));
// Faces with at least one interior neighbour, by axis.
const faces = offsets.map(d=>Int32Array.from(new Set([...inside.map(i=>i-d),...inside])));

// Trilinear value of one packed quantity. Air outside the volume is still
// and at room temperature.
function value(src,x,y,z,n) {
  if (!(x>=0 && y>=0 && z>=0 && x<X-1 && y<Y-1 && z<Z-1)) return 0;
  const i=x|0, j=y|0, k=z|0;
  x-=i; y-=j; z-=k;
  const p=(i+j*X+k*layer)*stride+n, s=X*stride, l=layer*stride;
  const near=(1-y)*((1-x)*src[p]+x*src[p+8])+y*((1-x)*src[p+s]+x*src[p+s+8]);
  const q=p+l;
  const far=(1-y)*((1-x)*src[q]+x*src[q+8])+y*((1-x)*src[q+s]+x*src[q+s+8]);
  return near+z*(far-near);
}

// The five cell-centred quantities at one point share their weights.
function mixture(src,x,y,z,scale,out,o) {
  if (!(x>=0 && y>=0 && z>=0 && x<X-1 && y<Y-1 && z<Z-1)) {
    out.fill(0,o,o+5);
    return;
  }
  const i=x|0, j=y|0, k=z|0;
  x-=i; y-=j; z-=k;
  const p=(i+j*X+k*layer)*stride+3, s=X*stride, l=layer*stride;
  const w=scale*(1-z), v=scale*z;
  const a=(1-x)*(1-y), b=x*(1-y), c=(1-x)*y, d=x*y;
  for(let n=0;n<5;n++) {
    const e=p+n, f=e+l;
    out[o+n]=w*(a*src[e]+b*src[e+8]+c*src[e+s]+d*src[e+s+8])+
      v*(a*src[f]+b*src[f+8]+c*src[f+s]+d*src[f+s+8]);
  }
}

// Air speed at a cell centre or any other point, mm/s.
const stream=(src,x,y,z,k)=>value(src,k===0 ? x-.5 : x,k===1 ? y-.5 : y,k===2 ? z-.5 : z,k);

export class Flow {
  constructor() {
    this.data=new Float32Array(count*stride);
    this.next=new Float32Array(this.data.length);
    // Flame composition (four values), its relaxation weight, then the
    // rates at which a cooling wick adds heat and aerosol.
    this.feed=new Float32Array(this.data.length);
    this.blocked=new Uint32Array(count);
    this.div=new Float32Array(count);
    this.p=new Float32Array(count);
    this.travel=offsets.map(()=>new Float32Array(count));
    this.origin=78;
    this.probe=new Float32Array(stride);
  }

  sample(x,y,z) {
    x=x/cell+X/2; y=(y-this.origin-bottom)/cell; z=z/cell+Z/2;
    for(let n=0;n<stride;n++) this.probe[n]=stream(this.data,x,y,z,n);
    return this.probe;
  }

  // Impulse along an entire stroke segment, including long, fast swipes.
  // The finite depth of the brush generates shear away from the cursor.
  gust(x0,y0,x1,y1,speed) {
    const dx=x1-x0, dy=y1-y0, length=Math.hypot(dx,dy);
    if (!length) return;
    const magnitude=Math.min(1850,speed*1.55)*Math.min(1,length/12);
    for(let k=0;k<2;k++) {
      const push=magnitude*(k ? dy : dx)/length;
      for (const i of faces[k]) {
        const x=(i%X-X/2+(k ? 0 : .5))*cell-x0;
        const y=((i/X|0)%Y+(k ? .5 : 0))*cell+bottom+this.origin-y0;
        const z=((i/layer|0)-Z/2)*cell;
        const t=Math.max(0,Math.min(1,(x*dx+y*dy)/(length*length)));
        const r2=(x-t*dx)**2+(y-t*dy)**2+z*z;
        if (r2>1400 || this.blocked[i] || this.blocked[i+offsets[k]]) continue;
        this.data[i*8+k]+=push*Math.exp(-r2/280);
      }
    }
  }

  // Describe the heat and gas released by the wicks. The solver applies
  // them on every substep of advance().
  sources(wax,fires) {
    const src=this.data, feed=this.feed;
    feed.fill(0);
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
            feed[p+5]+=2300*Math.exp(-f.cool/2);
            feed[p+6]+=65*Math.exp(-f.cool/1.38);
          }
          continue;
        }
        if (h<4 || h>f.tip+6) continue;
        const center=f.path[Math.min(f.path.length-1,Math.round(h))];
        const r=Math.hypot(x-center.x,z-center.z);
        if (r>=10) continue;
        const row=f.a.rows[Math.max(0,Math.round((h-4)*4)-1)];
        let k=0;
        while (k<row.radius.length-1 && row.radius[k]*1000<r) k++;
        // Overlapping flames share the cell in proportion to weight.
        const weight=Math.min(1,(10-r)/4), sum=feed[p+4]+weight, mix=weight/sum;
        feed[p]+=mix*(row.temperature[k]-293-feed[p]);
        feed[p+1]+=mix*(row.vapor[k]-feed[p+1]);
        feed[p+2]+=mix*(.232-row.oxygen[k]-feed[p+2]);
        feed[p+3]+=mix*(row.soot[k]-feed[p+3]);
        feed[p+4]=sum;
        if (Math.abs(h-f.tip)<2 && r<3.2) feed[p+6]+=20*f.smoke*1e10;
      }
    }
  }

  // Fixed substeps keep the result independent of the frame rate.
  advance(dt) {
    const steps=substeps(dt);
    for(let n=0;n<steps;n++) this.solve(dt/steps);
  }

  solve(dt) {
    const a=this.data, b=this.next, mask=this.blocked, {div,p,feed}=this;
    const decay=Math.exp(-2.1*dt), cooling=Math.exp(-3.5*dt);
    for(let n=0;n<interior.length;n++) {
      const j=interior[n]*8;
      const mix=-Math.expm1(-65*dt*Math.min(1,feed[j+4]));
      if(mix) for(let k=0;k<4;k++) a[j+3+k]+=mix*(feed[j+k]-a[j+3+k]);
      a[j+3]+=dt*feed[j+5];
      a[j+7]+=dt*feed[j+6];
    }
    // Midpoint backtrace through the curved, accelerating stream, in cells.
    const [dx,dy,dz]=this.travel, s=dt/cell;
    for(let n=0;n<interior.length;n++) {
      const i=interior[n], j=i*8;
      const x=i%X, y=(i/X|0)%Y, z=i/layer|0;
      const u=x-.25*s*(a[j]+a[j-8]);
      const v=y-.25*s*(a[j+1]+a[j-X*8+1]);
      const w=z-.25*s*(a[j+2]+a[j-layer*8+2]);
      dx[i]=s*value(a,u-.5,v,w,0);
      dy[i]=s*value(a,u,v-.5,w,1);
      dz[i]=s*value(a,u,v,w-.5,2);
      if(mask[i]) { b.fill(0,j+3,j+8); continue; }
      mixture(a,x-dx[i],y-dy[i],z-dz[i],cooling,b,j+3);
    }
    for(let k=0;k<3;k++) {
      const d=offsets[k];
      for(let n=0;n<faces[k].length;n++) {
        const i=faces[k][n], j=i*8+k;
        if(mask[i] || mask[i+d]) { b[j]=0; continue; }
        // The face lies midway between two centres. At the open boundary
        // the ghost cell has no path, so use the interior neighbour.
        const m=ghost[i] ? i+d : i, q=ghost[i+d] ? i : i+d;
        b[j]=decay*value(a,i%X-.5*(dx[m]+dx[q]),(i/X|0)%Y-.5*(dy[m]+dy[q]),
          (i/layer|0)-.5*(dz[m]+dz[q]),k);
        if(k===1) {
          const T=.5*(b[i*8+3]+b[(i+X)*8+3]);
          b[j]+=dt*9810*T/(293+T);
        }
      }
    }
    // Pressure projection. No flow through solid faces, atmospheric
    // pressure at the outer ghost cells. Red-black over-relaxation starts
    // from the pressure of the previous substep.
    for(let n=0;n<interior.length;n++) {
      const i=interior[n], j=i*8;
      div[i]=b[j]-b[j-8]+b[j+1]-b[j-X*8+1]+b[j+2]-b[j-layer*8+2];
      if(mask[i]) p[i]=0;
    }
    for(let step=0;step<sweeps*2;step++) {
      const cells=colors[step&1];
      for(let n=0;n<cells.length;n++) {
        const i=cells[n];
        if(mask[i]) continue;
        const open=6-mask[i-1]-mask[i+1]-mask[i-X]-mask[i+X]-mask[i-layer]-mask[i+layer];
        // Pressure is zero inside a wall, so it drops out of the sum.
        if(open) p[i]+=relaxation*((p[i-1]+p[i+1]+p[i-X]+p[i+X]+p[i-layer]+p[i+layer]-div[i])/open-p[i]);
      }
    }
    for(let k=0;k<3;k++) {
      const d=offsets[k];
      for(let n=0;n<faces[k].length;n++) {
        const i=faces[k][n];
        if(!mask[i] && !mask[i+d]) b[i*8+k]-=p[i+d]-p[i];
      }
    }
    this.data=b;
    this.next=a;
  }
}

export const substeps=dt=>Math.max(1,Math.round(dt/substep));
