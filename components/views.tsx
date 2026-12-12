"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { EvidenceMap } from "./EvidenceMap";
import {
  clientQuestions, defaultBrief, diffVersions, labels, projectStatus, quoteRange,
  reviewStatuses, summary,
} from "../lib/review";
import type { Project, ReviewStatus, ScopeChange, Version } from "../lib/review";

export type Filter = "all" | ReviewStatus;
export type WorkspaceTab = "review" | "brief" | "questions";
export const tabLabels: Record<WorkspaceTab,string> = {review:"Review",brief:"Editable brief",questions:"Client questions"};

export function Badge({status,children}: {status:keyof typeof labels; children?: ReactNode}) {
  return <span className={"badge " + status}>{children ?? labels[status]}</span>;
}

export function Icon({name}: {name: string}) {
  const paths: Record<string,string> = {
    dashboard:"M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
    compare:"M3 8h17l-4-4 M21 16H4l4 4",file:"M5 3h10l4 4v14H5z M14 3v5h5 M8 12h8 M8 16h6",
    plus:"M12 5v14 M5 12h14",audit:"M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
    check:"m4 12 5 5L20 6",clock:"M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M12 6v6l4 2",
    copy:"M8 8h12v13H8z M16 8V3H3v13h5",scope:"m12 2 9 5v10l-9 5-9-5V7z M3 7l9 5 9-5 M12 12v10",
    next:"m9 5 7 7-7 7",close:"m5 5 14 14 M19 5 5 19",question:"M8 8a4 4 0 1 1 6 3.5c-2 1-2 2-2 4 M12 19v.1",
    star:"m12 3 2.9 5.9 6.5.9-4.7 4.6 1.1 6.4-5.8-3-5.8 3 1.1-6.4L2.6 9.8l6.5-.9z",
    search:"M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0 M15 15l6 6",
    press:"M8 12V6a1.5 1.5 0 0 1 3 0v6-2a1.5 1.5 0 0 1 3 0v2-1a1.5 1.5 0 0 1 3 0v2a1.5 1.5 0 0 1 3 0v3c0 4-2 6-6 6h-1c-3 0-4-1-6-4l-3-5c-1-2 1-3 2-2l2 2z"
  };
  return <span className="icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="100%" height="100%" fill={name==="pinned"?"currentColor":"none"} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name==="pinned"?"star":name]}/></svg></span>;
}

export function Button({children,onClick,kind="subtle",icon}: {children:ReactNode;onClick:()=>void;kind?:string;icon?:string}) {
  return <button type="button" className={"btn " + kind} onClick={onClick}>{icon && <Icon name={icon}/>} {children}</button>;
}

function Metric({value,label,icon,tone=""}: {value:number;label:string;icon:string;tone?:string}) {
  return <div className="metric"><span className={"tile " + tone}><Icon name={icon}/></span><div><strong>{value}</strong><small>{label}</small></div></div>;
}

export function ProjectTile({project}:{project:Project}) {
  const initials = project.name.trim().split(/\s+/).slice(0,2).map(word=>word[0]).join("").toUpperCase();
  return <span className={"tile " + project.tone} aria-hidden="true">{initials}</span>;
}

