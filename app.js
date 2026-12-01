(() => {
  const client = window.supabase?.createClient(window.SUPABASE_URL, window.SUPABASE_PUBLISHABLE_KEY);
  const gallery = document.getElementById('gallery');
  const countdown = document.getElementById('countdown');
  const nextDate = document.getElementById('next-date');
  document.getElementById('year').textContent = new Date().getFullYear();
  if (!client) { gallery.innerHTML = '<p class="empty">Nie udało się połączyć z galerią.</p>'; countdown.textContent = 'Wkrótce'; return; }
  let nextPublication = null;
  async function loadGallery() {
    const { data, error } = await client.from('artworks').select('id,title,storage_path,scheduled_at,created_at,views').lte('scheduled_at', new Date().toISOString()).order('scheduled_at',{ascending:false});
    if (error) { gallery.innerHTML = '<p class="empty">GALERIA JEST CHWILOWO NIEDOSTĘPNA</p>'; return; }
    if (!data?.length) { gallery.innerHTML = '<p class="empty">NOWE OBRAZY WKRÓTCE</p>'; return; }
    gallery.innerHTML = data.map(item => {
      const { data: urlData } = client.storage.from('artworks').getPublicUrl(item.storage_path);
      const title = escapeHtml(item.title || 'Bez tytułu');
      const date = new Date(item.scheduled_at || item.created_at).toLocaleDateString('pl-PL',{year:'numeric',month:'long',day:'numeric'});
      return '<figure class="artwork" data-artwork-id="'+escapeAttr(item.id)+'"><div class="artwork-image-wrap"><img loading="lazy" src="'+escapeAttr(urlData.publicUrl)+'" alt="'+title+'"><span class="artwork-watermark" aria-hidden="true">DZIKOŚĆ OGLĄDANIA</span></div><figcaption>'+title+'<div class="artwork-meta"><time>'+date+'</time><span class="artwork-views" aria-label="Liczba wyświetleń"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg><span class="view-count">'+formatViews(item.views || 0)+'</span></span></div></figcaption></figure>';
    }).join('');
    recordArtworkViews(data);
  }
  async function recordArtworkViews(items) {
    await Promise.all(items.map(async item => {
      const { data, error } = await client.rpc('increment_artwork_view', { artwork_id: item.id });
      if (error) {
        console.warn('Nie udało się zaktualizować licznika wyświetleń:', error.message);
        return;
      }
      const card = gallery.querySelector('[data-artwork-id="'+CSS.escape(String(item.id))+'"]');
      const count = card?.querySelector('.view-count');
      if (count && data != null && Number.isFinite(Number(data))) count.textContent = formatViews(data);
    }));
  }
  function formatViews(value) {
    return new Intl.NumberFormat('pl-PL').format(Number(value) || 0);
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


  // Utrudnienia kopiowania obrazów. To wyłącznie bariery po stronie przeglądarki.
  const isArtworkTarget = target => target instanceof Element && !!target.closest('.artwork');

  document.addEventListener('contextmenu', event => {
    if (isArtworkTarget(event.target)) event.preventDefault();
  });
  document.addEventListener('dragstart', event => {
    if (isArtworkTarget(event.target)) event.preventDefault();
  });
  document.addEventListener('selectstart', event => {
    if (isArtworkTarget(event.target)) event.preventDefault();
  });
  document.addEventListener('copy', event => {
    const selection = window.getSelection();
    if (isArtworkTarget(event.target) || (selection && isArtworkTarget(selection.anchorNode?.parentElement))) {
      event.preventDefault();
    }
  });

  // Ogranicza popularne skróty zapisu, drukowania, kopiowania obrazu i otwierania narzędzi.
  document.addEventListener('keydown', event => {
    const key = event.key.toLowerCase();
    const modifier = event.ctrlKey || event.metaKey;
    const selection = window.getSelection();
    const selectionInArtwork = selection && isArtworkTarget(selection.anchorNode?.parentElement);
    const imageFocused = isArtworkTarget(document.activeElement);
    if ((modifier && ['s', 'p'].includes(key)) ||
        (modifier && ['c', 'x'].includes(key) && (selectionInArtwork || imageFocused)) ||
        (event.key === 'F12') ||
        (modifier && event.shiftKey && ['i', 'j', 'c'].includes(key))) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);

  // Blokuje menu wywoływane długim dotknięciem na zdjęciu w obsługujących to przeglądarkach.
  document.addEventListener('touchstart', event => {
    if (isArtworkTarget(event.target)) event.target.closest('.artwork')?.classList.add('touching-artwork');
  }, { passive: true });


  loadGallery(); loadNextPublication(); setInterval(tick,1000);
  window.addEventListener('focus',()=>{loadGallery();loadNextPublication();});
})();