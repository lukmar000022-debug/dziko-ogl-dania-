(() => {
  const client = window.supabase?.createClient(window.SUPABASE_URL, window.SUPABASE_PUBLISHABLE_KEY);
  const gallery = document.getElementById('gallery');
  const countdown = document.getElementById('countdown');
  const nextDate = document.getElementById('next-date');
  document.getElementById('year').textContent = new Date().getFullYear();
  if (!client) { gallery.innerHTML = '<p class="empty">Nie udało się połączyć z galerią.</p>'; countdown.textContent = 'Wkrótce'; return; }
  let nextPublication = null;
  async function loadGallery() {
    const { data, error } = await client.from('artworks').select('id,title,storage_path,scheduled_at,created_at').lte('scheduled_at', new Date().toISOString()).order('scheduled_at',{ascending:false});
    if (error) { gallery.innerHTML = '<p class="empty">GALERIA JEST CHWILOWO NIEDOSTĘPNA</p>'; return; }
    if (!data?.length) { gallery.innerHTML = '<p class="empty">NOWE OBRAZY WKRÓTCE</p>'; return; }
    gallery.innerHTML = data.map(item => {
      const { data: urlData } = client.storage.from('artworks').getPublicUrl(item.storage_path);
      const title = escapeHtml(item.title || 'Bez tytułu');
      const date = new Date(item.scheduled_at || item.created_at).toLocaleDateString('pl-PL',{year:'numeric',month:'long',day:'numeric'});
      return '<figure class="artwork"><div class="artwork-image-wrap"><img loading="lazy" src="'+escapeAttr(urlData.publicUrl)+'" alt="'+title+'"><span class="artwork-watermark" aria-hidden="true">DZIKOŚĆ OGLĄDANIA</span></div><figcaption>'+title+'<time>'+date+'</time></figcaption></figure>';
    }).join('');
  }
  async function loadNextPublication() {
    const { data, error } = await client.from('artworks').select('scheduled_at').gt('scheduled_at',new Date().toISOString()).order('scheduled_at',{ascending:true}).limit(1);
    if(error || !data?.length){nextPublication=null;countdown.textContent='NOWE OBRAZY WKRÓTCE';nextDate.textContent='Kolejna publikacja nie jest jeszcze zaplanowana.';return;}
    nextPublication=new Date(data[0].scheduled_at);
    nextDate.textContent='Planowana publikacja: '+nextPublication.toLocaleString('pl-PL',{dateStyle:'long',timeStyle:'short'});
    tick();
  }
  function tick(){
    if(!nextPublication)return;
    const ms=nextPublication.getTime()-Date.now();
    if(ms<=0){countdown.textContent='Już opublikowano';loadGallery();loadNextPublication();return;}
    const d=Math.floor(ms/86400000),h=Math.floor(ms%86400000/3600000),m=Math.floor(ms%3600000/60000),s=Math.floor(ms%60000/1000);
    countdown.textContent=[d+' dni',String(h).padStart(2,'0')+' godz.',String(m).padStart(2,'0')+' min.',String(s).padStart(2,'0')+' sek.'].join('  ·  ');
  }
  function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function escapeAttr(s){return escapeHtml(s);}


  // Podstawowe utrudnienia kopiowania obrazów (nie blokują zrzutów ekranu).
  document.addEventListener('contextmenu', event => {
    if (event.target.closest('.artwork img')) event.preventDefault();
  });
  document.addEventListener('dragstart', event => {
    if (event.target.closest('.artwork img')) event.preventDefault();
  });
  document.addEventListener('copy', event => {
    if (event.target.closest?.('.artwork')) event.preventDefault();
  });

  loadGallery(); loadNextPublication(); setInterval(tick,1000);
  window.addEventListener('focus',()=>{loadGallery();loadNextPublication();});
})();