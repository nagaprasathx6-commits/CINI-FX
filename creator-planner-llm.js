/* Dedicated local-inference worker. No API key is ever passed into this worker.
   WebLLM runtime loaded only after user chooses download. Public model downloads
   may be cached by WebLLM. Model IDs verified in official WebLLM model list.
   Experimental hardware path; manual templates remain usable without it. */
let engine = null;
let active = false;
const allowed=new Set(["SmolLM2-360M-Instruct-q4f32_1-MLC","SmolLM2-1.7B-Instruct-q4f32_1-MLC"]);
self.onmessage=async e=>{
 const data=e.data;
 if(!data||active)return;
 active=true;
 try{
  if(data.kind==="load"){
   if(!allowed.has(data.model))throw Error("Unsupported model");
   self.postMessage({kind:"progress",text:"Loading WebLLM runtime…",progress:0});
   const webllm=await import("https://esm.run/@mlc-ai/web-llm@0.2.89");
   if(!webllm.prebuiltAppConfig.model_list.some(m=>m.model_id===data.model))throw Error("Model not available");
   engine=await webllm.CreateMLCEngine(data.model,{initProgressCallback:r=>self.postMessage({kind:"progress",text:r.text,progress:r.progress})});
   self.postMessage({kind:"loaded"});
  }else if(data.kind==="generate"){
   if(!engine||!Array.isArray(data.messages))throw Error("Model not ready");
   const reply=await engine.chat.completions.create({messages:data.messages,max_tokens:900,temperature:.4,stream:false});
   const result=reply.choices[0]?.message?.content;
   if(typeof result!=="string"||!result.trim())throw Error("No output");
   self.postMessage({kind:"result",text:result.slice(0,16000)});
  }
 }catch{self.postMessage({kind:"error"})}finally{active=false}
};
