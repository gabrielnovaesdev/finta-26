// Run with node tests/todos.cjs. Every test file of this folder at the same time, each in its own process.
// Prints one line per file, the whole output of the ones that fail, and ends with an error if any did.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawn}=require('node:child_process');
const files=fs.readdirSync(__dirname).filter(f=>f.endsWith('.cjs')&&f!==path.basename(__filename));
const slots=Math.max(2,Math.min(files.length,os.availableParallelism()-1));
let failed=0;
const run=file=>new Promise(done=>{
    const start=Date.now(),child=spawn(process.execPath,[path.join(__dirname,file)]);
    let out='';
    for(const s of [child.stdout,child.stderr])s.on('data',d=>out+=d);
    child.on('close',code=>{
        const ok=code===0;
        if(!ok)failed++;
        console.log((ok?'PASS ':'FAIL ')+file+' '+((Date.now()-start)/1000).toFixed(1)+' s'+(ok?'':'\n'+out));
        done();
    });
});
(async()=>{
    const queue=[...files];
    await Promise.all(Array.from({length:slots},async()=>{while(queue.length)await run(queue.shift())}));
    console.log(files.length-failed+' de '+files.length+' arquivos passaram');
    process.exitCode=failed?1:0;
})();
