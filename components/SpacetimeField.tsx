"use client";

import { useEffect, useRef } from "react";
import { Icon } from "./views";
import { pressMotion } from "./gravity";

const W = 760;
const H = 388;
const sx = 418, ground = 202;
type Vertex = [number,number];
const wells = {
  new: {u:-3, v:-.75, strength:73},
  sample: {u:1.8, v:.4, strength:58},
} as const;
type Action = keyof typeof wells;
const far = -14, near = 5;
function project(u: number, v: number): Vertex {
  const x=u*.965+v*.26, z=v*.965-u*.26;
  const p=9/Math.max(2,9-z);
  const well=Object.values(wells).reduce((s,w)=>s+w.strength*Math.exp(-((u-w.u)**2+(v-w.v)**2)/2.2),0);
  return [sx+69*x*p,ground+(z*23+well)*p];
}

function buildLines() {
  const lines: { points: Vertex[]; major: boolean }[]=[];
  const step=.25;
  for (let axis=0;axis<2;axis++) {
    for (let n=far;n<=(axis===0?14:near);n+=step) {
      const points: Vertex[]=[];
      const end=axis===0 ? near : 14;
      for (let t=far;t<=end;t+=step/2) {
        points.push(axis===0 ? project(n,t) : project(t,n));
      }
      lines.push({points,major:Number.isInteger(n)});
    }
  }
  return lines;
}

function stars(ctx: CanvasRenderingContext2D) {
  let seed=34218;
  function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;}
  for (let i=0;i<750;i++) {
    const x=random()*W, y=random()*H, r=.18+random()**3*.95;
    ctx.fillStyle=`rgba(193,210,249,${.22+random()*.63})`;
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
    if (r>1.02 && i%4===0) {
      const a=2+r;
      ctx.fillStyle="#bfd6ff78";ctx.fillRect(x-a,y-.38,a*2,.76);ctx.fillRect(x-.38,y-a,.76,a*2);
    }
  }
}
const anchors = Object.fromEntries(Object.entries(wells).map(([id,w])=>[id,project(w.u,w.v)])) as Record<Action,Vertex>;