export function Dashboard({projects,sample,onNew,onSample,onOpen,onCompare,onQuestions,onPin}:{
  projects:Project[];
  sample:Project;
  onNew:(request:string)=>void;
  onSample:(filter?:Filter)=>void;
  onOpen:(project:Project)=>void;
  onCompare:()=>void;
  onQuestions:()=>void;
  onPin:(project:Project)=>void;
}) {
  const [query,setQuery] = useState("");
  const [request,setRequest] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const intake = useRef<HTMLTextAreaElement>(null);
  const matching = projects.filter(project => (project.name + " " + project.client).toLowerCase().includes(query.trim().toLowerCase()));
  const pinned = projects.filter(project => project.pinned);
  const shortcuts = [
    {label:"Paste a brief", icon:"plus", tone:"lav", action:()=>intake.current?.focus()},
    {label:"Review sample", icon:"file", tone:"blue", action:()=>onSample()},
    {label:"Compare scope", icon:"compare", tone:"amber", action:onCompare},
    {label:"Sample questions", icon:"question", tone:"teal", action:onQuestions},
  ];

  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      const element = event.target as HTMLElement | null;
      if (event.key !== "/" || event.metaKey || event.ctrlKey || element?.closest("input, textarea, [contenteditable=true]") || document.querySelector("dialog[open]")) return;
      event.preventDefault();
      search.current?.focus();
    }
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);

  return <>
    <section className="dashboard-intro" aria-labelledby="dashboard-title">
      <div className="intro-copy">
        <div className="eyebrow"><Icon name="scope"/> Client brief review</div>
        <h1 id="dashboard-title">Bring scope<br/> <em>into focus.</em></h1>
        <p>Find what’s agreed, what needs a follow-up, and what changed since the last brief.</p>
        <form className="intake-card" onSubmit={event=>{
          event.preventDefault();
          const source = request.trim();
          if (source) onNew(source);
        }}>
          <label htmlFor="dashboard-request"><span className="tile"><Icon name="file"/></span>Paste a client brief</label>
          <textarea ref={intake} id="dashboard-request" value={request} onChange={event=>setRequest(event.target.value)}
            placeholder="Paste a client’s email, notes, or request…" maxLength={10000} required />
          <button className="btn primary" type="submit" disabled={!request.trim()}><Icon name="plus"/> Review brief</button>
        </form>
      </div>
      <div className="orbit-card">
        <div className="orbit-heading">
          <span className="tile"><Icon name="scope"/></span>
          <div><h2>Evidence map</h2><p>Northstar Studio · Sample brief</p></div>
        </div>
        <EvidenceMap counts={summary(sample.versions[0])} onSelect={onSample}/>
        <div className="orbit-footer"><Button onClick={()=>onSample()} icon="file">Open sample project</Button></div>
      </div>
    </section>
    <section className="metrics" aria-label="Project totals">
      <Metric value={projects.length} label="Total projects" icon="scope"/>
      <Metric value={projects.filter(project=>projectStatus(project.versions.at(-1)!)==="review").length} label="Need review" icon="clock" tone="amber"/>
      <Metric value={projects.filter(project=>projectStatus(project.versions.at(-1)!)==="ready").length} label="Ready" icon="check" tone="teal"/>
    </section>
    <section className="shortcuts" aria-labelledby="shortcut-title">
      <div className="section-head ruled-heading"><h2 id="shortcut-title">Quick actions</h2></div>
      <div className="shortcut-grid">{shortcuts.map(shortcut=><button key={shortcut.label} className="shortcut" type="button" onClick={shortcut.action}>
        <span className={"tile "+shortcut.tone}><Icon name={shortcut.icon}/></span><span>{shortcut.label}</span>
      </button>)}</div>
    </section>
    <div className="projects-layout">
      <section aria-labelledby="projects-title">
        <div className="section-head ruled-heading">
          <h2 id="projects-title">Projects</h2>
          <div className="search-wrap"><input className="search" type="search" aria-label="Search projects" placeholder="Search projects" ref={search} value={query} onChange={event=>setQuery(event.target.value)}/><kbd aria-hidden="true">/</kbd></div>
        </div>
        <div className="panel project-list">
          <div className="list-head" aria-hidden="true"><span>Project</span><span>Status</span><span>Version</span><span>Activity</span><span /></div>
          {matching.length ? matching.map(project=><div key={project.id} className="project-entry">
            <button type="button" className="project-row" onClick={()=>onOpen(project)}>
              <span className="project-name"><ProjectTile project={project}/><span><strong>{project.name}</strong><small>{project.client}</small></span></span>
              <Badge status={projectStatus(project.versions.at(-1)!)}/>
              <small className="project-version">v{project.versions.length}</small>
              <small className="project-updated">{project.updated}</small>
            </button>
            <button type="button" className="pin-button" aria-label={`Pin ${project.name}`} aria-pressed={Boolean(project.pinned)} onClick={()=>onPin(project)}>
              <Icon name={project.pinned?"pinned":"star"}/>
            </button>
          </div>) : <p className="empty">No projects match “{query.trim()}”.</p>}
        </div>
      </section>
      <section aria-labelledby="pinned-title">
        <div className="section-head ruled-heading"><h2 id="pinned-title">Pinned projects</h2></div>
        {pinned.length ? <div className="panel pinned-list">{pinned.map(project=><button type="button" className="pinned-project" key={project.id} onClick={()=>onOpen(project)}>
          <span className="project-name"><ProjectTile project={project}/><span><strong>{project.name}</strong><small>{project.client}</small></span></span><Icon name="next"/>
        </button>)}</div> : <div className="panel pinned-empty">
          <span className="tile amber"><Icon name="star"/></span>
          <h3>No pinned projects yet</h3><p>Star a project to keep it here.</p>
        </div>}
      </section>
    </div>
  </>;
}

