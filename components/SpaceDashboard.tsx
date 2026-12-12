"use client";

import { useEffect, useRef, useState } from "react";
import { labels, projectStatus, reviewStatuses, summary } from "../lib/review";
import type { Project, ReviewStatus } from "../lib/review";
import { Badge, Icon } from "./views";
import { SpacetimeField } from "./SpacetimeField";

export function OrbitMark() {
  return <span className="orbit-mark" aria-hidden="true"><i/><b/></span>;
}

function ProjectCover({project}:{project:Project}) {
  return <div aria-hidden="true" className={"project-cover cover-"+project.tone}/>;
}

export function SpaceDashboard({projects,sample,onNew,onSample,onOpen,onPin}:{
  projects:Project[];sample:Project;onNew:(request:string)=>void;
  onSample:(status?:ReviewStatus)=>void;onOpen:(project:Project)=>void;onPin:(project:Project)=>void;
}) {
  const [query,setQuery]=useState("");
  const [filter,setFilter]=useState("all");
  const [pinned,setPinned]=useState(false);
  const search=useRef<HTMLInputElement>(null);
  const counts=summary(sample.versions[0]);
  const cards=projects.filter(project=>
    (!pinned || project.pinned) && (filter==="all" || projectStatus(project.versions.at(-1)!)===filter)
    && (project.name+" "+project.client).toLowerCase().includes(query.trim().toLowerCase()));
  const filters=[
    {id:"all",label:"Total projects",icon:"scope",value:projects.length},
    {id:"review",label:"Need review",icon:"clock",value:projects.filter(p=>projectStatus(p.versions.at(-1)!)==="review").length},
    {id:"ready",label:"Ready",icon:"check",value:projects.filter(p=>projectStatus(p.versions.at(-1)!)==="ready").length}
  ];
  useEffect(()=>{
    function focusSearch(event:KeyboardEvent) {
      if(event.key!=="/"||event.metaKey||event.ctrlKey||event.altKey||document.querySelector("dialog[open]"))return;
      if(event.target instanceof Element && event.target.closest("input,textarea,select,[contenteditable=true]"))return;
      event.preventDefault();search.current?.focus();
    }
    window.addEventListener("keydown",focusSearch);
    return ()=>window.removeEventListener("keydown",focusSearch);
  },[]);
  return <div className="observatory">
    <section className="observatory-hero" aria-labelledby="field-title">
      <div className="hero-main">
        <div className="hero-copy">
          <p className="instrument-label"><span className="instrument-line"/>Brief observatory</p>
          <h1 id="field-title">Bring scope<br/><em>into focus.</em></h1>
          <p className="hero-description">Trace each requirement to the client’s words. See what’s clear, what’s missing, and what changed.</p>
        </div>
        <div className="instrument"><SpacetimeField onNew={()=>onNew("")} onSample={()=>onSample()}/>
          <div className="field-hint"><Icon name="press"/> Hold to bend the fabric</div>
        </div>
      </div>
      <div className="evidence-strip">
        <div className="evidence-caption"><Icon name="scope"/><strong>Evidence field</strong><span>{sample.name} · v1</span></div>
        <div className="legend">{reviewStatuses.map(status=><button key={status} type="button" data-status={status} onClick={()=>onSample(status)} aria-label={`Open ${counts[status]} ${labels[status].toLowerCase()} sample ${counts[status]===1?"requirement":"requirements"}`}><i/>{labels[status]} <b>{counts[status]}</b></button>)}</div>
      </div>
    </section>
    <section className="space-metrics" aria-label="Filter projects by status">
      {filters.map(item=><button key={item.id} className={"space-stat stat-"+item.id} type="button" aria-pressed={filter===item.id} onClick={()=>setFilter(item.id)}>
        <span className="stat-icon"><Icon name={item.icon}/></span><span className="stat-label">{item.label}</span><strong>{String(item.value).padStart(2,"0")}</strong>
      </button>)}
    </section>
    <section aria-labelledby="space-projects">
      <div className="space-section-head"><h2 id="space-projects">Project index</h2>
        <div className="index-actions"><button className="pin-filter" type="button" aria-pressed={pinned} onClick={()=>setPinned(!pinned)}><Icon name="star"/>Pinned</button>
          <label className="index-search"><Icon name="search"/><input ref={search} type="search" aria-label="Search projects" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search projects"/><kbd>/</kbd></label>
        </div>
      </div>
      <div className="space-projects">
        {cards.map(project=><article className="space-project" key={project.id}>
          <button className="project-open" type="button" onClick={()=>onOpen(project)} aria-label={`Open ${project.name}`}>
            <ProjectCover project={project}/>
            <div className="card-meta"><span className="card-version">v{project.versions.length}</span><Badge status={projectStatus(project.versions.at(-1)!)}/></div>
            <h3>{project.name}</h3><p>{project.client}</p>
          </button>
          <button className="card-pin" type="button" aria-pressed={!!project.pinned} onClick={()=>onPin(project)} aria-label={`${project.pinned?"Unpin":"Pin"} ${project.name}`}><Icon name={project.pinned?"pinned":"star"}/></button>
        </article>)}
      </div>
      {!cards.length && <div className="empty field-empty"><h3>{pinned?"No matching pinned projects":"No matching projects"}</h3>
        <p>{pinned?"Star a project to pin it here.":"Try another search or project status."}</p>
        <button type="button" className="btn subtle" onClick={()=>{setPinned(false);setFilter("all");setQuery("");}}>Show all projects</button></div>}
    </section>
  </div>;
}
