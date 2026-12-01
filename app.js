(() => {
  const client = window.supabase?.createClient(window.SUPABASE_URL, window.SUPABASE_PUBLISHABLE_KEY);
  const gallery = document.getElementById('gallery');
  const message = document.getElementById('gallery-message');
  const countdown = document.getElementById('countdown');
  const nextDate = document.getElementById('next-date');
  document.getElementById('year').textContent = new Date().getFullYear();
  if (!client) { gallery.innerHTML = '<p class="empty">Nie udało się połączyć z galerią.</p>'; countdown.textContent = 'Wkrótce'; return; }
  let timer;
  async function loadGallery() {
    const { data, error } = await client.from('artworks').select('id,title,storage_path,scheduled_at,created_at').lte('scheduled_at', new Date().toISOString()).order('scheduled_at',{ascending:false});
    if (error) { gallery.innerHTML = '<p class="empty">Galeria jest chwilowo niedostępna.</p>'; return; }
    if (!data?.length) { gallery.innerHTML = '<p class="empty">Pierwsze obrazy pojawią się tutaj już wkrótce.</p>'; return; }
    gallery.innerHTML = data.map(item => {
      const { data: urlData } = client.storage.from('artworks').getPublicUrl(item.storage_path);
      const title = escapeHtml(item.title || 'Bez tytułu');
      const date = new Date(item.scheduled_at || item.created_at).toLocaleDateString('pl-PL',{year:'numeric',month:'long',day:'numeric'});
      return '<figure class="artwork"><img loading="lazy" src="'+escapeAttr(urlData.publicUrl)+'" alt="'+title+'"><figcaption>'+title+'<time>'+date+'</time></figcaption></figure>';
    }).join('');
  }
  async function loadNextPublication() {
    // Public RLS exposes published items only; the next future date is therefore
    // displayed after the public schedule endpoint is configured.
    countdown.textContent = 'Nowe obrazy wkrótce';
    nextDate.textContent = 'Zajrzyj ponownie — kolekcja będzie się rozwijać.';
  }
  function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function escapeAttr(s){return escapeHtml(s);}
  loadGallery(); loadNextPublication();
  window.addEventListener('focus',loadGallery);
})();