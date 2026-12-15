{
/* ====== SUMBER DATA: Google Sheet panel admin ====== */
const SHEET_ID="1vRgq_M_9bSaclF5zjpCWrEoiXikzh5j1vS4quOkKY1M";
const GID={pengajian:101,acara:102,galeri:103,pengaturan:104,umum:106,sholawat:107,nadhom:108};
const csvUrl=g=>`https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv&gid=${g}&t=${Date.now()}`;
/* versi web (iPhone/browser): jalur gviz langsung mengizinkan akses dari browser tanpa pengalihan */
const gvizUrl=g=>`https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&headers=1&gid=${g}&t=${Date.now()}`;

/* Data bawaan (dipakai jika belum pernah tersambung internet) */
const DEF={pengajian:[
 {d:0,t:"05.30",e:"06.30",k:"Tafsir Jalalain",f:"Tafsir",u:"KH. Abdullah Faqih",p:"Masjid utama"},
 {d:1,t:"05.30",e:"06.30",k:"Fathul Qarib",f:"Fiqih",u:"Ust. Muhammad Ridwan",p:"Aula putra"},
 {d:2,t:"05.30",e:"06.30",k:"Ta'limul Muta'allim",f:"Akhlak",u:"Ust. Ahmad Zaini",p:"Aula putra"},
 {d:3,t:"05.30",e:"06.30",k:"Safinatun Najah",f:"Fiqih",u:"Ust. Hasan Basri",p:"Kelas 1"},
 {d:4,t:"20.00",e:"21.30",k:"Maulid & Sholawat",f:"Rutin",u:"Seluruh santri",p:"Masjid utama"},
 {d:5,t:"07.00",e:"08.00",k:"Nashaihul 'Ibad",f:"Nasihat",u:"KH. Abdullah Faqih",p:"Masjid utama"},
 {d:6,t:"05.30",e:"06.30",k:"Alfiyah Ibnu Malik",f:"Nahwu",u:"Ust. Muhammad Ridwan",p:"Kelas 3"}],
 acara:[],galeri:[],umum:[],set:{}};

const KOTA=[
 ["Bandung",-6.9175,107.6191,7],["Jakarta",-6.2088,106.8456,7],["Bogor",-6.5971,106.806,7],["Tasikmalaya",-7.3274,108.2207,7],["Cirebon",-6.732,108.5523,7],
 ["Semarang",-6.9667,110.4167,7],["Yogyakarta",-7.7956,110.3695,7],["Surabaya",-7.2575,112.7521,7],["Kediri",-7.848,112.0178,7],["Jombang",-7.5469,112.2331,7],
 ["Malang",-7.9666,112.6326,7],["Serang",-6.12,106.1503,7],["Medan",3.5952,98.6722,7],["Padang",-0.9471,100.4172,7],["Palembang",-2.9761,104.7754,7],
 ["Banjarmasin",-3.3186,114.5944,8],["Makassar",-5.1477,119.4327,8],["Mataram",-8.5833,116.1167,8],["Ambon",-3.6954,128.1814,9],["Jayapura",-2.5337,140.7181,9]];
const ZONA={7:"WIB",8:"WITA",9:"WIT"};
const HARI=["Ahad","Senin","Selasa","Rabu","Kamis","Jum'at","Sabtu"];
const HS=["Ahd","Sen","Sel","Rab","Kam","Jum","Sab"];
const BLN=["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];
const SHOLAT=[["Imsak",1],["Subuh",0],["Terbit",1],["Dzuhur",0],["Ashar",0],["Maghrib",0],["Isya",0]];

/* ====== util ====== */
const store={get(k,d){try{const v=localStorage.getItem("sakah."+k);return v?JSON.parse(v):d}catch{return d}},set(k,v){try{localStorage.setItem("sakah."+k,JSON.stringify(v))}catch{}}};
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pad=n=>String(n).padStart(2,"0");
const toast=m=>{const t=$("toast");t.textContent=m;t.classList.add("on");clearTimeout(toast.h);toast.h=setTimeout(()=>t.classList.remove("on"),2600)};
const Cap=window.Capacitor,native=!!(Cap&&Cap.isNativePlatform&&Cap.isNativePlatform());
const LN=native?Cap.Plugins.LocalNotifications:null;
const SK=native?Cap.Plugins.Sakah:null;

let DATA=store.get("data",null)||DEF;
let cityIx=store.get("city",null);
let alarms=store.get("alarms",{});
const city=()=>KOTA[cityIx??0];
const nowCity=()=>{const d=new Date(Date.now()+city()[3]*36e5);return {y:d.getUTCFullYear(),m:d.getUTCMonth(),d:d.getUTCDate(),w:d.getUTCDay(),h:d.getUTCHours(),mi:d.getUTCMinutes(),s:d.getUTCSeconds()}};

/* ====== CSV & parsing sheet ====== */
function csv(t){const rows=[];let r=[],f="",q=false;for(let i=0;i<t.length;i++){const c=t[i];
 if(q){if(c=='"'){if(t[i+1]=='"'){f+='"';i++}else q=false}else f+=c}
 else if(c=='"')q=true;else if(c==","){r.push(f);f=""}else if(c=="\n"||c=="\r"){if(c=="\r"&&t[i+1]=="\n")i++;r.push(f);rows.push(r);r=[];f=""}else f+=c}
 if(f!==""||r.length){r.push(f);rows.push(r)}return rows.slice(1).map(x=>x.map(v=>v.trim())).filter(x=>x.some(Boolean))}
const normJam=v=>{const m=String(v).match(/(\d{1,2})[.:](\d{2})/);return m?pad(m[1])+"."+m[2]:v};
const hariIx=v=>{const x=v.toLowerCase().replace(/[^a-z]/g,"");return ["ahad","senin","selasa","rabu","kamis","jumat","sabtu"].indexOf(x==="minggu"?"ahad":x)};
/* "Malam Rabu" = Selasa malam: disimpan di hari sebelumnya */
function parseHari(v){const m=String(v).trim().match(/^malam\s+(.+)$/i);if(m){const i=hariIx(m[1]);return {d:i<0?-1:(i+6)%7,mal:i<0?"":"Malam "+HARI[i]}}return {d:hariIx(v),mal:""}}
const BADA={subuh:"Subuh",shubuh:"Subuh",dzuhur:"Dzuhur",zuhur:"Dzuhur",dhuhur:"Dzuhur",duhur:"Dzuhur",ashar:"Ashar",asar:"Ashar",ashr:"Ashar",maghrib:"Maghrib",magrib:"Maghrib",isya:"Isya",isyak:"Isya",isa:"Isya"};
function normMulai(v){v=String(v).trim();if(!v)return "";const m=v.toLowerCase().match(/^ba.?k?da?\s*'?\s*([a-z]+)/);if(m&&BADA[m[1]])return "Ba'da "+BADA[m[1]];if(/^selesai$/i.test(v))return "Selesai";return normJam(v)}
function tgl(v){let m=v.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})$/);if(m)return Date.UTC(+m[3],m[2]-1,+m[1]);m=v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);if(m)return Date.UTC(+m[1],m[2]-1,+m[3]);return NaN}
function driveId(u){const m=String(u).match(/\/d\/([\w-]{20,})/)||String(u).match(/[?&]id=([\w-]{20,})/);return m?m[1]:null}
function imgSrc(u,w){const id=driveId(u);return id?`https://lh3.googleusercontent.com/d/${id}=w${w}`:u}
function imgAlt(u,w){const id=driveId(u);return id?`https://drive.google.com/thumbnail?id=${id}&sz=w${w}`:u}

