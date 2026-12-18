/* Portable, local-only backups with strict validation and non-destructive merge. */
(function(root){
"use strict";
const FORMAT="kanan-solar-pro-projects",VERSION=1,MAX_BYTES=5*1024*1024,MAX_PROJECTS=250,MAX_DEVICES=500;
const numberRules={sunHours:[0,24],efficiency:[1,100],solarCapacity:[0,100000],backupDays:[0,365],tariff:[0,1e9],projectCost:[0,1e12],panelWatts:[1,10000],backupShare:[0,100],usablePercent:[1,100],deliveryEff:[1,100],loadMargin:[0,200]};
const fail=()=>{throw Error("Invalid or unsupported backup")};
const isObject=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const inRange=(v,min,max)=>typeof v==="number"&&Number.isFinite(v)&&v>=min&&v<=max;
function cleanProject(p,opts){
 if(!isObject(p)||typeof p.id!=="string"||!p.id||p.id.length>100||typeof p.name!=="string"||!p.name.trim()||p.name.length>100||typeof p.date!=="string"||!Number.isFinite(Date.parse(p.date))||!isObject(p.settings)||!Array.isArray(p.devices)||p.devices.length>MAX_DEVICES||!["ar","en"].includes(p.lang)||typeof p.dark!=="boolean")fail();
 const s={};for(const [key,[min,max]] of Object.entries(numberRules)){const val=p.settings[key];if(!inRange(val,min,max))fail();s[key]=val}
 for(const [key,allowed] of Object.entries({country:opts.countries,currency:opts.currencies,voltage:["110","120","220","230","240"],frequency:["50","60"]})){const val=p.settings[key];if(!allowed.includes(val))fail();s[key]=val}
 const devices=p.devices.map(d=>{
  if(!isObject(d)||typeof d.name!=="string"||d.name.length>100||!inRange(d.watts,0,1000000)||!Number.isInteger(d.qty)||!inRange(d.qty,1,100000)||!inRange(d.hours,0,24)||!(d.libraryId===null||Number.isInteger(d.libraryId)&&inRange(d.libraryId,0,opts.libraryLength-1)))fail();
  return {name:d.name,libraryId:d.libraryId,watts:d.watts,qty:d.qty,hours:d.hours};
 });
 return {id:p.id,name:p.name,date:new Date(p.date).toISOString(),devices,settings:s,lang:p.lang,dark:p.dark};
}
function cleanProjects(projects,opts){if(!Array.isArray(projects)||projects.length>MAX_PROJECTS)fail();const ids=new Set();return projects.map(p=>{const clean=cleanProject(p,opts);if(ids.has(clean.id))fail();ids.add(clean.id);return clean})}
function encode(projects,opts){const result=JSON.stringify({format:FORMAT,version:VERSION,createdAt:new Date().toISOString(),projects:cleanProjects(projects,opts)},null,2);if(new TextEncoder().encode(result).length>MAX_BYTES)fail();return result}
function decode(raw,opts){if(typeof raw!=="string"||new TextEncoder().encode(raw).length>MAX_BYTES)fail();const p=JSON.parse(raw);if(!isObject(p)||p.format!==FORMAT||p.version!==VERSION)fail();return cleanProjects(p.projects,opts)}
function merge(existing,incoming){if(!Array.isArray(existing)||!Array.isArray(incoming))fail();const ids=new Set(existing.map(p=>p?.id)),result=[...existing];let added=0,skipped=0;for(const p of incoming){if(ids.has(p.id)){skipped++;continue}ids.add(p.id);result.push(p);added++}if(result.length>MAX_PROJECTS)throw Error("Project limit");return {projects:result,added,skipped}}
// Convert V3.0 saved data explicitly; never modify its original storage.
function convertLegacy(raw, defaults, opts){
 if(typeof raw!=="string"||new TextEncoder().encode(raw).length>MAX_BYTES)fail();
 const original=JSON.parse(raw);
 if(!Array.isArray(original)||original.length>MAX_PROJECTS)fail();
 const oldNumbers=["sunHours","efficiency","solarCapacity","backupDays","tariff","projectCost"];
 function numeric(v){
  if(typeof v==="number"&&Number.isFinite(v))return v;
  if(typeof v==="string"&&v.trim()!==""&&Number.isFinite(Number(v)))return Number(v);
  fail();
 }
 const converted=original.map(p=>{
  if(!isObject(p)||typeof p.id!=="string"||!p.id||!isObject(p.settings)||!Array.isArray(p.devices)||p.devices.length>MAX_DEVICES)fail();
  const settings={...defaults,country:p.settings.country,currency:p.settings.currency};
  for(const key of oldNumbers)settings[key]=numeric(p.settings[key]);
  const devices=p.devices.map(d=>{
   if(!isObject(d))fail();
   return {name:d.name,libraryId:null,watts:numeric(d.watts),qty:numeric(d.qty),hours:numeric(d.hours)};
  });
  return {id:"v30-"+p.id,name:p.name,date:p.date,settings,devices,lang:p.lang,dark:p.dark};
 });
 return cleanProjects(converted,opts);
}
const api={encode,decode,merge,convertLegacy,MAX_BYTES,MAX_PROJECTS,MAX_DEVICES};
if(typeof module==="object"&&module.exports)module.exports=api;else root.SolarBackup=api;
})(typeof globalThis!=="undefined"?globalThis:this);
