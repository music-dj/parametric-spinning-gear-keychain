const fs=require('node:fs'),path=require('node:path');
if(process.platform!=='win32'||process.arch!=='x64')throw Error('Build on Windows x64.');
const output=path.resolve(process.argv[2]||'dist/parametric-spinning-gear-keychain');
if(fs.existsSync(output))throw Error('Choose a new output folder.');
const runtime=process.env.ELECTRON_DIST||path.join(path.dirname(require.resolve('electron/package.json')),'dist');
fs.cpSync(runtime,output,{recursive:true});fs.renameSync(path.join(output,'electron.exe'),path.join(output,'ParametricSpinningGearKeychain.exe'));
const app=path.join(output,'resources/app');fs.mkdirSync(app,{recursive:true});
for(const name of fs.readdirSync(__dirname)){
 if(['node_modules','dist','.git','graphify-out','work','docs','examples','.gitignore','reference.scad'].includes(name)||name.endsWith('.log'))continue;
 fs.cpSync(path.join(__dirname,name),path.join(app,name),{recursive:true});
}
const pkg=require('./package.json');for(const name of Object.keys(pkg.dependencies))fs.cpSync(path.join(__dirname,'node_modules',name),path.join(app,'node_modules',name),{recursive:true});
for(const name of ['README.md','README.ar.md','LICENSE','THIRD_PARTY_NOTICES.md','docs','examples'])if(fs.existsSync(path.join(__dirname,name)))fs.cpSync(path.join(__dirname,name),path.join(output,name),{recursive:true});
const notices=path.join(output,'assets/fonts');fs.mkdirSync(notices,{recursive:true});
for(const name of fs.readdirSync(path.join(__dirname,'assets/fonts')))if(!/\.(ttf|otf)$/i.test(name))fs.copyFileSync(path.join(__dirname,'assets/fonts',name),path.join(notices,name));
console.log(output);