async function getCsvFrom(u){const r=await fetch(u,{cache:"no-store"});if(!r.ok)throw new Error(r.status);const t=await r.text();if(/^\s*<!DOCTYPE|<html/i.test(t))throw new Error("bukan csv");return csv(t)}
async function getCsv(g){if(native)return getCsvFrom(csvUrl(g));try{return await getCsvFrom(gvizUrl(g))}catch(e){return getCsvFrom(csvUrl(g))}}
let syncing=false;
async function sync(manual){if(syncing)return;syncing=true;$("syncTxt").textContent="Memperbarui…";$("sync").classList.add("busy");
 try{const [pj,ac,gl,st,um,sw,nd]=await Promise.all([getCsv(GID.pengajian),getCsv(GID.acara),getCsv(GID.galeri),getCsv(GID.pengaturan),getCsv(GID.umum).catch(()=>[]),getCsv(GID.sholawat).catch(()=>null),getCsv(GID.nadhom).catch(()=>null)]);
  const set={};for(const r of st)if(r[0])set[r[0].toLowerCase()]=r[1]||"";
  DATA={pengajian:pj.map(r=>({d:hariIx(r[0]||""),t:normJam(r[1]||""),e:normJam(r[2]||""),k:r[3]||"",f:r[4]||"",u:r[5]||"",p:r[6]||""})).filter(p=>p.d>=0&&p.k),
   acara:ac.map(r=>({ts:tgl(r[0]||""),j:normJam(r[1]||""),n:r[2]||"",p:r[3]||""})).filter(a=>!isNaN(a.ts)&&a.n),
   galeri:gl.filter(r=>r[0]).map(r=>({u:r[0],c:r[1]||""})),umum:um.map(r=>{const h=parseHari(r[1]||"");return {g:(r[0]||"").trim(),d:h.d,mal:h.mal,t:normMulai(r[2]||""),e:normMulai(r[3]||""),k:r[4]||"",u:r[5]||"",p:r[6]||""}}).filter(p=>p.g&&p.d>=0),set,at:Date.now(),
   sholawat:sw?groupRows(sw):DATA.sholawat,nadhom:nd?groupRows(nd):DATA.nadhom};
  store.set("data",DATA);
  if(store.get("city",null)===null){const k=KOTA.findIndex(c=>c[0].toLowerCase()===(set["kota bawaan"]||"").toLowerCase());if(k>=0){cityIx=k;renderCity();lastDay=-1;T=times(nowCity().y,nowCity().m,nowCity().d)}}
  renderAll();if(manual)toast("Data sudah terbaru")}
 catch(e){if(manual)toast("Gagal memperbarui. Periksa koneksi internet lalu coba lagi.")}
 finally{syncing=false;$("sync").classList.remove("busy");syncLabel()}}
function syncLabel(){const a=DATA.at;$("syncTxt").textContent=a?"Diperbarui "+new Date(a).toLocaleString("id-ID",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}):"Belum tersambung ke data pesantren"}

/* ====== perhitungan waktu sholat (Kemenag) ====== */
const R=Math.PI/180,sin=x=>Math.sin(x*R),cos=x=>Math.cos(x*R),tan=x=>Math.tan(x*R),asin=x=>Math.asin(x)/R,acos=x=>Math.acos(x)/R,atan2=(y,x)=>Math.atan2(y,x)/R,fix=(a,b)=>{a-=b*Math.floor(a/b);return a<0?a+b:a};
function sun(jd){const D=jd-2451545,g=fix(357.529+.98560028*D,360),q=fix(280.459+.98564736*D,360),L=fix(q+1.915*sin(g)+.02*sin(2*g),360),e=23.439-.00000036*D;
 const ra=fix(atan2(cos(e)*sin(L),cos(L))/15,24);return {dec:asin(sin(e)*sin(L)),eqt:q/15-ra}}
function julian(y,m,d){if(m<=2){y--;m+=12}const A=Math.floor(y/100),B=2-A+Math.floor(A/4);return Math.floor(365.25*(y+4716))+Math.floor(30.6001*(m+1))+d+B-1524.5}
function times(y,m,d){const [,lat,lng,tz]=city();const jd=julian(y,m+1,d)-lng/360;const s=sun(jd+.5);
 let eq=s.eqt;eq=eq>12?eq-24:eq<-12?eq+24:eq;const noon=12-eq;
 const T=a=>acos((-sin(a)-sin(s.dec)*sin(lat))/(cos(s.dec)*cos(lat)))/15;
 const asrA=-Math.atan(1/(1+tan(Math.abs(lat-s.dec))))/R;
 const base=noon+tz-lng/15,ih=2/60;
 const t={Subuh:base-T(20)+ih,Terbit:base-T(.833)-ih,Dzuhur:base+ih,Ashar:base+T(asrA)+ih,Maghrib:base+T(.833)+ih,Isya:base+T(18)+ih};
 t.Imsak=t.Subuh-10/60;return t}
const hm=h=>{const mins=Math.round(h*60);return pad(Math.floor(mins/60)%24)+":"+pad(mins%60)};
const toMin=h=>Math.round(h*60);

/* ====== kalender Hijriah ====== */
const HBLN=["Muharram","Safar","Rabiul Awal","Rabiul Akhir","Jumadil Awal","Jumadil Akhir","Rajab","Sya'ban","Ramadhan","Syawal","Dzulqa'dah","Dzulhijjah"];
function hijri(y,m,d){try{const f=new Intl.DateTimeFormat("en-u-ca-islamic-umalqura",{day:"numeric",month:"numeric",year:"numeric",timeZone:"UTC"}).formatToParts(new Date(Date.UTC(y,m,d)));
  const g=t=>parseInt((f.find(p=>p.type===t)||{}).value,10),hy=g("year"),hm=g("month"),hd=g("day");if(hy>1400&&hy<1700&&hm>=1&&hm<=12&&hd>=1&&hd<=30)return [hd,hm,hy]}catch{}
 const F=Math.floor;let l=julian(y,m+1,d)+.5-1948440+10632;const n=F((l-1)/10631);l=l-10631*n+354;
 const j=F((10985-l)/5316)*F(50*l/17719)+F(l/5670)*F(43*l/15238);l=l-F((30-j)/15)*F(17719*j/50)-F(j/16)*F(15238*j/43)+29;
 const mo=F(24*l/709);return [l-F(709*mo/24),mo,30*n+j-30]}

