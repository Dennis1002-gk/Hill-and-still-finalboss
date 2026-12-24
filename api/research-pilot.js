/* Server-only service credential. Closed by default. No body or token logging. */
const crypto=require("node:crypto");
const intake=require("../research/pilot-intake-core.js");
const sessions=require("../research/server-session.js");
const cohortCookie = "__Host-hs-pilot23";
const validToken = token => typeof token === "string" && /^[a-f0-9]{64}$/.test(token);
const validAttempt = attempt => typeof attempt === "string" &&
  /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(attempt);
const resultFields = [
 "protocol", "notice", "consent", "arm", "preStress", "postStress",
 "preEnergy", "postEnergy", "goalAchievement", "satisfaction",
 "elapsedSeconds", "exposure", "interruptions", "algorithm", "catalog"
];
module.exports=async(req,res)=>{
 res.setHeader("Cache-Control","no-store");res.setHeader("X-Content-Type-Options","nosniff");
 // Enrollment must remain closed until replacement session allocation is verified.
 const active=false;
 const capacity=Number(process.env.HS_PILOT23_SHARED_CAPACITY);
 const guided=true;
 const studyOrigin=process.env.HS_PILOT23_STUDY_ORIGIN;
 const shared=active&&process.env.HS_PILOT23_SHARED_ENABLED==="true"&&
   Number.isInteger(capacity)&&capacity>=4&&capacity<=400&&capacity%4===0&&
   /^https:\/\/[a-z0-9.-]+$/.test(studyOrigin||"");
 const url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SECRET_KEY;
 const connected=Boolean(key&&/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url||""));
 if(req.method==="GET")return res.status(200).json(shared&&connected&&guided?{open:true,guided:true}:{open:shared&&connected});
 if(req.method!=="POST")return res.status(405).json({error:"Method not allowed"});
 if(!active)return res.status(503).json({error:"Phiên nghiên cứu chưa mở."});
 if(!connected)return res.status(503).json({error:"Chưa cấu hình hệ thống."});
 try{
  const b=typeof req.body==="string"?JSON.parse(req.body):req.body;
  if(!b)return res.status(400).json({error:"Phiên hoặc dữ liệu không hợp lệ."});
  const sharedAction=["prepare_shared","enroll_shared","finish_shared"].includes(b.action);
  if(shared&&!sharedAction)return res.status(400).json({error:"Hãy sử dụng link chung của nghiên cứu."});
  let token=b.token;
  if(sharedAction){
   if(!shared)return res.status(503).json({error:"Phiên nghiên cứu chưa mở."});
   if(req.headers?.origin!==studyOrigin)return res.status(403).json({error:"Đường dẫn nghiên cứu không hợp lệ."});
   token=(req.headers.cookie||"").split(";").map(part=>part.trim())
     .find(part=>part.startsWith(cohortCookie+"="))?.slice(cohortCookie.length+1);
   if(b.action==="prepare_shared"){
    if(b.consent!==true||b.notice!==intake.notice)return res.status(400).json({error:"Cần xác nhận đồng thuận trước."});
    if(!validToken(token)){
     const id=crypto.randomBytes(32).toString("hex");
     res.setHeader("Set-Cookie",cohortCookie+"="+id+"; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=1209600");
    }
    return res.status(200).json({ready:true});
   }
  }
  if(!validToken(token))return res.status(400).json({error:sharedAction?"Cần cho phép cookie để tiếp tục phiên.":"Mã mời không hợp lệ."});
  const hash=crypto.createHash("sha256").update(token).digest("hex");
  let name,args;
  // New submission adapter; intentionally gated until server-side session binding exists.
  if(b.action==="finish_shared" && validAttempt(b.attempt) && intake.validateResearch(b)){
   const signed=(req.headers?.cookie||"").split(";").map(x=>x.trim()).find(x=>x.startsWith("__Host-hs-research-session="))?.slice("__Host-hs-research-session=".length);
   const session=sessions.verify(signed,process.env.HS_RESEARCH_SESSION_KEY);
   if(!session||session.attempt!==b.attempt||session.arm!==b.arm)return res.status(403).json({error:"Phiên nghiên cứu không hợp lệ."});
   const p={submission_id:session.attempt,arm:b.arm,pre_stress:b.preStress,pre_energy:b.preEnergy,pre_mood:b.preMood,goal:b.goal,preferred_genre:b.preferredGenre,post_stress:b.postStress,post_energy:b.postEnergy,goal_achievement:b.goalAchievement,satisfaction:b.satisfaction,elapsed_seconds:b.elapsedSeconds,listening_details:[{exposure:b.exposure,interruptions:b.interruptions}],algorithm_version:b.algorithm,catalog_version:b.catalog,protocol_version:b.protocol};
   const tracks=b.recommendations.map(t=>({track_id:t.track_id,track_title:t.track_title,artist:t.artist,recommendation_rank:t.recommendation_rank,recommendation_score:t.recommendation_score,listened_seconds:t.listened_seconds,playback_status:t.playback_status,favorite:typeof t.favorite==='boolean'?t.favorite:null,taste_feedback:['fits','does_not_fit'].includes(t.taste_feedback)?t.taste_feedback:null,goal_feedback:['fits','does_not_fit'].includes(t.goal_feedback)?t.goal_feedback:null}));
   const response=await fetch(url+"/rest/v1/rpc/hs_submit_research",{method:"POST",headers:{"Content-Type":"application/json",apikey:key},body:JSON.stringify({p,tracks}),redirect:"error",signal:AbortSignal.timeout(12000)});
   if(!response.ok)return res.status(409).json({error:"Chưa xác nhận lưu kết quả."});
   const id=await response.json();
   if(!Number.isSafeInteger(id)||id<1)return res.status(503).json({error:"Chưa nhận biên nhận."});
   return res.status(200).json({saved:true,receipt:String(id)});
  }
  if(b.action==="start"&&b.consent===true&&b.notice===intake.notice){name="hs_pilot23_start";args={p_hash:hash,p_consent:true,p_notice:b.notice};}
  else if(b.action==="enroll_shared"&&b.consent===true&&b.notice===intake.notice&&validAttempt(b.attempt)){
   if(guided?!["A","B","C","D"].includes(b.guidedArm):b.guidedArm!=null){
    return res.status(400).json({error:"Nhóm được chọn không hợp lệ cho chế độ nghiên cứu này."});
   }
   const signed=(req.headers?.cookie||"").split(";").map(x=>x.trim()).find(x=>x.startsWith("__Host-hs-research-session="))?.slice("__Host-hs-research-session=".length);
   let enrollment;
   try{enrollment=sessions.enroll(b.attempt,b.guidedArm,process.env.HS_RESEARCH_SESSION_KEY,signed);}
   catch{return res.status(409).json({error:"Không thể cấp phiên hoặc thay đổi nhóm đã chọn."});}
   res.setHeader("Set-Cookie","__Host-hs-research-session="+enrollment.token+"; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=7200");
   return res.status(200).json({arm:enrollment.arm});
  }
  else if ((b.action==="finish"||b.action==="finish_shared"&&validAttempt(b.attempt))&&intake.validate({ ...b, token })) {
   const p = Object.fromEntries(resultFields.map(field => [field, b[field]]));
   args = {p_hash:hash, p};
   if(b.action==="finish_shared"){
    name="hs_pilot23_finish_shared";args.p_attempt=b.attempt;
   }else name="hs_pilot23_finish";
  }
  else return res.status(400).json({error:"Phiên hoặc dữ liệu không hợp lệ."});
  const r=await fetch(url+"/rest/v1/rpc/"+name,{method:"POST",headers:{"Content-Type":"application/json",apikey:key,Authorization:"Bearer "+key},body:JSON.stringify(args),signal:AbortSignal.timeout(12000)});
  if(!r.ok)return res.status(409).json({error:"Không thể xác nhận phiên. Hãy liên hệ người phụ trách nghiên cứu."});
  const result=await r.json();
  if(b.action==="enroll_shared"&&result?.full)return res.status(409).json({error:"Nghiên cứu đã đủ số lượt tham gia."});
  if(b.action==="enroll_shared"&&result?.interrupted)return res.status(409).json({error:"Phiên đã được mở ở lần trước. Hãy liên hệ người phụ trách nếu cần hỗ trợ."});
  if(b.action==="enroll_shared"&&result?.different_method)return res.status(409).json({error:"Đợt nghiên cứu này đã bắt đầu bằng cách phân nhóm khác."});
  if(b.action==="enroll_shared"&&result?.group_locked)return res.status(409).json({error:"Phiên này đã được ghi nhận theo nhóm bạn chọn lần đầu."});
  return res.status(200).json(result);
 }catch(_){return res.status(503).json({error:"Chưa lưu được. Có thể thử lại."});}
};
