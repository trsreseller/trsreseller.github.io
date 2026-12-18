import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-auth.js";
import { collection, query, where, getDocs, doc, getDoc } from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";
const bell=document.getElementById("notificationBell"),popup=document.getElementById("notificationPopup"),list=document.getElementById("notificationPreviewList"),badge=document.getElementById("notificationCount");
if(bell&&popup&&list&&badge){
 let activeUid=null;
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const fmt=v=>{const d=v?.toDate?v.toDate():v?.seconds?new Date(v.seconds*1000):new Date(v);return isNaN(d)?"":d.toLocaleString("en-BD",{dateStyle:"medium",timeStyle:"short"});};
 async function load(uid){activeUid=uid;try{
  const results=await Promise.all([getDocs(query(collection(db,"notifications"),where("audience","==","all"))),getDocs(query(collection(db,"notifications"),where("recipientUids","array-contains",uid))),getDoc(doc(db,"notificationReads",uid))]);
  const map=new Map();[...results[0].docs,...results[1].docs].forEach(s=>map.set(s.id,{id:s.id,...s.data()}));
  const items=[...map.values()].sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0));
  const read=results[2].exists()&&Array.isArray(results[2].data().readIds)?results[2].data().readIds:[];
  const count=items.filter(n=>!read.includes(n.id)).length;badge.textContent=count>99?"99+":String(count);badge.hidden=count===0;
  list.innerHTML=items.length?items.slice(0,5).map(n=>'<a class="trs-notification-preview '+(read.includes(n.id)?"is-read":"is-unread")+'" href="/notifications/"><strong>'+esc(n.title)+'</strong><span>'+esc(String(n.message||"").slice(0,115))+'</span><small>'+esc(fmt(n.createdAt))+'</small></a>').join(""):'<div class="trs-notification-empty">No notifications yet.</div>';
 }catch(e){console.error("Notification preview error:",e);list.innerHTML='<div class="trs-notification-empty">Notifications could not be loaded.</div>';}}
 onAuthStateChanged(auth,async user=>{if(!user){activeUid=null;bell.hidden=true;popup.hidden=true;return;}try{const p=await getDoc(doc(db,"resellers",user.uid));if(!p.exists()||String(p.data().status||"").toLowerCase()!=="approved"){bell.hidden=true;return;}bell.hidden=false;await load(user.uid);}catch(e){console.warn("Notification auth check:",e);bell.hidden=true;}});
 bell.addEventListener("click",e=>{e.stopPropagation();popup.hidden=!popup.hidden;if(!popup.hidden&&activeUid)load(activeUid);});
 document.addEventListener("click",e=>{if(!e.target.closest("#notificationArea"))popup.hidden=true;});
 document.addEventListener("keydown",e=>{if(e.key==="Escape")popup.hidden=true;});
 window.addEventListener("focus",()=>{if(activeUid)load(activeUid);});
}