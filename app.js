const DB="SlideLibraryDB";
const STORE="documents";
let db,files=[],mode="grid",current=null;
let installPrompt=null;
const $=id=>document.getElementById(id);

function openDB(){
 return new Promise((resolve,reject)=>{
  const r=indexedDB.open(DB,1);
  r.onupgradeneeded=e=>{
   if(!e.target.result.objectStoreNames.contains(STORE))
    e.target.result.createObjectStore(STORE,{keyPath:"id",autoIncrement:true});
  };
  r.onsuccess=e=>resolve(e.target.result);
  r.onerror=()=>reject(r.error);
 });
}

function store(write=false){
 return db.transaction(STORE,write?"readwrite":"readonly").objectStore(STORE);
}

function getAll(){
 return new Promise((resolve,reject)=>{
  const r=store().getAll();
  r.onsuccess=()=>resolve(r.result);
  r.onerror=()=>reject(r.error);
 });
}

function addFile(data){
 return new Promise((resolve,reject)=>{
  const r=store(true).add(data);
  r.onsuccess=()=>resolve(r.result);
  r.onerror=()=>reject(r.error);
 });
}

function removeDB(id){
 return new Promise((resolve,reject)=>{
  const r=store(true).delete(id);
  r.onsuccess=resolve;
  r.onerror=()=>reject(r.error);
 });
}

function esc(s){
 return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}

function size(n){
 return n<1024?n+" B":n<1048576?(n/1024).toFixed(1)+" KB":(n/1048576).toFixed(1)+" MB";
}

function ext(f){return f.name.split(".").pop().toLowerCase()}

function icon(f){
 const x=ext(f);
 if(x==="pdf")return "bi-file-pdf";
 if(["ppt","pptx","pps","ppsx"].includes(x))return "bi-file-slides";
 if(["doc","docx","txt","rtf"].includes(x))return "bi-file-word";
 if(["xls","xlsx","csv"].includes(x))return "bi-file-excel";
 if(["jpg","jpeg","png","gif","webp","svg"].includes(x))return "bi-file-image";
 if(["mp4","mov","webm"].includes(x))return "bi-file-play";
 if(["mp3","wav"].includes(x))return "bi-file-music";
 if(["zip","rar","7z"].includes(x))return "bi-file-zip";
 return "bi-file-earmark";
}

async function refresh(){
 files=await getAll();
 stats();
 render();
}

async function upload(list){
 const selected=Array.from(list);
 if(!selected.length)return;
 $("uploadStatus").textContent="Uploading "+selected.length+" files...";
 let done=0;
 for(const f of selected){
  try{
   await addFile({
    name:f.name,type:f.type,size:f.size,
    category:$("uploadCategory").value,
    date:Date.now(),path:f.webkitRelativePath||f.name,
    blob:f
   });
   done++;
  }catch(e){console.error(e);}
 }
 $("uploadStatus").textContent=done+" files added to your library.";
 $("fileInput").value="";
 $("folderInput").value="";
 await refresh();
}

function stats(){
 $("totalFiles").textContent=files.length;
 $("pdfFiles").textContent=files.filter(f=>ext(f)==="pdf").length;
 $("pptFiles").textContent=files.filter(f=>["ppt","pptx","pps","ppsx"].includes(ext(f))).length;
 $("mediaFiles").textContent=files.filter(f=>f.type.startsWith("image/")||f.type.startsWith("video/")||f.type.startsWith("audio/")).length;
}

function render(){
 const term=$("searchInput").value.toLowerCase().trim();
 const cat=$("categoryFilter").value;
 let arr=files.filter(f=>
  (f.name+" "+f.category+" "+f.path).toLowerCase().includes(term)&&
  (cat==="All"||f.category===cat)
 );
 const sort=$("sortFilter").value;
 if(sort==="new")arr.sort((a,b)=>b.date-a.date);
 if(sort==="old")arr.sort((a,b)=>a.date-b.date);
 if(sort==="name")arr.sort((a,b)=>a.name.localeCompare(b.name));

 const grid=$("fileGrid");
 grid.innerHTML="";
 grid.className=mode==="grid"?"row g-3":"row g-2 list-view";
 $("emptyState").style.display=arr.length?"none":"block";

 arr.forEach(f=>{
  const col=document.createElement("div");
  col.className=mode==="grid"?"col-6 col-md-4 col-xl-3 file-col":"col-12 file-col";
  let visual=`<i class="bi ${icon(f)}"></i>`;
  if(f.type.startsWith("image/")){
   visual=`<img src="${URL.createObjectURL(f.blob)}" alt="">`;
  }else if(f.type.startsWith("video/")){
   visual=`<video src="${URL.createObjectURL(f.blob)}" muted></video>`;
  }

  col.innerHTML=`
  <div class="file-card">
   <div class="file-preview">${visual}</div>
   <div class="file-body">
    <div class="file-name">${esc(f.name)}</div>
    <div class="meta mt-2">
     <span class="badge text-bg-light">${esc(f.category)}</span>
     ${size(f.size)}
    </div>
    <div class="meta mt-2">${new Date(f.date).toLocaleDateString()}</div>
    <div class="actions">
     <button class="btn btn-primary btn-sm view" data-id="${f.id}">View</button>
     <button class="btn btn-outline-primary btn-sm download" data-id="${f.id}"><i class="bi bi-download"></i></button>
     <button class="btn btn-outline-danger btn-sm delete" data-id="${f.id}"><i class="bi bi-trash"></i></button>
    </div>
   </div>
  </div>`;
  grid.appendChild(col);
 });

 grid.querySelectorAll(".view").forEach(b=>b.onclick=()=>preview(+b.dataset.id));
 grid.querySelectorAll(".download").forEach(b=>b.onclick=()=>download(+b.dataset.id));
 grid.querySelectorAll(".delete").forEach(b=>b.onclick=()=>del(+b.dataset.id));
}

