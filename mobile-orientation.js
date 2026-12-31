/* Phone-only landscape requirement for active flight scenes. Tablets are intentionally excluded. */
(()=>{"use strict";
const phone=(()=>{const ua=navigator.userAgent||"";if(/iPad|Tablet|PlayBook|Silk/i.test(ua))return false;if(/iPhone|iPod/i.test(ua))return true;return /Android/i.test(ua)&&/Mobile/i.test(ua)})()||(/Android/i.test(navigator.userAgent||"")&&/Mobile/i.test(navigator.userAgent||""));
const root=document.querySelector("#screenRoot");if(!root||!phone)return;
let gate=null;
function update(){const flying=!!root.querySelector("#sim3d");const portrait=matchMedia("(orientation: portrait)").matches;if(flying&&portrait){if(!gate){gate=document.createElement("div");gate.id="sfPhoneRotateGate";gate.setAttribute("role","alertdialog");gate.setAttribute("aria-modal","true");gate.innerHTML='<div class="sf-rotate-card"><div class="sf-phone-icon">▯ ↻</div><h2>ROTATE YOUR PHONE</h2><p>SKYFORGE flight controls require landscape orientation on mobile phones.</p><small>Turn your phone sideways to continue your sortie.</small></div>';document.body.appendChild(gate)}}else if(gate){gate.remove();gate=null}}
new MutationObserver(update).observe(root,{childList:true,subtree:true});window.addEventListener("resize",update);window.addEventListener("orientationchange",()=>setTimeout(update,150));update();
})();