/* ====== tema cerah / gelap ====== */
let themePref=store.get("theme",null);
const mq=matchMedia("(prefers-color-scheme: dark)");
function applyTheme(t,anim){const r=document.documentElement;if(anim){r.classList.add("theming");clearTimeout(applyTheme.h);applyTheme.h=setTimeout(()=>r.classList.remove("theming"),500)}
 r.dataset.theme=t;$("themeBtn").setAttribute("aria-label",t==="dark"?"Ganti ke mode cerah":"Ganti ke mode gelap");
 try{Cap?.Plugins?.StatusBar?.setStyle({style:t==="dark"?"DARK":"LIGHT"})}catch{}}
const curTheme=()=>themePref||(mq.matches?"dark":"light");
mq.addEventListener?.("change",()=>{if(!themePref)applyTheme(curTheme(),true)});

/* ====== tampilan ====== */
let selDay=null;
const GRUP0=["Kitab Kuning","Bapak-Bapak","Ibu-Ibu","Remaja","TPA"];
let selGrup=store.get("grup","Kitab Kuning");
const allP=()=>[...DATA.pengajian.map(p=>({...p,g:"Kitab Kuning",mal:""})),...(DATA.umum||[])];
const grups=()=>{const x=[...GRUP0];for(const p of DATA.umum||[])if(!x.includes(p.g))x.push(p.g);return x};
/* menit dari tengah malam, untuk mengurutkan; "Ba'da Maghrib" memakai waktu sholat hari ini */
function pMin(t){if(!t)return 9999;const b=t.match(/^Ba'da (\w+)/);if(b){const k=b[1];return T[k]!=null?toMin(T[k])+1:9000}const m=t.match(/^(\d{2})\.(\d{2})$/);return m?+m[1]*60+ +m[2]:9500}
function tLabel(p,full){if(!p.t)return full?"Jam menyusul":"Jam menyusul";const b=p.t.match(/^Ba'da (\w+)/);const approx=b&&T[b[1]]!=null?` (± ${hm(T[b[1]]).replace(":",".")})`:"";
 const end=p.e?(p.e==="Selesai"?" – selesai":" – "+p.e):"";return p.t+(full?approx:"")+end}
function renderDays(){const n=nowCity();if(selDay===null)selDay=n.w;const base=Date.UTC(n.y,n.m,n.d);
 $("days").innerHTML=[...Array(7)].map((_,i)=>{const dt=new Date(base+(i-n.w)*864e5),w=dt.getUTCDay();const has=allP().some(p=>p.d===w);
  return `<button class="day${has?" has":""}" data-w="${w}" aria-pressed="${w===selDay}" aria-label="${HARI[w]} ${dt.getUTCDate()}"><i></i>${HS[w]}<b>${dt.getUTCDate()}</b></button>`}).join("")}
const byTime=(a,b)=>pMin(a.t)-pMin(b.t)||a.g.localeCompare(b.g);
function renderCards(){const n=nowCity(),list=allP().filter(p=>p.d===selDay).sort(byTime);
 $("dayTitle").textContent=selDay===n.w?"Pengajian hari ini":"Pengajian hari "+HARI[selDay];
 const g=$("todayCards");
 if(!list.length){g.innerHTML=`<div class="empty" style="grid-column:1/-1"><b>Tidak ada pengajian</b>Hari ${HARI[selDay]} tidak ada jadwal pengajian. Pilih hari lain di atas.</div>`;return}
 g.innerHTML=list.map((p,i)=>{const ini=(p.u||"").replace(/^(KH|K\.H|Ust|Ustadz|Ustadzah|Kyai|Gus)\.?\s*/i,"").split(/\s+/).map(x=>x[0]||"").slice(0,2).join("").toUpperCase();
  return `<article class="card c${i%3}${list.length===1?" solo":""}"><span class="tag">${esc(p.g==="Kitab Kuning"?(p.f||"Kitab Kuning"):p.g)}</span><h3>${esc(p.k||"Pengajian "+p.g)}</h3><p>${esc(tLabel(p,true))}</p>${p.mal?`<p>${esc(p.mal)}</p>`:""}${p.p?`<p>${esc(p.p)}</p>`:""}${i===0&&p.u?`<div class="who"><span class="av">${esc(ini)}</span><span>Pengajar<b>${esc(p.u)}</b></span></div>`:p.u?`<p style="margin-top:auto;padding-top:10px">${esc(p.u)}</p>`:""}</article>`}).join("")}
function renderEvents(){const n=nowCity(),today=Date.UTC(n.y,n.m,n.d);
 const list=DATA.acara.filter(a=>a.ts>=today).sort((a,b)=>a.ts-b.ts||a.j.localeCompare(b.j)).slice(0,5);
 $("events").innerHTML=list.length?list.map((a,i)=>{const dt=new Date(a.ts),dd=Math.round((a.ts-today)/864e5);const rel=dd===0?"Hari ini":dd===1?"Besok":dd+" hari lagi";
  return `<article class="ev${i===0?" first":""}"><div class="dt"><b>${dt.getUTCDate()}</b><span>${BLN[dt.getUTCMonth()]}</span></div><div><h3>${esc(a.n)}</h3><p>${HARI[dt.getUTCDay()]}${a.j?", pukul "+esc(a.j):""}${a.p?" · "+esc(a.p):""}</p><span class="when">${rel}</span></div></article>`}).join("")
  :`<div class="empty"><b>Belum ada acara terdekat</b>Jadwal tabligh akbar dan acara pesantren akan tampil di sini.</div>`}
function renderWeek(){const n=nowCity();const order=[...Array(7)].map((_,i)=>(n.w+i)%7);const G=grups();if(!G.includes(selGrup))selGrup=G[0];
 $("seg").innerHTML=G.map(g=>`<button data-g="${esc(g)}" aria-pressed="${g===selGrup}">${esc(g)}</button>`).join("");
 $("wkTitle").textContent=selGrup==="Kitab Kuning"?"Jadwal kitab kuning":"Pengajian "+selGrup;
 const src=allP().filter(p=>p.g===selGrup);
 $("weekList").innerHTML=!src.length?`<div class="empty"><b>Belum ada jadwal</b>Jadwal pengajian ${esc(selGrup)} akan tampil di sini setelah diisi di panel admin.</div>`:order.map(w=>{const l=src.filter(p=>p.d===w).sort(byTime);
  return `<div class="wk"><h3 class="${w===n.w?"today":""}">${HARI[w]}</h3>${l.length?l.map(p=>{const b=p.t.match(/^Ba'da (\w+)/);
   return `<div class="li"><time>${esc(p.t||"Jam menyusul")}${b&&T[b[1]]!=null?`<small>± ${hm(T[b[1]]).replace(":",".")}</small>`:""}${p.e?`<span>s.d. ${esc(p.e==="Selesai"?"selesai":p.e)}</span>`:""}</time><div><b>${esc(p.k||"Pengajian "+p.g)}${p.mal?`<span class="mal">${esc(p.mal)}</span>`:""}</b><p>${[p.f,p.u,p.p].filter(Boolean).map(esc).join(" · ")||"&nbsp;"}</p></div></div>`}).join(""):`<div class="li off"><time>—</time><div><p>Libur</p></div></div>`}</div>`}).join("")}
function renderAnn(){const a=(DATA.set&&DATA.set["pengumuman"])||"";$("ann").hidden=!a;$("annText").textContent=a;
 /* pengumuman yang sudah tampil di aplikasi tidak perlu dinotifikasikan lagi */
 if(native)try{Cap.Plugins.Sakah?.markSeen({text:a}).catch(()=>{})}catch{}}
function renderGal(){const g=DATA.galeri||[];
 $("gal").innerHTML=g.map((p,i)=>`<figure><button data-i="${i}" aria-label="Buka foto ${i+1}"><img src="${esc(imgSrc(p.u,600))}" data-alt="${esc(imgAlt(p.u,600))}" alt="${esc(p.c||"Foto kegiatan pesantren")}" loading="lazy"></button>${p.c?`<figcaption>${esc(p.c)}</figcaption>`:""}</figure>`).join("");
 $("galEmpty").hidden=!!g.length}
let T={};
function renderPray(){const n=nowCity();T=times(n.y,n.m,n.d);const nowM=n.h*60+n.mi;
 const main=SHOLAT.filter(s=>!s[1]).map(s=>s[0]);let cur=null;for(const k of main)if(toMin(T[k])<=nowM)cur=k;if(!cur)cur="Isya";
 if(cur==="Subuh"&&nowM>=toMin(T.Terbit))cur=null;
 $("prayList").innerHTML=SHOLAT.map(([k,minor])=>`<div class="pt${minor?" minor":""}${k===cur?" now":""}"><div><b>${k}</b><span>${k===cur?"Waktu sekarang":minor?(k==="Imsak"?"10 menit sebelum Subuh":"Matahari terbit"):"&nbsp;"}</span></div><time>${hm(T[k])}</time><button class="bell" data-k="${k}" aria-pressed="${!!alarms[k]}" aria-label="Alarm ${k}"><svg class="i" viewBox="0 0 24 24">${alarms[k]?'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>':'<path d="M8.7 3A6 6 0 0 1 18 8a21 21 0 0 0 .6 5M17 17H3s3-2 3-9a4.67 4.67 0 0 1 .3-1.7M10.3 21a1.94 1.94 0 0 0 3.4 0M2 2l20 20"/>'}</svg></button></div>`).join("");
 const on=Object.keys(alarms).filter(k=>alarms[k]);
 $("alarmPill").textContent=on.length?`Alarm aktif: ${on.length} waktu`:"Atur alarm sholat"}
function renderCity(){$("city").innerHTML=KOTA.map((c,i)=>`<option value="${i}"${i===(cityIx??0)?" selected":""}>${esc(c[0])} (${ZONA[c[3]]})</option>`).join("")}
function renderAll(){renderDays();renderCards();renderEvents();renderWeek();renderAnn();renderGal();syncLabel();if(curView)route()}

/* ====== jam & hitung mundur ====== */
let lastDay=-1;
function tick(){const n=nowCity();
 if(n.d!==lastDay){lastDay=n.d;selDay=null;renderAll();renderPray();
  const [hd,hmo,hy]=hijri(n.y,n.m,n.d);$("hijriLine").textContent=`${hd} ${HBLN[hmo-1]} ${hy} H`;
  $("dateLine").textContent=`${HARI[n.w]}, ${n.d} ${BLN[n.m]} ${n.y}`}
 $("clock").textContent=pad(n.h)+":"+pad(n.mi);const gr=n.h>=4&&n.h<11?"Selamat pagi":n.h>=11&&n.h<15?"Selamat siang":n.h>=15&&n.h<18?"Selamat sore":"Selamat malam";if($("greet").textContent!==gr)$("greet").textContent=gr;$("sec").textContent=pad(n.s);$("heroLbl").textContent=`Waktu sekarang · ${city()[0]} ${ZONA[city()[3]]}`;
 const nowS=n.h*3600+n.mi*60+n.s;const main=["Subuh","Dzuhur","Ashar","Maghrib","Isya"];
 let nx=main.find(k=>toMin(T[k])*60>nowS),diff,nxT;
 if(nx){diff=toMin(T[nx])*60-nowS;nxT=T[nx]}else{const tm=new Date(Date.UTC(n.y,n.m,n.d)+864e5);const t2=times(tm.getUTCFullYear(),tm.getUTCMonth(),tm.getUTCDate());nx="Subuh";nxT=t2.Subuh;diff=86400-nowS+toMin(t2.Subuh)*60}
 $("nextName").textContent=`${nx} · ${hm(nxT)}`;$("countdown").textContent=`${pad(Math.floor(diff/3600))}:${pad(Math.floor(diff%3600/60))}:${pad(diff%60)}`;
 if(n.s===0)renderPray();
 const nowM=n.h*60+n.mi;for(const [k] of SHOLAT){if(alarms[k]&&toMin(T[k])===nowM){const key=`${n.y}-${n.m}-${n.d}-${k}`;if(fired!==key){fired=key;store.set("fired",fired);ring(k)}}}}
let fired=store.get("fired","");

/* ====== alarm di dalam aplikasi (saat terbuka) ====== */
let ac=null,loop=null;
function audio(){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(ac.state==="suspended")ac.resume()}catch{ac=null}return ac}
function chime(){const c=audio();if(!c)return;const t0=c.currentTime;[[659.25,0],[523.25,.45],[587.33,.9],[392,1.35],[392,2.1],[587.33,2.55],[659.25,3],[523.25,3.45]].forEach(([f,o])=>{const os=c.createOscillator(),g=c.createGain();os.type="sine";os.frequency.value=f;g.gain.setValueAtTime(0,t0+o);g.gain.linearRampToValueAtTime(.35,t0+o+.03);g.gain.exponentialRampToValueAtTime(.001,t0+o+1.1);os.connect(g).connect(c.destination);os.start(t0+o);os.stop(t0+o+1.2)})}
/* adzan untuk 5 waktu sholat; Imsak & Terbit tetap nada lembut (bukan waktu adzan) */
const ADZAN=k=>k!=="Imsak"&&k!=="Terbit";
let adzBuf=null,adzSrc=null,adzLoad=null;
function loadAdzan(){const c=audio();if(!c)return Promise.resolve(null);if(adzBuf)return Promise.resolve(adzBuf);
 return adzLoad=adzLoad||fetch("assets/adzan.mp3").then(r=>r.arrayBuffer()).then(b=>new Promise((ok,no)=>c.decodeAudioData(b,ok,no))).then(b=>adzBuf=b).catch(()=>{adzLoad=null;return null})}
function stopAdzan(){try{adzSrc&&adzSrc.stop()}catch{}adzSrc=null}
async function playAdzan(){stopAdzan();const b=await loadAdzan(),c=audio();if(!$("alarm").classList.contains("on"))return;
 if(!b||!c){chime();clearInterval(loop);let n=0;loop=setInterval(()=>{if(++n>=8)return stop();chime()},4500);return}
 const s=c.createBufferSource(),g=c.createGain();g.gain.value=1;s.buffer=b;s.connect(g).connect(c.destination);s.onended=()=>{if(adzSrc===s){adzSrc=null;stop()}};adzSrc=s;s.start()}
function ring(k,test){$("alarmTime").textContent=hm(T[k]);$("alarmTitle").textContent=test?"Contoh alarm":"Waktunya sholat "+k;
 $("alarmSub").textContent=k==="Imsak"?"Waktu imsak telah tiba.":k==="Terbit"?"Matahari telah terbit.":"Mari tunaikan sholat berjamaah.";$("alarm").classList.add("on");$("stopBtn").focus();
 clearInterval(loop);stopAdzan();
 /* di Android, notifikasi terjadwal sudah membunyikan adzan; jangan diputar dobel */
 if(native&&!test&&alarms[k])return;
 if(ADZAN(k)){playAdzan();return}
 chime();let c=0;loop=setInterval(()=>{if(++c>=8)return stop();chime()},4500)}
function stop(){clearInterval(loop);stopAdzan();$("alarm").classList.remove("on");
 /* menutup notifikasi yang sedang berbunyi juga menghentikan suara adzan-nya */
 if(LN)LN.removeAllDeliveredNotifications().catch(()=>{});
 if(SK)SK.stopAdzan().catch(()=>{})}

/* ====== alarm lewat notifikasi Android (aplikasi tertutup) ====== */
const ORDER=SHOLAT.map(s=>s[0]);
let permAsked=false;
async function ensurePerm(){if(!LN)return false;try{let p=await LN.checkPermissions();if(p.display!=="granted"){p=await LN.requestPermissions()}
 if(p.display!=="granted"){toast("Izinkan notifikasi untuk Sakah agar alarm bisa berbunyi.");return false}
 try{const ex=await LN.checkExactNotificationSetting();if(ex.exact_alarm!=="granted"&&!permAsked){permAsked=true;toast("Aktifkan izin 'Alarm & pengingat' untuk Sakah agar alarm tepat waktu.");await LN.changeExactNotificationSetting()}}catch{}
 return true}catch{return false}}
async function schedule(){if(!LN)return;try{
 const pend=await LN.getPending();const ours=(pend.notifications||[]).filter(n=>+n.id>=1000&&+n.id<2000).map(n=>({id:+n.id}));if(ours.length)await LN.cancel({notifications:ours});
 const on=ORDER.filter(k=>alarms[k]);
 const n=nowCity(),tz=city()[3],list=[],adz=[];
 for(let i=0;i<7;i++){const dt=new Date(Date.UTC(n.y,n.m,n.d)+i*864e5),y=dt.getUTCFullYear(),m=dt.getUTCMonth(),d=dt.getUTCDate();const t=times(y,m,d);
  for(const k of on){const at=Date.UTC(y,m,d)+toMin(t[k])*6e4-tz*36e5;if(at<=Date.now()+5e3)continue;
   const id=1000+i*10+ORDER.indexOf(k),title=k==="Imsak"?"Waktu imsak":k==="Terbit"?"Matahari terbit":"Waktunya sholat "+k,body=`${hm(t[k])} ${ZONA[tz]} · ${city()[0]}`;
   /* adzan diputar oleh pemutar Android sendiri (volume alarm), bukan suara notifikasi */
   if(ADZAN(k)&&SK)adz.push({id,at,title,body});
   else list.push({id,title,body,channelId:"sholat",sound:"sakah_alarm.wav",schedule:{at:new Date(at),allowWhileIdle:true}})}}
 if(SK)await SK.scheduleAdzan({items:adz});
 if(list.length)await LN.schedule({notifications:list})}catch(e){console.warn(e)}}
async function initNative(){if(!LN)return;
 /* minta izin notifikasi sekali, supaya pengumuman baru bisa muncul walau alarm belum dinyalakan */
 if(!store.get("notifAsked",false)){store.set("notifAsked",true);try{const p=await LN.checkPermissions();if(p.display!=="granted")await LN.requestPermissions()}catch{}}
 /* suara kanal Android tidak bisa diganti setelah dibuat, jadi adzan memakai kanal baru */
 /* kanal lama v1.5–1.6 (adzan sebagai suara notifikasi) tidak dipakai lagi */
 try{await LN.deleteChannel({id:"adzan"})}catch{}
 try{await LN.createChannel({id:"sholat",name:"Pengingat imsak & terbit",description:"Nada pengingat waktu imsak dan matahari terbit",importance:5,visibility:1,sound:"sakah_alarm.wav",vibration:true,lights:true,lightColor:"#F2A93B"})}catch{}
 schedule();
 try{Cap.Plugins.App?.addListener?.("resume",()=>{sync();schedule()})}catch{}
 document.addEventListener("visibilitychange",()=>{if(!document.hidden){lastDay=-1;sync();schedule()}})}

/* ====== galeri: lightbox ====== */
let lbIx=0;
function showLb(i){const g=DATA.galeri;if(!g.length)return;lbIx=(i+g.length)%g.length;const im=$("lbImg");im.dataset.alt=imgAlt(g[lbIx].u,1600);im.src=imgSrc(g[lbIx].u,1600);im.alt=g[lbIx].c||"";$("lbCap").textContent=g[lbIx].c||"";if(!$("lb").open)$("lb").showModal()}
document.addEventListener("error",e=>{const im=e.target;if(im.tagName==="IMG"&&im.dataset.alt&&im.src!==im.dataset.alt){im.src=im.dataset.alt}},true);


/* ====== AL BARZANJI ====== */
const BZ_H=[1651,1833,1833,1833,1833,1833,1833,1833,1833,1833,1833,1833,1833,1833,1833,1833,1814,1833,1833,1817,1833,1827,1833,1833,1831,1833,1651];
const TOC=[["Sampul",1],["Muqaddimah",2],["Riwayat pengarang",4],["Awal maulid",5],["Doa pengarang",23],["Daftar isi",24]];
let bzBuilt=false,bzZ=store.get("bzZ",1),bzPage=1,bzObs=null;
function bzBuild(){if(bzBuilt)return;bzBuilt=true;
 $("pages").innerHTML=BZ_H.map((h,i)=>`<img id="bzp${i+1}" data-p="${i+1}" src="barzanji/p${pad(i+1)}.webp" width="1100" height="${h}" alt="Halaman ${i+1} Maulid al-Barzanji" loading="${i<2?"eager":"lazy"}" decoding="async">`).join("");
 $("toc").innerHTML=TOC.map(([t,p])=>`<button data-p="${p}">${t}</button>`).join("");
 $("pages").style.setProperty("--z",bzZ);
 bzObs=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){bzPage=+e.target.dataset.p;$("pgNow").textContent=bzPage;if(bzPage>2)store.set("bzPage",bzPage)}},{rootMargin:"-45% 0px -50% 0px"});
 document.querySelectorAll("#pages img").forEach(im=>bzObs.observe(im))}