function find(id){return files.find(f=>f.id===id)}

function download(id){
 const f=find(id);
 if(!f)return;
 const url=URL.createObjectURL(f.blob);
 const a=document.createElement("a");
 a.href=url;a.download=f.name;a.click();
 setTimeout(()=>URL.revokeObjectURL(url),3000);
}

function preview(id){
 const f=find(id);
 if(!f)return;
 current=f;
 $("previewTitle").textContent=f.name;
 const body=$("previewBody");
 body.innerHTML="";
 const url=URL.createObjectURL(f.blob);
 $("previewModal").dataset.url=url;

 if(f.type.startsWith("image/")){
  const img=document.createElement("img");
  img.src=url;img.className="img-fluid";
  img.style.maxHeight="70vh";
  body.appendChild(img);
 }else if(f.type.startsWith("video/")){
  const v=document.createElement("video");
  v.src=url;v.controls=true;v.autoplay=false;
  v.className="w-100";
  v.style.maxHeight="70vh";
  body.appendChild(v);
 }else if(f.type.startsWith("audio/")){
  const a=document.createElement("audio");
  a.src=url;a.controls=true;body.appendChild(a);
 }else if(ext(f)==="pdf"){
  const frame=document.createElement("iframe");
  frame.src=url;frame.style="width:100%;height:70vh;border:0";
  body.appendChild(frame);
 }else{
  const box=document.createElement("div");
  box.className="py-5";
  box.innerHTML=`<i class="bi ${icon(f)}" style="font-size:70px"></i><h5 class="mt-3">Preview not available</h5><p class="text-secondary">Download this document to open it in a compatible application.</p>`;
  body.appendChild(box);
 }
 bootstrap.Modal.getOrCreateInstance($("previewModal")).show();
}

$("previewModal").addEventListener("hidden.bs.modal",()=>{
 const url=$("previewModal").dataset.url;
 if(url)URL.revokeObjectURL(url);
 $("previewBody").innerHTML="";
});

$("previewDownload").onclick=()=>{if(current)download(current.id)};

async function del(id){
 const f=find(id);
 if(!f||!confirm("Delete "+f.name+"?"))return;
 await removeDB(id);
 await refresh();
}

$("fileInput").onchange=e=>upload(e.target.files);
$("folderInput").onchange=e=>upload(e.target.files);

["searchInput","categoryFilter","sortFilter"].forEach(id=>{
 $(id).addEventListener(id==="searchInput"?"input":"change",render);
});

$("chips").onclick=e=>{
 const b=e.target.closest("[data-cat]");
 if(!b)return;
 $("categoryFilter").value=b.dataset.cat;
 $("chips").querySelectorAll("button").forEach(x=>{
  x.classList.toggle("btn-primary",x===b);
  x.classList.toggle("btn-outline-secondary",x!==b);
 });
 render();
};

$("gridBtn").onclick=()=>{
 mode="grid";
 $("gridBtn").classList.add("active");
 $("listBtn").classList.remove("active");
 render();
};
$("listBtn").onclick=()=>{
 mode="list";
 $("listBtn").classList.add("active");
 $("gridBtn").classList.remove("active");
 render();
};

const drop=$("dropZone");
["dragenter","dragover"].forEach(event=>drop.addEventListener(event,e=>{
 e.preventDefault();drop.classList.add("dragover");
}));
["dragleave","drop"].forEach(event=>drop.addEventListener(event,e=>{
 e.preventDefault();drop.classList.remove("dragover");
}));
drop.addEventListener("drop",e=>upload(e.dataTransfer.files));

window.addEventListener("beforeinstallprompt",e=>{
 e.preventDefault();installPrompt=e;
 $("installBtn").hidden=false;
});
$("installBtn").onclick=async()=>{
 if(!installPrompt)return;
 installPrompt.prompt();
 await installPrompt.userChoice;
 installPrompt=null;
 $("installBtn").hidden=true;
};

if("serviceWorker" in navigator){
 window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(console.error));
}

(async()=>{
 try{
  db=await openDB();
  await refresh();
 }catch(e){
  console.error(e);
  alert("Could not initialize local database. Please use a modern browser.");
 }
})();
