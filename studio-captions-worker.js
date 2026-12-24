// Loaded only after the user presses the download/transcribe button.
// Multilingual Whisper model executes locally in this worker, no hosted inference.
let transcriber;
self.onmessage=async ({data:m})=>{
  try{
    if(m.type!=="transcribe")return;
    if(!transcriber){
      const {pipeline,env}=await import("https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1");
      env.allowLocalModels=false;
      env.useBrowserCache=true;
      env.backends.onnx.wasm.numThreads=1;
      env.backends.onnx.wasm.proxy=false;
      self.postMessage({type:"state",message:"Loading Whisper Tiny model…"});
      transcriber=await pipeline("automatic-speech-recognition","onnx-community/whisper-tiny",{
        dtype:"q8",device:"wasm",revision:"ff41770",
        progress_callback:p=>self.postMessage({type:"progress",progress:Number.isFinite(p.progress)?p.progress:null,status:p.status,file:p.file||""})
      });
    }
    self.postMessage({type:"state",message:"Transcribing speech locally; this can take several minutes…"});
    let opts={chunk_length_s:30,stride_length_s:5,return_timestamps:m.wordTimes?"word":true,task:m.translate?"translate":"transcribe"};
    if(m.language&&m.language!=="auto")opts.language=m.language;
    let result,wordTimes=!!m.wordTimes;
    try{result=await transcriber(new Float32Array(m.samples),opts)}catch(e){if(!wordTimes)throw e;wordTimes=false;self.postMessage({type:"state",message:"Word alignment unavailable; retrying with segment timestamps…"});result=await transcriber(new Float32Array(m.samples),{...opts,return_timestamps:true})}
    self.postMessage({type:"result",chunks:result.chunks||[],text:result.text||"",wordTimes});
  }catch(e){self.postMessage({type:"error",message:e?.message||String(e)})}
};
