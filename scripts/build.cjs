const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname,'..'), out = path.join(root,'dist');
fs.mkdirSync(out,{recursive:true});
for(const name of ['index.html','style.css','app.js','js','assets','web_model','class_names.json']) fs.cpSync(path.join(root,name),path.join(out,name),{recursive:true});
console.log('Static site built in dist/');
