const {chromium}=require("playwright"), fs=require("fs"), assert=require("node:assert");
const server=require("http").createServer((req,res)=>{
 const path=req.url==="/"? "index.html":req.url.slice(1);
 if(!/^[a-z0-9./-]+$/i.test(path)||path.includes("..")||!fs.existsSync(path))return res.writeHead(404).end();
 res.setHeader("Content-Type",({html:"text/html",js:"application/javascript",css:"text/css",mp4:"video/mp4",webp:"image/webp",svg:"image/svg+xml"})[path.split(".").pop()]||"application/octet-stream");
 fs.createReadStream(path).pipe(res);
});
server.listen(0,"127.0.0.1",async()=>{
 let browser;
 try {
 browser=await chromium.launch({channel:"chrome"});
 const p=await browser.newPage();
 p.on("pageerror",console.error);
 await p.clock.setSystemTime(new Date("2026-12-30T12:00Z"));
 await p.goto(process.argv[2] || "http://127.0.0.1:"+server.address().port);
 const ready=()=>p.waitForFunction(()=>document.querySelector("#offline").dataset.en==="Ready for offline playback",null,{timeout:120000});
 await ready();
 await p.context().setOffline(true);
 await p.reload();await ready();
 assert.equal(await p.evaluate(async()=> (await fetch("/assets/kuranty.mp4",{headers:{Range:"bytes=10-20"}})).status),206);
 await p.click("#rehearse");
 await p.waitForFunction(()=>document.querySelector("video").currentTime>1,null,{timeout:18000});
 console.log("Offline reload, range request and rehearsal passed");
 }finally{await browser?.close();server.close()}
});

