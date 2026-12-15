/* CORE — the only shared namespace. Data and playback remain in core.js. */
window.Folia = (() => {
  'use strict';
  const clamp = (n,lo=0,hi=1)=>Math.min(hi,Math.max(lo,n));
  const lerp=(a,b,t)=>a+(b-a)*t;
  const hash=(s='')=>Array.from(String(s)).reduce((n,c)=>Math.imul(n^c.codePointAt(0),16777619)>>>0,2166136261);
  const random=seed=>{let n=seed>>>0;return()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296;};};
  const store={get(key,fallback){try{return JSON.parse(localStorage.getItem('folia.'+key)??localStorage.getItem('foliaV5.'+key))??fallback;}catch{return fallback;}},set(key,v){try{localStorage.setItem('folia.'+key,JSON.stringify(v));}catch{}}};
  const el=(tag,attrs={},parent)=>{const n=document.createElement(tag);for(const[k,v]of Object.entries(attrs)){if(k==='text')n.textContent=v;else if(k==='class')n.className=v;else n.setAttribute(k,v);}parent?.append(n);return n;};
  const fmt=t=>{t=Math.max(0,Math.floor(Number.isFinite(t)?t:0));return `${String(Math.floor(t/60)).padStart(2,'0')}:${String(t%60).padStart(2,'0')}`;};
  const bus=new EventTarget();
  return {clamp,lerp,hash,random,store,el,fmt,bus,emit:(name,detail)=>bus.dispatchEvent(new CustomEvent(name,{detail})),on:(name,fn)=>bus.addEventListener(name,e=>fn(e.detail)),visualizers:new Map(),version:14,build:'listening-room-1.0'};
})();
