import {auth,db} from "./firebase.js";
import {onAuthStateChanged} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-auth.js";
import {collection,query,where,getDocs,doc,getDoc,setDoc,arrayUnion} from "https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js";
const message=document.getElementById("notificationPageMessage"),list=document.getElementById("notificationList");
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const date=v=>{const d=v?.toDate?v.toDate():v?.seconds?new Date(v.seconds*1000):new Date(v);return isNaN(d)?"":d.toLocaleString("en-BD",{dateStyle:"full",timeStyle:"short"});};
onAuthStateChanged(auth,async user=>{
 if(!user){message.textContent="Please login as an approved reseller to view notifications.";list.innerHTML='<a href="/reseller-login/">Login to continue</a>';return;}
 try{
  const profile=await getDoc(doc(db,"resellers",user.uid));
  if(!profile.exists()||String(profile.data().status||"").toLowerCase()!=="approved"){message.textContent="Only approved resellers can view notifications.";return;}
  const results=await Promise.all([getDocs(query(collection(db,"notifications"),where("audience","==","all"))),getDocs(query(collection(db,"notifications"),where("recipientUids","array-contains",user.uid))),getDoc(doc(db,"notificationReads",user.uid))]);
  const map=new Map();[...results[0].docs,...results[1].docs].forEach(s=>map.set(s.id,{id:s.id,...s.data()}));
  const items=[...map.values()].sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0));
  const read=results[2].exists()&&Array.isArray(results[2].data().readIds)?results[2].data().readIds:[];
  if(!items.length){message.textContent="You don't have any notifications yet.";return;}
  list.innerHTML=items.map(n=>'<article class="trs-notification-card '+(read.includes(n.id)?"":"unread")+'"><h3>'+esc(n.title)+'</h3><p>'+esc(n.message)+'</p><time><i class="far fa-clock"></i> '+esc(date(n.createdAt))+'</time></article>').join("");
  message.textContent="Showing "+items.length+" notification"+(items.length===1?"":"s")+".";
  await setDoc(doc(db,"notificationReads",user.uid),{readIds:arrayUnion(...items.map(n=>n.id)),updatedAt:new Date()},{merge:true});
 }catch(e){console.error(e);message.textContent="Notifications could not be loaded. Please refresh the page.";}
});