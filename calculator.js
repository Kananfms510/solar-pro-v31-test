/* Pure planning arithmetic. No electrical installation or compatibility sizing. */
(function(root){
"use strict";
function calculate(devices,s){
  const daily=devices.reduce((sum,d)=>sum+d.watts*d.qty*d.hours/1000,0);
  const connectedLoad=devices.reduce((sum,d)=>sum+d.watts*d.qty/1000,0);
  const monthly=daily*30, yearly=daily*365;
  const factor=s.efficiency/100;
  const production=s.solarCapacity*s.sunHours*factor;
  const theoreticalSolar=s.sunHours>0?daily/(s.sunHours*factor):null;
  const panelCount=theoreticalSolar===null?null:Math.ceil(theoreticalSolar*1000/s.panelWatts);
  const roundedPV=panelCount===null?null:panelCount*s.panelWatts/1000;
  const backupEnergy=daily*s.backupDays*s.backupShare/100;
  const batteryCapacity=backupEnergy/((s.usablePercent/100)*(s.deliveryEff/100));
  const inverterReference=connectedLoad*(1+s.loadMargin/100);
  const savings=Math.min(daily,production)*365*s.tariff;
  return {daily,monthly,yearly,connectedLoad,deviceCount:devices.reduce((a,d)=>a+d.qty,0),
    production,theoreticalSolar,panelCount,roundedPV,backupEnergy,batteryCapacity,inverterReference,
    coverage:daily?Math.min(100,production/daily*100):null,balance:production-daily,
    monthlyCost:monthly*s.tariff,yearlyCost:yearly*s.tariff,totalCost:s.projectCost,savings,
    payback:savings>0&&s.projectCost>0?s.projectCost/savings:null};
}
const api={calculate};
if(typeof module==="object"&&module.exports)module.exports=api;else root.SolarCalc=api;
})(typeof globalThis!=="undefined"?globalThis:this);
