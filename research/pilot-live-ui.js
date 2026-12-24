(()=>{"use strict";
const $=id=>document.getElementById(id), core=window.HSIntake;let recommendations=[],pre=null,arm=null,started=0,elapsed=0,interruptions=0,timer=null,sender=null,finishedPayload=null,cancelled=false,assigning=false,attempt=null,guided=false;
const status=s=>$("status").textContent=s;
function scale(id,min,max){const select=$(id);select.append(new Option("Chọn",""));for(let i=min;i<=max;i++)select.append(new Option(String(i),String(i)));}
for(const id of ["preStress","postStress"])scale(id,0,10);for(const id of ["preEnergy","postEnergy","goalAchievement","satisfaction"])scale(id,1,5);
const val=id=>$(id).value, num=id=>val(id)===""?NaN:Number(val(id));
const requiredPre=["preStress","preEnergy","mood","goal","genre"],requiredPost=["postStress","postEnergy","goalAchievement","satisfaction","exposure"];
function checkRequired(ids){
 const missing=ids.map($).filter(el=>!el.disabled&&el.value==="");
 for(const id of ids){const el=$(id);el.setAttribute("aria-invalid",String(missing.includes(el)));el.style.outline=missing.includes(el)?"2px solid #b45309":"";}
 if(!missing.length)return true;
 const first=missing[0];status("Vui lòng hoàn tất mục được đánh dấu.");first.focus({preventScroll:true});first.scrollIntoView({behavior:"smooth",block:"center"});return false;
}
for(const id of [...requiredPre,"guidedArm",...requiredPost]){$(id).required=true;$(id).addEventListener("change",()=>{$(id).removeAttribute("aria-invalid");$(id).style.outline="";});}
async function request(payload){const r=await fetch("/api/research-pilot",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload),cache:"no-store",credentials:"same-origin",referrerPolicy:"same-origin"});const b=await r.json();if(!r.ok)throw Error(b.error||"Chưa lưu được.");return b;}
async function showAvailability(){
 const button=$("begin");
 try{
  const r=await fetch("/api/research-pilot",{cache:"no-store",credentials:"same-origin",referrerPolicy:"same-origin"});
  const availability = r.ok ? await r.json() : null;
  if(availability?.open===true){
   guided=availability.guided===true;
   $("guidedArmField").hidden=!guided;
   $("guidedArm").disabled=!guided;
   button.disabled=false;
   return;
  }
 }catch(_){}

 status("Nghiên cứu chưa mở nhận người tham gia.");
}
$("begin").onclick=async()=>{
 const button=$("begin");
 if(button.disabled)return;

 button.disabled=true;
 try{
  await request({action:"prepare_shared",consent:true,notice:core.notice});
  $("intro").hidden=true;$("pre").hidden=false;$("withdraw").hidden=false;status("");
 }catch(e){button.disabled=false;status(e.message);}
};
void showAvailability();
$("assign").onclick=async()=>{if(cancelled||assigning)return;if(!checkRequired([...requiredPre,...(guided?["guidedArm"]:[])]))return;const chosenArm=val("guidedArm");if(guided&&!["A","B","C","D"].includes(chosenArm)){status("Hãy chọn nhóm theo hướng dẫn.");return;}const p={stress:num("preStress"),energy:num("preEnergy"),mood:val("mood"),goal:val("goal"),genre:val("genre")};if(!Number.isInteger(p.stress)||!Number.isInteger(p.energy)||!p.mood||!p.goal||!p.genre){status("Hãy chọn đầy đủ đánh giá trước.");return;}if(window.HSRecommender?.version!=="2.3.0"||window.SOUNDS?.length!==1040){status("Sai phiên bản nghiên cứu. Không gửi dữ liệu.");return;}assigning=true;$("assign").disabled=true;try{attempt??=crypto.randomUUID();const r=await request({action:"enroll_shared",consent:true,notice:core.notice,attempt,...(guided?{guidedArm:chosenArm}:{})});if(cancelled)return;if(r.completed&&typeof r.receipt==="string"){$("pre").hidden=true;$("withdraw").hidden=true;$("done").hidden=false;$("receipt").textContent=r.receipt;status("Phiên này đã gửi kết quả.");return;}if(!["A","B","C","D"].includes(r.arm))throw Error("Nhóm không hợp lệ.");pre=p;arm=r.arm;const ranked=arm==="D"?[]:window.HSRecommender.recommendByCondition(window.SOUNDS,pre,arm);const top=(arm==="B"?ranked.filter(x=>x.score===ranked[0]?.score&&x.score>=70):ranked).slice(0,5);if(arm!=="D"&&top.length!==5)throw Error("Không đủ bài theo quy tắc đã chốt.");recommendations=top.map((x,i)=>({track_id:String(x.sound.id),track_title:x.sound.title,artist:x.sound.artist,recommendation_rank:i+1,recommendation_score:Number.isFinite(x.score)?x.score:null,listened_seconds:0,playback_status:"not_listened"}));$("tracks").replaceChildren();for(const x of top){const s=x.sound,box=document.createElement("div"),b=document.createElement("button"),label=document.createElement("strong");box.className="track";label.textContent=s.title+" — "+s.artist;b.textContent="Mở trình phát";b.onclick=()=>window.HSPlayback?.open(s,box);box.append(label,document.createElement("br"),b);const feedback=recommendations.find(t=>t.track_id===String(s.id));for(const [field,caption] of [["taste_feedback","Phù hợp sở thích"],["goal_feedback","Phù hợp mục tiêu"]]){const wrap=document.createElement("label"),sel=document.createElement("select");wrap.textContent=caption+" ";for(const [value,title] of [["","Chưa đánh giá"],["fits","Có"],["does_not_fit","Không"]]){const opt=document.createElement("option");opt.value=value;opt.textContent=title;sel.append(opt);}sel.onchange=()=>{feedback[field]=sel.value||null;};wrap.append(sel);box.append(wrap);}const fav=document.createElement("label"),check=document.createElement("input");check.type="checkbox";check.onchange=()=>{feedback.favorite=check.checked;};fav.append(check,document.createTextNode(" Yêu thích"));box.append(fav);$("tracks").append(box);}$("armLabel").textContent=arm==="D"?"Nghỉ yên tĩnh, không mở nhạc.":"Chọn một bài được đề xuất; không đổi danh sách trong phiên.";$("pre").hidden=true;$("experience").hidden=false;status("");sender=core.createSender(p=>request({...p,action:"finish_shared",attempt}),core.validateResearch);}catch(e){status(e.message);$("assign").disabled=false;}finally{assigning=false;}};
function endExperience(){if(!timer)return;elapsed=Math.min(3600,Math.floor((performance.now()-started)/1000));clearInterval(timer);timer=null;window.HSPlayback?.stop();$("interrupt").disabled=true;$("endTimer").disabled=true;$("post").hidden=false;$("experience").hidden=true;status("Hãy đánh giá đúng trải nghiệm vừa rồi.");}
$("endTimer").onclick=endExperience;
$("startTimer").onclick=()=>{if(timer||started||cancelled)return;started=performance.now();$("startTimer").disabled=true;$("interrupt").disabled=false;$("endTimer").disabled=false;timer=setInterval(()=>{elapsed=Math.min(3600,Math.floor((performance.now()-started)/1000));$("clock").textContent=String(Math.floor(elapsed/60)).padStart(2,"0")+":"+String(elapsed%60).padStart(2,"0");if(elapsed>=3600)endExperience();},200);};
function mark(){if(timer){interruptions=Math.min(100,interruptions+1);status("Đã ghi nhận gián đoạn.");}}
$("interrupt").onclick=mark;document.addEventListener("visibilitychange",()=>{if(document.hidden)mark();});
$("finish").onclick=async()=>{if(cancelled||!sender||sender.state==="sending"||sender.state==="saved")return;if(!finishedPayload&&!checkRequired(requiredPost))return;const p=finishedPayload||{protocol:core.protocol,notice:core.notice,consent:true,arm,preStress:pre.stress,preEnergy:pre.energy,preMood:pre.mood,goal:pre.goal,preferredGenre:pre.genre,recommendations,postStress:num("postStress"),postEnergy:num("postEnergy"),goalAchievement:num("goalAchievement"),satisfaction:num("satisfaction"),elapsedSeconds:elapsed,exposure:val("exposure"),interruptions,algorithm:"2.3.0",catalog:"fb41016-1040"};if(!core.validateResearch(p)){status("Hãy hoàn thành đánh giá và chọn tình trạng thực tế.");return;}finishedPayload=p;$("post").querySelectorAll("select").forEach(x=>x.disabled=true);$("finish").disabled=true;$("withdraw").disabled=true;try{const receipt=await sender.finish(p);finishedPayload=null;$("post").hidden=true;$("withdraw").hidden=true;$("done").hidden=false;$("receipt").textContent=receipt;status("Đã nhận xác nhận lưu từ máy chủ.");}catch(e){status("Chưa xác nhận lưu: "+e.message+" Bạn có thể thử lại cùng kết quả.");$("finish").disabled=false;$("withdraw").disabled=false;}};
$("withdraw").onclick=()=>{if(sender?.state==="sending")return;cancelled=true;clearInterval(timer);timer=null;window.HSPlayback?.stop();pre=null;finishedPayload=null;for(const id of ["intro","pre","experience","post","withdraw"])$(id).hidden=true;status("Phiên đã dừng. Nếu đã có lần gửi nhưng chưa nhận biên nhận, liên hệ giáo viên để kiểm tra.");};
})();