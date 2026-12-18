"use strict";
const $=id=>document.getElementById(id);
const KEY="kanan-v31-sandbox-projects";
const PREF="kanan-v31-sandbox-preferences";
const library=[
 ["إضاءة LED","LED light",10],["مروحة","Fan",60],["تلفزيون","TV",100],["ثلاجة","Refrigerator",150],
 ["كمبيوتر محمول","Laptop",65],["كمبيوتر مكتبي","Desktop",250],["غسالة","Washing machine",500],
 ["مكيف","Air conditioner",1200],["سخان مياه","Water heater",2000],["شاحن هاتف","Phone charger",15],
 ["راوتر","Router",12],["فريزر","Freezer",200]
];
const countries=[
 ["SD","السودان","Sudan","SDG"],["EG","مصر","Egypt","EGP"],["SA","السعودية","Saudi Arabia","SAR"],
 ["AE","الإمارات","United Arab Emirates","AED"],["US","الولايات المتحدة","United States","USD"],
 ["DE","ألمانيا","Germany","EUR"],["KE","كينيا","Kenya","KES"],["NG","نيجيريا","Nigeria","NGN"],
 ["ZA","جنوب أفريقيا","South Africa","ZAR"],["MA","المغرب","Morocco","MAD"],["ET","إثيوبيا","Ethiopia","ETB"],
 ["TN","تونس","Tunisia","TND"],["DZ","الجزائر","Algeria","DZD"],["GH","غانا","Ghana","GHS"],
 ["OTHER","أخرى","Other","USD"]
];
const currencies=[...new Set(countries.map(c=>c[3]).concat(["XOF","XAF","UGX","TZS","ZMW","AOA","MZN","LYD","JOD","KWD","QAR","OMR","BHD","IQD","YER","SOS","MRU","DJF","KMF","LBP","SYP","SSP","CDF","RWF","BIF","GMD","SLL","GNF","LRD","MWK","BWP","NAD","LSL","SZL","MGA","MUR","SCR","STN","CVE","ERN","GBP","CAD","AUD"]))];
const defaults={country:"US",currency:"USD",sunHours:5,efficiency:75,solarCapacity:1,backupDays:1,tariff:0.15,projectCost:0,panelWatts:550,backupShare:100,usablePercent:80,deliveryEff:90,voltage:"230",frequency:"50",loadMargin:25};
let lang="ar",dark=false,devices=[],editingId=null;
const tr=(ar,en)=>lang==="ar"?ar:en;
function setStatus(message){$("status").textContent=message}
function text(id,value){$(id).textContent=value}
function fmt(n,d=2){return n===null||!Number.isFinite(n)?"—":n.toLocaleString("en-US",{maximumFractionDigits:d,minimumFractionDigits:d})}
function unit(n,u,d=2){return n===null||!Number.isFinite(n)?"—":fmt(n,d)+" "+u}
function safeNumber(value,min,max,fallback){if(value===""||value===null||value===undefined)return fallback;const n=Number(value);return Number.isFinite(n)&&n>=min&&n<=max?n:fallback}
function sanitizeDevice(d){
 const i=Number.isInteger(d.libraryId)&&library[d.libraryId]?d.libraryId:null;
 return {name:String(d.name??"").slice(0,100),libraryId:i,watts:safeNumber(d.watts,0,1000000,100),qty:Math.floor(safeNumber(d.qty,1,100000,1)),hours:safeNumber(d.hours,0,24,1)};
}
function deviceName(d){const entry=d.libraryId===null?null:library[d.libraryId];return entry&&(d.name===entry[0]||d.name===entry[1])?entry[lang==="ar"?0:1]:d.name}
function readSettings(){const s={};for(const id of Object.keys(defaults)){const el=$(id);s[id]=el.type==="number"?Number(el.value):el.value}return s}
function applySettings(s={}){for(const [id,v] of Object.entries(defaults)){const el=$(id),val=s[id]??v;if(el.type==="number"){el.value=safeNumber(val,Number(el.min),Number(el.max),v)}else{el.value=String(val);if(!el.value)el.value=String(v)}}}
function fillSelectors(){
 const country=$("country"),cur=$("currency"),lib=$("deviceLibrary");
 const c=country.value||defaults.country,m=cur.value||defaults.currency,l=lib.value||"0";
 country.replaceChildren(...countries.map(x=>new Option(x[lang==="ar"?1:2],x[0])));
 cur.replaceChildren(...currencies.map(x=>new Option(x,x)));
 lib.replaceChildren(...library.map((x,i)=>new Option(x[lang==="ar"?0:1]+" — "+x[2]+" W",i)));
 country.value=c;cur.value=m;lib.value=l;
}
function renderDevices(){
 const container=$("devices");container.replaceChildren();
 if(!devices.length){const p=document.createElement("p");p.className="muted";p.textContent=tr("أضف جهازاً من المكتبة أو جهازاً مخصصاً.","Add an appliance from the library or create a custom one.");container.append(p)}
 devices.forEach((d,i)=>{
  const card=document.createElement("div");card.className="device";
  function field(title,key,type,min,max,step){
   const label=document.createElement("label");label.append(title);
   const el=document.createElement("input");el.type=type;el.name=key;el.value=key==="name"?deviceName(d):d[key];
   if(type==="number"){el.min=min;el.max=max;el.step=step;el.required=true}else el.maxLength=100;
   el.addEventListener("input",()=>{if(type==="text"){if(el.value!==deviceName(d)){d.name=el.value;d.libraryId=null}}else if(el.value!==""&&el.checkValidity())d[key]=Number(el.value);renderResults()});
   label.append(el);return label;
  }
  card.append(field(tr("اسم الجهاز","Appliance name"),"name","text"));
  const fields=document.createElement("div");fields.className="fields";
  fields.append(field(tr("القدرة W","Watts"),"watts","number",0,1000000,"any"),field(tr("العدد","Quantity"),"qty","number",1,100000,1),field(tr("ساعات/يوم","Hours/day"),"hours","number",0,24,"any"));
  const bottom=document.createElement("div");bottom.className="device-footer";
  const e=document.createElement("output");e.id="deviceEnergy"+i;e.className="muted";
  const del=document.createElement("button");del.type="button";del.className="remove";del.textContent=tr("حذف","Remove");
  del.addEventListener("click",()=>{devices.splice(i,1);renderDevices();renderResults()});
  bottom.append(e,del);card.append(fields,bottom);container.append(card);
 });
}
function addDevice(data={}){devices.push(sanitizeDevice(data));renderDevices();renderResults()}
const ids=["daily","monthly","yearly","connectedLoad","deviceCount","production","coverage","balance","solarRequired","panelCount","roundedPV","backupEnergy","batteryCapacity","inverterReference","dashPanels","dashBattery","dashInverter","monthlyCost","yearlyCost","totalCost","savings","payback"];
function valid(){return [...document.querySelectorAll('input[type="number"]')].every(i=>i.value!==""&&i.checkValidity()&&Number.isFinite(Number(i.value)))}
function renderResults(){
 if(!valid()){
   ids.forEach(id=>text(id,"—"));document.querySelectorAll('[id^="deviceEnergy"]').forEach(e=>e.textContent="—");$("chart").replaceChildren();setStatus(tr("أكمل الحقول الرقمية بالقيم الصحيحة.","Enter valid numeric values."));return null;
 }
 setStatus("");
 const s=readSettings(),r=SolarCalc.calculate(devices,s),money=n=>unit(n,s.currency);
 for(const id of ["daily","monthly","yearly","production","balance","backupEnergy","batteryCapacity"])text(id,unit(r[id],"kWh"));
 text("connectedLoad",unit(r.connectedLoad,"kW"));text("deviceCount",fmt(r.deviceCount,0));text("coverage",unit(r.coverage,"%",1));
 text("solarRequired",unit(r.theoreticalSolar,"kWp"));text("roundedPV",unit(r.roundedPV,"kWp"));text("panelCount",fmt(r.panelCount,0));
 text("inverterReference",unit(r.inverterReference,"kW"));text("acStandard",s.voltage+" V / "+s.frequency+" Hz");
 text("dashPanels",fmt(r.panelCount,0));text("dashBattery",unit(r.batteryCapacity,"kWh"));text("dashInverter",unit(r.inverterReference,"kW"));
 for(const id of ["monthlyCost","yearlyCost","totalCost","savings"])text(id,money(r[id]));
 text("payback",unit(r.payback,tr("سنة","years")));
 const chart=$("chart");chart.replaceChildren();
 if(!devices.length||!r.daily){const p=document.createElement("p");p.className="muted";p.textContent=tr("لا توجد طاقة مستهلكة لعرضها.","No energy consumption to display.");chart.append(p)}
 devices.forEach((d,i)=>{
  const e=d.watts*d.qty*d.hours/1000;
  text("deviceEnergy"+i,unit(e,"kWh/day"));
  if(!r.daily)return;
  const percent=e/r.daily*100,row=document.createElement("div"),label=document.createElement("div"),name=document.createElement("span"),value=document.createElement("span"),track=document.createElement("div"),bar=document.createElement("div");
  row.className="chart-row";label.className="chart-label";track.className="chart-track";bar.className="chart-bar";name.textContent=deviceName(d)||tr("جهاز ","Appliance ")+(i+1);value.textContent=unit(e,"kWh")+" · "+fmt(percent,1)+"%";bar.style.width=percent+"%";label.append(name,value);track.append(bar);row.append(label,track);chart.append(row);
 });
 return r;
}
function showPage(id){document.querySelectorAll("[data-page]").forEach(el=>el.hidden=el.id!==id);document.querySelectorAll("[data-target]").forEach(b=>{const active=b.dataset.target===id;b.classList.toggle("active",active);if(active)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current")});window.scrollTo({top:0,behavior:"instant"})}
function savePrefs(){try{localStorage.setItem(PREF,JSON.stringify({lang,dark}))}catch{}}
function translate(){
 document.documentElement.lang=lang;document.documentElement.dir=lang==="ar"?"rtl":"ltr";
 document.querySelectorAll("[data-ar][data-en]").forEach(el=>el.textContent=el.dataset[lang]);
 text("languageButton",tr("English","العربية"));
 $("themeButton").setAttribute("aria-label",tr("تبديل المظهر","Toggle theme"));
 $("themeButton").setAttribute("aria-pressed",String(dark));
 document.querySelector("nav").setAttribute("aria-label",tr("أقسام التطبيق","App sections"));
 fillSelectors();renderDevices();renderProjects();renderResults();savePrefs();
}
function getProjects(){
 const raw=localStorage.getItem(KEY);if(!raw)return [];
 const data=JSON.parse(raw);if(!Array.isArray(data))throw Error("Invalid project storage");return data;
}
function saveProject(){
 if(!renderResults())return;
 const name=$("projectName").value.trim();
 if(!name){setStatus(tr("أدخل اسم المشروع.","Enter a project name."));$("projectName").focus();return}
 try{
  const projects=getProjects(),id=editingId??(globalThis.crypto?.randomUUID?.()??String(Date.now())+"-"+Math.random().toString(36).slice(2)),project={id,name,date:new Date().toISOString(),devices:devices.map(d=>({...d})),settings:readSettings(),lang,dark};
  const i=projects.findIndex(p=>p.id===id);
  if(i<0)projects.push(project);else projects[i]=project;
  localStorage.setItem(KEY,JSON.stringify(projects));editingId=id;renderProjects();setStatus(tr("تم حفظ المشروع.","Project saved."));
 }catch{setStatus(tr("تعذر حفظ المشروع. لم تُمسح البيانات.","Unable to save project. Data has not been cleared."))}
}
function loadProject(p){
 if(!confirm(tr("فتح المشروع يستبدل الحسابات غير المحفوظة. متابعة؟","Opening replaces unsaved calculations. Continue?")))return;
 devices=Array.isArray(p.devices)?p.devices.filter(x=>x&&typeof x==="object").map(sanitizeDevice):[];
 editingId=p.id;lang=p.lang==="en"?"en":"ar";dark=Boolean(p.dark);document.body.classList.toggle("dark",dark);$("projectName").value=String(p.name??"");
 applySettings(p.settings||{});translate();showPage("dashboardPage");
}
function deleteProject(id){
 if(!confirm(tr("هل تريد حذف المشروع المحفوظ؟","Delete the saved project?")))return;
 try{localStorage.setItem(KEY,JSON.stringify(getProjects().filter(p=>p.id!==id)));if(editingId===id)editingId=null;renderProjects();setStatus(tr("تم حذف المشروع.","Project deleted."))}catch{setStatus(tr("تعذر حذف المشروع.","Unable to delete project."))}
}
function renderProjects(){
 const container=$("projects");container.replaceChildren();
 try{
  const projects=getProjects();
  if(!projects.length){const p=document.createElement("p");p.className="muted";p.textContent=tr("لا توجد مشاريع محفوظة.","No saved projects.");container.append(p)}
  for(const p of projects){
   if(!p||typeof p!=="object")continue;
   const card=document.createElement("div");card.className="project";const h=document.createElement("h3");h.textContent=String(p.name??"");
   const date=document.createElement("p");date.className="muted";date.textContent=new Date(p.date).toLocaleDateString(lang==="ar"?"ar":"en");
   const actions=document.createElement("div");actions.className="actions";const open=document.createElement("button"),del=document.createElement("button");open.textContent=tr("فتح المشروع","Open project");open.onclick=()=>loadProject(p);del.className="remove";del.textContent=tr("حذف","Delete");del.onclick=()=>deleteProject(p.id);actions.append(open,del);card.append(h,date,actions);container.append(card);
  }
 }catch{const p=document.createElement("p");p.className="notice";p.textContent=tr("تعذر قراءة البيانات المحفوظة. لم تُمسح.","Unable to read saved data. It has not been cleared.");container.append(p)}
}
function resetProject(){if(!confirm(tr("بدء مشروع جديد يستبدل الحسابات غير المحفوظة. متابعة؟","Start a new project and discard unsaved calculations?")))return;editingId=null;devices=[];$("projectName").value="";applySettings();renderDevices();renderResults();showPage("devicesPage")}
function printReport(){
 if(!renderResults())return;
 const pages=[...document.querySelectorAll("[data-page]")],states=pages.map(p=>p.hidden);
 pages.forEach(p=>p.hidden=p.id==="projectsPage");
 function restore(){pages.forEach((p,i)=>p.hidden=states[i])}
 try{window.print()}finally{restore()}
}
document.addEventListener("DOMContentLoaded",()=>{
 try{const p=JSON.parse(localStorage.getItem(PREF)||"{}");lang=p.lang==="en"?"en":"ar";dark=Boolean(p.dark)}catch{}
 document.body.classList.toggle("dark",dark);
 fillSelectors();applySettings();
 $("languageButton").onclick=()=>{if(!valid()){setStatus(tr("صحح القيم الرقمية قبل تغيير اللغة.","Fix invalid fields before changing language."));return}lang=lang==="ar"?"en":"ar";translate()};
 $("themeButton").onclick=()=>{dark=!dark;document.body.classList.toggle("dark",dark);$("themeButton").setAttribute("aria-pressed",String(dark));savePrefs()};
 document.querySelectorAll("[data-target],[data-jump]").forEach(b=>b.onclick=()=>showPage(b.dataset.target||b.dataset.jump));
 $("addLibrary").onclick=()=>{const i=Number($("deviceLibrary").value),a=library[i];if(a&&valid())addDevice({name:a[lang==="ar"?0:1],libraryId:i,watts:a[2],qty:1,hours:1})};
 $("addCustom").onclick=()=>{if(valid())addDevice()};
 $("sampleDevices").onclick=()=>{
  if(devices.length&&!confirm(tr("استبدال الأجهزة الحالية بالمثال؟","Replace current appliances with the sample?")))return;
  devices=[{libraryId:3,name:"ثلاجة",watts:150,qty:1,hours:8},{libraryId:1,name:"مروحة",watts:60,qty:3,hours:8},{libraryId:2,name:"تلفزيون",watts:100,qty:1,hours:5},{libraryId:0,name:"إضاءة LED",watts:10,qty:6,hours:5}].map(sanitizeDevice);renderDevices();renderResults()
 };
 Object.keys(defaults).forEach(id=>$(id).addEventListener("input",renderResults));
 $("country").addEventListener("change",()=>{const c=countries.find(x=>x[0]===$("country").value);if(c)$("currency").value=c[3];renderResults()});
 $("saveProject").onclick=saveProject;$("newProject").onclick=resetProject;$("printReport").onclick=printReport;
 translate();showPage("dashboardPage");
 if("serviceWorker" in navigator&&["http:","https:"].includes(location.protocol))navigator.serviceWorker.register("./sw.js").catch(e=>console.warn("Offline cache unavailable",e));
});
