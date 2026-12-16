'use strict';
const $=id=>document.getElementById(id);
let ROOT='https://github.com/openai/math/blob/main/';
const SOURCE='https://github.com/openai/math';
const PAGE_SIZE=12;
let data, page=1, active=null, translator=null, translationBusy=false;
const translations=new Map(), inflight=new Map();
let watched={};try{watched=JSON.parse(localStorage.getItem('vimath-watch-v1')||'{}');if(!watched||Array.isArray(watched)||typeof watched!=='object')watched={};}catch{watched={};}
let storageAvailable=true;
function persist(){try{localStorage.setItem('vimath-watch-v1',JSON.stringify(watched));}catch{storageAvailable=false;}}
function el(tag,cls,txt){let n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;}
function append(parent,...children){children.filter(Boolean).forEach(c=>parent.append(c));return parent;}
function btn(txt,cls,fn){let n=el('button',cls,txt);n.type='button';n.addEventListener('click',fn);return n;}
function link(txt,url,cls=''){const a=el('a',cls,txt);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;}
function safeSource(path){return ROOT+path.split('/').map(encodeURIComponent).join('/');}
function dateText(s){if(!s)return 'Không rõ';const p=s.split('-');return p.length===3?p[2]+'/'+p[1]+'/'+p[0]:s;}
function normalize(s){return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase();}
function tag(txt,cls=''){return el('span','tag '+cls,txt);}
function status(p){return p.formalized?'Có mục Lean trùng PDF':p.lean?'Lean cấp nhóm · chưa rõ bài':'Chưa thấy liên kết Lean';}
function verification(p){return p.formalized?'paper':p.lean?'family':'none';}
const APP={
'Số học':'Thuật toán số học chính xác, gcd, modular, tìm nghiệm và đánh giá giả định mật mã. Chưa có hệ quả trực tiếp cho RSA/ECC từ một định lý không cho thuật toán phân tích hoặc log rời rạc.',
'Hình học đại số và phức':'Đại số tính toán, chứng chỉ phương trình và nghiệm đại số; ứng dụng GIS hoặc mật mã cần định lý cầu nối và benchmark độc lập.',
'Giải tích thực và phức':'Ước lượng sai số, lọc phổ, biến đổi Fourier và tín hiệu; thử ảnh viễn thám/raster và mô phỏng với chuẩn số phù hợp.',
'Hình học lồi và metric':'Định tuyến, tối ưu, nhúng khoảng cách, phân cụm không gian. Đo độ méo, sai số và chi phí trên mạng GIS thực.',
'Khoa học máy tính lý thuyết':'Thử nghiệm độ phức tạp, compiler, SAT, tensor hoặc đồ thị. Mô hình tính toán, hằng số ẩn và chi phí bộ nhớ phải được kiểm tra, không suy trực tiếp từ cận tiệm cận.',
'Hệ động lực và lý thuyết ergodic':'Mô phỏng chuỗi thời gian, ổn định và đồng hóa dữ liệu GIS 4D; kiểm tra điều kiện động lực, tính dừng và sai lệch dự báo.',
'Tổ hợp':'Sinh cấu hình, tìm đồ thị, lập lịch, tối ưu rời rạc, GNN; đo số trạng thái và chi phí so với thuật toán chuẩn.',
'Đại số':'Triển khai ký hiệu chính xác, phân tích biểu thức, cấu trúc mã hóa và chứng chỉ; không tự suy ra thuật toán hoặc độ an toàn mới.',
'Xác suất và cơ học thống kê':'Mô phỏng Monte Carlo, bất định không gian-thời gian, stress test tài chính; kiểm định giả thiết phân phối và sai số lấy mẫu.',
'Logic toán học':'Chứng minh hình thức, kiểm chứng phần mềm và benchmark khả năng suy luận LLM; phân biệt tính quyết định, tính đầy đủ và độ phức tạp.',
'Lý thuyết nhóm':'Kiểm tra đối xứng, bất biến và đại số nhóm; ứng dụng bảo mật cần bài toán tính toán và mô hình đối thủ cụ thể.',
'Vật lý toán':'Mô hình vật lý, tensor mạng và mô phỏng; kiểm tra đơn vị, luật bảo toàn và miền hiệu lực trước khi đưa vào digital twin.',
'Đại số toán tử':'Nghiên cứu toán tử và mô hình lượng tử, không suy trực tiếp ra tăng tốc LLM hoặc phần cứng lượng tử.',
'Tô pô':'Bất biến tô pô và phân tích dữ liệu tô pô trên mạng không gian; cần thuật toán rời rạc hóa và thử nghiệm để áp dụng GIS.',
'Giải tích hàm':'Ước lượng chuẩn, ổn định và xấp xỉ trong học máy/mô hình nghịch; xác minh không gian hàm và điều kiện biên.',
'Hình học vi phân':'Metric trên đa tạp, geodesic và tối ưu hình học; thử định tuyến bề mặt, mesh và mô phỏng 3D có kiểm soát độ méo.',
'Phương trình đạo hàm riêng':'Mô phỏng thủy văn, sóng, môi trường, cảm biến và physics-informed AI; cần sơ đồ số ổn định, hội tụ và so sánh với quan sát.'};
const RELEASES={'December 14, 2026':'Nhóm 385: 4 bản thảo Beal, cấp số cộng số mạnh, so sánh adelic, độ cao phổ; phạm vi Lean riêng Beal và Fermat.','December 12, 2026':'12 bản thảo: hình học tensor số học, siêu việt, abc/Vojta/Zilber–Pink và RH mở rộng.','December 4, 2026':'6 bản thảo về mặt cầu bốn chiều ngoại lai và Poincaré trơn.','November 24, 2026':'9 bản thảo về tensor, độ phức tạp, Fourier, nhân số nguyên/ma trận và quy hoạch tuyến tính đa thức mạnh.','November 23, 2026':'Công bố VP và VNP khác nhau; nguồn ghi các bài ngày 24/11 bao trùm lại kết quả.','October 29, 2026':'Sửa cấu hình namespace của Comparator trong Hodge cho đa tạp abel CM.','October 26, 2026':'Bổ sung làm trơn phương trình sóng, bác bỏ ETH theo tuyên bố và các hồ sơ Lean.','October 7, 2026':'Rút 3 bản, sửa 14 bản; cập nhật tham chiếu ở 13 bản khác và thêm hình thức hóa.'};
function translationFor(p){return p.vi||translations.get(p.path);}
function currentFilter(){
  const q=normalize($('search').value.trim()),s=$('subject').value,v=$('verification').value,m=$('mode').value,sort=$('sort').value;
  return data.papers.filter(p=>{
    const vi=translationFor(p);
    return (!q||normalize([p.family,p.title,p.group,p.subject,p.abstract,vi?.title,vi?.summary].join(' ')).includes(q))&&(!s||p.subject===s)&&(!v||verification(p)===v)&&(m!=='curated'||!!p.vi)&&(m!=='saved'||!!watched[p.path]);
  }).sort((a,b)=>sort==='group'?a.family.localeCompare(b.family)||a.title.localeCompare(b.title):sort==='title'?a.title.localeCompare(b.title):b.date.localeCompare(a.date)||b.family.localeCompare(a.family)||a.title.localeCompare(b.title));
}
function render(){
  if(!data)return;const filtered=currentFilter(),max=Math.max(1,Math.ceil(filtered.length/PAGE_SIZE));page=Math.min(max,Math.max(1,page));const subset=filtered.slice((page-1)*PAGE_SIZE,page*PAGE_SIZE);
  $('resultCount').textContent=filtered.length.toLocaleString('vi-VN')+' / '+data.papers.length.toLocaleString('vi-VN')+' bản thảo';
  $('pageInfo').textContent='Trang '+page+' / '+max;$('prev').disabled=page===1;$('next').disabled=page>=max;
  const container=$('cards');container.replaceChildren();
  if(!subset.length)container.append(el('div','empty','Không tìm thấy bài phù hợp.'));
  for(const p of subset){
    const t=translationFor(p),card=el('article','paper'),labels=el('div','labelrow');
    append(labels,tag('#'+p.family+' · '+p.subject,'neutral'),tag(status(p),p.formalized?'':'warn'));
    append(card,labels,el('p','meta',dateText(p.date)+' · '+(p.vi?'Biên tập VI':t?'Dịch máy VI':'Bản gốc EN')),el('h3','',t?.title||p.title),el('p','summary',t?.summary||p.abstract));
    const bottom=el('div','bottom');
    append(bottom,btn('Xem hồ sơ','btn primary',()=>openPaper(p)),btn(watched[p.path]?'Đang theo dõi':'Theo dõi',watched[p.path]?'btn outline saved':'btn outline',()=>{toggleWatch(p);render();}),link('PDF ↗',safeSource(p.path)));
    card.append(bottom);container.append(card);
  }
}
function toggleWatch(p){
  if(watched[p.path])delete watched[p.path];else watched[p.path]={title:p.title,family:p.family,version:p.date,added:new Date().toISOString(),note:'',review:'Chưa đọc'};
  persist();
}
function section(title,text){const n=el('section','detail-section');n.append(el('h3','',title));if(text)n.append(el('p','',text));return n;}
function openPaper(p){
  active=p;renderDetail(p);const dialog=$('detail');if(!dialog.open)dialog.showModal();
  if(translator&&!translationFor(p))translatePaper(p).then(()=>{if(active?.path===p.path&&dialog.open)renderDetail(p);render();}).catch(error=>setTranslationMessage('Không dịch được bài này: '+error.message+'; bản gốc vẫn đọc được.'));
}
function renderDetail(p){
  const body=$('detailBody'),vi=translationFor(p);body.replaceChildren();
  const h=el('h2','',vi?.title||p.title);h.id='detailTitle';body.append(h);
  append(body,el('p','orig',p.title),el('p','meta','Nhóm '+p.family+' · '+p.subject+' · Ngày phiên bản '+dateText(p.date)),tag(status(p),p.formalized?'':'warn'),tag(p.vi?'Biên tập VI':vi?'Dịch máy, chưa hiệu đính':'Nguyên văn tiếng Anh','neutral'));
  const row=el('div','detail-links');append(row,link('PDF gốc ↗',safeSource(p.path),'btn primary'),link('Danh mục gốc ↗',SOURCE+'/blob/main/CONTENTS.md','btn outline'),p.lean?link('Phạm vi Lean ↗',safeSource(p.lean),'btn outline'):null,btn('Sao chép liên kết','btn outline',async()=>{try{await navigator.clipboard.writeText(location.href.split('#')[0]+'#paper='+encodeURIComponent(p.path));}catch{setTranslationMessage('Trình duyệt chặn clipboard. Dùng liên kết PDF gốc.');}}));body.append(row);
  const summary=section('1. Tóm tắt / kết quả được tuyên bố',vi?.summary||'Chưa có bản Việt hóa tại thiết bị này. Nội dung gốc được lưu bên dưới.');
  if(!vi)summary.append(btn('Dịch bản thảo này','btn outline',async()=>{await enableTranslator();if(translator)try{await translatePaper(p);if(active?.path===p.path)renderDetail(p);render();}catch(e){summary.append(el('p','meta','Không dịch được: '+e.message));setTranslationMessage('Không dịch được: '+e.message);}}));
  body.append(summary,section('2. Bài toán và phạm vi nhóm',p.vi?'Đọc kết quả chính nêu tại mục 1; nhóm '+p.family+' gồm '+data.families.find(f=>f.id===p.family).papers.length+' bản thảo liên quan.':p.group+' — '+data.families.find(f=>f.id===p.family).papers.length+' bản thảo liên quan. Phát biểu và điều kiện xem trong PDF.'));
  body.append(section('3. Kiểm chứng',p.scope|| (p.formalized?'Mã đường dẫn bản PDF có trong formalization.yaml; cần kiểm tra các mệnh đề và cấu hình thực tế, không đồng nghĩa hoàn toàn đã kiểm chứng PDF.':p.lean?'Có tài liệu Lean cấp nhóm. Chưa thấy mã đường dẫn riêng của PDF trong danh sách nguồn hình thức hóa, phải đọc phạm vi.':'Chưa thấy liên kết Lean trong danh mục hiện tại.')));body.append(section('4. Công nhận độc lập','Chưa có dữ liệu bình duyệt độc lập được xác minh cho bản thảo này. ViMath không chạy lại Lean hoặc chứng minh định lý.'));
  body.append(section('5. Thảo luận ứng dụng',p.vi?.application||('Gợi ý theo ngành (không phải ứng dụng đã chứng minh): '+(APP[p.subject]||'Đọc PDF để xác định mô hình, phạm vi và giả thiết trước khi thử ứng dụng.'))));
  body.append(section('6. Nguồn và phương pháp tái lập','Đọc PDF, xác nhận phát biểu/giả thiết, tìm README phiên bản và Lean/Comparator nếu có; đối chiếu lịch sử sửa/rút và triển khai benchmark nhỏ với baseline. '+(p.note?'Ghi chú nguồn: '+p.note:'')));
  const original=el('details','detail-section');append(original,el('summary','','7. Tóm tắt gốc tiếng Anh (đối chiếu)'),el('p','source-raw',p.abstract));body.append(original);
  const follow=section('8. Theo dõi và nhật ký');follow.append(btn(watched[p.path]?'Bỏ theo dõi':'Thêm vào theo dõi','btn outline',()=>{toggleWatch(p);renderDetail(p);render();}));
  if(watched[p.path]){
    const rec=watched[p.path],l=el('label','field','Tiến độ đọc');const sel=el('select');['Chưa đọc','Đang đọc','Đọc PDF','Đọc Lean/Comparator','Cần kiểm chứng thêm'].forEach(s=>{const o=el('option','',s);o.value=s;sel.append(o);});sel.value=rec.review||'Chưa đọc';sel.addEventListener('change',()=>{rec.review=sel.value;rec.updated=new Date().toISOString();persist();});l.append(sel);const n=el('label','field','Nhận xét / mốc kiểm chứng');const ta=el('textarea');ta.value=rec.note||'';ta.addEventListener('input',()=>{rec.note=ta.value;rec.updated=new Date().toISOString();persist();});n.append(ta);append(follow,el('p','meta','Đã thêm '+new Date(rec.added).toLocaleString('vi-VN')),l,n,el('p','meta',storageAvailable?'Lưu trên trình duyệt thiết bị này.':'Không lưu được localStorage; xuất JSON để giữ nhật ký.'));
  }body.append(follow);
}
function setTranslationMessage(msg){$('translationStatus').textContent=msg;}
async function enableTranslator(){
  if(translator||translationBusy)return;translationBusy=true;
  try{
    if(!('Translator' in self))throw Error('Trình duyệt không có Translator API. Hãy thử Chrome mới hoặc chức năng dịch trang của trình duyệt.');
    const options={sourceLanguage:'en',targetLanguage:'vi'};
    const availability=await Translator.availability(options);
    if(availability==='unavailable')throw Error('Cặp ngôn ngữ hoặc thiết bị chưa hỗ trợ.');
    setTranslationMessage('Đang chuẩn bị bộ dịch tiếng Việt (có thể tải gói ngôn ngữ)…');
    translator=await Translator.create({...options,monitor(m){m.addEventListener('downloadprogress',e=>setTranslationMessage('Đang tải bộ dịch: '+Math.round(e.loaded*100)+'%'));}});
    setTranslationMessage('Bộ dịch sẵn sàng. Dịch theo từng hồ sơ hoặc trang hiện tại; bản dịch máy cần đối chiếu.');
    $('enableTranslation').textContent='Dịch trang kết quả hiện tại';
  }catch(e){setTranslationMessage(e.message+' Bản gốc và bản biên tập vẫn hoạt động.');}
  finally{translationBusy=false;}
}
async function guardedTranslate(source){
  const parts=source.split(/(\$[^$]+\$)/g);let out='';
  for(const part of parts){if(!part)continue;if(part.startsWith('$')&&part.endsWith('$'))out+=part;else if(part.trim()){const leading=part.match(/^\s*/)[0],trailing=part.match(/\s*$/)[0];out+=leading+await translator.translate(part.trim())+trailing;}else out+=part;}
  return out;
}
async function translatePaper(p){if(!translator||p.vi||translations.has(p.path))return;if(inflight.has(p.path))return inflight.get(p.path);const task=(async()=>{const title=await guardedTranslate(p.title),summary=await guardedTranslate(p.abstract);translations.set(p.path,{title,summary});})();inflight.set(p.path,task);try{await task;}finally{inflight.delete(p.path);}}
function timeline(){
  const box=$('timeline');box.replaceChildren();
  for(const s of data.sections){let date;try{date=new Date(s.heading+' UTC').toISOString().slice(0,10);}catch{date=s.heading;}
    const n=el('article','timeline-item'),t=el('time','',dateText(date));t.dateTime=date;const content=el('div');content.append(el('h3','',RELEASES[s.heading]||'Có cập nhật từ nguồn OpenAI'),el('p','meta','Mốc theo history.md; nội dung bên dưới là nguyên văn nguồn.'));const det=el('details');append(det,el('summary','','Xem thông báo gốc'),el('p','source-raw',s.body));content.append(det);n.append(t,content);box.append(n);}
}
async function read(path,type='text',optional=false){
  try{let r=await fetch(path,{cache:'no-cache'});if(!r.ok)throw Error(path+' · HTTP '+r.status);return type==='json'?await r.json():await r.text();}catch(e){if(optional)return null;throw e;}
}
async function init(){
 try{
  const [md,tex,yaml,hist,editorial,meta]=await Promise.all([read('CONTENTS.md'),read('overview.tex'),read('lean/formalization.yaml'),read('history.md'),read('vimath-editorial.json','json'),read('vimath-source.json','json',true)]);
  data=parseCatalog(md,tex,yaml,hist,editorial);validateCatalog(data);if(meta?.commit&&/^[a-f0-9]{40}$/.test(meta.commit))ROOT='https://github.com/openai/math/blob/'+meta.commit+'/';
  const subjects=[...new Set(data.papers.map(p=>p.subject))].sort((a,b)=>a.localeCompare(b,'vi'));for(const s of subjects){let o=el('option','',s);o.value=s;$('subject').append(o);}
  $('paperCount').textContent=data.papers.length;$('familyCount').textContent=data.families.length;$('subjectCount').textContent=subjects.length;$('viCount').textContent=data.papers.filter(p=>p.vi).length;
  $('loadStatus').textContent=(meta?'Nguồn cố định '+meta.commit.slice(0,10)+' · Kiểm tra '+new Date(meta.checkedAt).toLocaleString('vi-VN'):'Snapshot trong repository ViMath · ngày đối chiếu 16/12/2026')+' · '+data.papers.filter(p=>p.formalized).length+' mã PDF khớp danh mục Lean. Đây không phải tỷ lệ chứng minh độc lập.';
  timeline();render();
  const paperHash=location.hash.startsWith('#paper=')?decodeURIComponent(location.hash.slice(7)):'';if(paperHash){const p=data.papers.find(p=>p.path===paperHash);if(p)openPaper(p);}
 }catch(e){$('loadStatus').textContent='Không tải được danh mục: '+e.message+'. Đọc nguồn gốc tại GitHub.';$('cards').append(link('Mở danh mục OpenAI ↗',SOURCE+'/blob/main/CONTENTS.md','btn primary'));}
}
for(const id of ['search','subject','verification','mode','sort'])$(id).addEventListener(id==='search'?'input':'change',()=>{page=1;render();});
$('prev').addEventListener('click',()=>{page--;render();$('catalog').scrollIntoView();});$('next').addEventListener('click',()=>{page++;render();$('catalog').scrollIntoView();});
$('reset').addEventListener('click',()=>{for(const id of ['search','subject','verification','mode','sort'])$(id).selectedIndex=0;$('search').value='';page=1;render();});
$('openBeal').addEventListener('click',()=>{$('search').value='385';$('subject').value='';$('verification').value='';$('mode').value='all';page=1;render();$('catalog').scrollIntoView();});
$('closeDetail').addEventListener('click',()=>$('detail').close());$('detail').addEventListener('close',()=>{active=null;});
$('enableTranslation').addEventListener('click',async()=>{await enableTranslator();if(translator&&data){const all=currentFilter(),slice=all.slice((page-1)*PAGE_SIZE,page*PAGE_SIZE);$('enableTranslation').disabled=true;try{for(let i=0;i<slice.length;i++){setTranslationMessage('Dịch bài '+(i+1)+'/'+slice.length+' trong trang…');await translatePaper(slice[i]);render();}setTranslationMessage('Đã dịch các bản thảo trên trang này (dịch máy, chưa hiệu đính).');}catch(e){setTranslationMessage('Dịch bị gián đoạn: '+e.message+'. Có thể mở từng hồ sơ.');}finally{$('enableTranslation').disabled=false;}}});
$('exportWatch').addEventListener('click',()=>{const body=JSON.stringify({schema:'vimath-watch-v1',exported:new Date().toISOString(),records:watched},null,2);const url=URL.createObjectURL(new Blob([body],{type:'application/json'}));const a=el('a');a.href=url;a.download='vimath-theo-doi.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
init();
