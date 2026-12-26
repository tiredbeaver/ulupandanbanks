/* Offline solar geometry for the architectural viewer.
 * NOAA/Meeus solar-coordinate equations, east-positive longitude, civil UTC offset.
 * Reference: https://gml.noaa.gov/grad/solcalc/calcdetails.html
 * Clock/azimuth conventions: https://gml.noaa.gov/grad/solcalc/solareqns.PDF
 * No location permission, clock dependence, weather feed or network call.
 * Geometry is calculated; the clear-sky RGB/intensity treatment is illustrative.
 */
'use strict';
(function (U) {
 const RAD=Math.PI/180, DEG=180/Math.PI;
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), wrap=(x,n=360)=>(x%n+n)%n;
 const sin=x=>Math.sin(x*RAD), cos=x=>Math.cos(x*RAD), tan=x=>Math.tan(x*RAD);
 const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
 const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 const config=Object.freeze({latitude:1.31,longitude:103.78,utcOffset:8,year:2026,day:15,defaultMonth:4,defaultMinute:960,minMinute:420,maxMinute:1140,stepMinutes:5});
 const months=Object.freeze(['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']);
 const monthNames=Object.freeze(['January','February','March','April','May','June','July','August','September','October','November','December']);
 function validate({year,month,day,minutes,latitude,longitude,utcOffset}) {
  if(![year,month,day,minutes,latitude,longitude,utcOffset].every(Number.isFinite))throw new TypeError('Solar inputs must be finite numbers.');
  if(!Number.isInteger(year)||year<1901||year>2099||!Number.isInteger(month)||month<1||month>12||!Number.isInteger(day)||day<1||day>new Date(Date.UTC(year,month,0)).getUTCDate())throw new RangeError('Invalid representative solar date.');
  if(minutes<0||minutes>1440||Math.abs(latitude)>89.8||Math.abs(longitude)>180||Math.abs(utcOffset)>14)throw new RangeError('Solar input is outside its supported range.');
 }
 function ephemeris(milliseconds) {
  const jd=milliseconds/86400000+2440587.5,T=(jd-2451545)/36525;
  const L=wrap(280.46646+T*(36000.76983+.0003032*T));
  const M=357.52911+T*(35999.05029-.0001537*T);
  const e=.016708634-T*(.000042037+.0000001267*T);
  const C=sin(M)*(1.914602-T*(.004817+.000014*T))+sin(2*M)*(.019993-.000101*T)+sin(3*M)*.000289;
  const omega=125.04-1934.136*T;
  const lambda=L+C-.00569-.00478*sin(omega);
  const epsilon0=23+(26+(21.448-T*(46.815+T*(.00059-T*.001813)))/60)/60;
  const epsilon=epsilon0+.00256*cos(omega);
  const declination=Math.asin(sin(epsilon)*sin(lambda))*DEG;
  const y=tan(epsilon/2)**2;
  const equationOfTime=4*DEG*(y*sin(2*L)-2*e*sin(M)+4*e*y*sin(M)*cos(2*L)-.5*y*y*sin(4*L)-1.25*e*e*sin(2*M));
  return {julianDay:jd,declination,equationOfTime};
 }
 function refraction(elevation) {
  if(elevation>85)return 0;
  const t=tan(elevation);
  if(elevation>5)return (58.1/t-.07/t**3+.000086/t**5)/3600;
  if(elevation>-.575)return (1735+elevation*(-518.2+elevation*(103.4+elevation*(-12.79+elevation*.711))))/3600;
  return (-20.774/t)/3600;
 }
 function position(options={}) {
  const o={...config,month:config.defaultMonth,minutes:config.defaultMinute,...options};validate(o);
  const milliseconds=Date.UTC(o.year,o.month-1,o.day)+(o.minutes-o.utcOffset*60)*60000;
  const e=ephemeris(milliseconds);
  const solarMinutes=wrap(o.minutes+e.equationOfTime+4*o.longitude-60*o.utcOffset,1440);
  const hourAngle=solarMinutes/4-180;
  const elevation=Math.asin(clamp(sin(o.latitude)*sin(e.declination)+cos(o.latitude)*cos(e.declination)*cos(hourAngle),-1,1))*DEG;
  // atan2 resolves morning/evening and near-zenith quadrants without acos sign guesses.
  const azimuth=wrap(Math.atan2(sin(hourAngle),cos(hourAngle)*sin(o.latitude)-tan(e.declination)*cos(o.latitude))*DEG+180);
  const apparentElevation=elevation+refraction(elevation);
  const ce=cos(apparentElevation);
  // Existing model convention: +x east; +y up; -z north.
  const direction=[ce*sin(azimuth),sin(apparentElevation),-ce*cos(azimuth)];
  return {...e,year:o.year,month:o.month,day:o.day,minutes:o.minutes,utcOffset:o.utcOffset,latitude:o.latitude,longitude:o.longitude,utcISO:new Date(milliseconds).toISOString(),solarMinutes,hourAngle,azimuth,elevation,apparentElevation,direction,aboveHorizon:apparentElevation>0};
 }
 function dayEvents(options={}) {
  const o={...config,month:config.defaultMonth,...options};
  // Sunrise/set use solar-centre geometric elevation -0.833 degrees, accounting
  // approximately for refraction and solar-disc radius. No terrain horizon mask.
  const root=(start,end,target,rising)=>{
   let a=start,b=end,fa=position({...o,minutes:a}).elevation-target,fb=position({...o,minutes:b}).elevation-target;
   if(fa*fb>0)return null;
   for(let i=0;i<36;i++){const m=(a+b)/2,v=position({...o,minutes:m}).elevation-target;if((v>0)===rising)b=m;else a=m;}
   return (a+b)/2;
  };
  // Civil solar noon is not assumed to be 12:00.
  let noon=720;
  for(let i=0;i<5;i++){const p=position({...o,minutes:clamp(noon,0,1440)});noon=720-4*o.longitude-p.equationOfTime+60*o.utcOffset;}
  const sunrise=root(0,clamp(noon,0,1440),-.833,true),sunset=root(clamp(noon,0,1440),1440,-.833,false);
  return {sunrise,sunset,noon};
 }
 // Clock-time lighting windows, inclusive of all four endpoints. These are
 // user-requested visual occupancy periods, not sunrise/sunset thresholds.
 function windowLightsAt(minutes){
  return Number.isFinite(minutes)&&((minutes>=420&&minutes<=480)||(minutes>=1080&&minutes<=1140));
 }
 function lighting(p) {
  const h=p.apparentElevation,above=Math.max(0,h),s=Math.sin(above*RAD);
  const daylight=smooth(-6,8,h),warm=1-smooth(4,24,h);
  // Relative air-mass attenuation: stable near the horizon; not measured irradiance.
  const airMass=1/(s+.50572*Math.pow(above+6.07995,-1.6364));
  const transmission=Math.exp(-.13*Math.max(0,airMass-1));
  const direct=h<=0?0:.94*transmission*smooth(0,2.5,h);
  const ambient=.045+.32*daylight+.055*Math.sqrt(s);
  const sunColor=mix([1,.97,.89],[1,.43,.17],warm);
  const skyColor=mix([.56,.66,.90],[.87,.93,1],daylight);
  const horizon=mix([.16,.20,.29],[.69,.51,.40],smooth(-6,3,h));
  const background=mix(horizon,[.77,.85,.89],smooth(3,21,h));
  let phase=h<=0?(p.hourAngle<0?'Before sunrise':'After sunset'):h<8?(p.hourAngle<0?'Soft sunrise light':'Warm evening light'):h<18?'Low-angle sunlight':'Daylight';
  return {direction:p.direction.slice(),sunColor,skyColor,background,direct,ambient,phase,daylight,apparentElevation:h,azimuth:p.azimuth,minutes:p.minutes,windowLightsActive:windowLightsAt(p.minutes)};
 }
 function sample(month=4,minutes=960){const p=position({month,minutes});return {...p,lighting:lighting(p)};}
 const cardinal=az=>['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'][Math.round(wrap(az)/22.5)%16];
 function clock(minutes){if(!Number.isFinite(minutes))return '—';const m=wrap(Math.round(minutes),1440),h=Math.floor(m/60);return `${h%12||12}:${String(m%60).padStart(2,'0')} ${h<12?'am':'pm'}`;}
 U.Solar={config,months,monthNames,position,ephemeris,dayEvents,lighting,sample,cardinal,clock,windowLightsAt};
})(window.UPB=window.UPB||{});
