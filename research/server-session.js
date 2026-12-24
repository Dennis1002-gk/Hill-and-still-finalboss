"use strict";
const crypto=require("node:crypto");
const validAttempt=v=>typeof v==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(v);
const validArm=v=>["A","B","C","D"].includes(v);
const validKey=k=>typeof k==="string"&&k.length>=32;
function mac(payload,key){return crypto.createHmac("sha256",key).update("hs-research-session-v1:"+payload).digest();}
function issue({attempt,arm},key,now=Date.now()){
 if(!validKey(key)||!validAttempt(attempt)||!validArm(arm))throw Error("Invalid session");
 const payload=Buffer.from(JSON.stringify({v:1,attempt,arm,iat:now,exp:now+7200000})).toString("base64url");
 return payload+"."+mac(payload,key).toString("base64url");
}
function verify(token,key,now=Date.now()){
 if(!validKey(key)||typeof token!=="string"||token.length>1024)return null;
 try{
  const parts=token.split(".");
  if(parts.length!==2||!parts.every(x=>/^[A-Za-z0-9_-]+$/.test(x)))return null;
  const [payload,sig]=parts,actual=Buffer.from(sig,"base64url"),expected=mac(payload,key);
  if(actual.length!==expected.length||!crypto.timingSafeEqual(actual,expected))return null;
  const p=JSON.parse(Buffer.from(payload,"base64url").toString("utf8"));
  if(p.v!==1||!validAttempt(p.attempt)||!validArm(p.arm)||!Number.isSafeInteger(p.iat)||!Number.isSafeInteger(p.exp)||p.iat>now||p.exp<=now||p.exp-p.iat!==7200000)return null;
  return p;
 }catch{return null;}
}
// Stable assignment for a server-generated cohort identifier, not a client-selected UUID.
// This gives equal probabilities, not guaranteed equal group sizes.
function assignArm(cohort,key){
 if(!validKey(key)||typeof cohort!=="string"||!/^[a-f0-9]{64}$/.test(cohort))throw Error("Invalid cohort");
 const digest=crypto.createHmac("sha256",key).update("hs-research-arm-v1:"+cohort).digest();
 return ["A","B","C","D"][digest[0]&3];
}
function enroll(attempt,chosenArm,key,existingToken,now=Date.now()){
 if(!validAttempt(attempt)||!validArm(chosenArm))throw Error("Invalid attempt or arm");
 const existing=verify(existingToken,key,now);
 if(existing){
  if(existing.attempt===attempt){if(existing.arm!==chosenArm)throw Error("Active session already exists");return {arm:existing.arm,token:existingToken};}
 }
 const arm=chosenArm;
 return {arm,token:issue({attempt,arm},key,now)};
}
module.exports={issue,verify,assignArm,enroll};
