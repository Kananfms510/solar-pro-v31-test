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
function backupOptions(){return {countries:countries.map(c=>c[0]),currencies,libraryLength:library.length}}
function backupStatus(message){$("backupStatus").textContent=message}
function exportProjects(){
 try{
  const projects=getProjects();
  if(!projects.length){backupStatus(tr("احفظ مشروعاً أولاً.","Save a project first."));return}
  const data=SolarBackup.encode(projects,backupOptions());
  const blob=new Blob([data],{type:"application/json;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");
  a.href=url;a.download="Kanan-Solar-Pro-Backup-"+new Date().toISOString().slice(0,10)+".json";a.hidden=true;
  document.body.append(a);
  try{a.click()}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
  backupStatus(tr("تم طلب تنزيل النسخة الاحتياطية. تحقق من مجلد التنزيلات.","Backup download requested. Check your Downloads folder."));
 }catch{backupStatus(tr("تعذر إنشاء النسخة: افحص بيانات المشاريع أو عددها أو المساحة المتاحة.","Unable to create backup: check saved project data, count or available space."))}
}
async function importProjects(file){
 if(!file)return;
 try{
  if(file.size>SolarBackup.MAX_BYTES){backupStatus(tr("حجم الملف يتجاوز 5 MB.","The file exceeds 5 MB."));return}
  const incoming=SolarBackup.decode(await file.text(),backupOptions()),merged=SolarBackup.merge(getProjects(),incoming);
  if(!merged.added){backupStatus(tr("لا توجد مشاريع جديدة للاستيراد. المكررة: ","No new projects to import. Duplicates: ")+merged.skipped);return}
  if(!confirm(tr("إضافة "+merged.added+" مشروع/مشاريع دون استبدال المحفوظة؟","Add "+merged.added+" project(s) without replacing existing projects?"))){backupStatus(tr("تم إلغاء الاستيراد.","Import cancelled."));return}
  localStorage.setItem(KEY,JSON.stringify(merged.projects));renderProjects();
  backupStatus(tr("تم الاستيراد: ","Imported: ")+merged.added+tr(" · المكررة: "," · Duplicates skipped: ")+merged.skipped);
 }catch{backupStatus(tr("تعذر الاستيراد: ملف غير صالح أو مساحة غير كافية. لم تُمسح المشاريع.","Import failed: invalid file or insufficient space. Existing projects were not cleared."))}
}
// The old key is read only after an explicit user action. This test never writes it.
function copyLegacyProjects(){
 const status=message=>text("legacyStatus",message);
 try{
  const raw=localStorage.getItem("solar-pro-v3-projects");
  if(raw===null){status(tr("لا توجد مشاريع V3.0 في هذا المتصفح. افتح النسخة القديمة على الجهاز والمتصفح نفسيهما أولاً.","No V3.0 projects in this browser. Open the older version on the same device and browser first."));return}
  const incoming=SolarBackup.convertLegacy(raw,defaults,backupOptions());
  const existing=getProjects();
  // Validate both collections and the final backup before writing a new copy.
  SolarBackup.encode(existing,backupOptions());
  const merged=SolarBackup.merge(existing,incoming);
  if(!merged.added){status(tr("لا توجد مشاريع قديمة جديدة. المكررة: ","No new legacy projects. Duplicates: ")+merged.skipped);return}
  SolarBackup.encode(merged.projects,backupOptions());
  if(!confirm(tr("نسخ "+merged.added+" مشروع/مشاريع من V3.0 إلى هذه النسخة؟ ستبقى الأصول كما هي. تستخدم الحقول الجديدة قيماً افتراضية راجعها بعد الفتح.","Copy "+merged.added+" project(s) from V3.0 into this version? Originals remain unchanged. Review default values for new fields after opening."))){status(tr("تم إلغاء النسخ.","Copy cancelled."));return}
  // Abort rather than overwrite changes from another tab while awaiting confirmation.
  if(JSON.stringify(getProjects())!==JSON.stringify(existing)){status(tr("تغيرت المشاريع في نافذة أخرى. أعد المحاولة.","Projects changed in another window. Please try again."));return}
  localStorage.setItem(KEY,JSON.stringify(merged.projects));
  renderProjects();
  status(tr("تم نسخ: ","Copied: ")+merged.added+tr(" · المكررة: "," · Duplicates: ")+merged.skipped);
 }catch{status(tr("لم تُنسخ المشاريع: توجد بيانات غير متوافقة أو مساحة غير كافية. لم تُحذف الأصول؛ احتفظ بها.","Copy failed: incompatible data or insufficient storage. Originals were not deleted; keep them."))}
}
// Preload one persistent print logo; do not recreate the image in beforeprint.
const paperLogo=document.createElement("img");
paperLogo.alt="";
paperLogo.onload=()=>{paperLogo.hidden=false};
paperLogo.onerror=()=>{paperLogo.hidden=true};
paperLogo.src="./icon-192.png";
function paperElement(tag,content,className){const e=document.createElement(tag);if(content!==undefined)e.textContent=content;if(className)e.className=className;return e}
function paperTable(headers,rows){
 const table=paperElement("table"),head=paperElement("thead"),hr=paperElement("tr"),body=paperElement("tbody");
 for(const h of headers){const th=paperElement("th",h);th.scope="col";hr.append(th)}
 head.append(hr);
 for(const row of rows){const trEl=paperElement("tr");for(const val of row){const td=paperElement("td",val);if(/^[+−-]?\d/.test(String(val))){td.dir="ltr";td.className="paper-numeric"}trEl.append(td)}body.append(trEl)}
 table.append(head,body);return table;
}
function paperPair(heading,rows){
 const block=paperElement("div");block.append(paperElement("h2",heading),paperTable([tr("البند","Item"),tr("القيمة","Value")],rows));return block;
}
function buildPaperReport(r){
 const report=$("paperReport");report.replaceChildren();report.dir=lang==="ar"?"rtl":"ltr";report.lang=lang;
 if(!r){report.append(paperElement("h2",tr("أكمل الحقول الرقمية بالقيم الصحيحة.","Complete the numeric fields with valid values.")));return}
 const s=readSettings(),header=paperElement("div",undefined,"paper-header"),icon=paperLogo,title=paperElement("div");
 title.append(paperElement("h1","Kanan Solar Pro V3.1"),paperElement("p",tr("تقرير دراسة الطاقة (تقديري)","Energy planning report (estimate)")));
 const name=$("projectName").value.trim();
 title.append(paperElement("p",tr("المشروع: ","Project: ")+(name||tr("غير مسمى","Untitled"))+" · "+new Date().toLocaleDateString(lang==="ar"?"ar":"en")));header.append(icon,title);report.append(header);
 const metricData=[
  [tr("الاستهلاك اليومي","Daily consumption"),unit(r.daily,"kWh")],
  [tr("الاستهلاك الشهري (30 يوم)","Monthly (30 days)"),unit(r.monthly,"kWh")],
  [tr("الاستهلاك السنوي (365 يوم)","Annual (365 days)"),unit(r.yearly,"kWh")],
  [tr("عدد الأجهزة","Appliance quantity"),fmt(r.deviceCount,0)],
  [tr("إجمالي قدرة الأجهزة","Connected load"),unit(r.connectedLoad,"kW")],
  [tr("الإنتاج المقارن اليومي","Comparison daily production"),unit(r.production,"kWh")]
 ];
 const metrics=paperElement("div",undefined,"paper-metrics");
 for(const [label,value] of metricData){const card=paperElement("div",undefined,"paper-metric");card.append(paperElement("div",label),paperElement("strong",value));metrics.append(card)}
 report.append(metrics,paperElement("h2",tr("الأجهزة المدخلة","Appliances")));
 const deviceRows=devices.map(d=>[deviceName(d)||tr("جهاز","Appliance"),fmt(d.watts,2),fmt(d.qty,0),fmt(d.hours,2),fmt(d.watts*d.qty*d.hours/1000,2)]);
 if(deviceRows.length)report.append(paperTable([tr("الجهاز","Appliance"),"W",tr("العدد","Qty"),tr("ساعات/يوم","h/day"),"kWh/day"],deviceRows));else report.append(paperElement("p",tr("لا توجد أجهزة.","No appliances.")));
 const results=[
  [tr("القدرة الشمسية النظرية","Theoretical solar capacity"),unit(r.theoreticalSolar,"kWp")],
  [tr("عدد الألواح النظري","Theoretical panel count"),fmt(r.panelCount,0)],
  [tr("القدرة الاسمية المحسوبة","Rounded array capacity"),unit(r.roundedPV,"kWp")],
  [tr("التخزين الاسمي النظري","Theoretical nominal storage"),unit(r.batteryCapacity,"kWh")],
  [tr("قدرة حمل الانفرتر المرجعية","Reference inverter load"),unit(r.inverterReference,"kW")],
  [tr("نسبة الطاقة اليومية","Daily energy ratio"),unit(r.coverage,"%",1)]
 ];
 const assumptions=[
  [tr("ساعات الشمس المكافئة","Peak sun hours"),fmt(s.sunHours,2)+" h"],
  [tr("معامل الأداء","Performance factor"),fmt(s.efficiency,1)+"%"],
  [tr("قدرة اللوح الافتراضية","Assumed panel rating"),fmt(s.panelWatts,0)+" W"],
  [tr("مصفوفة المقارنة","Comparison array"),unit(s.solarCapacity,"kWp")],
  [tr("مدة الاحتياط / النسبة","Backup days / share"),fmt(s.backupDays,1)+" / "+fmt(s.backupShare,1)+"%"],
  [tr("الطاقة المتاحة / كفاءة التوصيل","Usable / delivery efficiency"),fmt(s.usablePercent,1)+"% / "+fmt(s.deliveryEff,1)+"%"],
  [tr("هامش الحمل","Load margin"),fmt(s.loadMargin,1)+"%"],
  [tr("المعيار المحدد (وصفي)","Selected standard (descriptive)"),s.voltage+" V / "+s.frequency+" Hz"]
 ];
 const grid=paperElement("div",undefined,"paper-grid");grid.append(paperPair(tr("نتائج نظرية أولية","Preliminary theoretical results"),results),paperPair(tr("افتراضات الحساب","Calculation assumptions"),assumptions));report.append(grid);
 report.append(paperElement("p",tr("للتخطيط والتعلم فقط. النتائج ليست مواصفات معدات أو ضماناً لتغطية الأحمال. تعتمد على افتراضات الموقع والموسم والاستخدام. لا تعتمد عليها للشراء أو التركيب؛ يجب مراجعة مختص مؤهل. سيناريو التكلفة يستبعد الرسوم والصيانة والتمويل وتوقيت الاستهلاك.","For planning and learning only. Results are not equipment specifications or a load-coverage guarantee. They depend on site, season and use assumptions. Do not use them for purchasing or installation; consult a qualified professional. The cost scenario excludes fees, maintenance, financing and timing."),"paper-note"));
 const c= countries.find(x=>x[0]===s.country),country=c?c[lang==="ar"?1:2]:s.country;
 report.append(paperPair(tr("سيناريو التكلفة","Cost scenario"),[
  [tr("الدولة / العملة","Country / currency"),country+" / "+s.currency],
  [tr("السعر المدخل لكل kWh","Entered price per kWh"),unit(s.tariff,s.currency,4)],
  [tr("التكلفة الشهرية / السنوية","Monthly / annual cost"),unit(r.monthlyCost,s.currency)+" / "+unit(r.yearlyCost,s.currency)],
  [tr("تكلفة المشروع المدخلة","Entered project cost"),unit(r.totalCost,s.currency)],
  [tr("الحد النظري للتوفير السنوي","Theoretical annual savings ceiling"),unit(r.savings,s.currency)],
  [tr("الاسترداد النظري المبسط","Simplified theoretical payback"),unit(r.payback,tr("سنة","years"))]
 ]));

}
// Android may fire beforeprint multiple times while generating or saving a PDF.
 // Reuse the same report DOM when inputs have not changed.
let paperSignature=null;
function preparePaperReport(){
 const ok=valid(),s=ok?readSettings():null;
 const signature=JSON.stringify(ok?{lang,name:$("projectName").value.trim(),date:new Date().toDateString(),devices,settings:s}:{lang,invalid:true});
 if(signature!==paperSignature){
  buildPaperReport(ok?SolarCalc.calculate(devices,s):null);
  paperSignature=signature;
 }
 return ok;
}
async function printReport(){
 if(!preparePaperReport()){renderResults();return}
 if(!paperLogo.complete||!paperLogo.naturalWidth){
  let timeout;
  try{
   if(typeof paperLogo.decode==="function")await Promise.race([paperLogo.decode(),new Promise(r=>timeout=setTimeout(r,750))]);
  }catch{}finally{clearTimeout(timeout)}
  paperLogo.hidden=!paperLogo.naturalWidth;
 }
 window.print();
}
window.addEventListener("beforeprint",preparePaperReport);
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
 $("exportProjects").onclick=exportProjects;
 $("copyLegacyProjects").onclick=copyLegacyProjects;
 $("importProjects").onclick=()=>$("backupFile").click();
 $("backupFile").addEventListener("change",async e=>{try{await importProjects(e.target.files?.[0])}finally{e.target.value=""}});
 translate();showPage("dashboardPage");
 if("serviceWorker" in navigator&&["http:","https:"].includes(location.protocol))navigator.serviceWorker.register("./sw.js").catch(e=>console.warn("Offline cache unavailable",e));
});
