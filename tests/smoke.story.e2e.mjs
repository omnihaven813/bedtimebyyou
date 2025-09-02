import assert from "node:assert/strict";
import http from "node:http";

async function get(p){
  return await new Promise((res,rej)=>{
    const req=http.request({
      host:"127.0.0.1",
      port:process.env.PORT||5000,
      path:p,
      method:"GET"
    },r=>{
      let d="";
      r.on("data",c=>d+=c);
      r.on("end",()=>res({s:r.statusCode,t:d}));
    });
    req.on("error",rej);
    req.end();
  });
}

(async()=>{
  const h=await get("/api/health"); 
  assert.equal(h.s,200);
  
  // Adjust these when order APIs exist:
  // const st=await get("/api/order/test-order"); 
  // assert.equal(st.s,200);
  
  console.log("✅ Smoke ok");
})();