function VersionOptions({project}:{project:Project}) {
  return project.versions.map((_,index)=><option key={index} value={index}>v{index+1}{index===project.versions.length-1 ? " · Latest" : ""}</option>);
}

function SourcePanel({version,index,selected}:{version:Version;index:number;selected?:Version["items"][number]}) {
  const range = quoteRange(version,selected);
  const highlight = useRef<HTMLElement>(null);
  useEffect(()=>{
    const mark = highlight.current;
    if (!mark) return;
    const rect = mark.getBoundingClientRect();
    if (rect.top < 0 || rect.bottom > window.innerHeight) {
      mark.scrollIntoView({block:"center",behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"});
    }
  },[selected]);
  return <aside className="panel source" aria-labelledby="source-title">
    <div className="panel-head"><div><h2 id="source-title">Original request</h2><p>Client wording</p></div><Badge status="version">v{index+1}</Badge></div>
    <div className="panel-body source-text" id="source-text" tabIndex={0}>
      {range ? <>{version.source.slice(0,range.start)}<mark ref={highlight}>{version.source.slice(range.start,range.end)}</mark>{version.source.slice(range.end)}</> : version.source}
    </div>
    <div className="source-note" aria-live="polite">{range ? `Highlighted evidence for ${selected?.title}.` : "Select a requirement with a source quote to see the client’s wording."}</div>
  </aside>;
}

export function Workspace({project,index,tab,initialFilter,onTab,onVersion,onRevision,onCompare,onAudit,onSaveBrief,onToggle,onCopy}:{
  project:Project;
  index:number;
  tab:WorkspaceTab;
  initialFilter:Filter;
  onTab:(tab:WorkspaceTab)=>void;
  onVersion:(version:number)=>void;
  onRevision:()=>void;
  onCompare:()=>void;
  onAudit:()=>void;
  onSaveBrief:(value:string)=>void;
  onToggle:(id:string)=>void;
  onCopy:(value:string,label:string)=>void;
}) {
  const version = project.versions[index];
  const [filter,setFilter] = useState<Filter>(initialFilter);
  const [selectedId,setSelectedId] = useState("");
  const [brief,setBrief] = useState(version.brief ?? defaultBrief(project,version));
  const counts = summary(version);
  const items = version.items.filter(item=>filter==="all" || item.status===filter);
  const selected = version.items.find(item=>item.id===selectedId);
  const deliverables = version.items.filter(item=>item.status==="confirmed" && item.deliverable!==false);
  const questions = clientQuestions(version);

  return <>
    <div className="page-head">
      <div><div className="title-line"><h1>{project.name}</h1><Badge status={projectStatus(version)}/></div><p>{project.client}</p></div>
      <div className="actions"><Button onClick={onAudit} icon="audit">Transparency</Button><Button onClick={onRevision} kind="primary" icon="plus">Add revision</Button></div>
    </div>
    <div className="tabs" aria-label="Project workspace sections">
      {(Object.keys(tabLabels) as WorkspaceTab[]).map(key=><button type="button" className={"tab " + (key===tab?"active":"")} aria-current={key===tab ? "true" : undefined} key={key} onClick={()=>onTab(key)}>{tabLabels[key]}</button>)}
      <button type="button" className="tab" onClick={onCompare}>Scope compare</button>
    </div>
    <div className="compare-controls"><label>Viewing <select className="select" value={index} onChange={event=>onVersion(Number(event.target.value))}><VersionOptions project={project}/></select></label></div>
    <div className="work-grid">
      {tab==="review" && <section className="panel" aria-labelledby="review-title">
        <div className="panel-head"><div><h2 id="review-title">Requirements</h2><p>Trace each decision back to the original request.</p></div></div>
        <div className="panel-body">
          <div className="filters" aria-label="Filter requirements">
            {(["all",...reviewStatuses] as Filter[]).map(key=><button key={key} type="button" className="filter" aria-pressed={key===filter} onClick={()=>{setFilter(key);setSelectedId("");}}>{key==="all" ? "All" : labels[key]} <span>{key==="all" ? version.items.length : counts[key]}</span></button>)}
          </div>
          {items.length ? items.map(item=>{
            const linked = quoteRange(version,item)!==null;
            const body = <><span className="req-head"><strong>{item.title}</strong><Badge status={item.status}/></span><span className="muted">{item.detail}</span>{linked && <span className="quote-caption">“{item.quote}”</span>}</>;
            return linked ? <button key={item.id} className={"requirement " + (selectedId===item.id?"selected":"")} data-quote="" type="button" onClick={()=>setSelectedId(item.id)} aria-controls="source-text" aria-pressed={selectedId===item.id}>{body}</button> : <div key={item.id} className="requirement">{body}</div>;
          }) : <p className="empty">No requirements with this status.</p>}
          {deliverables.length>0 && <div className="checklist"><h3>Deliverables checklist</h3>{deliverables.map(item=><label key={item.id}><input type="checkbox" checked={version.checked?.includes(item.id) ?? false} onChange={()=>onToggle(item.id)}/>{item.detail}</label>)}</div>}
        </div>
      </section>}
      {tab==="brief" && <section className="panel">
        <div className="panel-head"><div><h2>Editable brief</h2><p>Draft for v{index+1}</p></div></div>
        <div className="panel-body"><div className="field"><label htmlFor="brief-editor">Brief text</label><textarea id="brief-editor" className="editor" value={brief} onChange={event=>setBrief(event.target.value)}/></div>
          <div className="actions"><Button kind="primary" icon="check" onClick={()=>onSaveBrief(brief)}>Save brief</Button><Button icon="copy" onClick={()=>onCopy(brief,"Brief")}>Copy brief</Button></div>
        </div>
      </section>}
      {tab==="questions" && <section className="panel">
        <div className="panel-head"><div><h2>Client questions</h2><p>Questions to settle before work starts.</p></div>{questions.length>0 && <Button icon="copy" onClick={()=>onCopy(questions.map((item,i)=>`${i+1}. ${item.question}`).join("\n"),"Questions")}>Copy questions</Button>}</div>
        <div className="panel-body">{questions.length ? questions.map(item=><div className="question" key={item.id}><Badge status={item.status}/><span>{item.question}</span></div>) : <p className="muted">There are no follow-up questions in this version.</p>}</div>
      </section>}
      <SourcePanel version={version} index={index} selected={selected}/>
    </div>
  </>;
}

function DiffCell({item,kind,empty}: {item?: ScopeChange["before"];kind:string;empty:string}) {
  return <div className={"diff-cell " + (item ? kind : "")}>{item ? <><strong>{item.title}</strong><p>{item.detail}</p>{item.status && <small>{labels[item.status]}</small>}</> : <small>{empty}</small>}</div>;
}

export function Compare({project,projects,from,to,onRange,onProject,onOpen,onRevision}:{
  project:Project;
  projects:Project[];
  from:number;
  to:number;
  onRange:(from:number,to:number)=>void;
  onProject:(project:Project)=>void;
  onOpen:()=>void;
  onRevision:()=>void;
}) {
  const canCompare = project.versions.length > 1;
  const diff = canCompare ? diffVersions(project.versions[from],project.versions[to]) : [];
  function choose(side:"from"|"to",value:number) {
    if (side==="from") {
      const prior = Math.min(value,project.versions.length-2);
      onRange(prior,Math.max(to,prior+1));
    } else {
      const later = Math.max(1,value);
      onRange(Math.min(from,later-1),later);
    }
  }
  return <>
    <div className="page-head"><div><h1 className="compare-title">Scope compare</h1><p>See what was added, changed or removed between requests.</p></div><Button icon="file" onClick={onOpen}>Open workspace</Button></div>
    <div className="compare-controls">
      <label>Project <select className="select" value={project.id} onChange={event=>{const selected=projects.find(item=>item.id===event.target.value);if(selected)onProject(selected);}}>{projects.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      {canCompare && <>
        <label>From <select className="select" value={from} onChange={event=>choose("from",Number(event.target.value))}><VersionOptions project={project}/></select></label>
        <label>To <select className="select" value={to} onChange={event=>choose("to",Number(event.target.value))}><VersionOptions project={project}/></select></label>
      </>}
    </div>
    {canCompare ? <>
      <div className="metrics diff-metrics" aria-label="Scope change totals">
        <Metric value={diff.filter(row=>row.kind==="added").length} label="Added" icon="plus" tone="teal"/>
        <Metric value={diff.filter(row=>row.kind==="changed").length} label="Changed" icon="compare" tone="amber"/>
        <Metric value={diff.filter(row=>row.kind==="removed").length} label="Removed" icon="close" tone="lav"/>
      </div>
      <section className="panel diff-panel" aria-label="Version differences">
        <div className="diff-row diff-heading"><div className="diff-cell"><strong>v{from+1}</strong><small>Earlier request</small></div><div className="diff-cell"><strong>v{to+1}</strong><small>Later request</small></div></div>
        {diff.length ? diff.map(row=><div className="diff-row" key={row.id}><div className="diff-bar"><Badge status={row.kind}/></div>
          <DiffCell item={row.before} kind={row.kind==="added"?"":row.kind} empty="Absent from earlier version"/>
          <DiffCell item={row.after} kind={row.kind==="removed"?"":row.kind} empty="Absent from later version"/>
        </div>) : <p className="empty">No differences between these requests.</p>}
      </section>
    </> : <p className="panel empty">Add a second client request to compare versions. <button type="button" className="inline-link" onClick={onRevision}>Add revision</button></p>}
  </>;
}

function Modal({title,subtitle,drawer=false,onClose,children}:{title:string;subtitle?:string;drawer?:boolean;onClose:()=>void;children:ReactNode}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const dialog = ref.current;
    dialog?.showModal();
    return ()=>{ if (dialog?.open) dialog.close(); };
  },[]);
  return <dialog ref={ref} className={"dialog " + (drawer?"drawer":"")} aria-labelledby="modal-title" onCancel={event=>{event.preventDefault();onClose();}}>
    <div className="panel-head"><div><h2 id="modal-title">{title}</h2>{subtitle && <p>{subtitle}</p>}</div><button type="button" className="close" onClick={onClose} aria-label={drawer?"Close transparency":"Close form"}>×</button></div>
    {children}
  </dialog>;
}

export function Audit({project,index,onClose}:{project:Project;index:number;onClose:()=>void}) {
  const version = project.versions[index];
  const counts = summary(version);
  const linked = version.items.flatMap(item=>{const range=quoteRange(version,item);return range ? [{item,range}] : [];});
  return <Modal title="Transparency" subtitle={`${project.name} · v${index+1}`} drawer onClose={onClose}>
    <div className="panel-body">
      <p className="muted">{version.engine==="local" ? "This draft uses a limited browser-local review." : version.engine==="remote" ? "This draft was reviewed by the connected service." : "This sample uses hand-authored review data."} Quoted evidence is matched against the original request.</p>
      <div className="audit"><strong>Review summary</strong><p>{counts.confirmed} confirmed · {counts.unclear} unclear · {counts.missing} missing</p></div>
      <div className="audit"><strong>Source links</strong><p>{linked.length} exact source {linked.length===1?"match":"matches"}. Character ranges are zero-based.</p></div>
      {linked.map(({item,range})=><div className="audit" key={item.id}><strong>{item.title}</strong><p>“{item.quote}”</p><small>Characters {range.start}–{range.end} (end exclusive)</small></div>)}
      <div className="audit"><strong>Your edits</strong><p>Brief edits are saved separately from the original wording in this browser.</p></div>
    </div>
  </Modal>;
}

export function RequestForm({project,initialRequest="",onClose,onSubmit}:{
  project?:Project;
  initialRequest?:string;
  onClose:()=>void;
  onSubmit:(source:string,name:string)=>Promise<void>;
}) {
  const [pending,setPending] = useState(false);
  const [error,setError] = useState("");
  const cancelled = useRef(false);
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const raw = new FormData(event.currentTarget);
    const request = String(raw.get("request") ?? "").trim();
    const name = String(raw.get("name") ?? "").trim();
    if (!request || (!project && !name)) {
      setError(!request?"Paste a client request to continue.":"Enter a project name.");
      return;
    }
    setPending(true);
    setError("");
    try {
      if (!cancelled.current) await onSubmit(request,name);
    } catch {
      setError("The request could not be reviewed. Try again.");
      setPending(false);
    }
  }
  function close() {
    if (pending) return;
    cancelled.current = true;
    onClose();
  }
  return <Modal title={project?"Add a client revision":"New project"} subtitle={project?.name} onClose={close}>
    <form onSubmit={submit}><div className="panel-body">
      {!project && <div className="field"><label htmlFor="project-name">Project name</label><input id="project-name" name="name" placeholder="e.g. Northstar Studio" required maxLength={80}/></div>}
      <div className="field"><label htmlFor="request">Client request</label><textarea id="request" name="request" defaultValue={initialRequest} placeholder="Paste the client’s wording here…" required maxLength={10000}/></div>
      <p className="form-note">Demo requests are reviewed and kept in this browser.</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="actions"><button type="button" className="btn subtle" onClick={close} disabled={pending}>Cancel</button><button type="submit" className="btn primary" disabled={pending}>{pending?"Reviewing…":project?"Save revision":"Create project"}</button></div>
    </div></form>
  </Modal>;
}
