/* Pure numeric checks; no DOM, GPU, network or machine-local time assumptions. */
'use strict';
const fs=require('fs'),vm=require('vm'),path=require('path');
const root=path.resolve(__dirname,'..'),ctx={window:{},Date,console};vm.createContext(ctx);vm.runInContext(fs.readFileSync(path.join(root,'js/solar.js'),'utf8'),ctx);
const S=ctx.window.UPB.Solar,R=Math.PI/180,D=180/Math.PI,tests=[];
function check(test,pass,detail={}){tests.push({test,pass:!!pass,...detail});console.log((pass?'PASS ':'FAIL ')+test);if(!pass)throw Error(test);}
const near=(a,b,e=1e-8)=>Math.abs(a-b)<e;
check('Defaults are April at 16:00 SGT',S.config.defaultMonth===4&&S.config.defaultMinute===960);
check('Month slider represents all 12 months and time spans 07:00–19:00 in 5-minute steps',S.months.length===12&&S.config.minMinute===420&&S.config.maxMinute===1140&&S.config.stepMinutes===5);
check('Reference day and year are fixed and disclosed',S.config.day===15&&S.config.year===2026);
check('SGT 07:00 converts to the previous UTC day at 23:00',S.position({month:4,minutes:420}).utcISO==='2026-04-14T23:00:00.000Z');
check('The default 16:00 converts to 08:00 UTC',S.sample().utcISO==='2026-04-15T08:00:00.000Z');
check('Solar noon is solved instead of assuming 12:00 civil time',S.dayEvents({month:4}).noon>780&&S.dayEvents({month:4}).noon<790);
check('June morning sun is north-east; December morning sun is south-east',S.sample(6,480).azimuth<90&&S.sample(6,480).azimuth>45&&S.sample(12,480).azimuth>90&&S.sample(12,480).azimuth<135);
check('June evening sun is north-west; December evening sun is south-west',S.sample(6,1080).azimuth>270&&S.sample(12,1080).azimuth<270&&S.sample(12,1080).azimuth>225);
check('June solar noon lights north-facing normals; December lights south-facing normals',S.position({month:6,minutes:S.dayEvents({month:6}).noon}).direction[2]<0&&S.position({month:12,minutes:S.dayEvents({month:12}).noon}).direction[2]>0);
check('Morning light is from +X east, afternoon light from -X west',S.sample(4,540).direction[0]>0&&S.sample(4,960).direction[0]<0);
check('Default 16:00 bearing and elevation lie in a reasonable WNW afternoon sector',S.sample().azimuth>280&&S.sample().azimuth<285&&S.sample().apparentElevation>44&&S.sample().apparentElevation<47);
check('January 07:00 is below the horizon with zero direct beam',S.sample(1,420).apparentElevation<0&&S.sample(1,420).lighting.direct===0);
check('19:00 is not artificially forced to be sunset',S.dayEvents({month:4}).sunset>1140&&S.sample(4,1140).apparentElevation>0);
check('Low sun is warmer and weaker than midday',S.sample(4,1110).lighting.sunColor[2]<S.sample(4,780).lighting.sunColor[2]&&S.sample(4,1110).lighting.direct<S.sample(4,780).lighting.direct);
check('Sunrise light is weaker than midday',S.sample(4,450).lighting.direct<S.sample(4,780).lighting.direct*.4);
const toVec=(az,el)=>[Math.cos(el*R)*Math.sin(az*R),Math.sin(el*R),-Math.cos(el*R)*Math.cos(az*R)];
// Independent approximation from NOAA's two-page General Solar Position
// Calculations sheet. Compare angular separation, not azimuth alone near zenith.
function fourier(month,minutes){
 const day=Math.floor((Date.UTC(2026,month-1,15)-Date.UTC(2026,0,0))/86400000);
 const gamma=2*Math.PI/365*(day-1+(minutes/60-12)/24);
 const eq=229.18*(.000075+.001868*Math.cos(gamma)-.032077*Math.sin(gamma)-.014615*Math.cos(2*gamma)-.040849*Math.sin(2*gamma));
 const d=.006918-.399912*Math.cos(gamma)+.070257*Math.sin(gamma)-.006758*Math.cos(2*gamma)+.000907*Math.sin(2*gamma)-.002697*Math.cos(3*gamma)+.00148*Math.sin(3*gamma);
 const ha=(minutes+eq+4*103.78-480)/4-180,lat=1.31*R;
 const el=Math.asin(Math.sin(lat)*Math.sin(d)+Math.cos(lat)*Math.cos(d)*Math.cos(ha*R))*D;
 const az=(Math.atan2(Math.sin(ha*R),Math.cos(ha*R)*Math.sin(lat)-Math.tan(d)*Math.cos(lat))*D+540)%360;
 return toVec(az,el);
}
let maximum=0,valid=true,unitVectors=true,ranges=true;
for(let month=1;month<=12;month++)for(let minutes=420;minutes<=1140;minutes+=5){
 const p=S.sample(month,minutes),a=toVec(p.azimuth,p.elevation),b=fourier(month,minutes);
 maximum=Math.max(maximum,Math.acos(Math.max(-1,Math.min(1,a.reduce((v,x,i)=>v+x*b[i],0))))*D);
 valid=valid&&[p.elevation,p.apparentElevation,p.azimuth,p.lighting.direct,p.lighting.ambient,...p.direction,...p.lighting.background].every(Number.isFinite);
 unitVectors=unitVectors&&near(Math.hypot(...p.direction),1);
 ranges=ranges&&p.azimuth>=0&&p.azimuth<360&&p.apparentElevation>=-90&&p.apparentElevation<=90;
}
check('All 1,740 month/time samples are finite',valid);
check('All 1,740 light vectors have unit length',unitVectors);
check('Azimuth and elevation stay in valid ranges',ranges);
check('Meeus implementation agrees with independent NOAA Fourier approximation within 1.2°',maximum<1.2,{maximumSeparationDegrees:maximum});
let eventsOK=true,rootError=0;
for(let month=1;month<=12;month++){
 const e=S.dayEvents({month});eventsOK=eventsOK&&e.sunrise<e.noon&&e.noon<e.sunset;
 for(const minutes of [e.sunrise,e.sunset])rootError=Math.max(rootError,Math.abs(S.position({month,minutes}).elevation+.833));
}
check('Sunrise/noon/sunset are ordered in every month',eventsOK);
check('Sunrise and sunset roots meet the -0.833° geometric definition',rootError<1e-7,{maximumRootError:rootError});
for(const [name,o]of [['NaN time',{minutes:NaN}],['month zero',{month:0}],['month thirteen',{month:13}],['invalid day',{month:2,day:30}],['unsupported clock',{minutes:1441}],['invalid latitude',{latitude:100}]]){let threw=false;try{S.position(o);}catch(_){threw=true;}check('Rejects '+name,threw);}
check('UTC configuration produces the same instant and solar vector',near(S.position({month:4,minutes:480,utcOffset:0}).azimuth,S.sample(4,960).azimuth));
check('Near-equatorial overhead sun remains numerically stable',[3,9].every(month=>[14,15,20,21,22].every(day=>S.position({month,day,minutes:S.dayEvents({month,day}).noon}).direction.every(Number.isFinite))));
check('Source includes both primary-method attribution and no fetched weather dependence',fs.readFileSync(path.join(root,'js/solar.js'),'utf8').includes('gml.noaa.gov')&&!/fetch\(|XMLHttpRequest|geolocation/.test(fs.readFileSync(path.join(root,'js/solar.js'),'utf8')));
fs.writeFileSync(path.join(root,'source/sun-numeric-tests.json'),JSON.stringify({passed:tests.length,tests,method:'Offline NOAA/Meeus solar geometry checked against independent NOAA Fourier approximation and physical/sign invariants.'},null,2));
console.log('COMPLETE',tests.length);
