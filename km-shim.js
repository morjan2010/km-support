/* يوصل تطبيق الإدارة بـ Firebase بدل بيئة Artifact: قاعدة البيانات + التنزيل + رفع الصور + دخول المدير */
(function(){
  firebase.initializeApp(window.KM_FIREBASE);
  const auth = firebase.auth(), fs = firebase.firestore();
  fs.settings({ ignoreUndefinedProperties: true });

  let resolveReady; const ready = new Promise(r=>{ resolveReady = r; });

  /* ───── شاشة دخول المدير ───── */
  const gate = document.createElement('div');
  gate.id = 'km-gate';
  gate.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#38123F;display:flex;align-items:center;justify-content:center;padding:20px;font-family:Tajawal,sans-serif;direction:rtl';
  gate.innerHTML = '<form style="background:#fff;border-radius:20px;padding:26px 22px;width:100%;max-width:360px;text-align:center">' +
    '<h2 style="margin:0 0 4px;color:#57215F;font-size:20px">دخول المدير</h2>' +
    '<p style="margin:0 0 16px;color:#666;font-size:13px">KM | خليل مرجان</p>' +
    '<input id="km-em" type="email" placeholder="البريد الإلكتروني" autocomplete="username" style="width:100%;padding:12px;margin-bottom:10px;border:1.5px solid #ddd;border-radius:12px;font:inherit;direction:ltr;text-align:left">' +
    '<input id="km-pw" type="password" placeholder="كلمة المرور" autocomplete="current-password" style="width:100%;padding:12px;margin-bottom:12px;border:1.5px solid #ddd;border-radius:12px;font:inherit;direction:ltr;text-align:left">' +
    '<button style="width:100%;padding:13px;border:0;border-radius:12px;background:#57215F;color:#fff;font:700 15px Tajawal,sans-serif;cursor:pointer">دخول</button>' +
    '<p id="km-err" style="color:#B3261E;font-size:13px;margin:10px 0 0;min-height:18px"></p></form>';
  document.addEventListener('DOMContentLoaded', ()=>document.body.appendChild(gate));
  if(document.body) document.body.appendChild(gate);

  async function checkAdmin(user){
    try{ const s = await fs.doc('admins/' + user.uid).get(); return s.exists; }catch(e){ return false; }
  }
  function err(m){ const e = document.getElementById('km-err'); if(e) e.textContent = m; }
  gate.querySelector('form').addEventListener('submit', async ev=>{
    ev.preventDefault(); err('');
    try{ await auth.signInWithEmailAndPassword(document.getElementById('km-em').value.trim(), document.getElementById('km-pw').value); }
    catch(e){ err('تعذّر الدخول: تحقق من البريد وكلمة المرور.'); }
  });
  auth.onAuthStateChanged(async user=>{
    if(!user) { gate.style.display = 'flex'; return; }
    if(!(await checkAdmin(user))){ await auth.signOut(); err('هذا الحساب ليس حساب مدير.'); gate.style.display = 'flex'; return; }
    gate.style.display = 'none'; resolveReady(fs);
  });

  /* زر الموظفين + الخروج */
  document.addEventListener('DOMContentLoaded', ()=>{
    const bar = document.createElement('div');
    bar.style.cssText = 'position:fixed;left:10px;bottom:10px;z-index:90;display:flex;gap:6px;font-family:Tajawal,sans-serif';
    const mk = (t,h,f)=>{ const a = document.createElement(h?'a':'button'); a.textContent = t; if(h) a.href = h; if(f) a.onclick = f;
      a.style.cssText = 'background:#57215F;color:#fff;border:0;border-radius:999px;padding:8px 13px;font:700 12.5px Tajawal,sans-serif;text-decoration:none;box-shadow:0 2px 8px rgba(0,0,0,.25);cursor:pointer'; return a; };
    bar.appendChild(mk('👥 الموظفون','staff.html')); bar.appendChild(mk('خروج',null,()=>auth.signOut().then(()=>location.reload())));
    document.body.appendChild(bar);
  });

  /* ───── واجهات تحاكي window.claude.use ───── */
  function compress(file){
    return new Promise((res,rej)=>{
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = ()=>{ const M = 1280, k = Math.min(1, M/Math.max(img.width,img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width*k); c.height = Math.round(img.height*k); c.getContext('2d').drawImage(img,0,0,c.width,c.height);
        URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg',0.7)); };
      img.onerror = ()=>{ URL.revokeObjectURL(url); rej(new Error('img')); }; img.src = url;
    });
  }
  window.claude = { use: async function(name){
    if(name === 'db'){ await ready; return fs; }
    if(name === 'downloads') return { save: async ({filename, data})=>{
      const a = document.createElement('a'), u = URL.createObjectURL(data); a.href = u; a.download = filename; document.body.appendChild(a); a.click();
      setTimeout(()=>{ URL.revokeObjectURL(u); a.remove(); }, 1500); } };
    if(name === 'assets') return { upload: async (file)=>({ url: await compress(file), id: null }) };
    throw new Error('غير متاح خارج Artifact: ' + name);
  } };
})();
