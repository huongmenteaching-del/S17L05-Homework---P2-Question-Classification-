import fs from 'node:fs';
fs.rmSync('dist',{recursive:true,force:true});
fs.cpSync('public','dist',{recursive:true});
console.log('Published static student and teacher UI; MP3 files included.');
