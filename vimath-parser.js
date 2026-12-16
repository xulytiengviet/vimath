/* ViMath — catalog parser, derived from OpenAI math (Apache-2.0).
   Modified: Vietnamese metadata, structured records, verification policy. */
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const SUBJECTS = {'Number theory':'Số học','Algebraic and complex geometry':'Hình học đại số và phức','Real and complex analysis':'Giải tích thực và phức','Convex and metric geometry':'Hình học lồi và metric','Theoretical computer science':'Khoa học máy tính lý thuyết','Dynamical systems and ergodic theory':'Hệ động lực và lý thuyết ergodic','Combinatorics':'Tổ hợp','Algebra':'Đại số','Probability and statistical mechanics':'Xác suất và cơ học thống kê','Mathematical logic':'Logic toán học','Group theory':'Lý thuyết nhóm','Mathematical physics':'Vật lý toán','Operator algebras':'Đại số toán tử','Topology':'Tô pô','Functional analysis':'Giải tích hàm','Differential geometry':'Hình học vi phân','Partial differential equations':'Phương trình đạo hàm riêng'};
function plain(s){return String(s).replace(/<\/?i>/g,'').replace(/<sup>(.*?)<\/sup>/g,'^($1)').replace(/<sub>(.*?)<\/sub>/g,'_($1)').replace(/<\/?(?:em|strong|b|span)>/g,'').replace(/&gt;/g,'>').replace(/&lt;/g,'<').replace(/&amp;/g,'&').replace(/&nbsp;|&emsp;/g,' ').replace(/\$\x60(.*?)\x60\$/gs,(_match,math)=>'$'+math+'$').trim();}
function version(path){const iso=path.match(/-(\d{4}-\d{2}-\d{2})\//);if(iso)return iso[1];const m=path.match(/-(January|February|March|April|May|June|July|August|September|October|November|December)-(\d{1,2})-(\d{4})\//);return m?m[3]+'-'+String(MONTHS.indexOf(m[1])+1).padStart(2,'0')+'-'+m[2].padStart(2,'0'):'';}
function parseCatalog(md,tex,yaml,history,editorial={}){
  const subjects={};let subject='Chưa phân ngành';
  for(const line of tex.split('\n')){let m=line.match(/^\\cataloguesection\{([^}]+)\}\{\d+\}/);if(m)subject=SUBJECTS[m[1]]||m[1];m=line.match(/^\\resultentry\{(\d+)\}/);if(m)subjects[m[1]]=subject;}
  const sources=new Set([...yaml.matchAll(/^\s*id:\s*\.\.\/(preprints\/[^\r\n]+)\s*$/gm)].map(m=>m[1].trim().replace(/^["']|["']$/g,'')));
  const rows=[...md.matchAll(/<td>\s*([\s\S]*?)\s*<\/td>/g)].map(m=>m[1].replace(/^<a name="family-\d+"><\/a>\s*/,''));
  let families=[],papers=[],current;
  for(const row of rows){
    let m=row.match(/^\*\*(\d{3})\. ([\s\S]*?)\.\*\*\s*([\s\S]*)$/);
    if(m){const doc=m[3].match(/\[Lean\]\((lean\/docs\/[^)]+)\)/);current={id:m[1],title:plain(m[2]),summary:plain(m[3].replace(/\s*\(\[Lean\]\([^)]+\)\)/g,'')),subject:subjects[m[1]]||'Chưa phân ngành',lean:doc?.[1]||'',papers:[]};families.push(current);continue;}
    m=row.match(/^&emsp;\[([\s\S]+?)\]\((preprints\/[^\n]+?\.pdf)\)([^\n]*)\n+([\s\S]*)/);
    if(!m||!current)throw Error('Không nhận dạng hàng danh mục: '+row.slice(0,100));
    const path=m[2],draft={family:current.id,group:current.title,subject:current.subject,title:plain(m[1]),path,abstract:plain(m[4]),note:plain(m[3]),date:version(path),lean:current.lean||'',formalized:sources.has(path),vi:editorial[path]||null};
    // Family 385: only Beal/Fermat are in the published Lean scope, not companion results.
    if(current.id==='385'&&draft.date==='2026-12-14'){if(path.includes('/Beals-conjecture-')&&draft.formalized)draft.scope='Theo Lean docs ngày công bố 14/12/2026: Beal và Fermat; chứng minh Lean khác PDF. Nagell–Ljunggren/Catalan chưa được xác nhận bởi phạm vi này.';else if(!draft.formalized)draft.scope='Tài liệu Lean nhóm 385 ngày 14/12/2026 không bao phủ kết quả chính của ba bài đồng hành. Đọc tài liệu mới nhất để kiểm tra thay đổi.';}
    current.papers.push(draft);papers.push(draft);
  }
  // Split by headers, retaining all events including withdrawal and corrections.
  const sections=history.split(/^## /m).slice(1).map(s=>{let i=s.indexOf('\n');return {heading:s.slice(0,i).trim(),body:s.slice(i+1).trim()};});
  return {families,papers,sections,sourceCount:sources.size};
}
function validateCatalog(data){if(!data.families.length||!data.papers.length)throw Error('Danh mục rỗng');const ids=new Set(data.families.map(f=>f.id)),paths=new Set(data.papers.map(p=>p.path));if(ids.size!==data.families.length||paths.size!==data.papers.length)throw Error('Mã nhóm hoặc đường dẫn trùng');if(data.papers.some(p=>!p.abstract||!p.date||!p.path.startsWith('preprints/')||!p.path.endsWith('.pdf')))throw Error('Bản thảo thiếu tóm tắt, ngày hoặc đường dẫn PDF');return true;}
if(typeof module!=='undefined')module.exports={parseCatalog,validateCatalog,SUBJECTS,plain};
