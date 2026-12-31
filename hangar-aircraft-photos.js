/* Real aircraft photo treatments for the SKYFORGE hangar and procurement cards. */
(()=>{"use strict";
 const root=()=>document.querySelector("#screenRoot");
 const hangar="https://upload.wikimedia.org/wikipedia/commons/8/81/US_Air_Force_060806-F-0154C-001_Tight_fit.jpg";
 const aircraftPhotos=[{"url":"https://media.defense.gov/2023/Aug/21/2003284424/2000/2000/0/230815-F-WJ136-1363.JPG","alt":"F-16 Fighting Falcon in hangar"},{"url":"https://media.defense.gov/2022/Apr/22/2002988947/-1/-1/0/220418-F-KB004-1020.JPG","alt":"F-15 Eagle in hangar"},{"url":"https://media.defense.gov/2016/Mar/21/2001487888/-1/-1/0/160318-F-oc707-000.jpg","alt":"F-16 fighter in maintenance hangar"},{"url":"https://cdn2.picryl.com/photo/2018/10/10/an-f-22-raptor-from-the-1st-fighter-wing-is-on-display-5d63b4-1024.jpg","alt":"F-22 Raptor in hangar"},{"url":"https://media.defense.gov/2016/Feb/04/2001348846/-1/-1/0/151029-F-VS656-136.JPG","alt":"F-35 Lightning II in hangar"},{"url":"https://media.defense.gov/2017/Nov/17/2001845757/2000/2000/0/171117-F-HV022-1075.JPG","alt":"F-15E Strike Eagle from the rear in hangar"},{"url":"https://media.defense.gov/2022/Apr/22/2002982366/-1/-1/0/220418-F-KB004-1012.JPG","alt":"F-15 Eagle in combat alert hangar"},{"url":"https://d1ldvf68ux039x.cloudfront.net/thumbs/photos/2603/9560550/1000w_q95.jpg","alt":"F-35A Lightning II aircraft in hangar"}];
 function decorate(){
  const r=root();if(!r)return;
  const hero=r.querySelector(".home-jet img.home-hangar-photo");
  if(hero&&hero.dataset.sfPhoto!=="fleet"){hero.src=hangar;hero.alt="Two B-2 Spirit bombers and four F-15E Strike Eagles parked inside a large U.S. Air Force hangar";hero.dataset.sfPhoto="fleet"}
  const plate=r.querySelector(".sf-hangar-nameplate");
  if(plate){plate.querySelector("strong").textContent="F-15E STRIKE EAGLE · FIGHTER HANGAR";plate.querySelector("small").textContent="SIX AIRCRAFT INSIDE A U.S. AIR FORCE HANGAR · OFFICIAL PHOTO"}
  const cards=[...r.querySelectorAll(".jet-card")];
  cards.forEach((card,i)=>{
   const thumb=card.querySelector(".jet-silhouette");if(!thumb||thumb.dataset.sfPhotoReady)return;
   thumb.dataset.sfPhotoReady="1";thumb.classList.add("sf-jet-photo");
   const info=aircraftPhotos[i]||aircraftPhotos[0],img=document.createElement("img");
   img.src=info.url;img.alt=info.alt;img.loading="lazy";img.decoding="async";
   img.onerror=()=>{thumb.classList.add("sf-jet-photo-fallback");img.remove()};
   const caption=document.createElement("span");caption.className="sf-jet-photo-caption";caption.textContent="REAL AIRCRAFT PHOTO REFERENCE";
   thumb.replaceChildren(img,caption);
  });
 }
 const observer=new MutationObserver(decorate);
 const start=()=>{const r=root();if(r)observer.observe(r,{childList:true,subtree:true});decorate()};
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
