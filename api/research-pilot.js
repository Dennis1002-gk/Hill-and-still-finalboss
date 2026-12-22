/* Server-only service credential. Closed by default. No body or token logging. */
const crypto=require("node:crypto");
const intake=require("../research/pilot-intake-core.js");
const resultFields = [
 "protocol", "notice", "consent", "arm", "preStress", "postStress",
 "preEnergy", "postEnergy", "goalAchievement", "satisfaction",
 "elapsedSeconds", "exposure", "interruptions", "algorithm", "catalog"
];
module.exports=async(req,res)=>{
 res.setHeader("Cache-Control","no-store");res.setHeader("X-Content-Type-Options","nosniff");
 if(req.method!=="POST")return res.status(405).json({error:"Method not allowed"});
 if(process.env.HS_PILOT23_ENABLED!=="true")return res.status(503).json({error:"Phiên nghiên cứu chưa mở."});
 const url=process.env.HS_PILOT_SUPABASE_URL,key=process.env.HS_PILOT_SERVER_KEY;
 if(!url||!key||!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url))return res.status(503).json({error:"Chưa cấu hình hệ thống."});
 try{
  const b=typeof req.body==="string"?JSON.parse(req.body):req.body;
  if(!b||typeof b.token!=="string"||! /^[a-f0-9]{64}$/.test(b.token))return res.status(400).json({error:"Mã mời không hợp lệ."});
  const hash=crypto.createHash("sha256").update(b.token).digest("hex");
  let name,args;
  if(b.action==="start"&&b.consent===true&&b.notice===intake.notice){name="hs_pilot23_start";args={p_hash:hash,p_consent:true,p_notice:b.notice};}
  else if (b.action === "finish" && intake.validate(b)) {
   name = "hs_pilot23_finish";
   const p = Object.fromEntries(resultFields.map(field => [field, b[field]]));
   args = {p_hash:hash, p};
  }
  else return res.status(400).json({error:"Phiên hoặc dữ liệu không hợp lệ."});
  const r=await fetch(url+"/rest/v1/rpc/"+name,{method:"POST",headers:{"Content-Type":"application/json",apikey:key,Authorization:"Bearer "+key},body:JSON.stringify(args),signal:AbortSignal.timeout(12000)});
  if(!r.ok)return res.status(409).json({error:"Không thể xác nhận phiên. Kiểm tra mã mời hoặc liên hệ giáo viên."});
  return res.status(200).json(await r.json());
 }catch(_){return res.status(503).json({error:"Chưa lưu được. Có thể thử lại."});}
};
