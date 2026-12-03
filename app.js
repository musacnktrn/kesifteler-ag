(function () {
  'use strict';

  var cerceve = false;
  try { cerceve = window.top !== window.self; } catch (e) { cerceve = true; }
  if (cerceve) { document.documentElement.classList.add('cerceve'); return; }

  var C = window.Cekirdek;
  var NS = 'http://www.w3.org/2000/svg';
  var IKONLAR = ['ay', 'bavul', 'belge', 'bilgi', 'bulusma', 'eposta', 'gemi', 'grup', 'harita', 'instagram', 'kalkan', 'kalp',
    'kamera', 'konum', 'mesaj', 'otel', 'otobus', 'pasaport', 'rehber', 'saat', 'sehir-turu', 'takvim', 'telefon', 'ucak', 'uyari',
    'web', 'whatsapp', 'yemek', 'ara', 'geri', 'ileri', 'asagi', 'kapat', 'arti', 'tik', 'indir', 'kisi', 'suzgec', 'galeri', 'su',
    'yenile', 'araba', 'kep', 'transfer', 'yildiz', 'kopyala', 'linkedin', 'facebook', 'youtube', 'yol', 'kart', 'tablo', 'vcard', 'liste',
    'daha', 'goz', 'kilit'];
  var KAYNAK_FILTRE = [['liste', 'Fuar listesi'], ['kartvizit', 'Fuar fotoğrafı'], ['mail', 'Mail'], ['arastirma', 'Web'], ['musa', 'Musa']];
  var PLAN_HIZMETLER = [['ucak', 'Uçak'], ['otobus', 'Otobüs'], ['transfer', 'Transfer'], ['otel', 'Otel'],
    ['otel_rezervasyon', 'Otel rezervasyonu'], ['rehberlik', 'Rehber'], ['vize', 'Vize'], ['sigorta', 'Sigorta'],
    ['gunubirlik_aktivite', 'Aktivite'], ['kamu_tanitim', 'Kamu ve tanıtım']];
  var SIRALAMA_ADI = { oncelik: 'Önceliğe göre', son_etkilesim: 'Son temasa göre', ad: 'Ada göre' };
  var ALAN_ADLARI = { gorunen_ad: 'Görünen ad', ticari_unvan: 'Ticari unvan', tur: 'Tür', tursab_belge_no: 'TÜRSAB belge no',
    web: 'Web', instagram: 'Instagram', linkedin: 'LinkedIn', facebook: 'Facebook', youtube: 'YouTube', whatsapp: 'WhatsApp',
    ozet: 'Özet', hedef_kitle: 'Hedef kitle', kesifteler_icin: 'Keşifteler için', guven: 'Güven', eksikler: 'Eksikler',
    oncelik: 'Öncelik', oncelik_nedeni: 'Öncelik nedeni', evrak_gereksinimi: 'Evrak listesi', tursab_grup: 'TÜRSAB grubu' };
  var GUVEN_ADI = { yuksek: 'yüksek', orta: 'orta', dusuk: 'düşük' };
  var YAKLASIK = { il: 1, bolge: 1, ulke: 1 };

  var D = null;
  var S = {
    ekran: 'harita', filtre: C.bosFiltre(), gorunur: [], yazan: 'Musa', katman: 'tr', gorunum: 'kart', siralama: 'oncelik',
    secMod: false, secili: {}, yigin: [], cekmece: null, oncekiOdak: null, acikKategori: null, tumunuGoster: {},
    gecmis: null, gecmisYoksay: false, filtreOncekiOdak: null, resimOncekiOdak: null,
    plan: { hedefler: [], hizmetler: ['ucak', 'otobus', 'transfer', 'otel', 'rehberlik'] }, planSonuc: null,
    harita: null, kume: null, ilKatmani: null, dunyaKatmani: null, dunyaVeri: null, ilVeri: null, svg: null,
    ilSay: {}, ilLayer: {}, ulkeLayer: {}, seciliBolge: null, ozetOnbellek: {}, yayin: false,
    mod: 'hizmet', havayolu: '', kalkis: '', ofisUlke: {}, hizIl: { sayilar: {}, genel: 0 }, hizUlke: { sayilar: {}, genel: 0 },
    ucusUlke: { dogrudan: {}, aktarmali: {} }, ucusKalkis: {}, ucusKatmani: null, ucusEtiket: [], ucusYay: [], ucusYayYok: false,
    ilMerkezleri: {}, etiketVeri: null, etiketKatmani: null, etiketIsaret: {}, sayfa: 'bolge'
  };
  var KAYNAK = { bilgi: null, anahtar: null, zarf: null, fotoHarita: {} };
  var BLOB = new Set();
  var FOTO = {};
  var gozlemci = null;

  function $(id) { return document.getElementById(id); }

  function ekle(e, c) {
    if (c === null || c === undefined || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { ekle(e, x); }); return; }
    if (c instanceof Node) e.appendChild(c);
    else e.appendChild(document.createTextNode(String(c)));
  }

  function guvenliSrc(v) {
    if (typeof v === 'string' && BLOB.has(v)) return v;
    return C.guvenliGorsel(v);
  }

  function el(tag, oz) {
    var e = document.createElement(tag);
    if (oz) {
      Object.keys(oz).forEach(function (k) {
        var v = oz[k];
        if (v === null || v === undefined || v === false) return;
        if (k === 'class') e.className = v;
        else if (k === 'text') e.textContent = v;
        else if (k === 'on') Object.keys(v).forEach(function (o) { e.addEventListener(o, v[o]); });
        else if (k === 'href') { var g = C.guvenliHref(v); if (g) e.setAttribute('href', g); }
        else if (k === 'src') { var s = guvenliSrc(v); if (s) e.setAttribute('src', s); }
        else if (k === 'value') e.value = v;
        else if (k === 'checked') e.checked = !!v;
        else if (k === 'dataset') Object.keys(v).forEach(function (d) { e.dataset[d] = v[d]; });
        else if (k === 'style') {   }
        else e.setAttribute(k, v === true ? '' : String(v));
      });
    }
    for (var i = 2; i < arguments.length; i++) ekle(e, arguments[i]);
    return e;
  }

  function eylemA(tur, u, oz) {
    var g = C.eylemHref(tur, u);
    if (!g) return null;
    var a = el('a', oz || {});
    a.setAttribute('href', g);
    if (/^https?:/i.test(g)) { a.setAttribute('target', '_blank'); a.setAttribute('rel', 'noopener noreferrer'); }
    for (var i = 3; i < arguments.length; i++) ekle(a, arguments[i]);
    return a;
  }

  function ikon(ad, sinif) {
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'ik' + (sinif ? ' ' + sinif : ''));
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    var u = document.createElementNS(NS, 'use');
    u.setAttribute('href', '#i-' + (IKONLAR.indexOf(ad) >= 0 ? ad : 'bulusma'));
    svg.appendChild(u);
    return svg;
  }

  function temizle(e) { while (e.firstChild) e.removeChild(e.firstChild); return e; }

  function bildir(metin, hata) {
    var b = $('bildirim');
    temizle(b);
    ekle(b, [ikon(hata ? 'uyari' : 'tik'), el('span', { text: metin })]);
    b.hidden = false;
    clearTimeout(bildir.z);
    bildir.z = setTimeout(function () { b.hidden = true; }, hata ? 6000 : 3600);
  }

  function kopyala(metin) {
    function yedek() {
      var t = el('textarea', { class: 'gizli', readonly: true });
      t.value = metin;
      document.body.appendChild(t);
      t.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(t);
      bildir(ok ? 'Kopyalandı' : 'Kopyalanamadı; metni elle seçin', !ok);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(metin).then(function () { bildir('Kopyalandı'); }, yedek);
    } else yedek();
  }

  function indir(icerik, ad, tur) {
    var blob = new Blob([icerik], { type: tur });
    var url = URL.createObjectURL(blob);
    var a = el('a', { download: ad });
    a.setAttribute('href', url);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  function depoOku(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function depoYaz(k, v) { try { window.localStorage.setItem(k, v); } catch (e) {   } }

  function telefonMu() {
    try { return window.matchMedia('(max-width: 760px)').matches; } catch (e) { return false; }
  }
  function dokunmatikMi() {
    try { return window.matchMedia('(pointer: coarse)').matches; } catch (e) { return false; }
  }
  function iosMu() {
    var ua = navigator.userAgent || '';
    return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }

  function fotoAdresi(yol) {
    if (!C.fotoYoluMu(yol)) return Promise.resolve(null);
    if (!S.yayin) return Promise.resolve(C.fotoUrl(yol));
    if (FOTO[yol]) return FOTO[yol];
    var id = KAYNAK.fotoHarita[yol];
    if (!C.fotoKimligiGecerli(id) || !KAYNAK.anahtar) return Promise.resolve(null);
    FOTO[yol] = fetch('foto/' + id + '.enc', { credentials: 'same-origin' })
      .then(function (r) { if (!r.ok) throw new Error('foto'); return r.json(); })
      .then(function (z) { return C.zarfCoz(z, KAYNAK.anahtar); })
      .then(function (b) { var u = URL.createObjectURL(new Blob([b], { type: 'image/jpeg' })); BLOB.add(u); return u; })
      .catch(function () { return null; });
    return FOTO[yol];
  }

  function kirik(img) {
    img.classList.add('kirik');
    if (img.parentNode && img.parentNode.classList) img.parentNode.classList.add('kirik');
  }

  function fotoYukle(img) {
    fotoAdresi(img.dataset.foto).then(function (u) {
      var s = u && guvenliSrc(u);
      if (s) img.setAttribute('src', s); else kirik(img);
    });
  }

  function gozlemciKur() {
    if (gozlemci || typeof window.IntersectionObserver !== 'function') return;
    gozlemci = new window.IntersectionObserver(function (girdiler) {
      girdiler.forEach(function (g) {
        if (!g.isIntersecting) return;
        gozlemci.unobserve(g.target);
        fotoYukle(g.target);
      });
    }, { rootMargin: '240px 0px' });
  }

  function resim(yol, sinif) {
    if (!C.fotoYoluMu(yol)) return null;
    var img = el('img', { class: sinif || null, alt: '', decoding: 'async', loading: 'lazy', dataset: { foto: yol } });
    img.addEventListener('error', function () { kirik(img); });
    if (!S.yayin) { var u = C.fotoUrl(yol); if (u) img.setAttribute('src', u); else kirik(img); }
    else if (gozlemci) gozlemci.observe(img);
    else fotoYukle(img);
    return img;
  }

  function fotoDugmesi(yol, aciklama, sinif) {
    var img = resim(yol);
    if (!img) return null;
    return el('button', { type: 'button', class: sinif || 'kucuk-resim', 'aria-label': 'Fotoğrafı büyüt: ' + aciklama,
      on: { click: function () { buyukResim(yol, aciklama); } } }, img);
  }

  function buyukResim(yol, aciklama) {
    var img = $('buyuk-img');
    img.removeAttribute('src');
    img.setAttribute('alt', aciklama || 'Fotoğraf');
    $('buyuk-alt').textContent = aciklama || '';
    $('buyuk-resim').hidden = false;
    $('perde').hidden = false;
    S.resimOncekiOdak = document.activeElement;
    $('buyuk-kapat').focus();
    fotoAdresi(yol).then(function (u) { var s = u && guvenliSrc(u); if (s && !$('buyuk-resim').hidden) img.setAttribute('src', s); });
  }

  function buyukResimKapat() {
    $('buyuk-resim').hidden = true;
    $('buyuk-img').removeAttribute('src');
    if (!$('filtreler').classList.contains('acik')) $('perde').hidden = true;
    if (S.resimOncekiOdak && S.resimOncekiOdak.focus) S.resimOncekiOdak.focus();
  }

  function hs(h) { return (D.rehber.hizmet_sozlugu || {})[h] || { ad: h === 'diger' ? 'Diğer' : h }; }
  function hizmetAdi(h) { return hs(h).ad || h; }
  function hizmetIkonu(h) { var i = C.hizmetIkonAdi(h); return IKONLAR.indexOf(i) >= 0 ? i : 'bulusma'; }

  function kalemIkonu(h) {
    var i = hs(h).ikon;
    if (IKONLAR.indexOf(i) >= 0) return i;
    i = C.FILTRE_IKON[h];
    return IKONLAR.indexOf(i) >= 0 ? i : hizmetIkonu(h);
  }
  function acenteYazimi(s) { return String(s || '').replace(/acentası/g, 'acentesi').replace(/Acentası/g, 'Acentesi').replace(/ACENTASI/g, 'ACENTESİ'); }
  function turAdi(t) { return acenteYazimi((D.rehber.sozluk.firma_turleri || {})[t] || t || ''); }
  function durumAdi(d) {
    var l = D.rehber.sozluk.crm_durumlar || [];
    for (var i = 0; i < l.length; i++) if (l[i][0] === d) return l[i][1];
    return d;
  }
  function kaynakAdi(kt) { return (D.rehber.sozluk.kaynak_etiketleri || {})[kt] || kt; }
  function kanalAdi(k) {
    var l = D.rehber.sozluk.kanallar || [];
    for (var i = 0; i < l.length; i++) if (l[i][0] === k) return l[i][1];
    return k || '';
  }
  function hizmetAdlari() {
    var o = {};
    Object.keys(D.rehber.hizmet_sozlugu || {}).forEach(function (k) { o[k] = D.rehber.hizmet_sozlugu[k].ad; });
    return o;
  }
  function durumAdlari() {
    var o = {};
    (D.rehber.sozluk.crm_durumlar || []).forEach(function (x) { o[x[0]] = x[1]; });
    return o;
  }
  function firmaAdi(f) { return C.adAyir(f.gorunen_ad).ad; }
  function kisiAdi(k) { return C.adAyir(k.ad).ad; }
  function firmaIli(f) {
    return (f.iller || [])[0] || (f.konum && (f.konum.bolge_il || f.konum.il)) || '';
  }

  function tekSatir(f) {
    var o = C.temizMetin(f.ozet);
    if (o) return o;
    var h = C.gorunurHizmetler(f).slice(0, 3).map(function (x) { return hizmetAdi(x.h); });
    var t = f.tur && f.tur !== 'diger' ? turAdi(f.tur) : '';
    return [t].concat(h).filter(Boolean).join(' · ');
  }

  function hazirla(yanit) {
    var r = C.rehberHazirla(yanit.rehber);
    var crm = yanit.crm && typeof yanit.crm === 'object' ? yanit.crm : {};
    D = { rehber: r, crm: crm, firmaById: {}, kisiById: {}, arama: {}, durumlar: {}, ucus: C.ucusAgi(r.firmalar), ilKume: {} };
    (r.sozluk.iller || []).forEach(function (i) { D.ilKume[i] = 1; });
    r.firmalar.forEach(function (f) { D.firmaById[f.id] = f; });
    r.kisiler.forEach(function (k) { D.kisiById[k.kisi_id] = k; });
    r.firmalar.forEach(function (f) { D.arama[f.id] = C.aramaMetni(f, D.kisiById, r.hizmet_sozlugu); });
    durumlariYenile();
  }

  function durumlariYenile() {
    D.rehber.firmalar.forEach(function (f) { D.durumlar[f.id] = C.firmaDurum(f, D.crm); });
  }

  function baglam() { return { crm: D.crm, kisiById: D.kisiById, arama: D.arama, durumlar: D.durumlar }; }

  function kisiCrm(k) { return C.crmAl(D.crm, 'kisi', k.kisi_id, (k.kimlik_takma || []).concat(k.ayni_kisi_idleri || [])); }

  function olayGonder(hedef, tur, deger) {
    if (S.yayin) return Promise.reject(new Error('Bu sürüm okuma içindir'));
    return fetch('api/olay', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ hedef: hedef, tur: tur, deger: deger, yazan: S.yazan })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) throw new Error(j.hata || ('kaydedilemedi (' + r.status + ')'));
        return j;
      });
    }).then(function (j) {
      D.crm[j.anahtar] = j.crm;
      durumlariYenile();
      bildir('Kaydedildi · ' + S.yazan);
      S.gorunur = C.filtrele(D.rehber.firmalar, S.filtre, baglam());
      filtreCiz();
      yenidenCiz(true);
      return j;
    }).catch(function (e) {
      bildir('Kaydedilemedi: ' + e.message, true);
      throw e;
    });
  }

  function hizmetHapi(h, turetilmis) {
    return el('span', { class: 'hap' + (turetilmis ? ' kesik' : ''), title: turetilmis ? 'Fuar listesindeki türden çıkarıldı' : null },
      ikon(hizmetIkonu(h), 'hap-ik'), el('span', { class: 'hap-ad', text: hizmetAdi(h) }));
  }

  function hizmetHaplari(f, enCok) {
    var l = C.gorunurHizmetler(f);
    if (!l.length) return null;
    var g = enCok && l.length > enCok ? l.slice(0, enCok) : l;
    var k = el('div', { class: 'haplar' + (enCok ? ' tek-satir' : '') }, g.map(function (x) { return hizmetHapi(x.h, x.turetilmis); }));
    if (g.length < l.length) ekle(k, el('span', { class: 'arti-n', text: '+' + (l.length - g.length), title: l.slice(g.length).map(function (x) { return hizmetAdi(x.h); }).join(', ') }));
    return k;
  }

  function durumRozeti(d) {
    if (!d || d.durum === 'yeni') return null;
    return el('span', { class: 'rozet d-' + d.durum, text: durumAdi(d.durum) });
  }

  function oncelikRozeti() { return el('span', { class: 'rozet oncelik' }, ikon('yildiz'), 'Öncelikli'); }

  function tekEylem(f, kisi) {
    var e = (kisi && kisi.eylemler) || {};
    var fe = f.eylemler || {};
    var tel = C.eylemHref('ara', e.ara) || C.eylemHref('ara', fe.ara);
    if (tel) return eylemA('ara', tel, { class: 'satir-eylem', 'aria-label': 'Ara: ' + firmaAdi(f) }, ikon('telefon'), el('span', { text: 'Ara' }));
    var wa = C.eylemHref('whatsapp', e.whatsapp) || C.eylemHref('whatsapp', fe.whatsapp);
    if (wa) return eylemA('whatsapp', wa, { class: 'satir-eylem', 'aria-label': 'WhatsApp: ' + firmaAdi(f) }, ikon('whatsapp'), el('span', { text: 'WhatsApp' }));
    var ep = C.eylemHref('eposta', e.eposta) || C.eylemHref('eposta', fe.eposta);
    if (ep) return eylemA('eposta', ep, { class: 'satir-eylem', 'aria-label': 'E-posta: ' + firmaAdi(f) }, ikon('eposta'), el('span', { text: 'E-posta' }));
    return null;
  }

  function yolHedefi(e) {
    var apple = C.eylemHref('yol_apple', e && e.yol_apple), google = C.eylemHref('yol_google', e && e.yol_google);
    return iosMu() ? { tur: apple ? 'yol_apple' : 'yol_google', href: apple || google } : { tur: google ? 'yol_google' : 'yol_apple', href: google || apple };
  }

  function kartEylemleri(f) {
    var e = f.eylemler || {};
    var y = yolHedefi(e);
    var l = [
      eylemA('ara', e.ara, { class: 'ikon-eylem', 'aria-label': 'Ara: ' + firmaAdi(f), title: 'Ara' }, ikon('telefon')),
      y.href ? eylemA(y.tur, y.href, { class: 'ikon-eylem', 'aria-label': 'Yol tarifi: ' + firmaAdi(f), title: 'Yol tarifi' }, ikon('yol')) : null
    ].filter(Boolean);
    return l.length ? el('div', { class: 'hizli' }, l) : null;
  }

  function firmaAdDugme(f, sinif) {
    return el('button', { type: 'button', class: 'ad-dug' + (sinif ? ' ' + sinif : ''), text: firmaAdi(f), on: { click: function () { firmaAc(f.id); } } });
  }

  function firmaSatiri(f, aciklama, ek) {
    return el('div', { class: 'firma-satir' },
      firmaAdDugme(f), tekEylem(f) || el('span'),
      ek || null,
      aciklama ? el('p', { class: 'tek-satir', text: aciklama }) : null);
  }

  function zayifHap(f, h) {
    if (!h || (f.hizmetler || []).indexOf(h) >= 0 || (f.turetilen_hizmetler || []).indexOf(h) < 0) return null;
    return el('span', { class: 'hap kesik kucuk-hap', text: 'doğrulanmadı', title: 'Hizmet fuar listesindeki türden çıkarıldı' });
  }

  function bosDurum(baslik, metin, ikonAd) {
    return el('div', { class: 'bos' }, ikon(ikonAd || 'bulusma'), el('h3', { text: baslik }), metin ? el('p', { text: metin }) : null);
  }

  function bolum(baslik, sayi, icerik, sinif, oz) {
    var o = oz || {};
    o.class = 'bolum' + (sinif ? ' ' + sinif : '');
    return el('section', o,
      el('h3', { class: 'et' }, baslik, sayi !== undefined && sayi !== null && sayi !== 0 && sayi !== '' ? el('span', { class: 'say', text: String(sayi) }) : null),
      icerik);
  }

  function ikonDaire(ad, sinif) { return el('span', { class: 'ikon-daire' + (sinif ? ' ' + sinif : ''), 'aria-hidden': 'true' }, ikon(ad)); }

  function filtreSayisi() {
    var f = S.filtre;
    return f.hizmetler.length + f.turler.length + f.btkler.length + f.kaynaklar.length + f.durumlar.length +
      (f.oncelikli ? 1 : 0) + (f.tamKonum ? 1 : 0) + (f.konumsuz ? 1 : 0) + (f.bolge ? 1 : 0);
  }

  function filtreDegistir(yuz, deger) {
    var l = S.filtre[yuz], i = l.indexOf(deger);
    if (i >= 0) l.splice(i, 1); else l.push(deger);
    uygula();
  }

  function filtreSatiri(yuz, deger, etiket, sayi, ikonAd) {
    var secili = S.filtre[yuz].indexOf(deger) >= 0;
    return el('button', { type: 'button', class: 'f-satir' + (sayi ? '' : ' sifir'), 'aria-pressed': secili ? 'true' : 'false',
      dataset: { fk: yuz, fv: deger }, on: { click: function () { filtreDegistir(yuz, deger); } } },
    ikonAd ? ikon(ikonAd, 'f-ik') : null,
    el('span', { class: 'f-ad', text: etiket }),
    ikon('tik', 'f-tik'),
    el('span', { class: 'f-sayi', text: String(sayi || 0) }));
  }

  function kategoriHucresi(kat, sayi) {
    var d = C.kategoriDurumu(S.filtre.hizmetler, kat);
    var acik = S.acikKategori === kat.id;
    return el('div', { class: 'kat-hucre' },
      el('button', { type: 'button', class: 'kat-kutu', 'aria-pressed': d === 'tum' ? 'true' : (d === 'kismi' ? 'mixed' : 'false'),
        dataset: { fk: 'kat', fv: kat.id }, 'aria-label': kat.ad + ', ' + sayi + ' firma' + (d === 'kismi' ? ', bir kısmı seçili' : ''),
        on: { click: function () { S.filtre.hizmetler = C.kategoriTikla(S.filtre.hizmetler, kat); uygula(); } } },
      ikon(kat.ikon, 'kat-ik'), el('span', { class: 'kat-yazi' }, el('span', { class: 'kat-ad', text: kat.ad }), el('span', { class: 'kat-say', text: sayi + ' firma' }))),
      el('button', { type: 'button', class: 'kat-ac', 'aria-expanded': acik ? 'true' : 'false', 'aria-controls': 'kat-panel-' + kat.id,
        'aria-label': kat.ad + ' alt hizmetlerini ' + (acik ? 'gizle' : 'göster'), dataset: { fk: 'katac', fv: kat.id },
        on: { click: function () { S.acikKategori = acik ? null : kat.id; filtreCiz(); } } }, ikon('asagi')));
  }

  function kategoriPaneli(kat, sayilar) {
    return el('div', { class: 'kat-panel', id: 'kat-panel-' + kat.id, role: 'group', 'aria-label': kat.ad + ' alt hizmetleri' },
      kat.hizmetler.map(function (h) { return filtreSatiri('hizmetler', h, hizmetAdi(h), sayilar[h], C.FILTRE_IKON[h] || 'bulusma'); }));
  }

  function satirGrubu(baslik, yuz, secenekler, anahtar) {
    var tum = !!S.tumunuGoster[anahtar];
    var gorunen = tum || secenekler.length <= 5 ? secenekler
      : secenekler.filter(function (x, i) { return i < 5 || S.filtre[yuz].indexOf(x[0]) >= 0; });
    return el('section', { class: 'filtre-grup' }, el('h3', { class: 'et', text: baslik }),
      gorunen.length ? el('div', { class: 'f-liste' }, gorunen.map(function (x) { return filtreSatiri(yuz, x[0], x[1], x[2]); }))
        : el('p', { class: 'dipnot', text: 'Seçenek yok' }),
      secenekler.length > 5 ? el('button', { type: 'button', class: 'f-tumu', 'aria-expanded': tum ? 'true' : 'false', dataset: { fk: 'tumu', fv: anahtar },
        on: { click: function () { S.tumunuGoster[anahtar] = !tum; filtreCiz(); } } },
      tum ? 'Daha az göster' : 'Tümünü göster (' + secenekler.length + ')') : null);
  }

  function sayiyaGore(say, ad, sona) {
    return Object.keys(say).sort(function (x, y) {
      var sx = sona.indexOf(x) >= 0 ? 1 : 0, sy = sona.indexOf(y) >= 0 ? 1 : 0;
      return sx - sy || say[y] - say[x] || C.katla(ad(x)).localeCompare(C.katla(ad(y)));
    }).map(function (k) { return [k, ad(k), say[k]]; });
  }

  function anahtarSatiri(ad, etiket, sayi) {
    var g = el('input', { type: 'checkbox', role: 'switch', checked: S.filtre[ad], dataset: { fk: ad },
      on: { change: function (e) { S.filtre[ad] = e.target.checked; uygula(); } } });
    return el('label', { class: 'anahtar' }, el('span', { class: 'anahtar-ad', text: etiket }),
      sayi !== undefined ? el('span', { class: 'f-sayi', text: String(sayi) }) : null, g);
  }

  function filtreCiz() {
    var kap = $('filtre-icerik');
    var odak = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset : {};
    var odakAnahtar = odak.fk ? odak.fk + '|' + (odak.fv || '') : null;
    temizle(kap);
    var b = baglam(), F = D.rehber.firmalar;

    var os = C.yuzSay(F, S.filtre, b, 'oncelikli', function (f) { return D.durumlar[f.id].oncelik ? ['e'] : []; });
    ekle(kap, el('div', { class: 'f-anahtarlar f-ust' }, anahtarSatiri('oncelikli', 'Yalnız öncelikliler', os.e || 0)));

    var hs1 = C.yuzSay(F, S.filtre, b, 'hizmetler', C.tumHizmetler);
    var ks1 = C.yuzSay(F, S.filtre, b, 'hizmetler', C.firmaKategorileri);
    var izgara = el('div', { class: 'kat-izgara' });
    C.KATEGORILER.forEach(function (kat, i) {
      izgara.appendChild(kategoriHucresi(kat, ks1[kat.id] || 0));
      if (i % 2 === 1 || i === C.KATEGORILER.length - 1) {
        C.KATEGORILER.slice(i - (i % 2), i + 1).forEach(function (k) {
          if (S.acikKategori === k.id) izgara.appendChild(kategoriPaneli(k, hs1));
        });
      }
    });
    var dg = C.DIGER_HIZMETLER, dd = C.kategoriDurumu(S.filtre.hizmetler, dg);
    var digerSatir = el('button', { type: 'button', class: 'f-satir diger-satir', 'aria-pressed': dd === 'tum' ? 'true' : (dd === 'kismi' ? 'mixed' : 'false'),
      dataset: { fk: 'kat', fv: dg.id }, on: { click: function () { S.filtre.hizmetler = C.kategoriTikla(S.filtre.hizmetler, dg); uygula(); } } },
    ikon(dg.ikon, 'f-ik'), el('span', { class: 'f-ad', text: dg.ad }), ikon('tik', 'f-tik'), el('span', { class: 'f-sayi', text: String(ks1[dg.id] || 0) }));
    ekle(kap, el('section', { class: 'filtre-grup' }, el('h3', { class: 'et', text: 'Hizmet' }), izgara, el('div', { class: 'f-liste ince' }, digerSatir)));

    var ts = C.yuzSay(F, S.filtre, b, 'turler', function (f) { return [f.tur]; });
    S.filtre.turler.forEach(function (t) { ts[t] = ts[t] || 0; });
    ekle(kap, satirGrubu('Firma türü', 'turler', sayiyaGore(ts, turAdi, ['diger']), 'tur'));

    var bs = C.yuzSay(F, S.filtre, b, 'btkler', function (f) { return [f.btk || '']; });
    S.filtre.btkler.forEach(function (t) { bs[t] = bs[t] || 0; });
    ekle(kap, satirGrubu('Bölge (BTK)', 'btkler', sayiyaGore(bs, function (k) { return k ? C.trBaslik(k) : 'Bölge yazmıyor'; }, ['']), 'btk'));

    var ks = C.yuzSay(F, S.filtre, b, 'kaynaklar', function (f) {
      var t = {}; (f.kaynak_turleri || []).forEach(function (x) { t[C.kaynakEtiketiAnahtari(x)] = 1; }); return Object.keys(t);
    });
    ekle(kap, satirGrubu('Kaynak', 'kaynaklar', KAYNAK_FILTRE.filter(function (k) { return ks[k[0]] || S.filtre.kaynaklar.indexOf(k[0]) >= 0; })
      .map(function (k) { return [k[0], k[1], ks[k[0]] || 0]; }), 'kaynak'));

    var ds = C.yuzSay(F, S.filtre, b, 'durumlar', function (f) { return [D.durumlar[f.id].durum]; });
    ekle(kap, satirGrubu('İlişki durumu', 'durumlar', (D.rehber.sozluk.crm_durumlar || []).map(function (x) { return [x[0], x[1], ds[x[0]] || 0]; }), 'durum'));

    var tk = C.yuzSay(F, S.filtre, b, 'tamKonum', function (f) { return f.konum && f.konum.kesinlik === 'tam' ? ['e'] : []; });
    var kz = C.yuzSay(F, S.filtre, b, 'konumsuz', function (f) { return C.konumluMu(f) ? [] : ['e']; });
    ekle(kap, el('section', { class: 'filtre-grup' }, el('h3', { class: 'et', text: 'Konum' }),
      el('div', { class: 'f-anahtarlar' }, anahtarSatiri('tamKonum', 'Yalnız adresi kesin olanlar', tk.e || 0), anahtarSatiri('konumsuz', 'Yalnız haritada olmayanlar', kz.e || 0))));

    if (odakAnahtar) {
      var hedef = kap.querySelector('[data-fk="' + odak.fk + '"]' + (odak.fv !== undefined ? '[data-fv="' + cssKacis(odak.fv) + '"]' : ''));
      if (hedef) hedef.focus();
    }
    var n = filtreSayisi();
    Array.prototype.forEach.call(document.querySelectorAll('.filtre-sayisi'), function (x) { x.textContent = n ? String(n) : ''; x.hidden = !n; });
    var rozet = $('filtre-rozet');
    if (rozet) { rozet.textContent = n ? String(n) : ''; rozet.hidden = !n; rozet.setAttribute('aria-label', n + ' filtre seçili'); }
    $('filtre-uygula').textContent = S.gorunur.length + ' firmayı göster';
    seciliFiltreCiz();
  }

  function cssKacis(s) {
    if (window.CSS && window.CSS.escape) return window.CSS.escape(s);
    return String(s).replace(/["\\]/g, '\\$&');
  }

  function seciliFiltreCiz() {
    var kap = $('secili-filtreler');
    if (!kap || !D) return;
    temizle(kap);
    var kaynak = {};
    KAYNAK_FILTRE.forEach(function (k) { kaynak[k[0]] = k[1]; });
    var turler = {};
    Object.keys(D.rehber.sozluk.firma_turleri || {}).forEach(function (k) { turler[k] = turAdi(k); });
    var l = C.seciliEtiketler(S.filtre, { hizmet: hizmetAdlari(), tur: turler, kaynak: kaynak, durum: durumAdlari() });
    kap.hidden = !l.length;
    var gorunen = l.slice(0, 5);
    gorunen.forEach(function (e) {
      ekle(kap, el('span', { class: 'hap beyaz sf-hap' }, el('span', { class: 'sf-metin', text: e.etiket, title: e.etiket }),
        el('button', { type: 'button', class: 'kaldir', 'aria-label': 'Filtreyi kaldır: ' + e.etiket, on: { click: function () {
          C.etiketKaldir(S.filtre, e);
          if (e.tur === 'metin') $('arama').value = '';
          uygula();
          var sonraki = $('secili-filtreler').querySelector('.kaldir');
          if (sonraki) sonraki.focus(); else $('arama').focus();
        } } }, ikon('kapat'))));
    });
    if (l.length > gorunen.length) {
      ekle(kap, el('button', { type: 'button', class: 'sf-dug', text: '+' + (l.length - gorunen.length) + ' filtre',
        on: { click: function () { if (getComputedStyle($('filtre-kapat')).display !== 'none') filtreAc(true); else $('filtre-icerik').scrollTop = 0; } } }));
    }
    if (l.length > 1) {
      ekle(kap, el('button', { type: 'button', class: 'sf-dug', text: 'Tümünü temizle',
        on: { click: function () { S.filtre = C.bosFiltre(); $('arama').value = ''; uygula(); $('arama').focus(); } } }));
    }
  }

  function uygula() {
    S.gorunur = C.filtrele(D.rehber.firmalar, S.filtre, baglam());
    filtreCiz();
    yenidenCiz(false);
  }

  function yenidenCiz(cekmeceDahil) {
    haritaGuncelle();
    if (S.ekran === 'liste') listeCiz();
    if (S.ekran === 'plan') planSonucCiz();
    if (S.ekran === 'takip') takipCiz();
    if (cekmeceDahil && S.cekmece) cekmeceCiz(true);
    else if (S.cekmece && S.cekmece.tur === 'bolge') cekmeceCiz(true);
  }

  function gecmisIt(tur) {
    try { window.history.pushState({ b2b: tur }, ''); S.gecmis = tur; } catch (e) { S.gecmis = null; }
  }

  function gecmisGeriAl() {
    S.gecmis = null;
    S.gecmisYoksay = true;
    try { window.history.back(); } catch (e) { S.gecmisYoksay = false; }
  }

  function filtreAc(ac, gecmisten) {
    var f = $('filtreler');
    if (f.classList.contains('acik') === !!ac) return;
    f.classList.toggle('acik', !!ac);
    $('perde').hidden = !ac;
    if (ac) {
      f.setAttribute('role', 'dialog');
      f.setAttribute('aria-modal', 'true');
      S.filtreOncekiOdak = document.activeElement;
      if (S.gecmis !== 'filtre') gecmisIt('filtre');
      var b = f.querySelector('button, input');
      if (b) b.focus();
    } else {
      f.removeAttribute('role');
      f.removeAttribute('aria-modal');
      if (gecmisten !== true && S.gecmis === 'filtre') gecmisGeriAl();
      if (S.filtreOncekiOdak && S.filtreOncekiOdak.focus && document.body.contains(S.filtreOncekiOdak)) S.filtreOncekiOdak.focus();
    }
  }

  function ekranGoster(ad) {
    S.ekran = ad;
    ['harita', 'liste', 'plan', 'takip'].forEach(function (e) { $('ekran-' + e).hidden = e !== ad; });
    Array.prototype.forEach.call(document.querySelectorAll('[data-ekran]'), function (b) {
      if (b.dataset.ekran === ad) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    document.querySelector('.govde').classList.toggle('filtresiz', ad === 'plan' || ad === 'takip');
    $('filtreler').hidden = ad === 'plan' || ad === 'takip';
    if (ad !== 'harita') haritaSayfaAc(false);
    if (ad === 'harita' && S.harita) setTimeout(function () { S.harita.invalidateSize(); }, 30);
    if (ad === 'liste') listeCiz();
    if (ad === 'plan') { planHizmetCiz(); hedefSeciliCiz(); planSonucCiz(); }
    if (ad === 'takip') takipCiz();
  }

  var TONLAR = ['#F5D2C4', '#EDAC95', '#E3876A', '#D65A34', '#B8462A'];
  var HR = { kara: '#F2F0EE', sinir: '#DAD5D3', il_sinir: '#FFFFFF', secili: '#B8462A', cerceve: '#1F1A17', vurgu: '#D65A34',
    ucus: TONLAR[1], kalkis: TONLAR[2], beyaz: '#FFFFFF' };
  var DESEN = 'url(#desen-bolgesel)';
  var DESEN_AKTARMALI = 'url(#desen-aktarmali)';
  var YAY_SINIRI = 60;
  var MODLAR = ['ofis', 'hizmet', 'ucus'];
  var ETIKET_YAZI = {
    ulke: { font: "700 12px Nunito", boyut: 12, aralik: 0.06, h: 16 },
    deniz: { font: "600 12px Nunito", boyut: 12, aralik: 0.05, h: 16 },
    sehir: { font: "700 11.5px 'Nunito Sans'", boyut: 11.5, aralik: 0, h: 15, nokta: 10 },
    ada: { font: "600 11px 'Nunito Sans'", boyut: 11, aralik: 0.02, h: 14 },
    il: { font: "700 11px 'Nunito Sans'", boyut: 11, aralik: 0.03, h: 14 },
    rozet: { font: "800 11.5px 'Nunito Sans'", boyut: 11.5, aralik: 0, h: 24, ic: 20 }
  };

  function haritaKur() {
    if (typeof window.L === 'undefined' || !window.L.markerClusterGroup) {
      var y = $('harita-yok');
      y.hidden = false;
      ekle(y, bosDurum('Harita yüklenemedi', 'Liste, Tur Planla ve Takip çalışmaya devam eder.', 'harita'));
      haritaGuncelle();
      return;
    }
    var L = window.L;
    S.svg = L.svg({ padding: 0.6 });
    S.harita = L.map('harita', { zoomControl: false, minZoom: 2, maxZoom: 11, worldCopyJump: true, renderer: S.svg, zoomSnap: 0.5, zoomDelta: 1 });
    ilkGorunum();
    if (!dokunmatikMi()) L.control.zoom({ position: 'bottomright', zoomInTitle: 'Yakınlaş', zoomOutTitle: 'Uzaklaş' }).addTo(S.harita);
    S.harita.attributionControl.setPrefix(false);
    S.harita.attributionControl.addAttribution('Sınırlar: Natural Earth');
    S.harita.createPane('ucus');
    S.harita.createPane('etiket');
    S.kume = L.markerClusterGroup({
      showCoverageOnHover: false, maxClusterRadius: 44, spiderfyOnMaxZoom: true, chunkedLoading: true,
      iconCreateFunction: function (c) {
        var n = c.getChildCount();
        var boy = n < 10 ? 34 : (n < 50 ? 42 : 50);
        return L.divIcon({ html: '<span>' + Number(n) + '</span>', className: 'kume', iconSize: [boy, boy] });
      }
    });
    if (S.mod === 'ofis') S.harita.addLayer(S.kume);
    S.kume.on('animationend spiderfied unspiderfied', etiketPlanla);
    S.ucusKatmani = L.layerGroup();
    S.etiketKatmani = L.layerGroup().addTo(S.harita);
    S.harita.on('click', function () { ipucuGizle(); haritaSayfaAc(false); });
    S.harita.on('movestart', ipucuGizle);
    S.harita.on('zoomend moveend resize', etiketPlanla);
    S.harita.on('popupopen', function (e) {
      var k = e.popup && e.popup.getElement && e.popup.getElement();
      var d = k && k.querySelector('.leaflet-popup-close-button');
      if (d) { d.setAttribute('aria-label', 'Kapat'); d.setAttribute('title', 'Kapat'); }
      etiketPlanla();
    });

    S.harita.on('popupclose', function () { setTimeout(etiketPlanla, 260); });
    try {
      if (document.fonts && document.fonts.addEventListener) {
        document.fonts.addEventListener('loadingdone', function () { olcuOnbellek = {}; etiketPlanla(); });
        document.fonts.ready.then(function () { olcuOnbellek = {}; etiketPlanla(); });
      }
    } catch (e) {   }
    fetch('geo/dunya.geojson', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (g) {
      S.dunyaVeri = g;
      dunyaKatmaniKur();
    }).catch(function () { bildir('Dünya sınırları yüklenemedi; iller ve liste çalışır.', true); });
    fetch('geo/tr-iller.geojson', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (geo) {
      S.ilVeri = geo;
      ilKatmaniKur();
    }).catch(function () { bildir('İl sınırları yüklenemedi', true); });

    fetch('geo/etiketler.json', { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      S.etiketVeri = C.etiketlerHazirla(j);
      ilMerkezleriKur();
      if (S.mod === 'ucus') ucusCiz();
      etiketPlanla();
    }).catch(function () { S.etiketVeri = null; });
    modGoster();
    haritaGuncelle();
    ucusCiz();

    ilkGorunum();
    ipucuGoster();
  }

  function haritaPayi() {
    var p = { ust: 16, alt: 16 };
    if (!S.harita) return p;
    var kap = S.harita.getContainer().getBoundingClientRect();
    if (!kap || !kap.height) return p;
    var ust = 0, alt = kap.height;
    Array.prototype.forEach.call(document.querySelectorAll('.harita-ust-satir > *, .secili-filtreler'), function (e) {
      if (e.hidden || !e.getClientRects().length) return;
      var r = e.getBoundingClientRect();
      if (r.height) ust = Math.max(ust, r.bottom - kap.top);
    });
    Array.prototype.forEach.call(document.querySelectorAll('.harita-alt .harita-lejant, .harita-alt .harita-hap'), function (e) {
      if (e.hidden || !e.getClientRects().length) return;
      var r = e.getBoundingClientRect();
      if (r.height) alt = Math.min(alt, r.top - kap.top);
    });
    p.ust = Math.max(16, Math.round(ust + 12));
    p.alt = Math.max(16, Math.round(kap.height - alt + 12));
    return p;
  }

  function ilkGorunum() {
    if (!S.harita) return;
    var L = window.L;
    var dar = S.harita.getSize().x < 640;
    var pay = haritaPayi();
    if (S.mod !== 'ofis') {

      S.harita.fitBounds(L.latLngBounds([35.8, 25.9], [42.1, 44.8]), { paddingTopLeft: [dar ? 8 : 24, pay.ust], paddingBottomRight: [dar ? 8 : 24, pay.alt] });
      return;
    }
    var p = D.rehber.firmalar.filter(turkiyedeMi);
    if (!p.length) { S.harita.setView([39.0, 35.2], 6); return; }
    var lat = p.map(function (f) { return f.konum.enlem; }).sort(function (a, b) { return a - b; });
    var lon = p.map(function (f) { return f.konum.boylam; }).sort(function (a, b) { return a - b; });
    var q = function (a, x) { return a[Math.max(0, Math.min(a.length - 1, Math.floor((a.length - 1) * x)))]; };
    var alt = dar ? 0.1 : 0, ust = dar ? 0.9 : 1;

    var sinir = L.latLngBounds([lat[0], q(lon, alt)], [lat[lat.length - 1], q(lon, ust)]);
    S.harita.fitBounds(sinir, { paddingTopLeft: [36, pay.ust + 26], paddingBottomRight: [36, pay.alt + 26], maxZoom: 6 });
  }

  var TURKIYE_GORUNUMU = { 'turkiye': 1, 'kuzey kibris turk cumhuriyeti': 1 };
  function turkiyedeMi(f) { return C.konumluMu(f) && !!TURKIYE_GORUNUMU[C.ulkeAnahtari(f.konum.ulke || 'Türkiye')]; }

  function isaretleriKur() {
    if (!S.harita || !S.kume) return;
    var L = window.L;
    S.kume.clearLayers();
    S.kume.addLayers(S.gorunur.filter(S.katman === 'tr' ? turkiyedeMi : C.konumluMu).map(function (f) {
      var m = L.marker([f.konum.enlem, f.konum.boylam], { icon: pinIkonu(f), title: firmaAdi(f), keyboard: true, riseOnHover: true });
      m.on('click', function () { ipucuGizle(); firmaAc(f.id); });
      return m;
    }));
  }

  function ipucuGoster() {
    if (depoOku('b2b-ipucu')) return;
    depoYaz('b2b-ipucu', '1');
    var p = $('harita-ipucu');
    p.hidden = false;
    clearTimeout(ipucuGoster.z);
    ipucuGoster.z = setTimeout(ipucuGizle, 8000);
    etiketPlanla();
  }
  function ipucuGizle() { var p = $('harita-ipucu'); if (p && !p.hidden) { p.hidden = true; etiketPlanla(); } }

  function ilKanonik(ad) {
    if (ad === 'Afyon') return 'Afyonkarahisar';
    var k = C.katla(ad);
    var l = D.rehber.sozluk.iller || [];
    for (var i = 0; i < l.length; i++) if (C.katla(l[i]) === k) return l[i];
    return ad;
  }

  function ulkeAdi(ft) { var p = ft.properties || {}; return p.NAME_TR || p.NAME || p.ADMIN || ''; }

  function modGoster() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-mod]'), function (b) { b.setAttribute('aria-pressed', b.dataset.mod === S.mod ? 'true' : 'false'); });
    var e = $('ekran-harita');
    MODLAR.forEach(function (m) { e.classList.toggle('mod-' + m, S.mod === m); });
    var kisa = telefonMu();
    $('harita-ipucu').textContent = S.mod === 'ucus' ? (kisa ? 'Bir noktaya dokun, kim uçuyor gör' : 'Bir noktaya dokun, oraya kimin uçtuğunu gör')
      : (S.mod === 'ofis' ? (kisa ? 'Bir yere dokun, kimler var gör' : 'Bir ile dokun, orada kimler var gör')
        : (kisa ? 'Bir yere dokun, hizmetleri gör' : 'Bir bölgeye dokun, orada hangi hizmetleri alabileceğini gör'));
  }

  function modSec(m, kaydet) {
    if (MODLAR.indexOf(m) < 0) m = 'hizmet';
    var degisti = S.mod !== m;
    S.mod = m;
    if (kaydet) depoYaz('b2b-harita-modu', m);
    modGoster();
    if (S.harita && S.kume) {
      if (m === 'ofis' && !S.harita.hasLayer(S.kume)) S.harita.addLayer(S.kume);
      if (m !== 'ofis' && S.harita.hasLayer(S.kume)) S.harita.removeLayer(S.kume);
      if (m !== 'ucus') S.harita.closePopup();
    }
    S.ozetOnbellek = {};
    ucusSecimCiz();
    ucusCiz();
    stilleriYenile();
    haritaHapGuncelle();
    lejantCiz();

    if (degisti && S.harita && S.katman === 'tr') ilkGorunum();
    etiketPlanla();
  }

  function ucusDurumYenile() {
    if (!D) return;
    if (S.havayolu && !D.ucus.havayollari.some(function (h) { return h.anahtar === S.havayolu; })) S.havayolu = '';
    if (S.kalkis && C.kalkisIlleri(D.ucus, S.havayolu).indexOf(S.kalkis) < 0) S.kalkis = '';
    S.ucusUlke = C.ucusUlkeleri(D.ucus, S.havayolu);
    if (S.kalkis) {

      var d = {};
      C.ucusYaylari(D.ucus, S.havayolu, S.kalkis).forEach(function (y) { d[C.ulkeAnahtari(y.ulke)] = y.ulke; });
      S.ucusUlke = { dogrudan: d, aktarmali: S.ucusUlke.aktarmali };
    }
    S.ucusKalkis = {};
    C.kalkisIlleri(D.ucus, S.havayolu).forEach(function (il) { S.ucusKalkis[il] = 1; });
  }

  function seciliHavayolu() {
    return S.havayolu ? D.ucus.havayollari.filter(function (h) { return h.anahtar === S.havayolu; })[0] || null : null;
  }

  function seciliVarislar() {
    var l = C.varisNoktalari(D.ucus, S.havayolu);
    if (!S.kalkis) return l;
    return l.filter(function (p) { return p.havayollari.some(function (y) { return y.kalkislar.some(function (k) { return k.il === S.kalkis; }); }); });
  }

  function ucusSecimCiz() {
    var b = $('ucus-secim');
    if (!b) return;
    b.hidden = S.mod !== 'ucus' || !D || !D.ucus.havayollari.length;
    if (b.hidden) return;
    var h = seciliHavayolu();
    ekle(temizle($('ucus-secim-metin')), [el('span', { class: 'ucus-secim-ana', text: h ? h.ad : 'Tüm havayolları' }),
      S.kalkis ? el('span', { class: 'ucus-secim-ayrac', text: ' · ' }) : null,
      S.kalkis ? el('span', { class: 'ucus-secim-alt', text: S.kalkis + C.ayrilmaEki(S.kalkis) }) : null]);
    b.setAttribute('aria-expanded', !$('harita-sayfa').hidden && S.sayfa === 'ucus' ? 'true' : 'false');
    b.classList.toggle('secili', !!(S.havayolu || S.kalkis));
  }

  function ucusYenile() {
    ucusDurumYenile();
    if (S.harita) S.harita.closePopup();
    ucusSecimCiz();
    ucusCiz();
    stilleriYenile();
    haritaHapGuncelle();
    lejantCiz();
    etiketPlanla();
  }

  function havayoluSec(k) {
    S.havayolu = k || '';
    depoYaz('b2b-havayolu', S.havayolu);
    ucusYenile();
  }

  function kalkisSec(il) {
    S.kalkis = il || '';
    ucusYenile();
  }

  function ozetTarihi() {
    var o = D.rehber.ucus_ozeti;
    if (o && typeof o.kaynak_tarihi === 'string' && /^\d{4}-\d{2}$/.test(o.kaynak_tarihi)) return o.kaynak_tarihi;
    return D.ucus.havayollari.map(function (h) { return h.kaynak_tarihi; }).filter(Boolean).sort().pop() || '';
  }

  function seciliKaynakMetni() {
    var l = S.havayolu ? D.ucus.havayollari.filter(function (h) { return h.anahtar === S.havayolu; }) : D.ucus.havayollari;
    if (l.length === 1) return C.hatKaynakMetni(l[0].kaynak_etiketi, l[0].kaynak_tarihi);
    var t = ozetTarihi();
    var etiketler = {};
    l.forEach(function (h) { var m = C.hatKaynakMetni(h.kaynak_etiketi, '').replace(/^Hat bilgisi: /, ''); etiketler[m] = 1; });
    var e = Object.keys(etiketler);
    return C.hatKaynakMetni(e.length === 1 ? e[0] : '', t);
  }

  function ilMerkezleriKur() {
    S.ilMerkezleri = {};
    var iller = {};
    (D.rehber.sozluk.iller || []).forEach(function (i) { iller[i] = 1; });
    (S.etiketVeri || []).forEach(function (e) {
      if ((e.tur !== 'sehir' && e.tur !== 'il') || !iller[e.ad]) return;
      if (e.enlem < 35.5 || e.enlem > 42.5 || e.boylam < 25.5 || e.boylam > 45) return;
      if (!S.ilMerkezleri[e.ad] || e.tur === 'sehir') S.ilMerkezleri[e.ad] = [e.enlem, e.boylam];
    });
  }

  function ilMerkezi(il) {
    if (S.ilMerkezleri && S.ilMerkezleri[il]) return S.ilMerkezleri[il];
    var lyr = S.ilLayer[il];
    if (lyr && lyr.getBounds) { try { var c = lyr.getBounds().getCenter(); return [c.lat, c.lng]; } catch (e) { return null; } }
    return null;
  }

  function yaylariHesapla() {
    var y = [];
    S.ucusYayYok = false;
    if (!D || S.mod !== 'ucus') return y;
    if (S.havayolu || S.kalkis) {
      y = C.ucusYaylari(D.ucus, S.havayolu, S.kalkis);
      if (!S.kalkis && y.length > YAY_SINIRI) { y = []; S.ucusYayYok = true; }
    } else if (D.ucus.hatSayisi) S.ucusYayYok = true;
    return y;
  }

  function ucusCiz() {
    S.ucusEtiket = [];
    S.ucusYay = [];
    var yaylar = yaylariHesapla();
    if (!S.harita || !S.ucusKatmani || !D) return;
    var L = window.L;
    S.ucusKatmani.clearLayers();
    if (S.mod !== 'ucus') { if (S.harita.hasLayer(S.ucusKatmani)) S.harita.removeLayer(S.ucusKatmani); return; }
    if (!S.harita.hasLayer(S.ucusKatmani)) S.ucusKatmani.addTo(S.harita);
    yaylar.slice().reverse().forEach(function (y) {
      var a = ilMerkezi(y.kalkis_il);
      if (!a) return;
      var w = 1.3 + Math.min(3, Math.log(y.hat) / Math.LN2);
      L.polyline(C.yayNoktalari(a, [y.enlem, y.boylam], 28), { pane: 'ucus', interactive: false, color: HR.secili, weight: w, opacity: 0.78,
        dashArray: y.mevsimlik ? '5 5' : null, lineCap: 'round' }).addTo(S.ucusKatmani);
      S.ucusYay.push({ a: a, y: y });
    });
    var kalkisSay = {};
    C.kalkisSayilari(D.ucus, S.havayolu).forEach(function (x) { kalkisSay[x.il] = x.hat; });
    var varislar = C.varisNoktalari(D.ucus, S.havayolu);
    var ulasilan = null;
    if (S.kalkis) {
      ulasilan = {};
      seciliVarislar().forEach(function (p) { ulasilan[p.anahtar] = 1; });
    }
    varislar.forEach(function (p) {
      var soluk = ulasilan && !ulasilan[p.anahtar];
      L.circleMarker([p.enlem, p.boylam], { pane: 'ucus', interactive: false, radius: soluk ? 3.5 : 4.5, color: HR.beyaz, weight: 1.5,
        fillColor: HR.secili, fillOpacity: soluk ? 0.35 : 1, opacity: soluk ? 0.5 : 1 }).addTo(S.ucusKatmani);
      var hedef = L.circleMarker([p.enlem, p.boylam], { pane: 'ucus', radius: 15, stroke: false, fillColor: HR.secili, fillOpacity: 0.01, bubblingMouseEvents: false });
      hedef.on('click', function () { ipucuGizle(); haritaSayfaAc(false); varisAc(p); });
      if (!dokunmatikMi()) hedef.bindTooltip(function () { return el('span', { text: p.sehir + ' · ' + p.havayollari.length + ' havayolu' }); }, { direction: 'top' });
      hedef.addTo(S.ucusKatmani);
      if (soluk) return;
      var hat = p.havayollari.reduce(function (t, y) { return t + y.kalkislar.length; }, 0);
      S.ucusEtiket.push({ ad: p.sehir, tur: 'sehir', enlem: p.enlem, boylam: p.boylam, min_zoom: 0, oncelik: 1000 + 40 * p.havayollari.length + hat, sinif: 'varis' });
    });

    Object.keys(kalkisSay).forEach(function (il) {
      var m = ilMerkezi(il);
      if (!m) return;
      var sec = S.kalkis === il;
      L.circleMarker(m, { pane: 'ucus', interactive: false, radius: sec ? 7 : 5.5, color: HR.secili, weight: sec ? 3.5 : 2.5, fillColor: HR.beyaz, fillOpacity: 1 }).addTo(S.ucusKatmani);
      var hedef = L.circleMarker(m, { pane: 'ucus', radius: 16, stroke: false, fillColor: HR.secili, fillOpacity: 0.01, bubblingMouseEvents: false });
      hedef.on('click', function () { ipucuGizle(); haritaSayfaAc(false); kalkisSec(sec ? '' : il); });
      if (!dokunmatikMi()) hedef.bindTooltip(function () { return el('span', { text: il + ' · ' + kalkisSay[il] + ' hat · ' + (sec ? 'seçimi kaldır' : 'hatları göster') }); }, { direction: 'top' });
      hedef.addTo(S.ucusKatmani);

      var zorunlu = S.katman === 'tr' || sec;
      S.ucusEtiket.push({ ad: il, tur: 'sehir', enlem: m[0], boylam: m[1], min_zoom: 0, oncelik: (zorunlu ? 3000 : 900) + kalkisSay[il], sinif: 'kalkis', secili: sec, zorunlu: zorunlu });
    });
  }

  function varisAc(p) {
    if (!S.harita) return;
    var tr = C.ulkeAnahtari(p.ulke) === 'turkiye';
    var icerik = el('div', { class: 'varis-kart' },
      el('p', { class: 'varis-sehir', text: p.sehir }),
      el('p', { class: 'dipnot', text: p.ulke }),
      el('ul', { class: 'varis-liste' }, p.havayollari.map(function (y) { return el('li', { text: C.varisSatiri(y) }); })),
      tr ? null : el('button', { type: 'button', class: 'metin-dug ufak varis-dug', on: { click: function () {
        S.harita.closePopup(); bolgeAc({ tur: 'ulke', ad: p.ulke });
      } } }, p.ulke + ' paneli', ikon('ileri')));
    var dar = telefonMu();
    var pay = haritaPayi();
    window.L.popup({ className: 'varis-popup', maxWidth: dar ? 260 : 300, minWidth: 180,
      autoPanPaddingTopLeft: [16, pay.ust], autoPanPaddingBottomRight: [16, pay.alt] })
      .setLatLng([p.enlem, p.boylam]).setContent(icerik).openOn(S.harita);
  }

  function desenKur() {
    var svg = S.svg && S.svg._container;
    if (!svg || svg.querySelector('#desen-bolgesel')) return;
    function o(ad, n) { var e = document.createElementNS(NS, ad); Object.keys(n).forEach(function (k) { e.setAttribute(k, n[k]); }); return e; }
    var defs = o('defs', {});

    var p = o('pattern', { id: 'desen-bolgesel', patternUnits: 'userSpaceOnUse', width: '7', height: '7', patternTransform: 'rotate(45)' });
    p.appendChild(o('rect', { width: '7', height: '7', fill: HR.kara }));
    p.appendChild(o('rect', { width: '2.2', height: '7', fill: TONLAR[1] }));
    defs.appendChild(p);
    var n = o('pattern', { id: 'desen-aktarmali', patternUnits: 'userSpaceOnUse', width: '6', height: '6' });
    n.appendChild(o('rect', { width: '6', height: '6', fill: HR.kara }));
    n.appendChild(o('circle', { cx: '3', cy: '3', r: '1.3', fill: TONLAR[2] }));
    defs.appendChild(n);
    svg.insertBefore(defs, svg.firstChild);
  }

  function stilleriYenile() {
    if (S.ilKatmani) S.ilKatmani.setStyle(ilStil);
    if (S.dunyaKatmani) S.dunyaKatmani.setStyle(ulkeStil);
  }

  function ilDolgusu(ad) {
    if (S.mod === 'ofis') {
      var s = S.ilSay[ad], b = C.tonBasamagi(s ? s.burada : 0, C.IL_ESIKLERI);
      return b >= 0 ? TONLAR[b] : null;
    }
    if (S.mod === 'hizmet') {
      var h = C.hizmetDurumu(S.hizIl, ad), t = C.tonBasamagi(h.hizmet, C.IL_ESIKLERI);
      return t >= 0 ? TONLAR[t] : (h.bolgesel ? DESEN : null);
    }
    if (S.kalkis === ad) return TONLAR[3];
    return S.ucusKalkis && S.ucusKalkis[ad] ? HR.kalkis : null;
  }

  function ilStil(ft) {
    var ad = ilKanonik(ft.properties.name);
    var dolgu = ilDolgusu(ad);
    var secili = S.seciliBolge && S.seciliBolge.tur === 'il' && S.seciliBolge.ad === ad;
    if (secili) return { stroke: true, color: HR.cerceve, weight: 2.5, opacity: 1, fillColor: dolgu || HR.kara, fillOpacity: 1 };
    return { stroke: true, color: dolgu && dolgu.indexOf('url(') !== 0 ? HR.il_sinir : HR.sinir, weight: 0.8, opacity: 1, fillColor: dolgu || HR.kara, fillOpacity: 1 };
  }

  function ulkeDolgusu(k) {
    if (S.mod === 'ucus') {
      if (S.ucusUlke && S.ucusUlke.dogrudan[k] && k !== 'turkiye') return HR.ucus;
      if (S.havayolu && S.ucusUlke && S.ucusUlke.aktarmali[k]) return DESEN_AKTARMALI;
      return null;
    }
    if (S.katman !== 'dunya') return null;
    if (S.mod === 'ofis') {
      var o = S.ofisUlke[k], b = C.tonBasamagi(o ? o.sayi : 0, C.ULKE_ESIKLERI);
      return b >= 0 ? TONLAR[b] : null;
    }
    var h = C.hizmetDurumu(S.hizUlke, k), t = C.tonBasamagi(h.hizmet, C.ULKE_ESIKLERI);
    return t >= 0 ? TONLAR[t] : (h.bolgesel ? DESEN : null);
  }

  function ulkeStil(ft) {
    var k = C.ulkeAnahtari(ulkeAdi(ft));
    var dolgu = ulkeDolgusu(k);
    var secili = S.seciliBolge && S.seciliBolge.tur === 'ulke' && C.ulkeAnahtari(S.seciliBolge.ad) === k;
    return { stroke: true, color: secili ? HR.cerceve : HR.sinir, weight: secili ? 2.5 : 0.7, opacity: 1, fillColor: dolgu || HR.kara, fillOpacity: 1 };
  }

  function bolgeSayimi(bolge) {
    var k = bolge.tur + ':' + bolge.ad;
    if (!S.ozetOnbellek[k]) S.ozetOnbellek[k] = C.bolgeSayimi(S.gorunur, bolge);
    return S.ozetOnbellek[k];
  }

  function bolgeIpucu(bolge) {
    var ad = bolge.ad;
    if (S.mod === 'ucus') {
      if (bolge.tur === 'il') { var n = C.ilUcuslari(D.ucus, ad).length; return ad + (n ? ' · ' + n + ' havayolu buradan uçuyor' : ''); }
      var u = C.ulkeUcuslari(D.ucus, ad);
      return ad + (u.dogrudan.length ? ' · ' + u.dogrudan.length + ' havayolu uçuyor' : (u.aktarmali.length ? ' · yalnız aktarmalı' : ''));
    }
    var s = bolgeSayimi(bolge), p = [];
    var ofis = s.burada.length ? s.burada.length + ' firmanın ' + (bolge.tur === 'ulke' ? 'ofisi ya da şubesi' : 'ofisi') + ' burada' : '';
    var hiz = s.hizmet ? s.hizmet + ' firma hizmet veriyor' : '';
    if (S.mod === 'ofis') p = [ofis, hiz];
    else p = [hiz || 'hizmet veren firma yok', s.bolgesel.length ? s.bolgesel.length + ' bölgesel' : ''];
    p = p.filter(Boolean);
    return ad + (p.length ? ' · ' + p.join(' · ') : '');
  }

  function ilKatmaniKur() {
    var L = window.L;
    S.ilLayer = {};
    S.ilKatmani = L.geoJSON(S.ilVeri, {
      renderer: S.svg,
      style: ilStil,
      onEachFeature: function (ft, katman) {
        var ad = ilKanonik(ft.properties.name);
        S.ilLayer[ad] = katman;

        if (!dokunmatikMi()) katman.bindTooltip(function () { return el('span', { text: bolgeIpucu({ tur: 'il', ad: ad }) }); }, { sticky: true, direction: 'top' });
        katman.on({
          mouseover: function () { katman.setStyle({ weight: 2, color: HR.cerceve, opacity: 0.7 }); },
          mouseout: function () { S.ilKatmani.resetStyle(katman); },
          click: function () { ipucuGizle(); bolgeAc({ tur: 'il', ad: ad }); }
        });
      }
    });
    if (S.katman === 'tr') {
      S.ilKatmani.addTo(S.harita);
      if (S.dunyaKatmani) S.dunyaKatmani.bringToBack();
    }
    desenKur();
    if (S.mod === 'ucus') ucusCiz();
    haritaHapGuncelle();
    etiketPlanla();
  }

  function dunyaKatmaniKur() {
    var L = window.L;
    S.ulkeLayer = {};
    S.dunyaKatmani = L.geoJSON(S.dunyaVeri, {
      renderer: S.svg,
      style: ulkeStil,
      onEachFeature: function (ft, katman) {
        var ad = ulkeAdi(ft);
        var k = C.ulkeAnahtari(ad);
        if (!ad) return;
        S.ulkeLayer[k] = katman;
        if (!dokunmatikMi()) katman.bindTooltip(function () {
          if (k === 'turkiye') return el('span', { text: S.katman === 'tr' ? ad : ad + ' · iller için dokunun' });
          return el('span', { text: bolgeIpucu({ tur: 'ulke', ad: ad }) });
        }, { sticky: true, direction: 'top' });
        katman.on({
          mouseover: function () { katman.setStyle({ weight: 1.6, color: HR.cerceve, opacity: 0.7 }); },
          mouseout: function () { S.dunyaKatmani.resetStyle(katman); },
          click: function () {
            if (k === 'turkiye') { if (S.katman !== 'tr') katmanSec('tr'); return; }
            bolgeAc({ tur: 'ulke', ad: ad });
          }
        });
      }
    }).addTo(S.harita);
    S.dunyaKatmani.bringToBack();
    desenKur();
    etiketPlanla();
  }

  function katmanSec(k, sonra) {
    S.katman = k === 'dunya' ? 'dunya' : 'tr';
    Array.prototype.forEach.call(document.querySelectorAll('[data-katman]'), function (b) { b.setAttribute('aria-pressed', b.dataset.katman === S.katman ? 'true' : 'false'); });
    if (!S.harita) { haritaHapGuncelle(); lejantCiz(); return; }
    isaretleriKur();
    if (S.katman === 'dunya') {
      if (S.ilKatmani && S.harita.hasLayer(S.ilKatmani)) S.harita.removeLayer(S.ilKatmani);
      if (sonra) sonra(); else S.harita.setView([30, 20], 2);
    } else {
      if (S.ilKatmani && !S.harita.hasLayer(S.ilKatmani)) S.ilKatmani.addTo(S.harita);
      if (S.dunyaKatmani) S.dunyaKatmani.bringToBack();
      if (sonra) sonra(); else ilkGorunum();
    }
    if (S.mod === 'ucus') ucusCiz();
    stilleriYenile();
    haritaHapGuncelle();
    lejantCiz();
    etiketPlanla();
  }

  function bolgeyeGit(bolge) {
    if (!S.harita) return;
    var hedefKatman = bolge.tur === 'il' ? 'tr' : 'dunya';
    var git = function () {
      var lyr = bolge.tur === 'il' ? S.ilLayer[bolge.ad] : S.ulkeLayer[C.ulkeAnahtari(bolge.ad)];
      if (!lyr || !lyr.getBounds) return;
      var opt = telefonMu() || S.harita.getSize().x < 1080
        ? { paddingTopLeft: [16, 16], paddingBottomRight: [16, 96] }
        : { paddingTopLeft: [40, 40], paddingBottomRight: [520, 40] };
      opt.maxZoom = bolge.tur === 'il' ? 8 : 6;

      if (S.harita._animatingZoom) { S.harita.once('zoomend', function () { git(); }); return; }
      try { S.harita.fitBounds(lyr.getBounds(), opt); } catch (e) {   }
    };
    if (S.katman !== hedefKatman) katmanSec(hedefKatman, git); else git();
  }

  function pinIkonu(f) {
    var d = D.durumlar[f.id];
    var ad = C.pinIkonAdi(f);
    if (C.PIN_IKONLARI.indexOf(ad) < 0) ad = 'sehir-turu';
    var html = '<svg class="ik" aria-hidden="true"><use href="#i-' + ad + '"></use></svg>' +
      (d.oncelik ? '<span class="yildiz"><svg class="ik" aria-hidden="true"><use href="#i-yildiz"></use></svg></span>' : '');
    return window.L.divIcon({ className: 'pin' + (d.oncelik ? ' oncelikli' : ''), html: html, iconSize: [32, 32], iconAnchor: [16, 16] });
  }

  function haritaGuncelle() {
    if (!D) return;
    etiketPlanla();
    S.ozetOnbellek = {};
    S.ilSay = C.bolgeSayilari(S.gorunur, 'il');
    S.ofisUlke = C.ofisSayilari(S.gorunur);
    S.hizIl = C.hizmetSayilari(S.gorunur, 'il');
    S.hizUlke = C.hizmetSayilari(S.gorunur, 'ulke');
    haritaHapGuncelle();
    lejantCiz();
    if (!S.harita) return;
    isaretleriKur();
    stilleriYenile();
  }

  function olcekSeridi(esikler) {
    return el('span', { class: 'lejant-olcek' }, el('span', { class: 'dipnot', text: '1' }),
      el('span', { class: 'olcek', 'aria-hidden': 'true' }, TONLAR.map(function (t, i) { return el('span', { class: 'ton-' + i }); })),
      el('span', { class: 'dipnot', text: esikler[esikler.length - 1] + '+' }));
  }

  function lejantCiz() {
    var kap = $('harita-lejant');
    if (!kap || !D) return;
    temizle(kap);
    if (S.mod === 'ucus') {
      if (!D.ucus.havayollari.length) { ekle(kap, el('p', { class: 'lejant-baslik', text: 'Hat bilgisi henüz yok' })); return; }
      var h = seciliHavayolu();
      var l = h ? [h] : D.ucus.havayollari;
      var hat = 0;
      l.forEach(function (x) { x.hatlar.forEach(function (t) { if (!S.kalkis || t.kalkis_il === S.kalkis) hat++; }); });
      var akt = h && S.ucusUlke ? Object.keys(S.ucusUlke.aktarmali).length : 0;
      var cizgi = S.ucusYay.length > 0;
      var mevsim = cizgi && S.ucusYay.some(function (x) { return x.y.mevsimlik; });
      var bas = (h ? h.ad : l.length + ' havayolu') + (S.kalkis ? ' · ' + S.kalkis + C.ayrilmaEki(S.kalkis) : '') + ' · ' +
        (hat ? hat + ' aktarmasız hat' : 'aktarmasız hat yok');
      function oge(sinif, metin, tur) { return [el('span', { class: (tur || 'lejant-kutu') + ' ' + sinif, 'aria-hidden': 'true' }), el('span', { text: metin })]; }
      ekle(kap, [
        el('p', { class: 'lejant-baslik', text: bas }),
        el('p', { class: 'lejant-satir' },
          hat ? oge('kalkis', 'kalkış', 'lejant-nokta') : null,
          hat ? oge('varis', 'varış', 'lejant-nokta') : null,
          cizgi ? oge('', 'hat', 'lejant-cizgi') : null,
          mevsim ? oge('kesik', 'mevsimlik', 'lejant-cizgi') : null,
          hat && S.katman === 'tr' ? oge('kalkis-ili', 'kalkış ili') : null,
          hat ? oge('ucus', 'uçulan ülke') : null,
          akt ? oge('aktarmali-desen', 'aktarmalı') : null),
        S.ucusYayYok ? el('p', { class: 'lejant-ipucu', text: S.havayolu ? 'Hatlar için bir kalkış noktasına dokun' : 'Hatlar için havayolu seç ya da kalkış noktasına dokun' }) : null,
        el('p', { class: 'lejant-kaynak', text: seciliKaynakMetni() })
      ]);
      return;
    }
    var esik = S.katman === 'tr' ? C.IL_ESIKLERI : C.ULKE_ESIKLERI;
    var baslik = S.mod === 'ofis' ? (S.katman === 'tr' ? 'Ofisi olan firma' : 'Ofisi ya da şubesi olan firma')
      : C.hizmetLejantBasligi(S.filtre.hizmetler, hizmetAdlari());
    ekle(kap, [el('p', { class: 'lejant-baslik', text: baslik }),
      el('p', { class: 'lejant-satir' }, olcekSeridi(esik),
        S.mod === 'hizmet' ? [el('span', { class: 'lejant-kutu desen', 'aria-hidden': 'true' }), el('span', { text: 'yalnız bölgesel' })] : null)]);
  }

  function ilListesi() {
    return Object.keys(S.ilSay).filter(function (k) { return S.ilSay[k].burada > 0; })
      .sort(function (a, b) { return S.ilSay[b].burada - S.ilSay[a].burada || C.katla(a).localeCompare(C.katla(b)); });
  }
  function ofisUlkeListesi() {
    return Object.keys(S.ofisUlke).filter(function (k) { return k !== 'turkiye'; }).map(function (k) { return S.ofisUlke[k]; })
      .sort(function (a, b) { return b.sayi - a.sayi || C.katla(a.ad).localeCompare(C.katla(b.ad)); });
  }
  function hizmetListesi(hs, turkiyeHaric) {
    return Object.keys(hs.sayilar).filter(function (k) { return hs.sayilar[k].hizmet > 0 && !(turkiyeHaric && k === 'turkiye'); })
      .map(function (k) { return hs.sayilar[k]; })
      .sort(function (a, b) { return b.hizmet - a.hizmet || C.katla(a.ad).localeCompare(C.katla(b.ad)); });
  }
  function ucusUlkeListesi() {
    var g = {}, l = [];
    seciliVarislar().forEach(function (p) {
      var k = C.ulkeAnahtari(p.ulke);
      if (!g[k]) { g[k] = { ad: p.ulke, sayi: 0 }; l.push(g[k]); }
      g[k].sayi++;
    });
    return l.sort(function (a, b) { return b.sayi - a.sayi || C.katla(a.ad).localeCompare(C.katla(b.ad)); });
  }

  function haritaHapGuncelle() {
    if (!D) return;
    var m = $('harita-hap-metin');
    if (S.mod === 'ucus') {
      var n = seciliVarislar().length;
      m.textContent = n ? n + ' varış noktası' : (D.ucus.havayollari.length ? 'Aktarmasız hat yok' : 'Hat bilgisi henüz yok');
    } else if (S.mod === 'hizmet') {
      m.textContent = S.katman === 'dunya' ? hizmetListesi(S.hizUlke, true).length + ' ülkede hizmet' : hizmetListesi(S.hizIl).length + ' ilde hizmet';
    } else if (S.katman === 'dunya') {
      m.textContent = ofisUlkeListesi().length + ' ülkede ofis';
    } else {
      var konumlu = S.gorunur.filter(turkiyedeMi).length;
      m.textContent = ilListesi().length + ' il · ' + konumlu + ' firma haritada';
    }
    if (!$('harita-sayfa').hidden) haritaSayfaCiz();
  }

  function bolgeListesi(l, tur, sayi) {
    return el('ul', { class: 'bolge-liste' }, l.map(function (x) {
      return el('li', null, el('button', { type: 'button', on: { click: function () { haritaSayfaAc(false); bolgeAc({ tur: tur, ad: x.ad }); } } },
        el('span', { class: 'ad', text: x.ad }), el('span', { class: 'say', text: String(sayi(x)) })));
    }));
  }

  function olcekKutusu(metin, esikler) {
    return el('div', { class: 'olcek-kap' }, el('p', { class: 'dipnot', text: metin }),
      el('div', { class: 'olcek', 'aria-hidden': 'true' }, TONLAR.map(function (t, i) { return el('span', { class: 'ton-' + i }); })),
      el('div', { class: 'olcek-et dipnot' }, el('span', { text: '1' }), el('span', { text: esikler[esikler.length - 1] + ' ve üstü' })));
  }

  function ucusSayfaCiz(ic, baslik) {
    baslik.textContent = 'Havayolu ve kalkış';
    var hatli = D.ucus.havayollari.filter(function (h) { return h.hatlar.length; });
    var hatsiz = D.ucus.havayollari.filter(function (h) { return !h.hatlar.length; });
    function satir(tur, anahtar, ad, sag, soluk) {
      var sec = (tur === 'havayolu' ? S.havayolu : S.kalkis) === anahtar;
      var oz = { type: 'button', class: 'secim-satir' + (soluk ? ' soluk' : ''), 'aria-pressed': sec ? 'true' : 'false', dataset: {},
        on: { click: function () {
          if (tur === 'havayolu') havayoluSec(anahtar); else kalkisSec(anahtar);
          if (telefonMu()) haritaSayfaAc(false);
        } } };
      oz.dataset[tur] = anahtar;
      return el('li', null, el('button', oz, el('span', { class: 'ad', text: ad }), sag ? el('span', { class: 'say', text: sag }) : null,
        ikon('tik', 'tik')));
    }
    ekle(ic, el('p', { class: 'alt-et sayfa-et', text: 'Havayolu' }));
    ekle(ic, el('ul', { class: 'bolge-liste secim-liste' }, [satir('havayolu', '', 'Tüm havayolları', D.ucus.hatSayisi + ' hat')]
      .concat(hatli.map(function (h) { return satir('havayolu', h.anahtar, h.ad, h.hatlar.length + ' hat'); }))));
    if (hatsiz.length) {
      ekle(ic, el('p', { class: 'alt-et sayfa-et', text: 'Yalnız aktarmalı ağ' }));
      ekle(ic, el('p', { class: 'dipnot olcek-kap', text: 'Türkiye\'den aktarmasız seferi kayıtlı değil; seçilince uçtuğu ülkeler noktalı görünür.' }));
      ekle(ic, el('ul', { class: 'bolge-liste secim-liste' }, hatsiz.map(function (h) { return satir('havayolu', h.anahtar, h.ad, 'aktarmalı', true); })));
    }
    var kal = C.kalkisSayilari(D.ucus, S.havayolu);
    if (kal.length > 1) {
      ekle(ic, el('p', { class: 'alt-et sayfa-et', text: 'Kalkış noktası' }));
      ekle(ic, el('ul', { class: 'bolge-liste secim-liste' }, [satir('kalkis', '', 'Hepsi', '')]
        .concat(kal.map(function (x) { return satir('kalkis', x.il, x.il, x.hat + ' hat'); }))));
    }
    ekle(ic, el('p', { class: 'dipnot olcek-kap sayfa-kaynak', text: seciliKaynakMetni() }));
  }

  function haritaSayfaCiz() {
    var ic = temizle($('harita-sayfa-icerik'));
    var baslik = $('harita-sayfa-baslik');
    if (S.mod === 'ucus' && S.sayfa === 'ucus') { ucusSayfaCiz(ic, baslik); return; }
    if (S.mod === 'ucus') {
      var ul = ucusUlkeListesi();
      ul = ul.filter(function (u) { return C.ulkeAnahtari(u.ad) !== 'turkiye'; });
      baslik.textContent = 'Uçulan ülke (' + ul.length + ')';
      if (!ul.length) {
        ekle(ic, D.ucus.havayollari.length ? bosDurum('Aktarmasız hat yok', 'Bu havayolunun Türkiye\'den aktarmasız hattı kayıtlı değil.', 'ucak')
          : bosDurum('Hat bilgisi henüz yok', 'Havayollarının hatları eklenince burada görünür.', 'ucak'));
        return;
      }
      ekle(ic, el('p', { class: 'dipnot olcek-kap', text: 'Varış şehri sayısı · ' + seciliKaynakMetni() }));
      ekle(ic, bolgeListesi(ul, 'ulke', function (x) { return x.sayi; }));
      return;
    }
    if (S.mod === 'hizmet') {
      var dunya = S.katman === 'dunya';
      var hl = dunya ? hizmetListesi(S.hizUlke, true) : hizmetListesi(S.hizIl);
      baslik.textContent = (dunya ? 'Hizmet verilen ülke (' : 'Hizmet verilen il (') + hl.length + ')';
      ekle(ic, olcekKutusu('Doğrudan hizmet veren firma sayısı', dunya ? C.ULKE_ESIKLERI : C.IL_ESIKLERI));
      var genel = dunya ? S.hizUlke.genel : S.hizIl.genel;
      if (genel) ekle(ic, el('p', { class: 'dipnot olcek-kap', text: 'Taralı yerler: yalnız bölgesel kapsam (' + genel + ' firma ' + (dunya ? 'bütün dünyaya' : 'bütün Türkiye\'ye') + ' hizmet veriyor).' }));
      ekle(ic, bolgeListesi(hl, dunya ? 'ulke' : 'il', function (x) { return x.hizmet; }));
      return;
    }
    if (S.katman === 'dunya') {
      var ol = ofisUlkeListesi();
      baslik.textContent = 'Ofisi olan ülke (' + ol.length + ')';
      ekle(ic, olcekKutusu('Ofisi ya da şubesi olan firma sayısı', C.ULKE_ESIKLERI));
      ekle(ic, bolgeListesi(ol, 'ulke', function (x) { return x.sayi; }));
      return;
    }
    var il = ilListesi();
    baslik.textContent = 'Firması olan il (' + il.length + ')';
    ekle(ic, bolgeListesi(il.map(function (ad) { return { ad: ad }; }), 'il', function (x) { return S.ilSay[x.ad].burada; }));
    var konumsuz = S.gorunur.length - S.gorunur.filter(C.konumluMu).length;
    if (konumsuz > 0) {
      ekle(ic, el('button', { type: 'button', class: 'metin-dug', on: { click: function () {
        haritaSayfaAc(false); S.filtre.konumsuz = true; uygula(); ekranGoster('liste');
      } } }, konumsuz + ' firma haritada yok, listede gör', ikon('ileri')));
    }
  }

  function haritaSayfaAc(ac, sayfa) {
    var s = $('harita-sayfa'), h = $('harita-hap');
    if (!s) return;
    if (ac) {
      var hedef = sayfa === 'ucus' ? 'ucus' : 'bolge';
      var yeni = s.hidden || S.sayfa !== hedef;
      S.sayfa = hedef;
      haritaSayfaCiz();
      if (yeni) $('harita-sayfa-icerik').scrollTop = 0;
      ipucuGizle();
    }
    var degisti = s.hidden === !!ac;
    s.hidden = !ac;
    h.setAttribute('aria-expanded', ac && S.sayfa === 'bolge' ? 'true' : 'false');
    ucusSecimCiz();
    if (degisti) etiketPlanla();
  }

  var olcuBaglam = null, olcuOnbellek = {};
  function yaziGenisligi(tur, ad) {
    var k = tur + '|' + ad;
    if (olcuOnbellek[k]) return olcuOnbellek[k];
    var y = ETIKET_YAZI[tur], w = 0;
    try {
      if (!olcuBaglam) olcuBaglam = document.createElement('canvas').getContext('2d');
      olcuBaglam.font = y.font;
      w = olcuBaglam.measureText(ad).width;
    } catch (e) { w = 0; }
    if (!w) w = ad.length * y.boyut * 0.6;
    w = Math.ceil(w * 1.04 + y.aralik * y.boyut * ad.length + 2);
    olcuOnbellek[k] = w;
    return w;
  }

  var ENGEL_SECICI = '.harita-ust-satir > *, .secili-filtreler > *, .harita-ipucu, .harita-lejant, .harita-hap, .harita-sayfa, .cekmece, .leaflet-control-zoom, ' +
    '.leaflet-control-attribution, .leaflet-marker-pane .leaflet-marker-icon, .leaflet-popup';

  var KONUMLAR = ['sag', 'sol', 'ust', 'alt'];
  function etiketAnahtari(e) { return e.tur + '|' + (e.sinif || '') + (e.secili ? '+' : '') + '|' + e.ad + '|' + e.enlem + '|' + e.boylam; }

  function etiketIsareti(e, k) {
    var yazi = el('span', { class: 'etiket-yazi', text: e.ad, 'aria-hidden': 'true' });
    var sinif = 'etiket etiket-' + e.tur + (e.sinif ? ' etiket-' + e.sinif : '') + (e.secili ? ' etiket-secili' : '') +
      (e.sinif === 'varis' || e.sinif === 'kalkis' ? ' etiket-k-' + KONUMLAR[k || 0] : '');
    var ic = window.L.divIcon({ className: sinif, html: yazi, iconSize: null, iconAnchor: null });
    return window.L.marker([e.enlem, e.boylam], { icon: ic, interactive: false, keyboard: false, pane: 'etiket' });
  }

  function etiketPlanla() {
    if (!S.harita) return;
    clearTimeout(etiketPlanla.z);
    etiketPlanla.z = setTimeout(etiketCiz, 20);
  }

  function etiketKutulari(e, p) {
    var y = ETIKET_YAZI[e.tur], w = yaziGenisligi(e.tur, e.ad);
    if (e.tur === 'rozet') { var rw = w + y.ic; return { x: p.x - rw / 2, y: p.y - y.h / 2, w: rw, h: y.h }; }
    if (e.sinif === 'varis' || e.sinif === 'kalkis') {
      var r = e.secili ? 11 : 8;
      return [{ x: p.x + r, y: p.y - y.h / 2, w: w, h: y.h }, { x: p.x - r - w, y: p.y - y.h / 2, w: w, h: y.h },
        { x: p.x - w / 2, y: p.y - r - y.h, w: w, h: y.h }, { x: p.x - w / 2, y: p.y + r, w: w, h: y.h }];
    }
    return y.nokta ? { x: p.x - 4, y: p.y - y.h / 2, w: w + y.nokta, h: y.h } : { x: p.x - w / 2, y: p.y - y.h / 2, w: w, h: y.h };
  }

  function ulkeGenisligi(ad) {
    var k = C.ulkeAnahtari(ad), lyr = S.ulkeLayer[k];
    if (!lyr || !lyr.getBounds) return Infinity;
    if (!S.ulkeSinir) S.ulkeSinir = {};
    var b = S.ulkeSinir[k] || (S.ulkeSinir[k] = lyr.getBounds());
    return Math.abs(S.harita.latLngToContainerPoint(b.getNorthEast()).x - S.harita.latLngToContainerPoint(b.getSouthWest()).x);
  }

  function ilEtiketi(e) {
    if (S.katman !== 'tr' || (S.mod !== 'hizmet' && S.mod !== 'ofis') || (e.tur !== 'sehir' && e.tur !== 'il')) return e;
    if (!D.ilKume[e.ad] || e.enlem < 35.5 || e.enlem > 42.5 || e.boylam < 25.5 || e.boylam > 45) return e;
    var x = S.mod === 'hizmet' ? S.hizIl.sayilar[e.ad] : S.ilSay[e.ad];
    var n = x ? (S.mod === 'hizmet' ? x.hizmet : x.burada) : 0;
    if (!n) return e;
    return { ad: e.ad, tur: e.tur, enlem: e.enlem, boylam: e.boylam, oncelik: e.oncelik + 40 + Math.min(n, 60),
      min_zoom: n >= 20 ? Math.min(e.min_zoom, 4) : (n >= 5 ? Math.min(e.min_zoom, 5) : e.min_zoom) };
  }

  function kenarRozetleri(serbest) {
    var g = {}, l = [];
    function icinde(p) { return p.x >= serbest.x && p.x <= serbest.x + serbest.w && p.y >= serbest.y && p.y <= serbest.y + serbest.h; }
    S.ucusYay.forEach(function (x) {
      if (icinde(S.harita.latLngToContainerPoint([x.y.enlem, x.y.boylam]))) return;
      var nok = C.yayNoktalari(x.a, [x.y.enlem, x.y.boylam], 28), onceki = null, cikis = null;
      for (var i = 0; i < nok.length; i++) {
        var p = S.harita.latLngToContainerPoint(nok[i]);
        if (!icinde(p)) { cikis = onceki; break; }
        onceki = p;
      }
      if (!cikis) return;
      var k = C.ulkeAnahtari(x.y.ulke);
      if (!g[k]) { g[k] = { ulke: x.y.ulke, hat: 0, x: 0, y: 0, n: 0 }; l.push(g[k]); }
      g[k].hat += x.y.hat; g[k].x += cikis.x; g[k].y += cikis.y; g[k].n++;
    });
    var y = ETIKET_YAZI.rozet;
    return l.map(function (r) {
      var ad = r.ulke + ' · ' + r.hat + ' hat', w = yaziGenisligi('rozet', ad) + y.ic;
      var px = Math.max(serbest.x + w / 2 + 6, Math.min(serbest.x + serbest.w - w / 2 - 6, r.x / r.n));
      var py = Math.max(serbest.y + y.h / 2 + 6, Math.min(serbest.y + serbest.h - y.h / 2 - 6, r.y / r.n));
      var ll = S.harita.containerPointToLatLng([px, py]);
      return { ad: ad, tur: 'rozet', enlem: ll.lat, boylam: ll.lng, min_zoom: 0, oncelik: 2500 + r.hat };
    });
  }

  function etiketCiz() {
    if (!S.harita || !S.etiketKatmani || !D) return;
    var harita = S.harita, z = harita.getZoom(), boyut = harita.getSize();
    var kok = harita.getContainer().getBoundingClientRect();
    var engeller = Array.prototype.map.call(document.querySelectorAll(ENGEL_SECICI), function (e) {
      if (e.hidden || !e.getClientRects().length) return null;
      var r = e.getBoundingClientRect();
      return r.width && r.height ? { x: r.left - kok.left, y: r.top - kok.top, w: r.width, h: r.height } : null;
    });
    var adaylar = [], gor = {};
    if (S.mod === 'ucus') {
      (S.ucusEtiket || []).forEach(function (e) {
        var k = C.katla(e.ad);
        if (gor[k]) return;
        gor[k] = 1;
        adaylar.push(e);
      });
      if (S.ucusYay.length) {
        var pay = haritaPayi();
        adaylar = adaylar.concat(kenarRozetleri({ x: 0, y: pay.ust, w: boyut.x, h: Math.max(0, boyut.y - pay.ust - pay.alt) }));
      }
    }
    var ulkeOnde = S.mod !== 'ucus';
    (S.etiketVeri || []).forEach(function (e) {
      if (e.tur === 'il' && S.katman !== 'tr') return;
      if (e.tur === 'ulke' && S.katman === 'tr' && C.ulkeAnahtari(e.ad) === 'turkiye') return;
      if ((e.tur === 'sehir' || e.tur === 'il') && gor[C.katla(e.ad)]) return;
      e = ilEtiketi(e);
      if (e.min_zoom > z + 0.001) return;
      if (e.tur === 'ulke') {
        if (yaziGenisligi('ulke', e.ad) > 1.6 * ulkeGenisligi(e.ad) + 12) return;
        if (ulkeOnde) e = { ad: e.ad, tur: e.tur, enlem: e.enlem, boylam: e.boylam, min_zoom: e.min_zoom, oncelik: e.oncelik + 40 };
      }
      adaylar.push(e);
    });
    var sirali = C.etiketSirala(adaylar);
    var kutular = sirali.map(function (e) {
      var p = harita.latLngToContainerPoint([e.enlem, e.boylam]);
      if (p.x < -80 || p.y < -40 || p.x > boyut.x + 80 || p.y > boyut.y + 40) return null;
      return etiketKutulari(e, p);
    });
    var secilen = C.etiketYerlestirKonumlu(kutular, 4, { x: 2, y: 2, w: boyut.x - 4, h: boyut.y - 4 }, engeller);
    var yeni = {}, yerlesen = {};
    secilen.forEach(function (x) { var e = sirali[x.i]; yeni[etiketAnahtari(e) + '|' + x.k] = { e: e, k: x.k }; yerlesen[x.i] = 1; });
    Object.keys(S.etiketIsaret).forEach(function (k) { if (!yeni[k] && S.etiketKatmani.hasLayer(S.etiketIsaret[k])) S.etiketKatmani.removeLayer(S.etiketIsaret[k]); });
    Object.keys(yeni).forEach(function (k) {
      if (!S.etiketIsaret[k]) S.etiketIsaret[k] = etiketIsareti(yeni[k].e, yeni[k].k);
      else S.etiketIsaret[k].setLatLng([yeni[k].e.enlem, yeni[k].e.boylam]);
      if (!S.etiketKatmani.hasLayer(S.etiketIsaret[k])) S.etiketKatmani.addLayer(S.etiketIsaret[k]);
    });

    var gizli = { kalkis: 0, varis: 0 };
    sirali.forEach(function (e, i) {
      if (yerlesen[i] || (e.sinif !== 'kalkis' && e.sinif !== 'varis') || (e.sinif === 'kalkis' && !e.zorunlu)) return;
      var p = harita.latLngToContainerPoint([e.enlem, e.boylam]);
      if (p.x < 2 || p.y < 2 || p.x > boyut.x - 2 || p.y > boyut.y - 2) return;
      if (engeller.some(function (b) { return b && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h; })) return;
      gizli[e.sinif]++;
    });
    var kap = harita.getContainer();
    kap.setAttribute('data-gizli-kalkis', String(gizli.kalkis));
    kap.setAttribute('data-gizli-varis', String(gizli.varis));
    kap.setAttribute('data-yay', String(S.ucusYay.length));
  }

  function cekmeceAc(durum, yigina) {
    var c = $('cekmece');
    if (!S.cekmece) S.oncekiOdak = document.activeElement;
    if (yigina && S.cekmece) S.yigin.push(S.cekmece);
    else if (!yigina) S.yigin = [];
    S.cekmece = durum;
    c.hidden = false;
    document.querySelector('.govde').classList.add('cekmece-acik');
    if (S.gecmis !== 'cekmece') gecmisIt('cekmece');
    cekmeceCiz(false);
    etiketPlanla();
  }

  function cekmeceKapat(gecmisten) {
    if (!S.cekmece) return;
    $('cekmece').hidden = true;
    document.querySelector('.govde').classList.remove('cekmece-acik');
    S.cekmece = null;
    etiketPlanla();
    S.yigin = [];
    if (S.seciliBolge) { S.seciliBolge = null; if (S.ilKatmani) S.ilKatmani.setStyle(ilStil); if (S.dunyaKatmani) S.dunyaKatmani.setStyle(ulkeStil); }
    if (gecmisten !== true && S.gecmis === 'cekmece') gecmisGeriAl();
    if (S.oncekiOdak && S.oncekiOdak.focus && document.body.contains(S.oncekiOdak)) S.oncekiOdak.focus();
  }

  function cekmeceGeri() {
    if (!S.yigin.length) return cekmeceKapat();
    S.cekmece = S.yigin.pop();
    cekmeceCiz(false);
  }

  function seritSolma(serit) {
    var sol = serit.scrollLeft > 2, sag = serit.scrollLeft + serit.clientWidth < serit.scrollWidth - 2;
    serit.classList.toggle('solda', sol);
    serit.classList.toggle('sagda', sag);
  }
  function seritHazirla(serit, onceki) {
    if (onceki) serit.scrollLeft = onceki;
    var b = serit.querySelector('[aria-pressed="true"]');
    if (b && b.dataset.konu) {
      var bas = serit.scrollLeft, son = bas + serit.clientWidth;
      if (b.offsetLeft < bas + 24 || b.offsetLeft + b.offsetWidth > son - 24) serit.scrollLeft = Math.max(0, b.offsetLeft - (serit.clientWidth - b.offsetWidth) / 2);
    }
    seritSolma(serit);
    serit.addEventListener('scroll', function () { seritSolma(serit); }, { passive: true });
  }

  function cekmeceCiz(koru) {
    var ic = $('cekmece-icerik');
    var kaydir = koru ? ic.scrollTop : 0;
    var eskiSerit = koru ? ic.querySelector('.konu-serit') : null;
    var seritSol = eskiSerit ? eskiSerit.scrollLeft : 0;
    var acik = koru ? Array.prototype.map.call(ic.querySelectorAll('details[data-ad]'), function (d) { return d.open ? d.dataset.ad : null; }).filter(Boolean) : [];
    temizle(ic);
    temizle($('cekmece-arac'));
    $('cekmece-geri').hidden = !S.yigin.length;
    var c = $('cekmece');
    c.classList.toggle('firma-modu', S.cekmece.tur === 'firma');
    c.classList.toggle('bolge-modu', S.cekmece.tur !== 'firma');
    if (S.cekmece.tur === 'firma') {
      var f = D.firmaById[S.cekmece.id];
      if (!f) { ekle(ic, bosDurum('Firma bulunamadı', 'Rehber yenilenmiş olabilir.')); return; }
      ekle(ic, firmaKarti(f));
      if (!S.yayin) ekle($('cekmece-arac'), yildizDugme({ tur: 'firma', id: f.id }, D.durumlar[f.id].oncelik));
    } else {
      S.seciliBolge = S.cekmece.bolge;
      if (S.ilKatmani) S.ilKatmani.setStyle(ilStil);
      if (S.dunyaKatmani) S.dunyaKatmani.setStyle(ulkeStil);
      ekle(ic, bolgePaneli(S.cekmece.bolge));
    }
    acik.forEach(function (ad) { var d = ic.querySelector('details[data-ad="' + cssKacis(ad) + '"]'); if (d) d.open = true; });
    var serit = ic.querySelector('.konu-serit');
    if (serit) seritHazirla(serit, seritSol);
    if (koru) ic.scrollTop = kaydir;
    else {
      ic.scrollTop = 0;
      var b = $('cekmece-baslik');
      if (b) { try { b.focus({ preventScroll: true }); } catch (e) { b.focus(); } }
    }
  }

  function firmaAc(id) { cekmeceAc({ tur: 'firma', id: id }, !!S.cekmece); }
  function bolgeAc(bolge) {
    cekmeceAc({ tur: 'bolge', bolge: bolge, konu: null, karne: null }, false);
    bolgeyeGit(bolge);
  }

  function bolgeSatirMetni(f, bolge, konu) {
    var t = '';
    if (konu) t = C.temizMetin((f.hizmet_detay || {})[konu]);
    if (!t && bolge.tur === 'ulke') {
      var d = (f.destinasyonlar || []).filter(function (x) { return C.katla(x.ulke_kanonik || x.ulke) === C.katla(bolge.ad); })[0];
      if (d) t = C.temizMetin(d.bolge);
    }
    if (!t) t = C.temizMetin(f.ozet);
    if (!t) t = C.gorunurHizmetler(f).slice(0, 3).map(function (x) { return hizmetAdi(x.h); }).join(' · ');
    return t;
  }

  function karneSatirlari(l, h, bolge, enCok) {
    var sirali = C.bolgeSirala(l, baglam());
    function satir(f) { return firmaSatiri(f, C.temizMetin((f.hizmet_detay || {})[h]) || bolgeSatirMetni(f, bolge, h), zayifHap(f, h)); }
    var ilk = sirali.slice(0, enCok).map(satir), kalan = sirali.slice(enCok);
    return [ilk, kalan.length ? el('details', { class: 'ac-kapa', dataset: { ad: 'karne-daha:' + h } },
      el('summary', null, kalan.length + ' firma daha', ikon('asagi', 'ok')), kalan.map(satir)) : null];
  }

  function karneDetayi(s, bolge) {
    var ad = hizmetAdi(s.hizmet);
    return el('div', { class: 'karne-detay', id: 'karne-detay', role: 'region', 'aria-label': ad + ' · ' + bolge.ad },
      el('p', { class: 'karne-detay-bas' }, ikon(kalemIkonu(s.hizmet)), el('span', { text: ad + ' · ' + bolge.ad })),
      s.dogrudan.length ? karneSatirlari(s.dogrudan, s.hizmet, bolge, 6)
        : el('p', { class: 'dipnot', text: s.bolgesel.length ? 'Buraya doğrudan ' + ad + ' veren firma yok; yalnız bölgesel kapsayanlar var.'
          : 'Ağımızda burada ' + ad + ' veren firma yok.' }),
      s.bolgesel.length ? [el('p', { class: 'alt-et', text: 'Bölgesel kapsam' }), karneSatirlari(s.bolgesel, s.hizmet, bolge, 4)] : null,
      el('button', { type: 'button', class: 'metin-dug', on: { click: function () {
        S.filtre.hizmetler = [s.hizmet]; S.filtre.bolge = null; cekmeceKapat(); uygula(); ekranGoster('liste');
      } } }, ad + ' veren bütün firmalar', ikon('ileri')));
  }

  function karneBolumu(bolge, durum) {
    var k = C.hizmetKarnesi(D.rehber.firmalar, bolge, Object.keys(D.rehber.hizmet_sozlugu || {}));
    if (!k.toplam) return null;
    var secili = durum.karne && k.satirlar.some(function (x) { return x.hizmet === durum.karne; }) ? durum.karne : null;
    var filtrede = S.filtre.hizmetler;
    var izgara = el('div', { class: 'karne-izgara', role: 'group', 'aria-label': 'Hizmetler' });
    k.gruplar.forEach(function (g) {
      izgara.appendChild(el('p', { class: 'karne-grup', text: g.ad }));
      var detay = null;
      g.satirlar.forEach(function (x) {
        var kisa = x.durum === 'var' ? x.dogrudan.length + ' firma' : (x.durum === 'bolgesel' ? 'bölgesel' : 'ağda yok');
        var uzun = x.durum === 'var' ? x.dogrudan.length + ' firma doğrudan hizmet veriyor' : (x.durum === 'bolgesel' ? 'yalnız bölgesel kapsam, ' + x.bolgesel.length + ' firma' : 'ağımızda firma yok');
        izgara.appendChild(el('button', { type: 'button', class: 'karne-hucre' + (filtrede.indexOf(x.hizmet) >= 0 ? ' filtrede' : ''),
          'aria-pressed': secili === x.hizmet ? 'true' : 'false', 'aria-label': hizmetAdi(x.hizmet) + ': ' + uzun,
          dataset: { hizmet: x.hizmet, durum: x.durum }, on: { click: function () { durum.karne = secili === x.hizmet ? null : x.hizmet; cekmeceCiz(true); } } },
        ikon(kalemIkonu(x.hizmet), 'karne-ik'), el('span', { class: 'karne-ad', text: hizmetAdi(x.hizmet) }), el('span', { class: 'karne-durum', text: kisa })));
        if (secili === x.hizmet) detay = karneDetayi(x, bolge);
      });
      if (detay) izgara.appendChild(detay);
    });
    return el('section', { class: 'bolum karne', dataset: { bolum: 'karne' } },
      el('h3', { class: 'et', text: 'Burada hangi hizmetler var' }),
      el('p', { class: 'karne-cumle', text: C.karneCumlesi(k, hizmetAdlari()) }),
      el('p', { class: 'karne-anahtar dipnot' }, [['var', 'firma var'], ['bolgesel', 'yalnız bölgesel'], ['yok', 'ağda yok']].map(function (x) {
        return el('span', { class: 'karne-anahtar-oge' }, el('span', { class: 'karne-isaret ' + x[0], 'aria-hidden': 'true' }), x[1]);
      })),
      izgara,
      filtreSayisi() || S.filtre.metin ? el('p', { class: 'dipnot', text: 'Bu tablo filtrelerden bağımsız, bütün iş ortaklarını kapsar.' }) : null);
  }

  function havayoluDugmesi(h) {
    var f = h.firmalar.map(function (x) { return D.firmaById[x.id]; }).filter(Boolean)[0];
    return f ? el('button', { type: 'button', class: 'ad-dug', text: h.ad, on: { click: function () { firmaAc(f.id); } } }) : el('span', { class: 'ad-dug', text: h.ad });
  }

  function ucusBolgeBolumu(bolge) {
    if (!D.ucus.havayollari.length) return null;
    var satirlar = [], kaynak = {};
    if (bolge.tur === 'ulke') {
      var u = C.ulkeUcuslari(D.ucus, bolge.ad);
      u.dogrudan.forEach(function (x) {
        kaynak[x.havayolu.kaynak_tarihi] = 1;
        satirlar.push(el('div', { class: 'firma-satir' }, havayoluDugmesi(x.havayolu), el('span'),
          el('p', { class: 'tek-satir', text: [x.sehirler.join(', '), C.kalkisMetni(x.kalkislar)].filter(Boolean).join(' · ') })));
      });
      if (u.aktarmali.length) {
        satirlar.push(el('p', { class: 'alt-et', text: 'Aktarmalı' }));
        satirlar.push(el('p', { class: 'kucuk', text: C.adListesi(u.aktarmali.map(function (x) { return x.havayolu.ad; })) + ' aktarmalı uçuyor' }));
      }
      if (!satirlar.length) return null;
    } else {
      var l = C.ilUcuslari(D.ucus, bolge.ad);
      if (!l.length) return null;
      l.forEach(function (x) {
        kaynak[x.havayolu.kaynak_tarihi] = 1;
        var ul = C.ulkeyeGoreHatlar(x.hatlar).map(function (g) { return g.ulke; });
        satirlar.push(el('div', { class: 'firma-satir' }, havayoluDugmesi(x.havayolu), el('span'),
          el('p', { class: 'tek-satir', text: x.hatlar.length + ' varış · ' + (ul.length > 4 ? ul.slice(0, 4).join(', ') + ' ve ' + (ul.length - 4) + ' ülke daha' : C.adListesi(ul)) })));
      });
    }
    var t = Object.keys(kaynak).filter(Boolean).sort().pop();
    return bolum(bolge.tur === 'ulke' ? 'Buraya uçanlar' : 'Buradan kalkan uçuşlar', null,
      [satirlar, t ? el('p', { class: 'dipnot', text: C.hatKaynakMetni('', t) }) : null], 'bolge-bolum ucus-bolum');
  }

  function bolgePaneli(bolge) {
    var durum = S.cekmece;
    var ic = bolgeSayimi(bolge);
    var hepsi = ic.burada.concat(ic.hizmetVeren, ic.bolgesel);
    var konular = C.bolgeKonulari(hepsi, Object.keys(D.rehber.hizmet_sozlugu || {}));
    var konu = durum.konu && konular.some(function (k) { return k.hizmet === durum.konu; }) ? durum.konu : null;
    var b = baglam();
    function suz(l) { return C.bolgeSirala(konu ? l.filter(function (f) { return C.tumHizmetler(f).indexOf(konu) >= 0; }) : l, b); }
    var parca = [];

    var ozet = C.bolgeOzetParcalari(ic, S.mod === 'ofis', bolge.tur === 'ulke');
    parca.push(el('div', { class: 'firma-bas bolge-bas' },
      el('p', { class: 'et', text: bolge.tur === 'il' ? 'İl' : 'Ülke' }),
      el('h2', { class: 'h2', id: 'cekmece-baslik', tabindex: '-1', text: bolge.ad }),
      ozet.length ? el('p', { class: 'bolge-ozet', text: ozet.join(' · ') }) : null,
      el('button', { type: 'button', class: 'metin-dug', on: { click: function () {
        if (!S.plan.hedefler.some(function (h) { return h.tur === bolge.tur && h.ad === bolge.ad; })) S.plan.hedefler.push({ tur: bolge.tur, ad: bolge.ad });
        cekmeceKapat(); ekranGoster('plan');
      } } }, 'Bu bölge için tur planla', ikon('ileri'))));
    parca.push(karneBolumu(bolge, durum));
    parca.push(ucusBolgeBolumu(bolge));
    if (filtreSayisi() || S.filtre.metin) {
      parca.push(el('p', { class: 'filtre-notu' }, 'Filtreye uyanlar gösteriliyor · ',
        el('button', { type: 'button', class: 'metin-dug ufak', on: { click: function () { S.filtre = C.bosFiltre(); $('arama').value = ''; uygula(); } } }, 'Filtreyi temizle')));
    }
    if (!hepsi.length) {
      parca.push(bosDurum('Henüz kimse yok', 'Bu ' + (bolge.tur === 'il' ? 'ilde' : 'ülkede') + ' ya da buraya hizmet veren bir iş ortağı kaydı yok.', 'konum'));
      return parca.filter(Boolean);
    }
    if (konular.length > 1) {
      parca.push(el('div', { class: 'konu-kap' }, el('p', { class: 'konu-baslik', id: 'konu-baslik', text: 'Hangi konuda?' }),
        el('div', { class: 'konu-serit', role: 'group', 'aria-labelledby': 'konu-baslik' },
          [el('button', { type: 'button', class: 'konu-hap', 'aria-pressed': konu ? 'false' : 'true', dataset: { konu: '' },
            on: { click: function () { durum.konu = null; cekmeceCiz(true); } } }, 'Hepsi', el('span', { class: 'konu-say', text: String(hepsi.length) }))]
            .concat(konular.map(function (k) {
              return el('button', { type: 'button', class: 'konu-hap', 'aria-pressed': konu === k.hizmet ? 'true' : 'false', dataset: { konu: k.hizmet },
                on: { click: function () { durum.konu = konu === k.hizmet ? null : k.hizmet; cekmeceCiz(true); } } },
              ikon(hizmetIkonu(k.hizmet)), hizmetAdi(k.hizmet), el('span', { class: 'konu-say', text: String(k.sayi) }));
            })))));
    }
    function satirlar(l) { return l.map(function (f) { return firmaSatiri(f, bolgeSatirMetni(f, bolge, konu), zayifHap(f, konu)); }); }
    var bu = suz(ic.burada), hv = suz(ic.hizmetVeren), bl = suz(ic.bolgesel);
    var konuAd = konu ? ' · ' + hizmetAdi(konu) : '';
    if (bu.length) parca.push(bolum((bolge.tur === 'ulke' ? 'Ofisi ya da şubesi burada' : 'Ofisi burada') + konuAd, bu.length, satirlar(bu), 'bolge-bolum'));
    if (hv.length || bl.length) {
      parca.push(bolum('Başka yerden hizmet verenler' + konuAd, hv.length + bl.length, [
        satirlar(hv),
        bl.length ? el('p', { class: 'alt-et', text: 'Bölgesel hizmet' }) : null,
        bl.length ? satirlar(bl) : null
      ], 'bolge-bolum'));
    }
    if (!bu.length && !hv.length && !bl.length) parca.push(el('p', { class: 'dipnot', text: 'Bu konuda kayıt yok.' }));
    else if (konu) parca.push(el('p', { class: 'dipnot konu-notu' }, hizmetAdi(konu) + ' veren firmalar gösteriliyor · ',
      el('button', { type: 'button', class: 'metin-dug ufak', on: { click: function () { durum.konu = null; cekmeceCiz(true); } } }, 'Hepsini göster')));
    parca.push(el('button', { type: 'button', class: 'metin-dug liste-ac', on: { click: function () {
      S.filtre.bolge = { tur: bolge.tur, ad: bolge.ad };
      if (konu) S.filtre.hizmetler = [konu];
      cekmeceKapat(); uygula(); ekranGoster('liste');
    } } }, 'Hepsini listede aç', ikon('ileri')));
    return parca.filter(Boolean);
  }

  function yildizDugme(hedef, aktif) {
    return el('button', { type: 'button', class: 'yildiz-dug', 'aria-pressed': aktif ? 'true' : 'false',
      'aria-label': aktif ? 'Öncelikten çıkar' : 'Öncelikli yap', title: aktif ? 'Öncelikli' : 'Öncelikli yap',
      on: { click: function () { olayGonder(hedef, 'oncelik', !aktif).catch(function () {}); } } }, ikon('yildiz'));
  }

  function anaEylemler(f) {
    var e = f.eylemler || {};
    var l = [];
    var tel = C.eylemHref('ara', e.ara), mail = C.eylemHref('eposta', e.eposta), wa = C.eylemHref('whatsapp', e.whatsapp), y = yolHedefi(e);
    var waKisi = null;
    if (!wa && e.whatsapp_kisi && e.whatsapp_kisi.kisi_id) {
      var k = D.kisiById[e.whatsapp_kisi.kisi_id];
      wa = k && C.eylemHref('whatsapp', (k.eylemler || {}).whatsapp);
      if (wa) waKisi = kisiAdi(k);
    }
    if (tel) l.push({ tur: 'ara', href: tel, ikon: 'telefon', ad: 'Ara' });
    else if (mail) l.push({ tur: 'eposta', href: mail, ikon: 'eposta', ad: 'E-posta' });
    if (wa) l.push({ tur: 'whatsapp', href: wa, ikon: 'whatsapp', ad: 'WhatsApp', kime: waKisi });
    if (y.href) l.push({ tur: y.tur, href: y.href, ikon: 'yol', ad: 'Yol tarifi' });
    return l;
  }

  function eylemCubugu(f) {
    var l = anaEylemler(f);
    if (!l.length) return null;
    return el('div', { class: 'eylem-cubugu' + (l.length >= 3 ? ' uc' : ''), role: 'group', 'aria-label': 'Hızlı iletişim' }, l.map(function (x, i) {
      var etiket = x.kime ? x.kime + ' kişisine WhatsApp' : x.ad + ': ' + firmaAdi(f);
      return eylemA(x.tur, x.href, { class: 'eylem-dug' + (i === 0 ? ' ana' : ''), 'aria-label': etiket, title: x.kime ? etiket : null }, ikon(x.ikon), el('span', { text: x.ad }));
    }));
  }

  function dahaSatiri(ikonAd, ad, tur, href, ek) {
    var a = eylemA(tur, href, { class: 'daha-satir' }, ikon(ikonAd), el('span', { text: ad }));
    if (!a) return null;
    return ek ? el('div', { class: 'daha-satir-kap' }, a, ek) : a;
  }

  function dahaDugme(ikonAd, ad, tik, ek) {
    var b = el('button', { type: 'button', class: 'daha-satir', on: { click: tik } }, ikon(ikonAd), el('span', { text: ad }));
    return ek ? el('div', { class: 'daha-satir-kap' }, b, ek) : b;
  }

  function dahaFazla(f) {
    var e = f.eylemler || {};
    var ana = anaEylemler(f).map(function (x) { return x.tur; });
    var epostalar = (f.emailler || []).map(function (m) { return 'mailto:' + m; });
    var satir = [];
    if (ana.indexOf('eposta') < 0 && e.eposta && epostalar.indexOf(e.eposta) < 0) satir.push(dahaSatiri('eposta', 'E-posta', 'eposta', e.eposta));
    satir.push(dahaSatiri('instagram', 'Instagram', 'instagram', e.instagram));
    satir.push(dahaSatiri('linkedin', 'LinkedIn', 'linkedin', e.linkedin));
    satir.push(dahaSatiri('facebook', 'Facebook', 'facebook', e.facebook));
    satir.push(dahaSatiri('youtube', 'YouTube', 'youtube', e.youtube));
    if (iosMu() && ana.indexOf('yol_apple') >= 0) satir.push(dahaSatiri('harita', 'Google Haritalar', 'yol_google', e.yol_google));
    if (e.harita_ac || e.harita_url) satir.push(dahaSatiri('harita', 'Haritada aç', e.harita_ac ? 'harita_ac' : 'harita_url', e.harita_ac || e.harita_url));
    if (e.konum_metni) satir.push(dahaDugme('kopyala', 'Konumu kopyala', function () { kopyala(e.konum_metni); }));
    if (C.konumluMu(f) && S.harita) {
      satir.push(dahaDugme('konum', 'Haritada göster', function () {

        cekmeceKapat(); ekranGoster('harita');
        if (S.mod !== 'ofis') modSec('ofis', true);
        katmanSec(turkiyedeMi(f) ? 'tr' : 'dunya', function () {
          S.harita.setView([f.konum.enlem, f.konum.boylam], f.konum.kesinlik === 'tam' ? 15 : (YAKLASIK[f.konum.kesinlik] ? 9 : 12));
        });
      }, YAKLASIK[f.konum.kesinlik] ? el('span', { class: 'dipnot', text: 'Haritadaki iğne yaklaşık' }) : null));
    }
    if (f.vcard) satir.push(dahaDugme('vcard', 'Kişi kartını indir (vCard)', function () { indir(f.vcard, f.id + '.vcf', 'text/vcard;charset=utf-8'); }));
    satir = satir.filter(Boolean);
    if (!satir.length) return null;
    return el('details', { class: 'ac-kapa daha-fazla', dataset: { ad: 'daha' } },
      el('summary', null, ikon('daha'), el('span', { text: 'Daha fazla' }), ikon('asagi', 'ok')),
      el('div', { class: 'daha-liste' }, satir));
  }

  function ustEtiket(f) {
    var p = [];
    if (f.tur && f.tur !== 'diger') p.push(turAdi(f.tur));
    var il = firmaIli(f) || (f.konum && f.konum.ulke && f.konum.ulke !== 'Türkiye' ? f.konum.ulke : '');
    if (il) p.push(il);
    else if (f.btk) p.push(C.trBaslik(f.btk));
    if ((f.stantlar || [])[0]) p.push('Stant ' + f.stantlar[0]);
    return p.join(' · ');
  }

  function firmaKarti(f) {
    var d = D.durumlar[f.id];
    var hedef = { tur: 'firma', id: f.id };
    var parca = [];
    var ad = C.adAyir(f.gorunen_ad);
    if (Object.prototype.hasOwnProperty.call(f, 'ad_notu')) ad.not = f.ad_notu && !C.icDilMi(f.ad_notu) ? String(f.ad_notu) : '';
    var fot = C.fotoTurleri(f, D.kisiById);

    if (fot.brosur.length) {
      var hero = resim(fot.brosur[0], 'hero-img');
      parca.push(el('button', { type: 'button', class: 'hero', 'aria-label': 'Fotoğrafı büyüt: ' + ad.ad,
        on: { click: function () { buyukResim(fot.brosur[0], ad.ad); } } }, ikonDaire(C.pinIkonAdi(f), 'hero-yedek'), hero,
      f.tur && f.tur !== 'diger' ? el('span', { class: 'hero-hap', text: turAdi(f.tur) }) : null));
    }
    var kartvizitResmi = !fot.brosur.length && fot.kartvizit.length
      ? el('button', { type: 'button', class: 'kartvizit-resim', 'aria-label': 'Kartviziti büyüt: ' + ad.ad,
        on: { click: function () { buyukResim(fot.kartvizit[0], ad.ad); } } }, resim(fot.kartvizit[0])) : null;

    var rozetler = [d.oncelik ? oncelikRozeti() : null, durumRozeti(d)].filter(Boolean);
    var unvan = f.ticari_unvan ? C.trBaslik(f.ticari_unvan) : '';
    var et = ustEtiket(f);
    parca.push(el('div', { class: 'firma-bas' },
      el('div', { class: 'bas-satir' },
        el('div', { class: 'bas-yazi' },
          et ? el('p', { class: 'et', text: et }) : null,
          el('h2', { class: 'h2', id: 'cekmece-baslik', tabindex: '-1', text: ad.ad }),
          ad.not ? el('p', { class: 'ad-not', text: ad.not }) : null,
          unvan && C.katla(unvan) !== C.katla(ad.ad) ? el('p', { class: 'unvan', text: unvan, title: unvan }) : null),
        kartvizitResmi),
      rozetler.length ? el('div', { class: 'rozetler' }, rozetler) : null));

    parca.push(eylemCubugu(f));

    var neden = d.oncelik ? C.oncelikNedeni(f.oncelik_nedeni) : null;
    if (neden && !C.icDilMi(neden.metin)) {
      parca.push(el('div', { class: 'oncelik-kutu' }, el('p', { class: 'metin', text: neden.metin }),
        el('p', { class: 'kim', text: [neden.kim, neden.tarih ? C.tarihGoster(neden.tarih) : null].filter(Boolean).join(' · ') })));
    }

    parca.push(dahaFazla(f));

    var e = f.eylemler || {};
    var iletisim = [];
    (f.telefonlar || []).forEach(function (t) {
      iletisim.push(el('li', null, eylemA('ara', 'tel:' + t, { class: 'iletisim-satir' }, ikon('telefon'), C.telefonGoster(t))));
    });
    (f.emailler || []).forEach(function (m) {
      iletisim.push(el('li', null, eylemA('eposta', 'mailto:' + m, { class: 'iletisim-satir' }, ikon('eposta'), m)));
    });
    var web = C.eylemHref('web', e.web || f.web);
    if (web) {
      iletisim.push(el('li', null, eylemA('web', web, { class: 'iletisim-satir' }, ikon('web'), web.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '')),
        /^http:/i.test(web) ? el('p', { class: 'dipnot', text: 'Güvenli (https) olmayan bağlantı' }) : null));
    }
    if ((f.dahililer || []).length) iletisim.push(el('li', { class: 'dipnot', text: 'Dahili: ' + f.dahililer.join(', ') }));
    (f.fakslar || []).forEach(function (t) { iletisim.push(el('li', { class: 'dipnot', text: 'Faks: ' + C.telefonGoster(t) })); });
    iletisim = iletisim.filter(function (x) { return x && x.firstChild; });
    if (iletisim.length) parca.push(bolum('İletişim', null, el('ul', { class: 'satir-liste' }, iletisim)));

    var ne = [];
    var oz = C.temizMetin(f.ozet);
    if (oz) ne.push(el('p', { class: 'metin-blok', text: oz }));
    ne.push(hizmetHaplari(f));
    var detay = Object.keys(f.hizmet_detay || {}).map(function (h) { return [h, C.temizMetin(f.hizmet_detay[h])]; }).filter(function (x) { return x[1]; });
    if (detay.length) {
      ne.push(el('dl', { class: 'detay' }, detay.map(function (x) {
        return [el('dt', null, ikon(hizmetIkonu(x[0])), hizmetAdi(x[0])), el('dd', { text: x[1] })];
      })));
    }
    if ((f.turetilen_hizmetler || []).length) ne.push(el('p', { class: 'dipnot', text: 'Kesik çerçeveli hizmetler fuar listesindeki türden çıkarıldı.' }));
    ne = ne.filter(Boolean);
    if (ne.length) parca.push(bolum('Ne yapıyor', null, ne));
    parca.push(ucusAgiBolumu(f));

    var dsts = (f.destinasyonlar || []).filter(function (x) { return x.ulke; });
    var trBolge = f.hizmet_bolgeleri_tr || [];
    if (dsts.length || trBolge.length) {
      var dst = [];
      if (dsts.length) {
        dst.push(el('ul', { class: 'satir-liste' }, dsts.map(function (x) {
          var tr = C.katla(x.ulke_kanonik) === 'turkiye';
          var bolgeMi = C.bolgeUlkeleri(x.ulke_kanonik || x.ulke) !== null;
          var aciklama = C.temizMetin(x.bolge);
          return el('li', null,
            bolgeMi ? el('span', { class: 'hap beyaz' }, ikon('web'), x.ulke)
              : el('button', { type: 'button', class: 'hap beyaz', on: { click: function () { if (tr) katmanSecVeAc(); else bolgeAc({ tur: 'ulke', ad: x.ulke_kanonik || x.ulke }); } } }, ikon('web'), x.ulke),
            aciklama ? el('p', { class: 'kucuk ikincil', text: aciklama }) : null);
        })));
      }
      if (trBolge.length) {
        dst.push(el('p', { class: 'et', text: 'Türkiye içinde hizmet bölgeleri' }));
        dst.push(el('div', { class: 'haplar' }, trBolge.map(function (h) {
          var il = (f.hizmet_illeri || []).filter(function (x) { return C.katla(x) === C.katla(h); })[0];
          return il ? el('button', { type: 'button', class: 'hap beyaz', on: { click: function () { bolgeAc({ tur: 'il', ad: il }); } } }, ikon('konum'), h)
            : el('span', { class: 'hap beyaz', text: h });
        })));
      }
      parca.push(bolum('Destinasyonlar', dsts.length || null, dst));
    }

    var subeler = (f.subeler || []).filter(function (s) { return s.adres || s.il || s.ilce || s.ad; });
    if (subeler.length) {
      parca.push(bolum('Şubeler', subeler.length, el('ul', { class: 'satir-liste' }, subeler.map(function (s) {
        var se = s.eylemler || {};
        var y = yolHedefi(se);
        var yer = [s.ilce, s.il, s.ulke && s.ulke !== 'Türkiye' ? s.ulke : null].filter(Boolean).join(', ');
        var adres = C.temizMetin(s.adres);
        var sNot = C.temizMetin(s.sube_notu);
        return el('li', null,
          s.ad ? el('p', { class: 'h4', text: s.ad }) : null,
          adres ? el('p', { class: 'metin-blok', text: adres }) : null,
          yer ? el('p', { class: 'dipnot', text: yer }) : null,
          sNot ? el('p', { class: 'dipnot', text: sNot }) : null,
          s.notlu ? el('p', { class: 'dipnot', text: 'Konumu kesin değil' }) : null,
          (y.href || se.konum_metni) ? el('div', { class: 'eylemler' }, y.href ? eylemA(y.tur, y.href, { class: 'eylem' }, ikon('yol'), el('span', { text: 'Yol tarifi' })) : null,
            se.konum_metni ? el('button', { type: 'button', class: 'eylem', on: { click: function () { kopyala(se.konum_metni); } } }, ikon('kopyala'), el('span', { text: 'Konumu kopyala' })) : null) : null);
      }))));
    }

    var kisiler = (f.kisi_idleri || []).map(function (id) { return D.kisiById[id]; }).filter(Boolean);
    if (kisiler.length) parca.push(bolum('Kişiler', kisiler.length, kisiler.map(function (k) { return kisiKarti(k, f); })));

    if (fot.hepsi.length) {
      parca.push(bolum('Fotoğraflar', fot.hepsi.length, el('div', { class: 'foto-serit' }, fot.hepsi.map(function (p, i) {
        return fotoDugmesi(p, ad.ad + ' · fotoğraf ' + (i + 1), 'serit-resim');
      }))));
    }

    var kesif = C.temizMetin(C.onekAt(f.kesifteler_icin));
    if (kesif) {
      parca.push(el('section', { class: 'bolum kum oneri-bolum' },
        el('h3', { class: 'et' }, 'Keşifteler için öneri', el('span', { class: 'rozet tahmin', title: 'Araştırmadan çıkarılan tahmin; doğrulanmış bilgi değil' }, 'tahmin')),
        el('p', { class: 'metin-blok', text: kesif })));
    }

    parca.push(iliskiBolumu(f, d, hedef));
    if (d.evrak.length) parca.push(evrakBolumu(f, d, hedef));
    parca.push(kaynakBolumu(f, ad));
    return parca.filter(Boolean);
  }

  function katmanSecVeAc() { cekmeceKapat(); ekranGoster('harita'); katmanSec('tr'); }

  function ucusAgiBolumu(f) {
    var hav = D.ucus.havayollari.filter(function (h) { return h.firmalar.some(function (x) { return x.id === f.id; }); });
    if (!hav.length) return null;
    var toplam = 0;
    var parca = hav.map(function (h) {
      toplam += h.hatlar.length;
      var fk = h.firmalar.filter(function (x) { return x.id === f.id; })[0];
      var temsil = fk.temsil;
      var kalkis = {}, sira = [];
      h.hatlar.forEach(function (t) { if (!kalkis[t.kalkis_il]) { kalkis[t.kalkis_il] = []; sira.push(t.kalkis_il); } kalkis[t.kalkis_il].push(t); });
      var akt = h.aktarmali_ulkeler.filter(function (u) { return !h.hatlar.some(function (t) { return C.ulkeAnahtari(t.varis_ulke) === C.ulkeAnahtari(u); }); });
      var kaynak = C.hatKaynakMetni(h.kaynak_etiketi, h.kaynak_tarihi);
      return el('div', { class: 'ucus-havayolu' },
        el('div', { class: 'ucus-havayolu-bas' }, el('p', { class: 'h4', text: h.ad + (h.iata ? ' (' + h.iata + ')' : '') }),
          temsil === 'gsa' ? el('span', { class: 'rozet' + (fk.teyitsiz ? ' soluk' : ''), text: fk.teyitsiz ? 'GSA temsili teyitsiz' : 'GSA temsilciliği' }) : null),
        sira.length ? sira.map(function (il) {
          return el('div', { class: 'ucus-kalkis' }, el('p', { class: 'et', text: il + C.ayrilmaEki(il) + ' · ' + kalkis[il].length + ' hat' }),
            el('dl', { class: 'detay ucus-detay' }, C.ulkeyeGoreHatlar(kalkis[il]).map(function (g) {
              return [el('dt', { text: g.ulke }), el('dd', { text: g.sehirler.map(function (x) { return x.sehir + (x.mevsimlik === true ? ' (mevsimlik)' : ''); }).join(', ') })];
            })));
        }) : el('p', { class: 'dipnot', text: 'Türkiye\'den aktarmasız seferi kayıtlı değil.' }),
        akt.length ? el('p', { class: 'kucuk ucus-aktarmali' }, el('b', { text: sira.length ? 'Aktarmalı: ' : 'Havayolunun kendi ağı: ' }), akt.join(', ')) : null,
        kaynak ? el('p', { class: 'dipnot', text: kaynak }) : null,
        h.hatlar.length ? el('button', { type: 'button', class: 'metin-dug', on: { click: function () { haritadaUcusGoster(h.anahtar); } } }, 'Haritada gör', ikon('ileri')) : null);
    });
    return bolum('Uçtuğu yerler', toplam || null, parca, 'ucus-agi');
  }

  function haritadaUcusGoster(anahtar) {
    cekmeceKapat();
    ekranGoster('harita');
    S.havayolu = anahtar;
    S.kalkis = '';
    depoYaz('b2b-havayolu', anahtar);
    ucusDurumYenile();
    modSec('ucus', true);
    katmanSec('dunya', function () {
      var l = C.varisNoktalari(D.ucus, anahtar).map(function (p) { return [p.enlem, p.boylam]; });
      Object.keys(S.ucusKalkis).forEach(function (il) { var m = ilMerkezi(il); if (m) l.push(m); });
      if (l.length > 1) { try { S.harita.fitBounds(window.L.latLngBounds(l), { padding: [48, 48], maxZoom: 6 }); return; } catch (e) {   } }
      S.harita.setView([38, 30], 3);
    });
  }

  function kisiKarti(k, f) {
    var c = kisiCrm(k);
    var e = k.eylemler || {};
    var ad = C.adAyir(k.ad);
    var bas = (ad.ad || '?').split(/\s+/).filter(Boolean).map(function (x) { return x.charAt(0); }).slice(0, 2).join('').toLocaleUpperCase('tr-TR');
    var hedef = { tur: 'kisi', id: k.kisi_id };
    var iletisim = [];
    (k.telefonlar || []).forEach(function (t) { iletisim.push(el('li', null, eylemA('ara', 'tel:' + t, { class: 'iletisim-satir' }, ikon('telefon'), C.telefonGoster(t) + (k.dahili ? ' · dahili ' + k.dahili : '')))); });
    (k.emailler || []).forEach(function (m) { iletisim.push(el('li', null, eylemA('eposta', 'mailto:' + m, { class: 'iletisim-satir' }, ikon('eposta'), m))); });
    iletisim = iletisim.filter(function (x) { return x.firstChild; });
    var ikonlar = [
      eylemA('whatsapp', e.whatsapp, { class: 'ikon-eylem', 'aria-label': 'WhatsApp: ' + ad.ad, title: 'WhatsApp' }, ikon('whatsapp')),
      eylemA('linkedin', e.linkedin, { class: 'ikon-eylem', 'aria-label': 'LinkedIn: ' + ad.ad, title: 'LinkedIn' }, ikon('linkedin')),
      eylemA('instagram', e.instagram, { class: 'ikon-eylem', 'aria-label': 'Instagram: ' + ad.ad, title: 'Instagram' }, ikon('instagram')),
      k.vcard ? el('button', { type: 'button', class: 'ikon-eylem', 'aria-label': 'Kişi kartını indir: ' + ad.ad, title: 'vCard indir',
        on: { click: function () { indir(k.vcard, k.kisi_id + '.vcf', 'text/vcard;charset=utf-8'); } } }, ikon('vcard')) : null
    ].filter(Boolean);
    var notlar = (k.notlar || []).map(function (n) { return C.temizMetin(n); }).filter(Boolean);
    return el('div', { class: 'kisi-kart' },
      el('div', { class: 'kisi-bas' }, el('span', { class: 'kisi-avatar', 'aria-hidden': 'true', text: bas }),
        el('div', null, el('h4', { class: 'h4', text: ad.ad }), k.unvan ? el('p', { class: 'unvan', text: k.unvan }) : null,
          ad.not ? el('p', { class: 'dipnot', text: ad.not }) : null),
        ikonlar.length ? el('div', { class: 'hizli' }, ikonlar) : null),
      iletisim.length ? el('ul', { class: 'satir-liste iletisim' }, iletisim) : null,
      notlar.map(function (n) { return el('p', { class: 'dipnot', text: n }); }),
      (k.ayrica_firmalar || []).filter(function (x) { return x && x.firma_id && x.firma_id !== f.id && D.firmaById[x.firma_id]; }).length
        ? el('p', { class: 'dipnot ayrica' }, 'Ayrıca: ', (k.ayrica_firmalar || []).filter(function (x) { return x && x.firma_id !== f.id && D.firmaById[x.firma_id]; }).map(function (x, i) {
          return [i ? ', ' : '', el('button', { type: 'button', class: 'metin-dug ufak', on: { click: function () { firmaAc(x.firma_id); } } }, firmaAdi(D.firmaById[x.firma_id]))];
        }), ' firmasında') : null,
      c.zaman_cizelgesi.length ? el('ul', { class: 'zaman' }, c.zaman_cizelgesi.slice(0, 5).map(function (o) { return zamanSatiri(o, null); })) : null,
      S.yayin ? null : el('details', { class: 'ac-kapa', dataset: { ad: 'kisi-form:' + k.kisi_id } },
        el('summary', null, ikon('arti'), 'Bu kişiye not ya da görüşme ekle'),
        etkilesimFormu(hedef), notFormu(hedef)));
  }

  function zamanSatiri(o, kim) {
    return el('li', null,
      el('div', { class: 'ust-bilgi', text: [C.tarihGoster(o.zaman), o.yazan, kim].filter(Boolean).join(' · ') }),
      el('div', { class: 'icerik', text: olayMetni(o) }));
  }

  function olayMetni(o) {
    var d = o.deger;
    switch (o.tur) {
      case 'durum': return 'Durum: ' + durumAdi(d);
      case 'oncelik': return d ? 'Öncelikli yapıldı' : 'Öncelikten çıkarıldı';
      case 'not': return C.metinTarihleri(String(d));
      case 'sonraki_adim': return d && (d.metin || d.tarih) ? 'Sonraki adım: ' + (d.metin || '') + (d.tarih ? ' (' + C.tarihGoster(d.tarih) + ')' : '') : 'Sonraki adım temizlendi';
      case 'evrak': return 'Evrak: ' + d.ad + ' · ' + ({ bekliyor: 'bekliyor', gonderildi: 'gönderildi', tamam: 'tamam' }[d.durum] || d.durum);
      case 'etkilesim': return kanalAdi(d.kanal) + ' (' + C.tarihGoster(d.tarih) + '): ' + C.metinTarihleri(String(d.ozet || ''));
      case 'etiket': return (d.islem === 'ekle' ? 'Etiket eklendi: ' : 'Etiket çıkarıldı: ') + d.ad;
      default: return o.tur;
    }
  }

  function hapSecim(secenekler, deger, etiket, degisti, sinif) {
    var durum = { deger: deger };
    var kap = el('div', { class: sinif || 'hap-grup', role: 'group', 'aria-label': etiket });
    secenekler.forEach(function (x) {
      ekle(kap, el('button', { type: 'button', class: 'hap-sec', 'aria-pressed': x[0] === deger ? 'true' : 'false', dataset: { deger: x[0] },
        on: { click: function () {
          durum.deger = x[0];
          Array.prototype.forEach.call(kap.querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', b.dataset.deger === x[0] ? 'true' : 'false'); });
          if (degisti) degisti(x[0]);
        } } }, x[1]));
    });
    durum.kap = kap;
    return durum;
  }

  function etkilesimFormu(hedef) {
    var kanal = hapSecim(D.rehber.sozluk.kanallar || [], 'telefon', 'Kanal');
    var tarih = el('input', { type: 'date', value: C.bugunTR(), max: '2100-12-31' });
    var ozet = el('textarea', { maxlength: '2000', placeholder: 'Ne konuşuldu?' });
    var f = el('form', { class: 'form' },
      el('p', { class: 'et', text: 'Görüşme ekle' }),
      el('div', { class: 'alan' }, el('span', { text: 'Kanal' }), kanal.kap),
      el('label', { class: 'alan' }, el('span', { text: 'Tarih' }), tarih),
      el('label', { class: 'alan' }, el('span', { text: 'Özet' }), ozet),
      el('button', { type: 'submit', class: 'dug ikincil k' }, ikon('arti'), 'Görüşmeyi kaydet'));
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (!ozet.value.trim()) { ozet.focus(); bildir('Özet yazın', true); return; }
      olayGonder(hedef, 'etkilesim', { kanal: kanal.deger, ozet: ozet.value.trim(), tarih: tarih.value || C.bugunTR() }).catch(function () {});
    });
    return f;
  }

  function notFormu(hedef) {
    var metin = el('textarea', { maxlength: '4000', placeholder: 'Not yazın' });
    var f = el('form', { class: 'form' }, el('label', { class: 'alan' }, el('span', { text: 'Not' }), metin),
      el('button', { type: 'submit', class: 'dug ikincil k' }, ikon('arti'), 'Notu kaydet'));
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (!metin.value.trim()) { metin.focus(); return; }
      olayGonder(hedef, 'not', metin.value.trim()).catch(function () {});
    });
    return f;
  }

  function firmaZamani(f, d) {
    var l = [];
    d.crm.zaman_cizelgesi.forEach(function (o) { l.push({ z: o.zaman, li: zamanSatiri(o, null) }); });
    (f.kisi_idleri || []).forEach(function (id) {
      var k = D.kisiById[id];
      if (!k) return;
      kisiCrm(k).zaman_cizelgesi.forEach(function (o) { l.push({ z: o.zaman, li: zamanSatiri(o, kisiAdi(k)) }); });
    });
    (f.kayitli_etkilesimler || []).forEach(function (e) {
      var oz = C.metinTarihleri(String(e.ozet || '')).replace(/\s*\((Gmail|mail kimliği)[^)]*\)/gi, '');
      l.push({ z: e.tarih || '', li: el('li', { class: 'kayit' },
        el('div', { class: 'ust-bilgi', text: [C.tarihGoster(e.tarih), kaynakAdi(e.kaynak_tur)].filter(Boolean).join(' · ') }),
        el('div', { class: 'icerik', text: (e.kanal ? kanalAdi(e.kanal) + ': ' : '') + oz })) });
    });
    l.sort(function (a, b) { return String(b.z).localeCompare(String(a.z)); });
    return l.map(function (x) { return x.li; });
  }

  function yazanSecici() {
    var y = (D.rehber.sozluk.yazanlar || ['Musa', 'Kerem']).map(function (x) { return [x, x]; });
    var s = hapSecim(y, S.yazan, 'Kaydı kim yazıyor', function (v) { yazanSec(v); bildir('Kayıtlar ' + S.yazan + ' adıyla yazılır'); }, 'bolum-secici');
    return el('div', { class: 'yazan-sec' }, el('span', { text: 'Yazan:' }), s.kap);
  }

  function sonrakiAdimKutusu(sa) {
    if (!sa) return null;
    var bugun = C.bugunTR();
    return el('div', { class: 'adim-kutu' + (sa.tarih && sa.tarih <= bugun ? ' gecikti' : '') }, ikon('takvim'), el('div', null,
      el('b', { text: 'Sonraki adım' + (sa.tarih ? ' · ' + C.tarihGoster(sa.tarih) : '') }), sa.metin ? el('p', { text: sa.metin }) : null));
  }

  function iliskiBolumu(f, d, hedef) {
    var zaman = firmaZamani(f, d);
    if (S.yayin) {
      return bolum('İlişki', null, [
        el('p', { class: 'kucuk' }, 'Durum: ', el('b', { text: durumAdi(d.durum) })),
        sonrakiAdimKutusu(d.sonraki_adim),
        d.etiketler.length ? el('div', { class: 'haplar' }, d.etiketler.map(function (t) { return el('span', { class: 'hap', text: t }); })) : null,
        zaman.length ? el('ul', { class: 'zaman' }, zaman) : null
      ]);
    }
    var adimlar = D.rehber.sozluk.crm_durumlar || [];
    var mevcut = -1;
    adimlar.forEach(function (a, i) { if (a[0] === d.durum) mevcut = i; });
    var adim = el('div', { class: 'adimlar', role: 'group', 'aria-label': 'İlişki durumu' }, adimlar.map(function (a, i) {
      var secili = a[0] === d.durum;
      return el('button', { type: 'button', class: (i < mevcut && d.durum !== 'pasif' && a[0] !== 'pasif') ? 'gecti' : null, 'aria-pressed': secili ? 'true' : 'false',
        on: { click: function () { if (!secili) olayGonder(hedef, 'durum', a[0]).catch(function () {}); } } },
      el('span', { class: 'no', 'aria-hidden': 'true', text: a[0] === 'pasif' ? '×' : String(i + 1) }), a[1]);
    }));

    var sa = d.sonraki_adim;
    var saMetin = el('input', { type: 'text', maxlength: '500', placeholder: 'Örn. sözleşmeyi kargola', value: sa ? sa.metin || '' : '' });
    var saTarih = el('input', { type: 'date', value: sa && sa.tarih ? sa.tarih : '', max: '2100-12-31' });
    var saForm = el('form', { class: 'form' },
      el('div', { class: 'form-satir' }, el('label', { class: 'alan' }, el('span', { text: 'Sonraki adım' }), saMetin),
        el('label', { class: 'alan' }, el('span', { text: 'Tarih' }), saTarih)),
      el('div', { class: 'eylemler' }, el('button', { type: 'submit', class: 'dug ikincil k' }, ikon('tik'), 'Kaydet'),
        sa ? el('button', { type: 'button', class: 'dug hafif k', on: { click: function () { olayGonder(hedef, 'sonraki_adim', { metin: '', tarih: '' }).catch(function () {}); } } }, 'Temizle') : null));
    saForm.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (!saMetin.value.trim() && !saTarih.value) { saMetin.focus(); return; }
      olayGonder(hedef, 'sonraki_adim', { metin: saMetin.value.trim(), tarih: saTarih.value || '' }).catch(function () {});
    });

    var etiketGirdi = el('input', { type: 'text', maxlength: '40', placeholder: 'Etiket', 'aria-label': 'Yeni etiket' });
    var etiketForm = el('form', { class: 'form-satir' }, el('div', { class: 'alan' }, etiketGirdi),
      el('button', { type: 'submit', class: 'dug ikincil k' }, ikon('arti'), 'Etiket ekle'));
    etiketForm.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var v = etiketGirdi.value.trim();
      if (!v) return;
      olayGonder(hedef, 'etiket', { ad: v, islem: 'ekle' }).catch(function () {});
    });

    return bolum('İlişki', null, [
      yazanSecici(),
      adim,
      sonrakiAdimKutusu(sa),
      saForm,
      el('div', null, el('p', { class: 'et', text: 'Etiketler' }),
        d.etiketler.length ? el('div', { class: 'haplar' }, d.etiketler.map(function (t) {
          return el('span', { class: 'hap' }, t, el('button', { type: 'button', class: 'kaldir', 'aria-label': 'Etiketi çıkar: ' + t,
            on: { click: function () { olayGonder(hedef, 'etiket', { ad: t, islem: 'cikar' }).catch(function () {}); } } }, ikon('kapat')));
        })) : null, etiketForm),
      el('details', { class: 'ac-kapa', dataset: { ad: 'etkilesim' } }, el('summary', null, ikon('arti'), 'Görüşme ekle'), etkilesimFormu(hedef)),
      el('details', { class: 'ac-kapa', dataset: { ad: 'not' } }, el('summary', null, ikon('arti'), 'Not ekle'), notFormu(hedef)),
      el('p', { class: 'et', text: 'Zaman çizelgesi' }),
      zaman.length ? el('ul', { class: 'zaman' }, zaman) : el('p', { class: 'dipnot', text: 'Henüz kayıt yok. İlk görüşmeyi ya da notu ekleyin.' })
    ], 'iliski');
  }

  function evrakBolumu(f, d, hedef) {
    var tamam = d.evrak.filter(function (x) { return x.durum === 'tamam'; }).length;
    var basvuru = d.evrakTuru === 'basvuru';
    var ev = f.evrak_gereksinimi || {};
    var teslim = C.temizMetin(ev.teslim);
    var durumAd = {};
    (D.rehber.sozluk.evrak_durumlari || []).forEach(function (s) { durumAd[s[0]] = s[1]; });
    var cubuk = null;
    if (basvuru) {
      var oran = d.evrak.length ? Math.round(100 * tamam / d.evrak.length) : 0;
      cubuk = el('div', { class: 'ilerleme', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(d.evrak.length), 'aria-valuenow': String(tamam), 'aria-label': 'Tamamlanan evrak' }, el('span'));
      cubuk.firstChild.style.width = oran + '%';
    }
    return bolum(basvuru ? 'Evrak listesi' : 'Gerekecek evrak', basvuru ? tamam + '/' + d.evrak.length : d.evrak.length, [
      !basvuru ? el('p', { class: 'dipnot', text: 'Başvuru başlayınca gerekecek belgeler. Bir belgenin durumunu değiştirince takip başlar.' }) : null,
      teslim ? el('p', { class: 'kucuk', text: 'Teslim: ' + teslim }) : null,
      cubuk,
      el('ul', { class: 'satir-liste' }, d.evrak.map(function (x) {
        return el('li', { class: 'evrak-satir' }, el('span', { class: 'ad', text: x.ad }),
          S.yayin ? el('span', { class: 'rozet', text: durumAd[x.durum] || x.durum })
            : el('div', { class: 'uc-secim', role: 'group', 'aria-label': 'Durum: ' + x.ad }, (D.rehber.sozluk.evrak_durumlari || []).map(function (s) {
              return el('button', { type: 'button', 'aria-pressed': x.durum === s[0] ? 'true' : 'false', dataset: { d: s[0] },
                on: { click: function () { if (x.durum !== s[0]) olayGonder(hedef, 'evrak', { ad: x.ad, durum: s[0] }).catch(function () {}); } } }, s[1]);
            })),
          x.zaman ? el('span', { class: 'dipnot', text: C.tarihGoster(x.zaman) + (x.yazan ? ' · ' + x.yazan : '') }) : null);
      }))
    ]);
  }

  function baglantiMetni(u) {
    return u.replace(/^https?:\/\/(www\.)?/i, '').replace(/[?#].*$/, '').replace(/\/$/, '');
  }

  function kaynakBolumu(f, ad) {
    var p = [];
    var durum = { arastirildi: 'Web araştırması yapıldı', bulunamadi: "Web'de güvenilir kayıt bulunamadı", bekliyor: 'Web araştırması bekliyor', kapsam_disi: 'Fuar listesinde yok; fotoğraf ya da mailden geldi' };
    var kt = (f.kaynak_turleri || []).map(function (k) { return el('span', { class: 'rozet', text: kaynakAdi(k) }); });
    if (kt.length) p.push(el('div', { class: 'rozetler' }, kt));
    var guven = [f.guven ? 'Güven: ' + (GUVEN_ADI[f.guven] || f.guven) : null, durum[f.arastirma_durumu] || null].filter(Boolean).join(' · ');
    if (guven) p.push(el('p', { class: 'kucuk', text: guven }));
    if (f.liste_adi && C.katla(f.liste_adi) !== C.katla(f.gorunen_ad)) p.push(el('p', { class: 'dipnot', text: 'Fuar listesinde: ' + C.trBaslik(f.liste_adi) }));
    if (f.btk) p.push(el('p', { class: 'dipnot', text: 'TÜRSAB bölgesi: ' + C.trBaslik(f.btk) }));
    var hamNot = (f.gorunen_ad.match(/\(([^()]*)\)/g) || []).map(function (x) { return x.slice(1, -1).trim(); }).filter(function (x) { return C.icDilMi(x); });
    if (f.ad_ic_notu) hamNot.unshift(String(f.ad_ic_notu));
    if (f.ad_notu && C.icDilMi(f.ad_notu)) hamNot.push(String(f.ad_notu));
    if (hamNot.length) p.push(el('p', { class: 'dipnot', text: 'Ad notu: ' + hamNot.join(' · ') }));
    if (f.konum && YAKLASIK[f.konum.kesinlik]) p.push(el('p', { class: 'dipnot', text: 'Konum yaklaşık: ' + (f.konum.kesinlik === 'bolge' ? 'adres yok, iğne TÜRSAB bölgesinin ilinde.' : (f.konum.kesinlik === 'il' ? 'yalnız il biliniyor.' : 'yalnız ülke biliniyor.')) }));
    else if (!f.konum) p.push(el('p', { class: 'dipnot', text: 'Adres ya da bölge bilgisi yok; haritada gösterilmiyor.' }));

    if ((f.eslesme_suphesi || []).length) {
      p.push(el('div', { class: 'not-kutu' }, el('b', { text: 'Bu kayıt başka bir firmayla aynı olabilir' }),
        el('p', { text: 'Kesin eşleşmediği için ayrı tutuldu. Aynı firmaysa birleştirilecek.' }),
        el('div', { class: 'haplar' }, f.eslesme_suphesi.map(function (s) {
          var hedefF = D.firmaById[s.aday_id];
          return hedefF ? el('button', { type: 'button', class: 'hap beyaz', on: { click: function () { firmaAc(s.aday_id); } } },
            firmaAdi(hedefF) + (s.neden ? ' · ' + s.neden : '')) : el('span', { class: 'hap beyaz', text: (s.aday_ad || s.aday_id) + (s.neden ? ' · ' + s.neden : '') });
        }))));
    }

    var oz = C.temizMetin(f.ozet);
    var aciklamalar = (f.ozetler || []).filter(function (o) { return o && o.metin && o.metin !== f.ozet && o.metin !== oz; });
    if (f.foto_aciklamasi && typeof f.foto_aciklamasi === 'string') aciklamalar.unshift({ kaynak_tur: 'kartvizit', metin: f.foto_aciklamasi });
    if (Array.isArray(f.foto_aciklamalari)) f.foto_aciklamalari.forEach(function (o) { if (o && o.metin) aciklamalar.push(o); });
    if (aciklamalar.length) {
      p.push(el('div', null, el('p', { class: 'et', text: 'Fotoğraf ve kaynak notları' }),
        el('ul', { class: 'ufak-liste' }, aciklamalar.map(function (o) {
          var foto = typeof o.foto === 'string' && C.fotoYoluMu(o.foto) ? o.foto : null;
          return el('li', null, el('b', { text: kaynakAdi(o.kaynak_tur) + ': ' }), C.metinTarihleri(String(o.metin)),
            foto ? [' · ', el('button', { type: 'button', class: 'metin-dug ufak', on: { click: function () { buyukResim(foto, ad.ad); } } }, 'Fotoğrafı gör')] : null);
        }))));
    }
    if ((f.belirsizler || []).length) {
      p.push(el('div', null, el('p', { class: 'et', text: 'Belirsiz okuma' }),
        el('ul', { class: 'ufak-liste' }, f.belirsizler.map(function (b) {
          return el('li', null, C.metinTarihleri(String(b.metin || '')), b.foto ? el('span', { class: 'dipnot' }, ' · ',
            el('button', { type: 'button', class: 'metin-dug ufak', on: { click: function () { buyukResim(b.foto, ad.ad); } } }, 'Fotoğrafı gör')) : null);
        }))));
    }
    var ekNot = [];
    (f.gecersiz_telefonlar || []).forEach(function (t) { ekNot.push('Çözülemeyen numara: ' + t); });
    if (f.whatsapp_kaynagi === 'cep' && !f.whatsapp_dogrulandi && (f.eylemler || {}).whatsapp) ekNot.push('WhatsApp düğmesi cep numarasından; hesabın açık olduğu doğrulanmadı.');
    if ((f.bilinmeyen_hizmetler || []).length) ekNot.push('Sözlükte olmayan hizmet: ' + f.bilinmeyen_hizmetler.join(', '));
    (f.destinasyonlar || []).forEach(function (x) { if (x.not) ekNot.push('Destinasyon notu, ' + (x.ulke || '') + ': ' + x.not); });
    D.ucus.havayollari.forEach(function (h) {
      if (!h.firmalar.some(function (x) { return x.id === f.id; })) return;
      h.belirsizler.forEach(function (b) { ekNot.push('Hat bilgisinde belirsiz, ' + h.ad + ': ' + b); });
      h.hatlar.forEach(function (t) { if (t.not) ekNot.push('Hat notu, ' + t.kalkis_il + ' - ' + t.varis_sehir + ': ' + t.not); });
    });
    Object.keys(f.hizmet_detay || {}).forEach(function (h) { var v = f.hizmet_detay[h]; if (v && C.temizMetin(v) !== C.metinTarihleri(v)) ekNot.push(hizmetAdi(h) + ': ' + v); });
    if (f.oncelik_nedeni && C.oncelikNedeni(f.oncelik_nedeni) === null) ekNot.push('Öncelik nedeni: ' + f.oncelik_nedeni);
    if (f.eksikler && !C.bosMu(f.eksikler)) ekNot.push('Eksikler: ' + f.eksikler);
    ekNot.forEach(function (n) { p.push(el('p', { class: 'dipnot', text: C.metinTarihleri(n) })); });

    var kaynaklar = (f.kaynaklar || []).map(function (k) {
      var url = C.guvenliHref(k.url);
      var bas = [kaynakAdi(k.kaynak_tur), k.ne_icin ? C.metinTarihleri(k.ne_icin) : null, k.tarih ? C.tarihGoster(k.tarih) : null].filter(Boolean).join(' · ');
      if (url && /^https?:/i.test(url)) {
        return el('li', null, el('p', { class: 'dipnot', text: bas }),
          el('a', { class: 'kucuk', href: url, target: '_blank', rel: 'noopener noreferrer', text: baglantiMetni(url) }));
      }
      var foto = [k.foto, k.ref].filter(function (x) { return typeof x === 'string' && C.fotoYoluMu(x); })[0];
      if (foto) {
        var etiket = typeof k.ref === 'string' && k.ref && !C.fotoYoluMu(k.ref) && !/[\/\\]|\.[a-z0-9]{2,4}$/i.test(k.ref) ? C.metinTarihleri(k.ref) : null;
        return el('li', null, el('p', { class: 'dipnot', text: bas }), etiket ? el('p', { class: 'kucuk', text: etiket }) : null,
          el('button', { type: 'button', class: 'metin-dug ufak', on: { click: function () { buyukResim(foto, ad.ad); } } }, 'Fotoğrafı gör'));
      }
      if (typeof k.ref === 'string' && k.ref && !/[\/\\]|\.[a-z0-9]{2,4}$/i.test(k.ref)) {
        return el('li', null, el('p', { class: 'dipnot', text: bas }), el('p', { class: 'kucuk', text: C.metinTarihleri(k.ref) }));
      }
      return null;
    }).filter(Boolean);
    if (kaynaklar.length) p.push(el('ul', { class: 'satir-liste kaynak-liste' }, kaynaklar));

    if ((f.adaylar || []).length) {
      var ad2 = f.adaylar.map(function (a) {
        var u = C.guvenliHref(a.url);
        return u && /^https?:/i.test(u) ? el('li', null, el('a', { class: 'kucuk', href: u, target: '_blank', rel: 'noopener noreferrer', text: baglantiMetni(u) }),
          a.neden ? el('p', { class: 'dipnot', text: a.neden }) : null) : null;
      }).filter(Boolean);
      if (ad2.length) p.push(el('div', null, el('p', { class: 'et', text: 'Doğrulanmamış site adayları' }), el('ul', { class: 'satir-liste' }, ad2)));
    }
    var ak = Object.keys(f.alan_kaynaklari || {}).filter(function (a) { return ALAN_ADLARI[a]; });
    if (ak.length) {
      p.push(el('div', null, el('p', { class: 'et', text: 'Hangi bilgi nereden' }),
        el('dl', { class: 'detay' }, ak.map(function (a) { return [el('dt', { text: ALAN_ADLARI[a] }), el('dd', { text: kaynakAdi(f.alan_kaynaklari[a]) })]; }))));
    }
    return el('details', { class: 'bolum ac-kapa kaynak-bolum', dataset: { ad: 'kaynaklar', bolum: 'kaynaklar' } },
      el('summary', null, el('span', { class: 'et', text: 'Kaynaklar ve güven' }), ikon('asagi', 'ok')),
      el('div', { class: 'kaynak-ic' }, p));
  }

  function kartGorseli(f) {
    var fot = C.fotoTurleri(f, D.kisiById);
    var yol = fot.brosur[0] || fot.kartvizit[0];
    var kap = el('span', { class: 'kart-gorsel' + (yol ? '' : ' bos-gorsel'), 'aria-hidden': 'true' }, ikon(C.pinIkonAdi(f)));
    if (yol) { var img = resim(yol); if (img) kap.appendChild(img); }
    return kap;
  }

  function kartEtiketi(f) {
    var p = [];
    if (f.tur && f.tur !== 'diger') p.push(turAdi(f.tur));
    var il = (f.iller || [])[0];
    if (il) p.push(il);
    else if (f.btk) p.push(C.trBaslik(f.btk));
    else if (f.konum && f.konum.ulke && f.konum.ulke !== 'Türkiye') p.push(f.konum.ulke);
    return p.join(' · ');
  }

  function listeCiz() {
    if (!D) return;
    var kap = temizle($('liste-icerik'));
    var l = C.sirala(S.gorunur, S.siralama, baglam());
    var ozet = $('liste-ozet');
    temizle(ozet);
    ekle(ozet, D.rehber.firmalar.length + ' firmadan ' + l.length + ' gösteriliyor');
    var konumsuz = l.filter(function (f) { return !C.konumluMu(f); }).length;
    if (konumsuz && !S.filtre.konumsuz) {
      ekle(ozet, [' · ', el('button', { type: 'button', class: 'metin-dug ufak', on: { click: function () { S.filtre.konumsuz = true; uygula(); } } }, konumsuz + ' firma haritada yok')]);
    }
    seciliGuncelle();
    if (!l.length) { ekle(kap, bosDurum('Sonuç yok', 'Aramayı ya da filtreleri gevşetin.', 'ara')); return; }
    if (S.gorunum === 'tablo' && !telefonMu()) {
      var bas = (S.secMod ? ['Seç'] : []).concat(['Firma', 'Tür', 'İl', 'Hizmetler', 'Durum', 'Son temas', 'Hızlı']);
      ekle(kap, el('div', { class: 'tablo-kap' }, el('table', { class: 'tablo' },
        el('caption', { class: 'gizli', text: 'İş ortakları tablosu' }),
        el('thead', null, el('tr', null, bas.map(function (b) { return el('th', { scope: 'col', text: b }); }))),
        el('tbody', null, l.map(function (f) {
          var d = D.durumlar[f.id];
          return el('tr', null,
            S.secMod ? el('td', null, secKutusu(f)) : null,
            el('td', null, firmaAdDugme(f), d.oncelik ? el('span', { class: 'tablo-yildiz', title: 'Öncelikli' }, ikon('yildiz')) : null),
            el('td', { text: f.tur !== 'diger' ? turAdi(f.tur) : '' }),
            el('td', { text: firmaIli(f) }),
            el('td', null, hizmetHaplari(f, 2)),
            el('td', null, durumRozeti(d)),
            el('td', { text: d.son_etkilesim ? C.tarihGoster(d.son_etkilesim) : '' }),
            el('td', null, kartEylemleri(f)));
        })))));
      return;
    }
    ekle(kap, el('div', { class: 'kart-izgara' }, l.map(function (f) {
      var d = D.durumlar[f.id];
      var oz = C.temizMetin(f.ozet);
      var et = kartEtiketi(f);
      var rozet = [d.oncelik ? oncelikRozeti() : null, durumRozeti(d)].filter(Boolean);
      return el('article', { class: 'kart firma-kart' + (S.secili[f.id] ? ' secili' : '') },
        el('div', { class: 'kart-ust' }, kartGorseli(f),
          el('div', { class: 'kart-baslik' }, et ? el('p', { class: 'et', text: et }) : null, el('h3', { class: 'kart-ad' }, firmaAdDugme(f))),
          S.secMod ? secKutusu(f) : null),
        hizmetHaplari(f, 2),
        oz ? el('p', { class: 'ozet', text: oz }) : null,
        el('div', { class: 'alt' }, rozet,
          d.son_etkilesim ? el('span', { class: 'dipnot', text: 'Son temas: ' + C.tarihGoster(d.son_etkilesim) }) : null,
          el('span', { class: 'arac-bosluk' }), kartEylemleri(f)));
    })));
  }

  function secKutusu(f) {
    return el('label', { class: 'sec-kutu' }, el('input', { type: 'checkbox', class: 'onay-kutu', checked: !!S.secili[f.id], 'aria-label': 'Seç: ' + firmaAdi(f),
      on: { change: function (e) {
        if (e.target.checked) S.secili[f.id] = true; else delete S.secili[f.id];
        var kart = e.target.closest ? e.target.closest('.firma-kart') : null;
        if (kart) kart.classList.toggle('secili', !!e.target.checked);
        seciliGuncelle();
      } } }));
  }

  function seciliGuncelle() {
    var n = Object.keys(S.secili).length;
    $('sec-cubugu').hidden = !S.secMod;
    $('vcard-toplu').disabled = !n;
    $('sec-say').textContent = n ? n + ' firma seçildi' : 'Kartlardaki kutuları işaretleyin';
  }

  function secModu(ac) {
    S.secMod = !!ac;
    if (!ac) S.secili = {};
    var m = $('liste-menu');
    if (m) m.open = false;
    listeCiz();
  }

  function siralamaSec(k) {
    if (!SIRALAMA_ADI[k]) k = 'oncelik';
    S.siralama = k;
    $('sirala-metin').textContent = SIRALAMA_ADI[k];
    var sm = $('sirala-menu');
    if (sm) sm.open = false;
    Array.prototype.forEach.call(document.querySelectorAll('[data-sirala]'), function (b) { b.setAttribute('aria-pressed', b.dataset.sirala === k ? 'true' : 'false'); });
    listeCiz();
  }

  function planHizmetCiz() {
    var kap = temizle($('plan-hizmetler'));
    PLAN_HIZMETLER.forEach(function (h) {
      var secili = S.plan.hizmetler.indexOf(h[0]) >= 0;
      ekle(kap, el('button', { type: 'button', class: 'secim', 'aria-pressed': secili ? 'true' : 'false', on: { click: function () {
        var i = S.plan.hizmetler.indexOf(h[0]);
        if (i < 0) S.plan.hizmetler.push(h[0]); else S.plan.hizmetler.splice(i, 1);
        planHizmetCiz();
        planSonucCiz();
      } } }, ikon(hizmetIkonu(h[0])), el('span', { class: 'secim-ad', text: h[1] }), ikon('tik', 'secim-tik')));
    });
  }

  function hedefSeciliCiz() {
    var kap = temizle($('hedef-secili'));
    if (!S.plan.hedefler.length) { ekle(kap, el('p', { class: 'dipnot', text: 'Henüz hedef seçilmedi.' })); return; }
    S.plan.hedefler.forEach(function (h, i) {
      ekle(kap, el('span', { class: 'hap' }, ikon(h.tur === 'il' ? 'konum' : 'web'), h.ad,
        el('button', { type: 'button', class: 'kaldir', 'aria-label': 'Hedefi kaldır: ' + h.ad,
          on: { click: function () { S.plan.hedefler.splice(i, 1); hedefSeciliCiz(); planSonucCiz(); } } }, ikon('kapat'))));
    });
  }

  function hedefOneriKur() {
    var girdi = $('hedef-girdi'), liste = $('hedef-oneri');
    var secenek = [], aktif = -1;
    function kapat() { liste.hidden = true; girdi.setAttribute('aria-expanded', 'false'); aktif = -1; girdi.removeAttribute('aria-activedescendant'); }
    function sec(o) {
      if (!S.plan.hedefler.some(function (h) { return h.tur === o.tur && h.ad === o.ad; })) S.plan.hedefler.push({ tur: o.tur, ad: o.ad });
      girdi.value = '';
      kapat();
      hedefSeciliCiz();
      planSonucCiz();
    }
    function ciz() {
      temizle(liste);
      var q = C.katla(girdi.value);
      if (!q || !D) { kapat(); return; }
      var tum = C.hedefSecenekleri(D.rehber.firmalar, D.rehber.sozluk.iller);
      secenek = tum.filter(function (o) { return C.katla(o.ad).indexOf(q) >= 0; }).slice(0, 12);
      if (!secenek.length) secenek = [{ tur: 'ulke', ad: girdi.value.trim(), sayi: 0, serbest: true }];
      secenek.forEach(function (o, i) {
        ekle(liste, el('li', { id: 'oneri-' + i, role: 'option', 'aria-selected': i === aktif ? 'true' : 'false',
          on: { mousedown: function (e) { e.preventDefault(); sec(o); } } },
        el('span', { text: o.ad }), el('span', { class: 'tur', text: (o.tur === 'il' ? 'il' : 'ülke ya da bölge') + (o.sayi ? ' · ' + o.sayi + ' firma' : '') })));
      });
      liste.hidden = false;
      girdi.setAttribute('aria-expanded', 'true');
    }
    girdi.addEventListener('input', function () { aktif = -1; ciz(); });
    girdi.addEventListener('blur', function () { setTimeout(kapat, 120); });
    girdi.addEventListener('keydown', function (e) {
      if (liste.hidden && e.key !== 'Enter') return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        aktif = (aktif + (e.key === 'ArrowDown' ? 1 : -1) + secenek.length) % secenek.length;
        ciz();
        girdi.setAttribute('aria-activedescendant', 'oneri-' + aktif);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (secenek.length) sec(secenek[aktif >= 0 ? aktif : 0]);
      } else if (e.key === 'Escape') { kapat(); e.stopPropagation(); }
    });
  }

  function planGitGuncelle(n) {
    var kap = $('plan-git-kap');
    if (!n) { kap.hidden = true; return; }
    $('plan-git-metin').textContent = 'Sonuçları gör (' + n + ' firma)';
    var sonuc = $('plan-sonuc');
    var r = sonuc.getBoundingClientRect ? sonuc.getBoundingClientRect() : null;
    kap.hidden = !!(r && r.top && r.top < (window.innerHeight || 800) * 0.7);
  }

  function planSonucCiz() {
    var kap = temizle($('plan-sonuc'));
    if (!D) return;
    var eylem = $('plan-eylem');
    if (!S.plan.hedefler.length || !S.plan.hizmetler.length) {
      eylem.hidden = true;
      S.planSonuc = null;
      planGitGuncelle(0);
      ekle(kap, bosDurum('Hedef ve hizmet seçin', 'Örneğin Japonya ve Uçak, Otel, Rehber. Her hizmet için kime sorabileceğiniz burada listelenir.', 'bavul'));
      return;
    }
    eylem.hidden = false;
    var sonuc = C.turAdaylari(D.rehber.firmalar, S.plan.hedefler, S.plan.hizmetler, baglam());
    S.planSonuc = sonuc;
    var tekil = {};
    sonuc.forEach(function (r) {
      var say = {};
      r.hedefler.forEach(function (h) { h.adaylar.concat(h.bolgesel).forEach(function (a) { say[a.firma.id] = tekil[a.firma.id] = 1; }); });
      r.genel.forEach(function (a) { say[a.firma.id] = 1; });
      ekle(kap, el('section', { class: 'kart plan-hizmet' },
        el('div', { class: 'grup-bas' }, ikonDaire(hizmetIkonu(r.hizmet), 'buyuk'), el('h2', { class: 'grup-ad', text: hizmetAdi(r.hizmet) }),
          el('span', { class: 'say', text: String(Object.keys(say).length) })),
        el('div', { class: 'plan-hedefler' }, r.hedefler.map(function (h) {
          var etiket = h.hedef.ad + ' · ' + (h.hedef.tur === 'il' ? 'buradakiler ve buraya hizmet verenler' : 'buraya hizmet verenler');
          return el('div', { class: 'plan-hedef' }, el('p', { class: 'et', text: etiket }),
            h.adaylar.length ? adayListesi(h.adaylar, 5, r.hizmet) : (h.bolgesel.length ? null : el('p', { class: 'dipnot', text: 'Bu hedef için aday yok.' })),
            h.bolgesel.length ? [el('p', { class: 'alt-et', text: 'Bölgesel hizmet' }), adayListesi(h.bolgesel, 3, r.hizmet)] : null);
        })),
        r.genel.length ? el('details', { class: 'ac-kapa' }, el('summary', null, 'Bölge belirtmeyen adaylar (' + r.genel.length + ')', ikon('asagi', 'ok')),
          adayListesi(r.genel, 8, r.hizmet)) : null));
    });
    planGitGuncelle(Object.keys(tekil).length);
  }

  function adayListesi(adaylar, enCok, hizmet) {
    function satir(a) {
      var f = a.firma, d = D.durumlar[f.id], k = C.ilkKisi(f, D.kisiById);
      var izmir = (f.iller || []).indexOf('İzmir') >= 0;
      var etiket = [d.oncelik ? oncelikRozeti() : null, izmir ? el('span', { class: 'rozet', text: "İzmir'de ofisi var" }) : null, zayifHap(f, hizmet)].filter(Boolean);
      var aciklama = C.temizMetin((f.hizmet_detay || {})[hizmet]) || C.temizMetin(f.ozet);
      return el('div', { class: 'aday' },
        el('div', { class: 'aday-bas' }, firmaAdDugme(f), etiket.length ? el('div', { class: 'rozetler' }, etiket) : null),
        tekEylem(f, k) || el('span'),
        k ? el('p', { class: 'kisi-adi', text: kisiAdi(k) + (k.unvan ? ' · ' + k.unvan : '') }) : null,
        aciklama ? el('p', { class: 'tek-satir', text: aciklama }) : null);
    }
    var ilk = adaylar.slice(0, enCok).map(satir);
    var kalan = adaylar.slice(enCok);
    return [ilk, kalan.length ? el('details', { class: 'ac-kapa' }, el('summary', null, kalan.length + ' aday daha', ikon('asagi', 'ok')), kalan.map(satir)) : null];
  }

  function takipCiz() {
    if (!D) return;
    var kap = temizle($('takip-icerik'));
    var r = D.rehber;
    var F = r.firmalar;
    var bugun = C.bugunTR();
    var ist = C.istatistikHesapla(F, r.kisiler);
    ekle(kap, el('div', { class: 'ozet-kart', role: 'group', 'aria-label': 'Özet' }, [
      ['Firma', ist.firma], ['Kişi', ist.kisi], ['Firması olan il', ist.firmasiOlanIl], ['Hizmet verilen ülke', ist.hizmetVerilenUlke]
    ].map(function (x) { return el('div', { class: 'ozet-hucre' }, el('div', { class: 'deger', text: String(x[1] || 0) }), el('div', { class: 'ad', text: x[0] })); })));

    var adimlar = [];
    F.forEach(function (f) {
      var sa = D.durumlar[f.id].sonraki_adim;
      if (sa && sa.tarih) adimlar.push({ f: f, kim: null, sa: sa });
      (f.kisi_idleri || []).forEach(function (id) {
        var k = D.kisiById[id];
        var ks = k && kisiCrm(k).sonraki_adim;
        if (ks && ks.tarih) adimlar.push({ f: f, kim: kisiAdi(k), sa: ks });
      });
    });
    var gelmis = adimlar.filter(function (a) { return a.sa.tarih <= bugun; }).sort(function (a, b) { return a.sa.tarih.localeCompare(b.sa.tarih); });
    var yaklasan = adimlar.filter(function (a) { return a.sa.tarih > bugun; }).sort(function (a, b) { return a.sa.tarih.localeCompare(b.sa.tarih); }).slice(0, 8);
    function adimSatiri(a) {
      return firmaSatiri(a.f, C.tarihGoster(a.sa.tarih) + (a.kim ? ' · ' + a.kim : '') + (a.sa.metin ? ' · ' + a.sa.metin : ''));
    }
    var evrak = F.filter(function (f) { return D.durumlar[f.id].evrakBekliyor; });
    function evrakSatiri(f) {
      var d = D.durumlar[f.id];
      var t = d.evrak.filter(function (x) { return x.durum === 'tamam'; }).length;
      var g = d.evrak.filter(function (x) { return x.durum === 'gonderildi'; }).length;
      return firmaSatiri(f, 'Evrak: ' + d.evrak.length + ' belgeden ' + t + ' tamam' + (g ? ', ' + g + ' gönderildi' : ''));
    }
    var bugunIc = gelmis.map(adimSatiri).concat(evrak.map(evrakSatiri));
    ekle(kap, bolum('Bugün', bugunIc.length || null, bugunIc.length ? bugunIc : el('p', { class: 'bos-satir', text: 'Bugüne düşen adım yok' }), 'takip-bolum'));

    var oncelikli = C.sirala(F.filter(function (f) { return D.durumlar[f.id].oncelik; }), 'oncelik', baglam());
    ekle(kap, bolum('Öncelikliler', oncelikli.length || null, oncelikli.length ? oncelikli.map(function (f) { return firmaSatiri(f, tekSatir(f)); })
      : el('p', { class: 'bos-satir', text: 'Öncelikli firma yok. Firma sayfasındaki yıldızla eklenir.' }), 'takip-bolum'));

    var daha = [];
    if (yaklasan.length) daha.push(bolum('Yaklaşan adımlar', yaklasan.length, yaklasan.map(adimSatiri)));
    var kisiListe = r.kisiler.filter(function (k) { return (k.kaynak_turleri || []).indexOf('kartvizit') >= 0; }).slice(-12).reverse();
    if (kisiListe.length) {
      daha.push(bolum('Fuarda tanışılan kişiler', kisiListe.length, kisiListe.map(function (k) {
        var f = D.firmaById[k.firma_id];
        return el('div', { class: 'firma-satir' },
          el('button', { type: 'button', class: 'ad-dug', text: kisiAdi(k), on: { click: function () { firmaAc(k.firma_id); } } }),
          f ? tekEylem(f, k) || el('span') : el('span'),
          el('p', { class: 'tek-satir', text: [f ? firmaAdi(f) : '', k.unvan || ''].filter(Boolean).join(' · ') }));
      })));
    }
    var ok = r.okunamayan_fotolar || [];
    if (ok.length) {
      daha.push(bolum('Okunamayan fotoğraflar', ok.length, [
        el('p', { class: 'dipnot', text: 'Okunamayan fotoğraflar sonda; elle bakılması gerekenler.' }),
        el('div', { class: 'foto-serit' }, ok.map(function (x, i) { return fotoDugmesi(x.foto, 'Okunamayan fotoğraf ' + (i + 1), 'serit-resim'); }).filter(Boolean)),
        el('ul', { class: 'ufak-liste' }, ok.map(function (x, i) { var n = C.temizMetin(x.neden); return n ? el('li', { text: 'Fotoğraf ' + (i + 1) + ': ' + n }) : null; }).filter(Boolean))
      ]));
    }
    var dag = {};
    F.forEach(function (f) { var g = {}; C.tumHizmetler(f).forEach(function (h) { if (!g[h]) { g[h] = 1; dag[h] = (dag[h] || 0) + 1; } }); });
    var dagK = Object.keys(dag).sort(function (a, b) { return dag[b] - dag[a]; });
    var enCok = Math.max.apply(null, dagK.map(function (k) { return dag[k]; }).concat([1]));
    if (dagK.length) {
      daha.push(bolum('Hizmet dağılımı', null, el('ul', { class: 'cubuk-liste' }, dagK.map(function (h) {
        var dolu = el('span');
        dolu.style.width = Math.max(4, Math.round(100 * dag[h] / enCok)) + '%';
        return el('li', null, el('span', { class: 'ad' }, ikon(hizmetIkonu(h)), hizmetAdi(h)),
          el('span', { class: 'cubuk', 'aria-hidden': 'true' }, dolu),
          el('span', { class: 'deger', text: String(dag[h]) }));
      }))));
    }
    var ar = {}, kk = {};
    F.forEach(function (f) {
      var a = f.arastirma_durumu || 'bekliyor'; ar[a] = (ar[a] || 0) + 1;
      var k = f.konum ? f.konum.kesinlik : 'yok'; kk[k] = (kk[k] || 0) + 1;
    });
    var iletisimsiz = F.filter(function (f) { return !(f.telefonlar || []).length && !(f.emailler || []).length && !(f.kisi_idleri || []).length; }).length;
    daha.push(bolum('Araştırma kapsamı', null, el('ul', { class: 'satir-liste' },
      el('li', { class: 'kucuk', text: 'Hizmet verilen il: ' + ist.hizmetVerilenIl }),
      el('li', { class: 'kucuk', text: 'Web araştırması yapılan: ' + (ar.arastirildi || 0) + ' · bulunamayan: ' + (ar.bulunamadi || 0) + ' · bekleyen: ' + (ar.bekliyor || 0) + ' · fuar listesi dışı: ' + (ar.kapsam_disi || 0) }),
      el('li', { class: 'kucuk', text: 'Konum kesin: ' + ((kk.tam || 0) + (kk.adres || 0)) + ' · ilçe: ' + (kk.ilce || 0) + ' · il ya da bölge: ' + ((kk.il || 0) + (kk.bolge || 0)) + ' · ülke: ' + (kk.ulke || 0) + ' · yok: ' + (kk.yok || 0) }),
      el('li', { class: 'kucuk', text: 'İletişim bilgisi olmayan: ' + iletisimsiz }),
      r.uretim_zamani ? el('li', { class: 'kucuk', text: 'Rehber güncellemesi: ' + C.tarihGoster(r.uretim_zamani) }) : null)));
    if (S.yayin) {
      daha.push(el('div', { class: 'bolum' }, el('p', { class: 'dipnot', text: 'Bu sürüm yalnız okumak için; not eklemek için ofisteki paneli kullanın.' }),
        el('button', { type: 'button', class: 'dug ikincil k', on: { click: function () { cihazdaUnut(); } } }, ikon('kilit'), 'Bu cihazda kilitle')));
    }
    ekle(kap, el('details', { class: 'ac-kapa takip-daha', dataset: { ad: 'takip-daha' } },
      el('summary', null, el('span', { text: 'Daha fazla' }), ikon('asagi', 'ok')), el('div', { class: 'takip-izgara' }, daha)));
  }

  var IDB_AD = 'kesifteler-is-ortaklari', IDB_DEPO = 'anahtar', IDB_ANAHTAR = 'v1';

  function idbAc() {
    return new Promise(function (coz) {
      var bitti = false;
      var z = setTimeout(function () { if (!bitti) { bitti = true; coz(null); } }, 2500);
      function son(v) { if (bitti) return; bitti = true; clearTimeout(z); coz(v); }
      try {
        if (!window.indexedDB) { son(null); return; }
        var istek = window.indexedDB.open(IDB_AD, 1);
        istek.onupgradeneeded = function () { try { istek.result.createObjectStore(IDB_DEPO); } catch (e) {   } };
        istek.onsuccess = function () { son(istek.result); };
        istek.onerror = function () { son(null); };
        istek.onblocked = function () { son(null); };
      } catch (e) { son(null); }
    });
  }

  function idbIs(yazma, fn) {
    return idbAc().then(function (db) {
      if (!db) return null;
      return new Promise(function (coz) {
        try {
          var tx = db.transaction(IDB_DEPO, yazma ? 'readwrite' : 'readonly');
          var istek = fn(tx.objectStore(IDB_DEPO));
          tx.oncomplete = function () { try { db.close(); } catch (e) {   } coz(istek && istek.result !== undefined ? istek.result : null); };
          tx.onerror = tx.onabort = function () { try { db.close(); } catch (e) {   } coz(null); };
        } catch (e) { coz(null); }
      });
    }).catch(function () { return null; });
  }

  function anahtarHatirla(anahtar) {
    return idbIs(true, function (d) { return d.put({ tuz: KAYNAK.bilgi.salt, anahtar: anahtar }, IDB_ANAHTAR); });
  }
  function hatirlananAnahtar() {
    return idbIs(false, function (d) { return d.get(IDB_ANAHTAR); }).then(function (v) {
      return v && v.tuz === KAYNAK.bilgi.salt && v.anahtar ? v.anahtar : null;
    });
  }
  function anahtarUnut() { return idbIs(true, function (d) { return d.delete(IDB_ANAHTAR); }); }

  function cihazdaUnut() {
    anahtarUnut().then(function () { try { window.location.reload(); } catch (e) {   } });
  }

  function kilitliDurum(kilitli) {
    document.body.classList.toggle('kilitli', !!kilitli);
    $('kilit').hidden = !kilitli;
  }

  function kilitHata(m) {
    var h = $('kilit-hata');
    h.textContent = m || '';
    h.hidden = !m;
  }

  function veriZarfi() {
    if (KAYNAK.zarf) return Promise.resolve(KAYNAK.zarf);
    return fetch('veri.enc', { credentials: 'same-origin', cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('indirilemedi');
      return r.json();
    }).then(function (z) { KAYNAK.zarf = z; return z; });
  }

  function veriAc(anahtar) {
    return veriZarfi().then(function (z) { return C.yayinVerisiCoz(z, anahtar); }).then(function (v) {
      KAYNAK.anahtar = anahtar;
      KAYNAK.fotoHarita = v.foto_haritasi || {};
      gozlemciKur();
      kilitliDurum(false);
      veriHazir({ rehber: v.rehber, crm: v.crm });
      if (!depoOku('b2b-okuma-notu')) { depoYaz('b2b-okuma-notu', '1'); bildir('Bu sürüm yalnız okumak için; not eklemek için ofisteki paneli kullanın.'); }
      return true;
    });
  }

  function kilitGoster() {
    kilitliDurum(true);
    kilitHata('');
    var p = $('kilit-parola');
    setTimeout(function () { try { p.focus(); } catch (e) {   } }, 50);
  }

  function kilitKur() {
    var form = $('kilit-form'), girdi = $('kilit-parola'), dug = $('kilit-ac'), metin = $('kilit-ac-metin');
    $('kilit-goster').addEventListener('click', function () {
      var acik = girdi.type === 'text';
      girdi.type = acik ? 'password' : 'text';
      this.setAttribute('aria-pressed', acik ? 'false' : 'true');
      this.setAttribute('aria-label', acik ? 'Parolayı göster' : 'Parolayı gizle');
    });
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (dug.disabled) return;
      var ham = girdi.value || '';
      if (!ham.trim()) { kilitHata('Parolayı yazın.'); girdi.focus(); return; }
      var denemeler = [ham.trim()];
      if (ham !== ham.trim()) denemeler.push(ham);
      dug.disabled = true;
      metin.textContent = 'Açılıyor…';
      kilitHata('');
      var hatirla = $('kilit-hatirla').checked;
      veriZarfi().then(function () {
        var i = 0;
        function dene() {
          if (i >= denemeler.length) throw new Error('parola');
          var p = denemeler[i++];
          return C.anahtarTuret(p, KAYNAK.bilgi).then(function (k) {
            return veriAc(k).then(function () { return k; });
          }).catch(function (e) { if (e && e.message === 'indirilemedi') throw e; return dene(); });
        }
        return dene();
      }).then(function (k) {
        girdi.value = '';
        denemeler = null;
        if (hatirla) anahtarHatirla(k);
      }, function (e) {
        if (e && e.message === 'indirilemedi') kilitHata('Veri indirilemedi. Bağlantınızı kontrol edip yeniden deneyin.');
        else kilitHata('Parola tutmadı. Büyük ve küçük harflere dikkat edip yeniden deneyin.');
        try { girdi.select(); } catch (x) {   }
      }).then(function () {
        dug.disabled = false;
        metin.textContent = 'Aç';
      });
    });
  }

  function gecerliYazan(ad) {
    var l = (D && D.rehber.sozluk.yazanlar) || ['Musa', 'Kerem'];
    return l.indexOf(ad) >= 0 ? ad : l[0];
  }

  function yazanSec(ad) {
    S.yazan = gecerliYazan(ad);
    depoYaz('b2b-yazan', S.yazan);
  }

  function olaylariBagla() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-ekran]'), function (b) {
      b.addEventListener('click', function () { if (D) ekranGoster(b.dataset.ekran); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-katman]'), function (b) {
      b.addEventListener('click', function () { haritaSayfaAc(false); katmanSec(b.dataset.katman); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-mod]'), function (b) {
      b.addEventListener('click', function () { if (!D) return; haritaSayfaAc(false); modSec(b.dataset.mod, true); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-gorunum]'), function (b) {
      b.addEventListener('click', function () {
        S.gorunum = b.dataset.gorunum;
        Array.prototype.forEach.call(document.querySelectorAll('[data-gorunum]'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        listeCiz();
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-sirala]'), function (b) {
      b.addEventListener('click', function () { siralamaSec(b.dataset.sirala); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('.filtre-ac'), function (b) { b.addEventListener('click', function () { filtreAc(true); }); });
    $('filtre-kapat').addEventListener('click', function () { filtreAc(false); });
    $('filtre-uygula').addEventListener('click', function () { filtreAc(false); });
    $('filtre-temizle').addEventListener('click', function () {
      var m = S.filtre.metin;
      S.filtre = C.bosFiltre();
      S.filtre.metin = m;
      uygula();
    });
    $('perde').addEventListener('click', function () { if (!$('buyuk-resim').hidden) buyukResimKapat(); else filtreAc(false); });
    $('buyuk-kapat').addEventListener('click', buyukResimKapat);
    $('cekmece-kapat').addEventListener('click', function () { cekmeceKapat(); });

    $('cekmece').addEventListener('animationend', function (e) { if (e.target === $('cekmece')) etiketPlanla(); });
    $('harita-hap').addEventListener('click', function () { haritaSayfaAc($('harita-sayfa').hidden || S.sayfa !== 'bolge', 'bolge'); });
    $('ucus-secim').addEventListener('click', function () { if (D) haritaSayfaAc($('harita-sayfa').hidden || S.sayfa !== 'ucus', 'ucus'); });
    $('harita-sayfa-kapat').addEventListener('click', function () {
      var odak = S.sayfa === 'ucus' ? $('ucus-secim') : $('harita-hap');
      haritaSayfaAc(false);
      odak.focus();
    });
    window.addEventListener('popstate', function () {
      if (S.gecmisYoksay) { S.gecmisYoksay = false; return; }
      var tur = S.gecmis;
      S.gecmis = null;
      if (!$('buyuk-resim').hidden) buyukResimKapat();
      if (tur === 'filtre') filtreAc(false, true);
      else if (tur === 'cekmece' && S.cekmece) {
        if (S.yigin.length) { S.cekmece = S.yigin.pop(); cekmeceCiz(false); gecmisIt('cekmece'); }
        else cekmeceKapat(true);
      }
    });
    $('cekmece-geri').addEventListener('click', function () { cekmeceGeri(); });
    $('csv-indir').addEventListener('click', function () {
      var csv = C.csvOlustur(C.sirala(S.gorunur, S.siralama, baglam()), baglam(), D.rehber.hizmet_sozlugu, durumAdlari());
      indir(csv, 'is-ortaklari-' + C.bugunTR() + '.csv', 'text/csv;charset=utf-8');
      $('liste-menu').open = false;
    });
    $('sec-mod').addEventListener('click', function () { secModu(true); });
    $('sec-vazgec').addEventListener('click', function () { secModu(false); });
    $('vcard-toplu').addEventListener('click', function () {
      var f = Object.keys(S.secili).map(function (id) { return D.firmaById[id]; }).filter(Boolean);
      var v = C.topluVcard(f, D.kisiById);
      if (v) indir(v, 'is-ortaklari-' + f.length + '-firma.vcf', 'text/vcard;charset=utf-8');
    });
    $('plan-kopyala').addEventListener('click', function () {
      if (!S.planSonuc) return;
      kopyala(C.planMetni(S.planSonuc, S.plan.hedefler, hizmetAdlari(), D.kisiById, C.bugunTR(), 3));
    });
    $('plan-git').addEventListener('click', function () {
      var s = $('plan-sonuc');
      if (s.scrollIntoView) s.scrollIntoView({ behavior: 'smooth', block: 'start' });
      $('plan-git-kap').hidden = true;
      var ilk = s.querySelector('.aday .ad-dug');
      if (ilk) { try { ilk.focus({ preventScroll: true }); } catch (e) {   } }
    });
    $('ekran-plan').addEventListener('scroll', function () { if (S.planSonuc) planSonucSay(); }, { passive: true });
    var zam;
    $('arama').addEventListener('input', function (e) {
      clearTimeout(zam);
      zam = setTimeout(function () { S.filtre.metin = e.target.value; if (D) uygula(); }, 150);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (!$('buyuk-resim').hidden) { buyukResimKapat(); return; }
      if ($('filtreler').classList.contains('acik')) { filtreAc(false); return; }
      if (!$('harita-sayfa').hidden) { haritaSayfaAc(false); return; }
      var acikMenu = Array.prototype.filter.call(document.querySelectorAll('details.menu'), function (m) { return m.open; });
      if (acikMenu.length) { acikMenu.forEach(function (m) { m.open = false; }); return; }
      if (S.cekmece) cekmeceKapat();
    });
    document.addEventListener('click', function (e) {
      Array.prototype.forEach.call(document.querySelectorAll('details.menu'), function (m) { if (m.open && !m.contains(e.target)) m.open = false; });
    });
    hedefOneriKur();
  }

  function planSonucSay() {
    if (!S.planSonuc) return;
    var tekil = {};
    S.planSonuc.forEach(function (r) { r.hedefler.forEach(function (h) { h.adaylar.concat(h.bolgesel).forEach(function (a) { tekil[a.firma.id] = 1; }); }); });
    planGitGuncelle(Object.keys(tekil).length);
  }

  function yukleniyor(kap) {
    ekle(temizle(kap), el('div', { class: 'yukleniyor' }, el('div', null, el('span', { class: 'dalga', 'aria-hidden': 'true' }, el('i'), el('i'), el('i')),
      el('p', { class: 'dipnot', text: 'Rehber yükleniyor' }))));
  }

  function hataGoster(baslik, metin) {
    var y = $('harita-yok');
    temizle(y);
    y.hidden = false;
    ekle(y, bosDurum(baslik, metin, 'uyari'));
    ['liste-icerik', 'takip-icerik', 'plan-sonuc'].forEach(function (id) { ekle(temizle($(id)), bosDurum(baslik, metin, 'uyari')); });
  }

  function veriHazir(yanit) {
    try {
      hazirla(yanit);
      S.yazan = gecerliYazan(depoOku('b2b-yazan') || S.yazan);
      S.mod = MODLAR.indexOf(depoOku('b2b-harita-modu')) >= 0 ? depoOku('b2b-harita-modu') : 'hizmet';
      S.havayolu = depoOku('b2b-havayolu') || '';
      ucusDurumYenile();
      S.gorunur = C.filtrele(D.rehber.firmalar, S.filtre, baglam());
      filtreCiz();
      modGoster();
      ucusSecimCiz();
      haritaKur();
      ekranGoster('harita');
      temizle($('liste-icerik'));
    } catch (e) {
      if (window.console && console.error) console.error(e);
      hataGoster('Panel açılırken hata oluştu', 'Sayfayı yenileyin. Sorun sürerse rehberin yeniden hazırlanması gerekir.');
    }
  }

  function yerelBasla() {
    fetch('api/rehber', { headers: { Accept: 'application/json' }, credentials: 'same-origin' }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { r: r, j: j }; });
    }).then(function (x) {
      if (!x.r.ok) {
        hataGoster(x.r.status === 503 ? 'Rehber henüz üretilmedi' : 'Rehber okunamadı', x.j.hata || ('Sunucu ' + x.r.status + ' döndü'));
        return;
      }
      veriHazir(x.j);
      if (x.j.bozuk_olay_satiri) bildir('Olay günlüğünde ' + x.j.bozuk_olay_satiri + ' okunamayan satır atlandı', true);
      var karsiliksiz = Number(x.j.karsiliksiz_olay_sayisi || x.j.karsiliksiz_olay || 0);
      if (karsiliksiz > 0) bildir(karsiliksiz + ' CRM kaydı rehberde karşılığını bulamadı; rehber kimlikleri kontrol edilmeli', true);
    }, function () {
      hataGoster('Sunucuya ulaşılamadı', 'python3 sunucu.py ile başlatıp sayfayı yenileyin.');
    });
  }

  function yayinBasla() {
    S.yayin = true;
    document.body.classList.add('yayin');
    kilitKur();
    kilitliDurum(true);
    hatirlananAnahtar().then(function (k) {
      if (!k) { kilitGoster(); return; }
      return veriAc(k).catch(function () { anahtarUnut(); kilitGoster(); });
    }, function () { kilitGoster(); });
  }

  function modBelirle() {
    var m = document.querySelector('meta[name="calisma-modu"]');
    var isaret = m ? String(m.getAttribute('content') || '').trim() : '';
    if (isaret !== 'yayin') return Promise.resolve('yerel');
    return fetch('anahtar.json', { credentials: 'same-origin', cache: 'no-cache' }).then(function (r) {
      return r.ok ? r.json().catch(function () { return null; }) : null;
    }, function () { return null; }).then(function (a) {
      if (C.anahtarBilgisiGecerli(a)) { KAYNAK.bilgi = a; return 'yayin'; }
      return 'yayin-eksik';
    });
  }

  function basla() {
    olaylariBagla();
    yukleniyor($('liste-icerik'));
    modBelirle().then(function (mod) {
      if (mod === 'yayin') yayinBasla();
      else if (mod === 'yayin-eksik') { S.yayin = true; hataGoster('Yayın açılamadı', 'Yayın dosyaları eksik ya da bozuk. Bağlantıyı paylaşan kişiye haber verin.'); }
      else yerelBasla();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', basla);
  else basla();
})();
