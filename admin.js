(() => {
  const db = window.supabase?.createClient(window.SUPABASE_URL,window.SUPABASE_PUBLISHABLE_KEY);
  const loginCard=document.getElementById('login-card'), dashboard=document.getElementById('dashboard');
  const loginStatus=document.getElementById('login-status'), status=document.getElementById('admin-status');
  if(!db){loginStatus.textContent='Brak połączenia z usługą galerii.';return;}
  const isAdmin = user => user?.app_metadata?.role === 'admin';
  async function refresh(){
    const {data:{session}}=await db.auth.getSession();
    if(session && isAdmin(session.user)){loginCard.classList.add('hidden');dashboard.classList.remove('hidden');loginStatus.textContent='';loadList();}
    else {dashboard.classList.add('hidden');loginCard.classList.remove('hidden');if(session)loginStatus.textContent='To konto nie ma uprawnień administratora.';}
  }
  document.getElementById('login-form').addEventListener('submit',async e=>{
    e.preventDefault();loginStatus.textContent='Logowanie…';
    const {data,error}=await db.auth.signInWithPassword({email:document.getElementById('email').value,password:document.getElementById('password').value});
    if(error){loginStatus.textContent='Nie udało się zalogować. Sprawdź e-mail i hasło.';return;}
    if(!isAdmin(data.user)){await db.auth.signOut();loginStatus.textContent='To konto nie ma uprawnień administratora. Administrator musi mieć przypisaną rolę admin.';return;}
    await refresh();
  });
  document.getElementById('logout').addEventListener('click',async()=>{await db.auth.signOut();await refresh();});
  document.getElementById('upload-form').addEventListener('submit',async e=>{
    e.preventDefault();status.textContent='Wysyłanie obrazu…';
    const file=document.getElementById('image').files[0], title=document.getElementById('title').value.trim(), date=document.getElementById('scheduled-at').value;
    if(!file||!date){status.textContent='Wybierz obraz oraz datę publikacji.';return;}
    if(file.size>10*1024*1024){status.textContent='Plik jest za duży — maksymalny rozmiar to 10 MB.';return;}
    const ext=(file.name.split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'');
    const path=crypto.randomUUID()+'.'+ext;
    const {error:uploadError}=await db.storage.from('artworks').upload(path,file,{contentType:file.type,upsert:false});
    if(uploadError){status.textContent='Nie udało się przesłać obrazu: '+uploadError.message;return;}
    const {data:{user}}=await db.auth.getUser();
    const {error:insertError}=await db.from('artworks').insert({title:title||null,storage_path:path,scheduled_at:new Date(date).toISOString(),created_by:user.id});
    if(insertError){await db.storage.from('artworks').remove([path]);status.textContent='Obraz przesłano, ale nie udało się zapisać terminu: '+insertError.message;return;}
    e.target.reset();status.textContent='Obraz został zaplanowany.';loadList();
  });
  async function loadList(){
    const target=document.getElementById('admin-list');
    const {data,error}=await db.from('artworks').select('id,title,storage_path,scheduled_at').order('scheduled_at',{ascending:true});
    if(error){target.textContent='Nie udało się pobrać listy.';return;}
    if(!data?.length){target.textContent='Brak obrazów.';return;}
    target.innerHTML=data.map(x=>{
      const {data:url}=db.storage.from('artworks').getPublicUrl(x.storage_path);
      return '<div class="admin-artwork"><img src="'+escapeAttr(url.publicUrl)+'" alt=""><div class="admin-artwork-info"><strong>'+escapeHtml(x.title||'Bez tytułu')+'</strong><span>'+new Date(x.scheduled_at).toLocaleString('pl-PL')+'</span><button type="button" class="delete-artwork" data-id="'+escapeAttr(x.id)+'" data-path="'+escapeAttr(x.storage_path)+'">Usuń ten obraz</button></div></div>';
    }).join('');
    target.querySelectorAll('.delete-artwork').forEach(button=>button.addEventListener('click',async()=>{
      const title=button.parentElement.querySelector('strong').textContent;
      if(!confirm('Czy na pewno usunąć obraz „'+title+'” na stałe?'))return;
      button.disabled=true;button.textContent='Usuwanie…';
      const id=button.dataset.id,path=button.dataset.path;
      const {error:rowError}=await db.from('artworks').delete().eq('id',id);
      if(rowError){status.textContent='Nie udało się usunąć wpisu: '+rowError.message;button.disabled=false;button.textContent='Usuń ten obraz';return;}
      const {error:fileError}=await db.storage.from('artworks').remove([path]);
      status.textContent=fileError?'Wpis usunięty z galerii, ale plik w magazynie wymaga usunięcia: '+fileError.message:'Obraz został usunięty z galerii i magazynu plików.';
      loadList();
    }));
  }
  function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function escapeAttr(s){return escapeHtml(s);}
  db.auth.onAuthStateChange(()=>refresh());refresh();
})();