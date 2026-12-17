import express from 'express';
import 'dotenv/config';
const app=express();app.use(express.static('.'));
const SOURCES=[
 {name:'LinkedIn',domain:'linkedin.com/jobs/view'},
 {name:'Bayt',domain:'bayt.com'},
 {name:'Sabbar',domain:'sabbar.com'},
 {name:'منصات التوظيف والشركات',domain:''}
];
const BASE=['administrative operations coordinator','operations specialist','logistics coordinator','customs clearance coordinator','HR coordinator','human resources assistant'];
app.get('/api/health',(req,res)=>res.json({ok:true,configured:Boolean(process.env.GOOGLE_CSE_API_KEY&&process.env.GOOGLE_CSE_CX)}));
app.get('/api/jobs',async(req,res)=>{
 const key=process.env.GOOGLE_CSE_API_KEY,cx=process.env.GOOGLE_CSE_CX;
 if(!key||!cx)return res.status(503).json({error:'Search API is not configured'});
 const q=(req.query.q||'').toString().trim();const city=(req.query.city||'').toString().trim();const field=(req.query.field||'').toString().trim();
 const terms=q?[q]:field==='اللوجستيات والتخليص الجمركي'?BASE.slice(2,4):field==='الموارد البشرية والتنسيق'?BASE.slice(4):field==='الإدارة والعمليات'?BASE.slice(0,2):BASE;
 const jobs=[];
 for(const term of terms){
  const queries=SOURCES.map(s=>({name:s.name,query:`${term} jobs Saudi Arabia ${city} ${s.domain?`site:${s.domain}`:''}`}));
  queries.push({name:'مواقع الشركات',query:`${term} jobs Saudi Arabia ${city} careers -site:linkedin.com -site:bayt.com -site:sabbar.com`});
  for(const source of queries){try{const u=new URL('https://www.googleapis.com/customsearch/v1');u.search=new URLSearchParams({key,cx,q:source.query,num:'10'});const r=await fetch(u);if(!r.ok)continue;const data=await r.json();for(const item of data.items||[]){const link=item.link||'';if(!/^https?:\/\//.test(link))continue;jobs.push({id:link,title:item.title||'وظيفة',company:'',location:city||'السعودية',source:source.name,url:link,snippet:item.snippet||''})}}catch(e){/* one source/query failure should not stop other searches */}}
 }
 const seen=new Set();const unique=jobs.filter(j=>{const k=j.url.split('?')[0];if(seen.has(k))return false;seen.add(k);return true}).slice(0,100);
 res.json({count:unique.length,checkedAt:new Date().toISOString(),jobs:unique});
});
const port=process.env.PORT||3000;app.listen(port,()=>console.log(`Job Agent running on http://localhost:${port}`));
