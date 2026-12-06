const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const tf = require('../assets/tf.min.js');
(async () => {
 const root=path.resolve(__dirname,'..');
 const json=JSON.parse(fs.readFileSync(path.join(root,'web_model/model.json')));
 const buffer=fs.readFileSync(path.join(root,'web_model/group1-shard1of1.bin'));
 const expected=json.weightsManifest[0].weights.reduce((sum,w)=>sum+w.shape.reduce((a,b)=>a*b,1)*4,0);
 assert.equal(buffer.length,expected);
 const model=await tf.loadLayersModel(tf.io.fromMemory({modelTopology:json.modelTopology,weightSpecs:json.weightsManifest[0].weights,weightData:buffer.buffer.slice(buffer.byteOffset,buffer.byteOffset+buffer.byteLength)}));
 assert.deepEqual(model.inputs[0].shape,[null,28,28,1]);
 assert.deepEqual(model.outputs[0].shape,[null,10]);
 const scores=tf.tidy(()=>Array.from(model.predict(tf.zeros([1,28,28,1])).dataSync()));
 assert(scores.every(Number.isFinite));
 assert(Math.abs(scores.reduce((a,b)=>a+b,0)-1)<1e-5);
 console.log(JSON.stringify({parameters:model.countParams(),input:model.inputs[0].shape,output:model.outputs[0].shape,bytes:buffer.length,finiteProbabilities:true},null,2));
 model.dispose();
})().catch(e=>{console.error(e);process.exit(1)});
