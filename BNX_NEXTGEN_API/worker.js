const BUILD = "BNX768-V1";
export default {
  async fetch(request) {
    const start = Date.now();
    const path = new URL(request.url).pathname;
    const json = (body, status = 200) => new Response(JSON.stringify(body), {
      status, headers: {"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff","X-BNX-Build":BUILD}
    });
    if (request.method !== "GET") return json({success:false,error:"METHOD_NOT_ALLOWED"},405);
    if (path === "/") return json({success:true,platform:"Balaji NextGen ERP",build:BUILD,environment:"DEVELOPMENT",productionCutover:false,healthEndpoint:"/api/health"});
    if (path === "/api/health") return json({success:true,status:"ONLINE",build:BUILD,timestamp:new Date().toISOString(),databaseConnected:false,liveBillingChanged:false,processingMs:Date.now()-start});
    return json({success:false,error:"ENDPOINT_NOT_AVAILABLE"},404);
  }
};
