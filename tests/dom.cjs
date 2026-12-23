// Launch Chrome against a local unit-test page, without accessing the user's profile.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {spawnSync}=require('node:child_process'),{pathToFileURL}=require('node:url')
const bench=process.argv.includes('--bench')
const exe=process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'
const profile=fs.mkdtempSync(path.join(os.tmpdir(),'chrome-page-dom-'))
try{
  const r=spawnSync(exe,['--headless=new','--disable-background-networking','--no-first-run','--no-default-browser-check','--user-data-dir='+profile,'--dump-dom',pathToFileURL(path.resolve(__dirname,bench?'benchmark.html':'dom.html')).href],{windowsHide:true,encoding:'utf8',timeout:20000})
  if(bench){
    const pre=r.stdout?.match(/<pre>([\s\S]*?)<\/pre>/)?.[1]
    if(r.status||!pre)throw Error(r.error||r.stderr?.slice(-500)||'No output')
    console.log(pre.replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&'))
    return
  }
  const report=r.stdout?.match(/<p id="report">([\s\S]*?)<\/p>/)?.[1]
  if(r.error||r.status||report!=='PASS DOM')throw Error(r.error||report||r.stderr?.slice(-1000)||'No output')
  console.log(report,'| search, submit, select, contenteditable, shadow, iframe, hover, navigation targets, scroll, stale link, private fields')
}finally{
  if(path.dirname(profile)===path.resolve(os.tmpdir())&&/^chrome-page-dom-[a-zA-Z0-9]{6}$/.test(path.basename(profile)))
    fs.rmSync(profile,{recursive:true,force:true,maxRetries:5})
}
