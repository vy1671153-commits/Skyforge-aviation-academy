export function multiplayerSpawn(uid,radius=34,slots=12){
 const key=String(uid||"guest");let hash=2166136261;
 for(let i=0;i<key.length;i++){hash^=key.charCodeAt(i);hash=Math.imul(hash,16777619)}
 const slot=(hash>>>0)%slots,angle=slot*Math.PI*2/slots;
 return {x:Math.round(Math.cos(angle)*radius*1000)/1000,z:Math.round(Math.sin(angle)*radius*1000)/1000,slot};
}
export function isMultiplayerHit(attacker,victim,{range=48,cone=38}={}){
 if(!attacker||!victim)return false;
 const dx=Number(victim.x)-Number(attacker.x),dz=Number(victim.z)-Number(attacker.z),distance=Math.hypot(dx,dz);
 if(!Number.isFinite(distance)||distance>range||distance<.01)return false;
 const bearing=(Math.atan2(dx,dz)*180/Math.PI+360)%360;
 const error=Math.abs(((bearing-Number(attacker.heading||0)+540)%360)-180);
 return error<=cone;
}
export function applyMultiplayerDamage(health,kind){
 const damage=kind==="missile"?45:kind==="gun"?12:0;
 const next=Math.max(0,Math.min(100,Number(health??100))-damage);
 return {health:next,damage,defeated:next===0};
}
export function multiplayerScoreAfterResult(score,result){
 const n=Math.max(0,Number(score)||0);
 return result==="win"?n+1:result==="loss"?0:n;
}
