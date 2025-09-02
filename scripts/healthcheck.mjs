import http from "node:http"; 
import { once } from "node:events";

const CHECKS=[
  {n:"Home",p:"/"}, 
  {n:"API health",p:"/api/health"}
];

async function ping(path){
  const port=process.env.PORT||5000;
  const req=http.request({hostname:"127.0.0.1",port,path,method:"GET"}); 
  req.end();
  const [res]=await once(req,"response"); 
  return res.statusCode;
}

(async()=>{
  for(const c of CHECKS){
    try{
      const s=await ping(c.p);
      console.log(`• ${c.n}: ${s}`);
    }catch(e){
      console.log(`• ${c.n}: ❌ ${e.message}`);
    }
  }
})();