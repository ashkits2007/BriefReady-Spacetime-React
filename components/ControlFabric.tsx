"use client";

import { useEffect } from "react";
import { pressMotion, wirePath } from "./gravity";

const controls = 'button:not(:disabled),a[href],select:not(:disabled),input[type=checkbox]:not(:disabled),[role=button]';
const width = 256;
const height = 152;

// A local, projected patch of fabric. Its center follows the exact contact point.
function drawField(ctx: CanvasRenderingContext2D, depth: number, elapsed: number) {
  ctx.clearRect(0, 0, width, height);
  const visibility = Math.min(1, Math.abs(depth) * 3 + (elapsed ? Math.max(0, 1 - elapsed / 580) * .5 : 0));
  function project(x: number, z: number): [number, number] {
    const d = Math.hypot(x, z);
    const well = Math.exp(-d*d/1340);
    const ripple = elapsed ? Math.exp(-Math.pow((d-elapsed*.23)/15,2))*Math.exp(-elapsed/260)*9 : 0;
    return [128+x*(1-well*depth*.18) + z*.23, 71+z*.50+well*depth*32-ripple];
  }
  const ink = ctx.createRadialGradient(128,78,7,128,78,115);
  ink.addColorStop(0,`rgba(233,247,255,${visibility*.90})`);
  ink.addColorStop(.38,`rgba(139,214,255,${visibility*.69})`);
  ink.addColorStop(.76,`rgba(149,141,255,${visibility*.25})`);
  ink.addColorStop(1,"rgba(131,143,255,0)");
  ctx.strokeStyle = ink;
  ctx.lineWidth = .85;
  for (let i=-112;i<=112;i+=8) {
    wirePath(ctx,40,j=>project(i,j*5.6-112));
    wirePath(ctx,40,j=>project(j*5.6-112,i));
  }
}

export function ControlFabric() {
  useEffect(()=>{
    const canvas = document.createElement("canvas");
    canvas.className = "control-fabric";
    canvas.setAttribute("aria-hidden","true");
    canvas.setAttribute("inert","");
    const scale = Math.min(window.devicePixelRatio || 1,2);
    canvas.width = width*scale;
    canvas.height = height*scale;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.scale(scale,scale);
    document.body.append(canvas);
    let held: HTMLElement | null = null;
    let pointer: number | null = null;
    let key: string | null = null;
    const motion = pressMotion((depth,elapsed)=>{
      if (!depth && !elapsed) { canvas.hidden=true; return; }
      canvas.hidden=false;
      drawField(ctx,depth,elapsed);
    });
    canvas.hidden=true;
    function start(target: HTMLElement, x: number, y: number) {
      held?.classList.remove("gravity-held");
      held=target;
      const layer=target.closest("dialog[open]") ?? document.body;
      if (canvas.parentNode!==layer) layer.append(canvas);
      canvas.style.left=(x-width/2)+"px";
      canvas.style.top=(y-71)+"px";
      target.classList.add("gravity-held");
      motion.start();
    }
    function control(event: Event) {
      return event.target instanceof Element && !event.target.closest("[data-field-instrument]") ? event.target.closest<HTMLElement>(controls) : null;
    }
    function down(event: PointerEvent) {
      const target=control(event);
      if (!target || !event.isPrimary || event.button!==0) return;
      pointer=event.pointerId;
      key=null;
      start(target,event.clientX,event.clientY);
    }
    function release() {
      held?.classList.remove("gravity-held");
      held=null;
      key=null;
      pointer=null;
      motion.release();
    }
    function up(event: PointerEvent) { if (pointer===event.pointerId) release(); }
    function keyDown(event: KeyboardEvent) {
      if (event.repeat || (event.key!==" " && event.key!=="Enter")) return;
      const target=control(event);
      if (!target || target.matches("select")) return;
      const bounds=target.getBoundingClientRect();
      key=event.key;
      start(target,bounds.left+bounds.width/2,bounds.top+bounds.height/2);
    }
    function keyUp(event: KeyboardEvent) { if (key===event.key) release(); }
    document.addEventListener("pointerdown",down,true);
    window.addEventListener("pointerup",up,true);
    window.addEventListener("pointercancel",up,true);
    document.addEventListener("change",release,true);
    document.addEventListener("keydown",keyDown,true);
    window.addEventListener("keyup",keyUp,true);
    window.addEventListener("blur",release);
    window.addEventListener("scroll",release,true);
    return ()=>{
      document.removeEventListener("pointerdown",down,true);
      window.removeEventListener("pointerup",up,true);
      window.removeEventListener("pointercancel",up,true);
      document.removeEventListener("change",release,true);
      document.removeEventListener("keydown",keyDown,true);
      window.removeEventListener("keyup",keyUp,true);
      window.removeEventListener("blur",release);
      window.removeEventListener("scroll",release,true);
      held?.classList.remove("gravity-held");
      motion.stop();
      canvas.remove();
    };
  },[]);
  return null;
}