export function SpacetimeField({onNew,onSample}:{onNew:()=>void;onSample:()=>void}) {
  const field = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const element=field.current, canvas=canvasRef.current;
    if (!element || !canvas) return;
    const ctx=canvas.getContext("2d");
    if (!ctx) return;
    const sky=document.createElement("canvas");
    sky.width=W*2; sky.height=H*2;
    const backdrop=sky.getContext("2d");
    if (backdrop) {backdrop.scale(2,2);stars(backdrop);}
    const lines=buildLines();
    const mesh=document.createElement("canvas");
    const ribs=mesh.getContext("2d");
    if (!ribs) return;
    let px=sx, py=ground, depth=0, elapsed=0, pointer:number|null=null;
    let contact: Action | null = null;
    function render() {
      if (!canvas || !ctx || !ribs) return;
      const pixelScale=(element?.clientWidth ?? W)/W;
      element?.style.setProperty("--new-drop",(contact==="new" ? depth*15*pixelScale : 0)+"px");
      element?.style.setProperty("--sample-drop",(contact==="sample" ? depth*10*pixelScale : 0)+"px");
      ctx.clearRect(0,0,W,H);
      ctx.drawImage(sky,0,0,W,H);
      ribs.clearRect(0,0,W,H);
      const ink=ribs.createLinearGradient(30,170,715,258);
      ink.addColorStop(0,"#3d54a8");ink.addColorStop(.34,"#779ce6");
      ink.addColorStop(.54,"#badff8");ink.addColorStop(.70,"#ab95dd");ink.addColorStop(1,"#524c9e");
      ribs.strokeStyle=ink;
      for (const {points,major} of lines) {
        ribs.beginPath();
        for (let i=0;i<points.length;i++) {
          let [x,y]=points[i];
          if (depth && x>px-190 && x<px+190 && y>py-95 && y<py+95) {
            const dx=x-px, dy=(y-py)*1.8;
            const d2=dx*dx+dy*dy, g=Math.exp(-d2/3600);
            x-=dx*g*.38*depth;
            y+=g*39*depth;
            if (elapsed) y-=Math.exp(-((Math.sqrt(d2)-elapsed*.25)**2)/310)*Math.exp(-elapsed/200)*7;
          }
          if (!i) ribs.moveTo(x,y);else ribs.lineTo(x,y);
        }
        ribs.globalAlpha=major?.79:.54;
        ribs.lineWidth=major?.93:.64;
        ribs.stroke();
      }
      ribs.globalAlpha=1;
      // Fade distant lines into the horizon and soften the fabric's perimeter.
      ribs.globalCompositeOperation="destination-in";
      const horizon=ribs.createLinearGradient(0,72,0,210);
      horizon.addColorStop(0,"transparent");horizon.addColorStop(.36,"#ffffff20");horizon.addColorStop(1,"white");
      ribs.fillStyle=horizon;ribs.fillRect(0,0,W,H);
      const edge=ribs.createRadialGradient(440,237,49,440,237,495);
      edge.addColorStop(0,"white");edge.addColorStop(.65,"#ffffffcb");edge.addColorStop(1,"transparent");
      ribs.fillStyle=edge;ribs.fillRect(0,0,W,H);ribs.globalCompositeOperation="source-over";
      ctx.drawImage(mesh,0,0,W,H);
    }
    function resize() {
      if (!element || !canvas || !ctx || !ribs) return;
      const scale=Math.min(2,Math.max(1,element.clientWidth/W*(window.devicePixelRatio||1)));
      canvas.width=mesh.width=Math.round(W*scale);
      canvas.height=mesh.height=Math.round(H*scale);
      ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
      ribs.setTransform(mesh.width/W,0,0,mesh.height/H,0,0);
      render();
    }
    const motion=pressMotion((d,t)=>{depth=d;elapsed=t;render();});
    function position(e:PointerEvent) {
      const box=element!.getBoundingClientRect();
      px=(e.clientX-box.left)*W/box.width;py=(e.clientY-box.top)*H/box.height;
    }
    function focusContact(target:EventTarget|null) {
      const action=target instanceof Element ? target.closest("button")?.dataset.action : null;
      contact=action==="new" || action==="sample" ? action : null;
      if(contact) [px,py]=anchors[contact];
    }
    function down(e:PointerEvent){
      if (!e.isPrimary || e.button!==0) return;
      pointer=e.pointerId;
      focusContact(e.target);
      if(!contact) {position(e); (e.target as Element).setPointerCapture(pointer);}
      motion.start();
    }
    function move(e:PointerEvent){if(e.pointerId===pointer && !contact){position(e);render();}}
    function end(){pointer=null;motion.release();}
    function keydown(e:KeyboardEvent){
      if ((e.key===" " || e.key==="Enter") && !e.repeat){
        focusContact(e.target);
        if(!contact){e.preventDefault();px=sx;py=ground+42;}
        motion.start();
      }
    }
    function keyup(e:KeyboardEvent){if(e.key===" " || e.key==="Enter")end();}
    const observer=new ResizeObserver(resize);
    observer.observe(element);resize();
    element.addEventListener("pointerdown",down);
    element.addEventListener("pointermove",move);
    window.addEventListener("pointerup",end);
    element.addEventListener("lostpointercapture",end);
    element.addEventListener("pointercancel",end);
    element.addEventListener("keydown",keydown);
    element.addEventListener("keyup",keyup);
    element.addEventListener("blur",end);
    window.addEventListener("blur",end);
    return ()=>{
      observer.disconnect();motion.stop();window.removeEventListener("blur",end);
      element.removeEventListener("pointerdown",down);element.removeEventListener("pointermove",move);
      window.removeEventListener("pointerup",end);element.removeEventListener("lostpointercapture",end);
      element.removeEventListener("pointercancel",end);element.removeEventListener("keydown",keydown);
      element.removeEventListener("keyup",keyup);element.removeEventListener("blur",end);
    };
  },[]);
  return <div className="gravity-field" data-field-instrument="" ref={field} role="group" aria-label="Spacetime field">
    <canvas aria-hidden="true" ref={canvasRef}/>
    <div className="fabric-surface" role="button" tabIndex={0} aria-label="Bend the spacetime fabric. Hold Space, Enter, or press and drag."/>
    <div className="field-actions">
      {(["new","sample"] as const).map(action=>{
        const [x,y]=anchors[action];
        return <button key={action} data-action={action} type="button" className="planet-action"
          style={{left:x/W*100+"%",top:(y-100)/H*100+"%"}} onClick={action==="new"?onNew:onSample}>
          <span className="planet-assembly" aria-hidden="true">
            <span className="planet-belt"/>
            <span className="planet-sphere"/>
            <span className="planet-belt belt-front"/>
            <span className="moon-orbit"><i/></span>
          </span>
          <span className="planet-label"><Icon name={action==="new"?"plus":"file"}/>{action==="new"?"New project":"Open sample"}</span>
        </button>;
      })}
    </div>
    <span className="field-crosshair cross-a" aria-hidden="true"/>
    <span className="field-crosshair cross-b" aria-hidden="true"/>
  </div>;
}