function bzGo(p,smooth){const el=$("bzp"+p);if(!el)return;const top=el.getBoundingClientRect().top+scrollY-(parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sat"))||0)-64;scrollTo({top,behavior:smooth?"smooth":"auto"})}
function bzEnter(){bzBuild();const last=store.get("bzPage",0);$("resume").hidden=!(last>2);if(last>2)$("resumeTxt").textContent=`Terakhir dibaca: halaman ${last}`}
$("toc").addEventListener("click",e=>{const b=e.target.closest("button");if(b)bzGo(+b.dataset.p,true)});
$("resumeBtn").addEventListener("click",()=>{bzGo(store.get("bzPage",1),true);$("resume").hidden=true});
function bzZoom(d){const p=bzPage;bzZ=Math.min(2.5,Math.max(1,Math.round((bzZ+d)*4)/4));store.set("bzZ",bzZ);$("pages").style.setProperty("--z",bzZ);setTimeout(()=>bzGo(p),460);toast(`Ukuran ${Math.round(bzZ*100)}%`)}
$("zIn").addEventListener("click",()=>bzZoom(.25));$("zOut").addEventListener("click",()=>bzZoom(-.25));
$("pages").addEventListener("dblclick",()=>bzZoom(bzZ>1?-(bzZ-1):.75));

/* ====== navigasi ====== */
const NAV=["beranda","jadwal","maulid","sholat","amalan"];
let curView="",curHash="";
function parseHash(){return location.hash.slice(1).split("/").map(x=>{try{return decodeURIComponent(x)}catch{return x}})}
/* tujuan tombol kembali: naik satu tingkat */
function parentHash(){const h=location.hash.slice(1).split("/");h.pop();return "#"+(h.join("/")||"beranda")}
function route(){let seg=parseHash();
 /* alamat lama v1.6 */
 if(seg[0]==="barzanji"){location.replace("#maulid/barzanji");return}
 if(seg[0]==="galeri"){location.replace("#amalan/galeri");return}
 const top=NAV.includes(seg[0])?seg[0]:"beranda";let v=top;
 if(top==="maulid"){if(seg[1]==="barzanji")v="barzanji";else if(KITAB[seg[1]]){v="baca";openBaca("maulid",seg[1])}else if(seg[1]){location.replace("#maulid");return}}
 if(top==="amalan"){const k=seg[1];
  if(k==="kiblat"||k==="doa"||k==="galeri")v=k;
  else if(k==="sholawat"||k==="nadhom"){if(seg[2]){v="baca";openBaca(k,seg[2])}else{v="koleksi";renderKoleksi(k)}}}
 if(top==="maulid"&&v==="maulid")renderMaulid();
 if(top==="amalan"&&v==="amalan")renderAmalan();
 if(v==="doa")renderDoa();
 const changed=location.hash!==curHash;curHash=location.hash;
 if(curView==="kiblat"&&v!=="kiblat")qStop();
 curView=v;
 document.querySelectorAll(".view").forEach(x=>x.classList.toggle("on",x.id==="v-"+v));
 const links=[...document.querySelectorAll("nav a")];links.forEach(a=>{if(a.dataset.v===top)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
 document.querySelector("nav").style.setProperty("--ix",links.findIndex(a=>a.dataset.v===top));
 if(changed)window.scrollTo(0,0);
 if(v==="barzanji")bzEnter();if(v==="kiblat")qEnter()}

/* ====== data Amalan & Maulid dari Sheet ====== */
/* baris dengan judul sama = halaman-halaman berurutan dari satu bacaan */
function groupRows(rows){const m=new Map();for(const r of rows){const t=(r[0]||"").trim(),u=(r[1]||"").trim();if(!t||!u)continue;
 if(!m.has(t))m.set(t,{t,k:"",p:[]});const g=m.get(t);g.p.push(u);if(!g.k&&r[2])g.k=r[2].trim()}return [...m.values()]}
const BUNDLED=window.SAKAH_AMALAN||{sholawat:[],nadhom:[]};
const koleksi=k=>(DATA[k]&&DATA[k].length?DATA[k]:BUNDLED[k])||[];
/* halaman bawaan APK dengan judul yang sama dipakai bila gambar Drive gagal dimuat (offline) */
const bundledPage=(k,t,i)=>{const b=(BUNDLED[k]||[]).find(x=>x.t.toLowerCase()===t.toLowerCase());return b&&b.p[i]||""};
const CHEV='<svg class="i chev" viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg>';
const ICON={
 kiblat:'<svg class="i" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/></svg>',
 sholawat:'<svg class="i" viewBox="0 0 24 24"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
 nadhom:'<svg class="i" viewBox="0 0 24 24"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
 doa:'<svg class="i" viewBox="0 0 24 24"><path d="M7 11V6a2 2 0 0 1 4 0v5M11 9V4a2 2 0 0 1 4 0v5M15 9a2 2 0 0 1 4 0v4a8 8 0 0 1-8 8h-1a7 7 0 0 1-5-2l-3-3a2 2 0 0 1 3-3l2 2"/></svg>',
 galeri:'<svg class="i" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/></svg>',
 kitab:'<svg class="i" viewBox="0 0 24 24"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>'};
const mi=(href,ic,title,sub,hl)=>`<a class="mi${hl?" hl":""}" href="${href}"><span class="ic">${ic}</span><span><b>${esc(title)}</b>${sub?`<span>${esc(sub)}</span>`:""}</span>${CHEV}</a>`;
function renderAmalan(){const sw=koleksi("sholawat").length,nd=koleksi("nadhom").length,gl=(DATA.galeri||[]).length,dn=(window.SAKAH_DOA||[]).length;
 $("amalanList").innerHTML=mi("#amalan/kiblat",ICON.kiblat,"Arah Kiblat","Kompas penunjuk arah Ka'bah",true)
  +mi("#amalan/sholawat",ICON.sholawat,"Kumpulan Sholawat",sw?`${sw} bacaan`:"Belum ada bacaan")
  +mi("#amalan/nadhom",ICON.nadhom,"Kumpulan Nadhom",nd?`${nd} nadhom pepeling`:"Belum ada nadhom")
  +mi("#amalan/doa",ICON.doa,"Kumpulan Doa",`${dn} doa harian dan doa belajar`)
  +mi("#amalan/galeri",ICON.galeri,"Galeri Kegiatan",gl?`${gl} foto`:"Foto kegiatan pesantren")}
const KOL={sholawat:["Kumpulan Sholawat","Ketuk judul untuk membaca"],nadhom:["Kumpulan Nadhom","Pupujian pepeling Sunda"]};
function renderKoleksi(k){const l=koleksi(k);$("kolTitle").textContent=KOL[k][0];$("kolSub").textContent=KOL[k][1];
 $("kolList").innerHTML=l.length?l.map(x=>mi(`#amalan/${k}/${encodeURIComponent(x.t)}`,ICON[k],x.t,[x.k,x.p.length>1?x.p.length+" halaman":""].filter(Boolean).join(" · "))).join("")
  :`<div class="empty"><b>Belum ada bacaan</b>Tambahkan judul dan link gambar di tab "${KOL[k][0]}" pada panel admin.</div>`}
/* kitab maulid yang tersimpan di dalam APK (bisa dibaca tanpa internet) */
const KITAB={simtudduror:{t:"Maulid Simtudduror",k:"Habib Ali bin Muhammad al-Habsyi",p:Array.from({length:20},(_,i)=>`simtudduror/p${pad(i+1)}.webp`)}};
function renderMaulid(){
 $("maulidList").innerHTML=mi("#maulid/barzanji",ICON.kitab,"Maulid Al Barzanji","27 halaman · tersimpan di HP, bisa dibaca tanpa internet",true)
  +mi("#maulid/simtudduror",ICON.kitab,KITAB.simtudduror.t,"20 halaman · tersimpan di HP, bisa dibaca tanpa internet",true)}

/* ====== pembaca gambar ====== */
let bacaZ=store.get("bacaZ",1),bacaObs=null;
function openBaca(kind,title){const isM=kind==="maulid";
 const it=isM?(KITAB[title]||{t:title,k:"",p:[]}):(koleksi(kind).find(x=>x.t===title)||{t:title,k:"",p:[]});
 $("bacaBack").href=isM?"#maulid":"#amalan/"+kind;$("bacaBack").setAttribute("aria-label",isM?"Kembali ke Maulid":"Kembali ke "+KOL[kind][0]);
 $("bacaTitle").textContent=it.t;$("bacaSub").textContent=it.k||"";
 const n=it.p.length;$("bacaOf").textContent="dari "+n;$("bacaNow").textContent=1;
 $("bacaEmpty").hidden=!!n;$("bacaPages").parentElement.hidden=!n;document.querySelector("#v-baca .bz-bar").hidden=!n;
 $("bacaEmptyTxt").textContent="";
 $("bacaPages").style.setProperty("--z",bacaZ);
 $("bacaPages").innerHTML=it.p.map((u,i)=>{const alt=isM?"":bundledPage(kind,it.t,i);const src=driveId(u)?imgSrc(u,1200):u;const al2=driveId(u)?(alt||imgAlt(u,1200)):"";
  return `<img data-p="${i+1}" src="${esc(src)}" data-alt="${esc(al2)}" alt="${esc(it.t)} halaman ${i+1}" loading="${i<2?"eager":"lazy"}" decoding="async">`}).join("");
 bacaObs&&bacaObs.disconnect();bacaObs=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting)$("bacaNow").textContent=e.target.dataset.p},{rootMargin:"-45% 0px -50% 0px"});
 document.querySelectorAll("#bacaPages img").forEach(im=>bacaObs.observe(im))}
function bacaZoom(d){bacaZ=Math.min(2.5,Math.max(1,Math.round((bacaZ+d)*4)/4));store.set("bacaZ",bacaZ);$("bacaPages").style.setProperty("--z",bacaZ);toast(`Ukuran ${Math.round(bacaZ*100)}%`)}
$("bIn").addEventListener("click",()=>bacaZoom(.25));$("bOut").addEventListener("click",()=>bacaZoom(-.25));

/* ====== kumpulan doa ====== */
let doaBuilt=false;
function renderDoa(){if(doaBuilt)return;doaBuilt=true;
 $("doaList").innerHTML=(window.SAKAH_DOA||[]).map(d=>`<details class="doa"><summary>${esc(d.t)}<svg class="i" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></summary>${d.b.map(b=>`<div class="bd"><p class="ar" lang="ar">${esc(b.ar)}</p><p class="la">${esc(b.la)}</p><p class="id">${esc(b.id)}</p></div>`).join("")}</details>`).join("")}

/* ====== arah kiblat ====== */
const KAABAH=[21.422487,39.826206];
function qiblaDeg(lat,lon){const r=Math.PI/180,f1=lat*r,f2=KAABAH[0]*r,dl=(KAABAH[1]-lon)*r;
 const y=Math.sin(dl)*Math.cos(f2),x=Math.cos(f1)*Math.sin(f2)-Math.sin(f1)*Math.cos(f2)*Math.cos(dl);return (Math.atan2(y,x)/r+360)%360}
let qOn=false,qHead=null,qLast=0;
function qEnter(){const c=city(),q=qiblaDeg(c[1],c[2]);
 $("qSub").textContent=`Dari ${c[0]} · ${Math.round(q)}° dari utara (searah jarum jam)`;
 $("qArrow").style.setProperty("--q",q+"deg");$("qDeg").textContent=Math.round(q)+"°";$("dial").style.transform="rotate(0deg)";
 $("qHint").className="qhint";qHead=null;
 const DO=window.DeviceOrientationEvent;
 if(!DO){$("qHint").textContent="HP ini tidak punya sensor kompas. Hadapkan bagian atas HP ke arah utara, lalu ikuti panah kuning.";return}
 qListen();
 /* iPhone butuh izin lewat ketukan; di Android sensor langsung terbaca */
 if(typeof DO.requestPermission==="function")setTimeout(()=>{if(qHead===null){$("qStart").hidden=false;$("qHint").textContent="Ketuk tombol di bawah untuk menyalakan kompas."}},1200)}
function qListen(){if(qOn)return;qOn=true;$("qStart").hidden=true;$("qHint").textContent="Putar badan perlahan sampai panah kuning tepat di atas.";
 addEventListener("deviceorientationabsolute",qOri,true);addEventListener("deviceorientation",qOri,true);
 setTimeout(()=>{if(qOn&&qHead===null)$("qHint").textContent="Sensor kompas tidak terbaca. Hadapkan bagian atas HP ke arah utara, lalu ikuti panah kuning."},2500)}
function qStop(){qOn=false;$("qStart").hidden=true;removeEventListener("deviceorientationabsolute",qOri,true);removeEventListener("deviceorientation",qOri,true)}
function qOri(e){let h=null;
 if(typeof e.webkitCompassHeading==="number")h=e.webkitCompassHeading;
 else if(e.absolute&&typeof e.alpha==="number")h=(360-e.alpha)%360;
 if(h===null)return;
 const now=performance.now();if(now-qLast<60)return;qLast=now;
 /* sudut layar: tambahkan orientasi layar bila HP diputar */
 const so=(screen.orientation&&screen.orientation.angle)||0;h=(h+so)%360;qHead=h;
 $("dial").style.transform=`rotate(${-h}deg)`;
 const q=qiblaDeg(city()[1],city()[2]);let d=((q-h)+540)%360-180;const ok=Math.abs(d)<=4;
 $("compass").classList.toggle("ok",ok);$("qHint").className="qhint"+(ok?" ok":"");
 $("qHint").textContent=ok?"Sudah menghadap kiblat":(d>0?`Putar ke kanan ${Math.round(d)}°`:`Putar ke kiri ${Math.round(-d)}°`)}
$("qStart").addEventListener("click",async()=>{try{const r=await DeviceOrientationEvent.requestPermission();if(r==="granted")qListen();else $("qHint").textContent="Izin sensor ditolak. Hadapkan HP ke utara, lalu ikuti panah kuning."}catch{qListen()}});

/* ====== events ====== */
$("days").addEventListener("click",e=>{const b=e.target.closest(".day");if(!b||+b.dataset.w===selDay)return;selDay=+b.dataset.w;
 document.querySelectorAll(".day").forEach(d=>d.setAttribute("aria-pressed",+d.dataset.w===selDay));renderCards();const g=$("todayCards");g.classList.remove("swap");void g.offsetWidth;g.classList.add("swap")});
$("themeBtn").addEventListener("click",()=>{themePref=curTheme()==="dark"?"light":"dark";store.set("theme",themePref);applyTheme(themePref,true)});
document.addEventListener("load",e=>{if(e.target.tagName==="IMG")e.target.classList.add("ok")},true);
$("city").addEventListener("change",e=>{cityIx=+e.target.value;store.set("city",cityIx);lastDay=-1;const n=nowCity();T=times(n.y,n.m,n.d);tick();schedule();toast("Lokasi diganti ke "+city()[0])});
$("prayList").addEventListener("click",async e=>{const b=e.target.closest(".bell");if(!b)return;audio();const k=b.dataset.k;alarms[k]=!alarms[k];store.set("alarms",alarms);renderPray();if(alarms[k]){const nb=$("prayList").querySelector(`.bell[data-k="${k}"]`);nb&&nb.classList.add("pop")}
 if(alarms[k]&&native)await ensurePerm();await schedule();toast(alarms[k]?(native?`Alarm ${k} menyala · ${hm(T[k])}`:`Alarm ${k} menyala · berbunyi saat Sakah terbuka`):`Alarm ${k} dimatikan`)});
$("testBtn").addEventListener("click",()=>{audio();ring("Dzuhur",true)});
$("stopBtn").addEventListener("click",stop);
$("syncBtn").addEventListener("click",()=>sync(true));
$("seg").addEventListener("click",e=>{const b=e.target.closest("button");if(!b||b.dataset.g===selGrup)return;selGrup=b.dataset.g;store.set("grup",selGrup);renderWeek();const w=$("weekList");w.classList.remove("swap");void w.offsetWidth;w.classList.add("swap")});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&$("alarm").classList.contains("on"))stop();if($("lb").open){if(e.key==="ArrowRight")showLb(lbIx+1);if(e.key==="ArrowLeft")showLb(lbIx-1)}});
document.addEventListener("pointerdown",()=>audio(),{once:true});
$("gal").addEventListener("click",e=>{const b=e.target.closest("button");if(b)showLb(+b.dataset.i)});
$("lbClose").addEventListener("click",()=>$("lb").close());$("lbPrev").addEventListener("click",()=>showLb(lbIx-1));$("lbNext").addEventListener("click",()=>showLb(lbIx+1));
$("lb").addEventListener("click",e=>{if(e.target===$("lb"))$("lb").close()});
addEventListener("hashchange",route);
try{Cap?.Plugins?.App?.addListener?.("backButton",()=>{if($("lb").open)$("lb").close();else if($("alarm").classList.contains("on"))stop();else if(location.hash.includes("/"))location.hash=parentHash();else if(location.hash&&location.hash!=="#beranda")location.hash="#beranda";else Cap.Plugins.App.exitApp()})}catch{}

