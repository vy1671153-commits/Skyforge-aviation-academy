/* SKYFORGE mission visual pass — decorative layer only; mission actions remain unchanged. */
(()=>{"use strict";
 const root=()=>document.querySelector("#screenRoot");
 const art={
  routine:"https://media.defense.gov/2023/Mar/17/2003181887/2000/2000/0/230308-F-CC148-9001.JPG",
  airstrike:"https://media.defense.gov/2007/Feb/14/2000514802/-1/-1/0/061019-F-6911G-870.JPG",
  night:"https://media.defense.gov/2017/Aug/01/2001786090/2000/2000/0/170608-Z-CH590-694.JPG",
  route:"https://media.defense.gov/2007/Nov/03/2000433768/1200/1200/0/071103-F-5853M-900.JPG",
  weather:"https://media.defense.gov/2020/Nov/06/2002531754/1200/1200/0/201106-F-PW483-0637.JPG",
  briefing:"https://media.defense.gov/2018/Apr/16/2001904201/-1/-1/0/180420-F-ZZ999-412.JPG"
 };
 function addArt(card,kind){
  if(card.dataset.sfVisualReady)return;card.dataset.sfVisualReady="1";card.classList.add("sf-mission-card","sf-mission-card--"+kind);
  const artNode=document.createElement("div");artNode.className="sf-mission-photo";artNode.setAttribute("aria-hidden","true");artNode.style.backgroundImage='linear-gradient(180deg,rgba(3,10,18,.04),rgba(3,10,18,.22)),url("'+(art[kind]||art.briefing)+'")';card.insertBefore(artNode,card.firstChild);
  const kicker=card.querySelector(".eyebrow,.sf-kicker");if(kicker)kicker.classList.add("sf-mission-kicker");
 }
 function decorate(){
  const r=root();if(!r)return;
  const main=[...r.querySelectorAll(".grid.three-col > article.panel")];
  if(main.length===4){["routine","airstrike","night","route"].forEach((kind,i)=>addArt(main[i],kind))}
  const extra=[...r.querySelectorAll(".sf-mission-grid > .sf-panel")];
  extra.forEach(card=>{const t=(card.textContent||"").toLowerCase();const kind=t.includes("night")?"night":t.includes("arcade")?"airstrike":t.includes("weather")?"weather":t.includes("navigation")?"route":t.includes("precision")?"routine":"briefing";addArt(card,kind)});
  const hangar=r.querySelector(".home-jet");
  if(hangar&&!hangar.querySelector(".sf-hangar-nameplate")){
   const plate=document.createElement("div");plate.className="sf-hangar-nameplate";
   plate.innerHTML='<span>FEATURED AIRCRAFT</span><strong>McDONNELL DOUGLAS F-15 EAGLE</strong><small>REAL AIRCRAFT PHOTOGRAPH · U.S. AIR FORCE</small>';
   hangar.appendChild(plate);
  }
 }
 const observer=new MutationObserver(decorate);
 const start=()=>{const r=root();if(r)observer.observe(r,{childList:true,subtree:true});decorate()};
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start);else start();
})();