applyTheme(curTheme());renderCity();{const n=nowCity();T=times(n.y,n.m,n.d)}tick();setInterval(tick,1000);route();
sync();initNative();
/* ====== versi web (PWA): mode offline, catatan alarm, petunjuk pasang di iPhone ====== */
if(!native){
 if("serviceWorker" in navigator&&(location.protocol==="https:"||location.hostname==="localhost"))navigator.serviceWorker.register("sw.js").catch(()=>{});
 const n=$("sholatNote");if(n)n.textContent="Ketuk ikon lonceng untuk menyalakan alarm. Di versi web (iPhone/browser), adzan hanya berbunyi saat Sakah sedang terbuka dan layar menyala; alarm yang berbunyi walau aplikasi ditutup hanya ada di aplikasi Android. Perhitungan memakai metode Kemenag RI (Subuh 20°, Isya 18°, ihtiyat 2 menit). Suara adzan: rekaman Andrewler, Wikimedia Commons, lisensi CC BY-SA 4.0.";
 const ios=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);
 const standalone=navigator.standalone||matchMedia("(display-mode: standalone)").matches;
 if(ios&&!standalone&&!store.get("installTipClosed",false)){$("installTip").hidden=false;
  $("installClose").addEventListener("click",()=>{$("installTip").hidden=true;store.set("installTipClosed",true)})}
}
}
