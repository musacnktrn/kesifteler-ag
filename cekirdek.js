(function (kok) {
  'use strict';

  var KATLA = { 'ç': 'c', 'Ç': 'c', 'ğ': 'g', 'Ğ': 'g', 'ı': 'i', 'I': 'i', 'İ': 'i', 'ö': 'o', 'Ö': 'o',
    'ş': 's', 'Ş': 's', 'ü': 'u', 'Ü': 'u', 'â': 'a', 'Â': 'a', 'î': 'i', 'Î': 'i', 'û': 'u', 'Û': 'u' };

  function katla(s) {
    if (s === null || s === undefined) return '';
    var t = String(s).replace(/[çÇğĞıIİöÖşŞüÜâÂîÎûÛ]/g, function (c) { return KATLA[c]; });
    t = t.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase();
    return t.replace(/\s+/g, ' ').trim();
  }

  function temizUrl(u) {
    if (typeof u !== 'string') return null;
    var t = u.trim();
    if (!t || /[\s<>"'`\\]/.test(t)) return null;
    return t;
  }

  function guvenliHref(u) {
    var t = temizUrl(u);
    if (!t) return null;
    if (/^https?:\/\/[^\/?#]+/i.test(t)) return t;
    if (/^tel:\+\d{7,15}$/.test(t)) return t;
    if (/^mailto:[^@?&#\/:]+@[^@?&#\/:]+\.[^@?&#\/:]+$/i.test(t)) return t;
    return null;
  }

  var EYLEM_DESEN = {
    ara: /^tel:\+\d{7,15}$/,
    whatsapp: /^https:\/\/wa\.me\/\d{7,15}$/,
    eposta: /^mailto:[^@?&#\/:]+@[^@?&#\/:]+\.[^@?&#\/:]+$/i,
    yol_google: /^https:\/\/www\.google\.com\/maps\/(dir|search)\//,
    yol_apple: /^https:\/\/maps\.apple\.com\//,
    harita_ara: /^https:\/\/www\.google\.com\/maps\/(search|place|dir)\//,
    harita_url: /^https:\/\/(maps\.app\.goo\.gl\/|goo\.gl\/maps\/|www\.google\.[a-z.]+\/maps|maps\.google\.[a-z.]+\/|maps\.apple\.com\/)/,
    harita_ac: /^https:\/\/(maps\.app\.goo\.gl\/|goo\.gl\/maps\/|www\.google\.[a-z.]+\/maps|maps\.google\.[a-z.]+\/|maps\.apple\.com\/)/,
    instagram: /^https:\/\/([a-z0-9-]+\.)?instagram\.com\//,
    facebook: /^https:\/\/([a-z0-9-]+\.)?(facebook|fb)\.com\//,
    linkedin: /^https:\/\/([a-z0-9-]+\.)?linkedin\.com\//,
    youtube: /^https:\/\/([a-z0-9-]+\.)?youtube\.com\/|^https:\/\/youtu\.be\//,
    web: /^https?:\/\/[^\/?#\s]+\.[^\/?#\s]+/
  };
  var HTTPS_YUKSELT = { instagram: 1, facebook: 1, linkedin: 1, youtube: 1 };

  function eylemHref(tur, u) {
    var t = temizUrl(u);
    if (!t) return null;
    if (HTTPS_YUKSELT[tur] && /^http:\/\//i.test(t)) t = 'https://' + t.slice(7);
    var d = EYLEM_DESEN[tur];
    if (!d) return guvenliHref(t);
    return d.test(t) ? t : null;
  }

  function guvenliGorsel(u) {
    var t = temizUrl(u);
    if (!t) return null;
    t = t.replace(/^\.?\//, '');
    if (t.indexOf('..') >= 0) return null;
    return /^kaynak\/(kartvizit|brosur|fuar-foto)\/[A-Za-z0-9._\-]+\.(jpe?g|png|webp|gif)$/i.test(t) ? t : null;
  }

  function fotoUrl(yol) { return guvenliGorsel(yol); }
  function fotoYoluMu(s) { return !!guvenliGorsel(s); }

  function telefonGoster(e164) {
    if (typeof e164 !== 'string') return '';
    var m = /^\+90(\d{3})(\d{3})(\d{2})(\d{2})$/.exec(e164);
    if (m) return '+90 ' + m[1] + ' ' + m[2] + ' ' + m[3] + ' ' + m[4];
    m = /^\+90(444)(\d{2})(\d{2})$/.exec(e164);
    if (m) return '+90 ' + m[1] + ' ' + m[2] + ' ' + m[3];
    return e164;
  }

  var AYLAR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

  function tarihGoster(s) {
    if (!s || typeof s !== 'string') return '';
    var m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(s);
    if (!m) return s;
    var ay = parseInt(m[2], 10);
    if (ay < 1 || ay > 12) return s;
    var t = parseInt(m[3], 10) + ' ' + AYLAR[ay - 1] + ' ' + m[1];
    if (m[4]) t += ' ' + m[4] + ':' + m[5];
    return t;
  }

  function metinTarihleri(s) {
    if (typeof s !== 'string') return '';
    return s.replace(/\b(\d{4})-(\d{2})-(\d{2})(?:T\d{2}:\d{2}(?::\d{2})?(?:\.\d+)?(?:Z|[+\-]\d{2}:?\d{2})?)?\b/g, function (x, y, a, g) {
      return tarihGoster(y + '-' + a + '-' + g);
    });
  }

  function bugunTR(simdi) {
    var d = new Date((simdi === undefined ? Date.now() : simdi) + 3 * 3600 * 1000);
    return d.toISOString().slice(0, 10);
  }

  var BOS_DEGERLER = ['', '-', 'yok', 'yok.', 'veri yok', 'veri yok.', 'bilinmiyor', 'bilinmiyor.', 'null', 'none', 'n/a', 'belirsiz'];
  function bosMu(s) {
    if (s === null || s === undefined) return true;
    var k = katla(s);
    return BOS_DEGERLER.indexOf(k) >= 0 || /^veri yok\b/.test(k);
  }

  var IC_DIL = [/kartvizit/, /kisi yuzu/, /gorulmedi/, /beyan/, /eslesme aday/, /dogrulan/, /\bveri yok\b/, /\broot\b/,
    /\byalniz\b.{0,60}\balaninda\b/, /\bfoto(graf)?\b.{0,20}\b(okuma|okundu)/, /\bcikarim/,
    /\bguven (dusuk|orta|yuksek)\b/, /\bimg_\d+/, /kaynak\/(fuar-foto|kartvizit|brosur)\//, /websearch/, /arama kotasi|otur[u]m(un)? (web )?arama/];
  function icDilMi(s) {
    var k = katla(s);
    for (var i = 0; i < IC_DIL.length; i++) if (IC_DIL[i].test(k)) return true;
    return false;
  }

  function temizMetin(s) {
    if (typeof s !== 'string' || bosMu(s)) return '';
    var t = s.replace(/\s*\(([^()]*)\)/g, function (x, ic) { return icDilMi(ic) ? '' : x; }).trim();
    if (!t || icDilMi(t) || bosMu(t)) return '';
    return metinTarihleri(t).replace(/\u2014/g, '-');
  }

  function onekAt(s) {
    return String(s || '').replace(/^\s*(?:[^\s:]{1,20}\s+)?(?:[çÇ]ıkarım(?:ı)?|[tT]ahmin)\s*:\s*/, '');
  }

  function adAyir(ad) {
    var s = typeof ad === 'string' ? ad.trim() : '';
    var notlar = [];
    var kalan = s.replace(/\s*\(([^()]*)\)/g, function (x, ic) { var n = ic.trim(); if (n) notlar.push(n); return ''; });
    var nokta = kalan.split(/\s+[·•]\s+/);
    if (nokta.length > 1) { kalan = nokta[0]; notlar = notlar.concat(nokta.slice(1)); }
    kalan = kalan.replace(/\s{2,}/g, ' ').replace(/^[\s\/,·-]+|[\s\/,·-]+$/g, '').trim();
    if (!kalan) kalan = s.replace(/[()]/g, '').trim();
    var not = notlar.map(function (n) { return n.replace(/\s+/g, ' ').trim(); })
      .filter(function (n) { return n && !icDilMi(n); }).join(' · ');
    return { ad: kalan, not: not };
  }

  var BUYUK_KALIR = ['BTK', 'GSA', 'THY', 'TÜRSAB', 'DMC', 'MICE', 'PHD', 'LTD', 'ŞTİ', 'AŞ', 'VIP', 'TSO', 'KKTC', 'ABD', 'AB', 'IATA', 'B2B', 'SPA', 'TTI'];
  var KUCUK_BAGLAC = { 'VE': 've', 'İLE': 'ile', 'VEYA': 'veya' };

  function trBaslik(s) {
    if (typeof s !== 'string' || !s) return s || '';
    return s.replace(/[A-Za-zÇĞİÖŞÜÂÎÛçğıöşüâîû0-9]+/g, function (w) {
      if (KUCUK_BAGLAC[w]) return KUCUK_BAGLAC[w];
      if (w.length <= 2 || /\d/.test(w)) return w;
      if (w !== w.toLocaleUpperCase('tr-TR') || w === w.toLocaleLowerCase('tr-TR')) return w;
      if (BUYUK_KALIR.indexOf(w) >= 0) return w;
      var k = w.toLocaleLowerCase('tr-TR');
      return k.charAt(0).toLocaleUpperCase('tr-TR') + k.slice(1);
    });
  }

  function oncelikNedeni(s) {
    if (typeof s !== 'string' || bosMu(s)) return null;
    var t = s.trim(), kim = null, tarih = null, m;
    m = /^(Musa|Kerem)\s+(\d{4}-\d{2}-\d{2})?\s*:\s*(.+)$/.exec(t);
    if (m) { kim = m[1]; tarih = m[2] || null; t = m[3]; }
    m = /^(.*?)\s*\((Musa|Kerem)\)\s*$/.exec(t);
    if (m) { t = m[1]; kim = kim || m[2]; }
    t = t.trim().replace(/^['"‘’“”]+|['"‘’“”]+$/g, '').trim();
    if (!t) return null;
    t = t.charAt(0).toLocaleUpperCase('tr-TR') + t.slice(1);
    return { metin: metinTarihleri(t), kim: kim, tarih: tarih };
  }

  function tumHizmetler(f) {
    return (f.hizmetler || []).concat(f.turetilen_hizmetler || []);
  }

  var KATEGORILER = [
    { id: 'ulasim', ad: 'Ulaşım', ikon: 'ucak', hizmetler: ['ucak', 'otobus', 'transfer', 'arac_kiralama', 'gemi_cruise'] },
    { id: 'konaklama', ad: 'Konaklama', ikon: 'otel', hizmetler: ['otel', 'otel_rezervasyon', 'termal_spa'] },
    { id: 'tur', ad: 'Tur ve rehber', ikon: 'sehir-turu', hizmetler: ['yurtdisi_tur', 'yurtici_tur', 'incoming_dmc', 'gunubirlik_aktivite', 'rehberlik', 'egitim_ogrenci', 'hac_umre'] },
    { id: 'belge', ad: 'Vize ve belge', ikon: 'pasaport', hizmetler: ['vize', 'sigorta', 'saglik_turizmi'] },
    { id: 'etkinlik', ad: 'Etkinlik', ikon: 'grup', hizmetler: ['kongre_mice', 'etkinlik_organizasyon'] },
    { id: 'kamu', ad: 'Kamu ve tanıtım', ikon: 'kalkan', hizmetler: ['kamu_tanitim'] }
  ];

  var DIGER_HIZMETLER = { id: 'diger', ad: 'Diğer hizmetler', ikon: 'bulusma', hizmetler: ['yeme_icme', 'yazilim_platform', 'diger'] };
  var PIN_IKONLARI = ['ucak', 'otel', 'sehir-turu', 'pasaport', 'grup', 'kalkan'];

  var FILTRE_IKON = {
    ucak: 'ucak', otobus: 'otobus', transfer: 'bulusma', arac_kiralama: 'konum', gemi_cruise: 'gemi',
    otel: 'otel', otel_rezervasyon: 'takvim', termal_spa: 'gunes',
    yurtdisi_tur: 'bavul', yurtici_tur: 'harita', incoming_dmc: 'grup', gunubirlik_aktivite: 'kamera', rehberlik: 'rehber',
    egitim_ogrenci: 'belge', hac_umre: 'ay', vize: 'pasaport', sigorta: 'kalkan', saglik_turizmi: 'kalp',
    kongre_mice: 'grup', etkinlik_organizasyon: 'bilet', kamu_tanitim: 'sehir-turu', yeme_icme: 'yemek',
    yazilim_platform: 'web', diger: 'bulusma'
  };

  function kategoriBul(id) {
    if (id === DIGER_HIZMETLER.id) return DIGER_HIZMETLER;
    return KATEGORILER.filter(function (k) { return k.id === id; })[0] || null;
  }

  function hizmetKategorisi(h) {
    for (var i = 0; i < KATEGORILER.length; i++) if (KATEGORILER[i].hizmetler.indexOf(h) >= 0) return KATEGORILER[i];
    return null;
  }

  function hizmetIkonAdi(h) {
    var k = hizmetKategorisi(h);
    return k ? k.ikon : (FILTRE_IKON[h] || 'bulusma');
  }

  function gorunurHizmetler(f) {
    var g = {}, l = [];
    (f.hizmetler || []).forEach(function (h) { if (h !== 'diger' && !g[h]) { g[h] = 1; l.push({ h: h, turetilmis: false }); } });
    (f.turetilen_hizmetler || []).forEach(function (h) { if (h !== 'diger' && !g[h]) { g[h] = 1; l.push({ h: h, turetilmis: true }); } });
    return l;
  }

  var TUR_IKON = { otel: 'otel', belediye: 'kalkan', tso: 'kalkan', dernek: 'kalkan', tanitim_birligi: 'kalkan', universite: 'kalkan',
    mice: 'grup', arac_kiralama: 'ucak', hastane: 'pasaport', saglik_kurulusu: 'pasaport', havayolu: 'ucak', gsa: 'ucak',
    tur_operatoru: 'sehir-turu', dmc: 'sehir-turu', b2b_platform: 'ucak', restoran: 'kalkan', gida: 'kalkan', eglence_parki: 'grup' };
  function pinIkonAdi(f) {
    var h = tumHizmetler(f);
    for (var i = 0; i < h.length; i++) { var k = hizmetKategorisi(h[i]); if (k) return k.ikon; }
    return TUR_IKON[f.tur] || 'sehir-turu';
  }

  function kategoriDurumu(secili, kat) {
    var n = kat.hizmetler.filter(function (h) { return (secili || []).indexOf(h) >= 0; }).length;
    return n === kat.hizmetler.length ? 'tum' : (n ? 'kismi' : 'yok');
  }

  function kategoriTikla(secili, kat) {
    var l = (secili || []).slice();
    if (kategoriDurumu(l, kat) === 'tum') return l.filter(function (h) { return kat.hizmetler.indexOf(h) < 0; });
    kat.hizmetler.forEach(function (h) { if (l.indexOf(h) < 0) l.push(h); });
    return l;
  }

  function firmaKategorileri(f) {
    var h = tumHizmetler(f);
    return KATEGORILER.concat([DIGER_HIZMETLER]).filter(function (k) { return k.hizmetler.some(function (x) { return h.indexOf(x) >= 0; }); })
      .map(function (k) { return k.id; });
  }

  var U = {
    balkan: ['Arnavutluk', 'Bosna-Hersek', 'Bulgaristan', 'Hırvatistan', 'Karadağ', 'Kosova', 'Kuzey Makedonya', 'Romanya', 'Sırbistan', 'Slovenya', 'Yunanistan'],
    ortaAvrupa: ['Almanya', 'Avusturya', 'Çek Cumhuriyeti', 'Macaristan', 'Polonya', 'Slovakya', 'Slovenya', 'İsviçre', 'Lihtenştayn'],
    iskandinav: ['Danimarka', 'Norveç', 'İsveç', 'Finlandiya', 'İzlanda'],
    baltik: ['Estonya', 'Letonya', 'Litvanya'],
    benelux: ['Belçika', 'Hollanda', 'Lüksemburg'],
    kafkas: ['Gürcistan', 'Azerbaycan', 'Ermenistan'],
    uzakDogu: ['Japonya', 'Güney Kore', 'Çin Halk Cumhuriyeti', 'Çin Cumhuriyeti', 'Hong Kong', 'Makao', 'Moğolistan', 'Vietnam', 'Tayland',
      'Kamboçya', 'Laos', 'Myanmar', 'Malezya', 'Singapur', 'Endonezya', 'Filipinler', 'Brunei'],
    guneyAsya: ['Hindistan', 'Sri Lanka', 'Nepal', 'Maldivler', 'Bhutan', 'Bangladeş'],
    karayip: ['Küba', 'Dominik Cumhuriyeti', 'Jamaika', 'Bahamalar', 'Haiti', 'Porto Riko', 'Trinidad ve Tobago', 'Barbados', 'Aruba', 'Curaçao'],
    latin: ['Meksika', 'Küba', 'Dominik Cumhuriyeti', 'Porto Riko', 'Guatemala', 'Honduras', 'El Salvador', 'Nikaragua', 'Kosta Rika', 'Panama',
      'Kolombiya', 'Venezuela', 'Ekvador', 'Peru', 'Bolivya', 'Brezilya', 'Paraguay', 'Uruguay', 'Arjantin', 'Şili'],
    kuzeyAmerika: ['Amerika Birleşik Devletleri', 'Kanada', 'Meksika'],
    schengen: ['Almanya', 'Avusturya', 'Belçika', 'Bulgaristan', 'Çek Cumhuriyeti', 'Danimarka', 'Estonya', 'Finlandiya', 'Fransa', 'Hırvatistan',
      'Hollanda', 'İspanya', 'İsveç', 'İsviçre', 'İtalya', 'İzlanda', 'Letonya', 'Lihtenştayn', 'Litvanya', 'Lüksemburg', 'Macaristan', 'Malta',
      'Norveç', 'Polonya', 'Portekiz', 'Romanya', 'Slovakya', 'Slovenya', 'Yunanistan']
  };
  U.avrupa = U.schengen.concat(['Arnavutluk', 'Beyaz Rusya', 'Birleşik Krallık', 'Bosna-Hersek', 'İrlanda', 'Karadağ', 'Kosova', 'Kuzey Makedonya',
    'Moldova', 'Rusya', 'Sırbistan', 'Ukrayna', 'Kıbrıs Cumhuriyeti', 'Monako', 'Andorra', 'San Marino', 'Vatikan']);

  var BOLGE_ULKELERI = {
    'dunya geneli': '*',
    'avrupa': U.avrupa,
    'schengen ulkeleri': U.schengen,
    'balkanlar': U.balkan,
    'orta avrupa': U.ortaAvrupa,
    'iskandinavya': U.iskandinav,
    'baltik ulkeleri': U.baltik,
    'beneluks': U.benelux,
    'uzak dogu': U.uzakDogu,
    'uzak dogu & asya': U.uzakDogu.concat(U.guneyAsya),
    'kibris kktc': ['Kuzey Kıbrıs Türk Cumhuriyeti'],
    'kafkasya': U.kafkas,
    'karadeniz bolgesi ve kafkasya': U.kafkas,
    'karayipler': U.karayip,
    'latin amerika': U.latin,
    'kuzey amerika': U.kuzeyAmerika,
    'diger bolgeler': [],
    'coklu ulke': []
  };

  function bolgeAnahtari(ad) {
    var k = katla(ad).replace(/\s*\((ulke )?(ayrintisi|ayrinti)[^)]*\)\s*/g, ' ').replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim();
    return k;
  }

  var ULKE_ES = {
    'cek cumhuriyeti': 'cekya', 'cin halk cumhuriyeti': 'cin', 'tayvan': 'cin cumhuriyeti', 'abd': 'amerika birlesik devletleri',
    'ingiltere': 'birlesik krallik', 'kktc': 'kuzey kibris turk cumhuriyeti', 'guney afrika': 'guney afrika cumhuriyeti',
    'makedonya': 'kuzey makedonya', 'belarus': 'beyaz rusya', 'bae': 'birlesik arap emirlikleri', 'svaziland': 'esvatini',
    'burma': 'myanmar', 'kore cumhuriyeti': 'guney kore'
  };
  function ulkeAnahtari(ad) {
    var k = katla(ad).replace(/[-‐‑–]/g, ' ').replace(/\s+/g, ' ').trim();
    return Object.prototype.hasOwnProperty.call(ULKE_ES, k) ? ULKE_ES[k] : k;
  }

  function bolgeUlkeleri(ad) {
    var k = bolgeAnahtari(ad);
    return Object.prototype.hasOwnProperty.call(BOLGE_ULKELERI, k) ? BOLGE_ULKELERI[k] : null;
  }

  var uyarilanBolge = {};
  var ALAN_ONBELLEK = typeof WeakMap === 'function' ? new WeakMap() : null;

  function firmaAlani(f) {
    if (ALAN_ONBELLEK && ALAN_ONBELLEK.has(f)) return ALAN_ONBELLEK.get(f);
    var bolgeAdlari = {};
    (f.hizmet_dunya_bolgeleri || []).forEach(function (b) { bolgeAdlari[katla(b)] = b; });
    var a = { subeUlke: {}, ulke: {}, ulkeAd: {}, bolgeUlke: {}, bolgeUlkeAd: {}, hepsi: false, bolgeler: [], belirsizBolge: false,
      iller: f.iller || [], hizmetIller: f.hizmet_illeri || [], btkIl: null,
      trGeneli: (f.hizmet_bolgeleri_tr || []).some(function (b) { return katla(b) === 'turkiye geneli'; }) };
    (f.sube_ulkeleri || []).forEach(function (u) { var k = ulkeAnahtari(u); a.subeUlke[k] = 1; a.ulkeAd[k] = u; });
    (f.hizmet_ulkeleri || []).forEach(function (u) {
      var k = ulkeAnahtari(u);
      var bu = bolgeUlkeleri(u);
      if (bolgeAdlari[katla(u)] || bu !== null) {
        a.bolgeler.push(u);
        if (bu === null) {
          if (!uyarilanBolge[k] && typeof console !== 'undefined' && console.warn) { uyarilanBolge[k] = 1; console.warn('Bölge adı ülkelere eşlenemedi: ' + u); }
          a.belirsizBolge = true;
        } else if (bu === '*') a.hepsi = true;
        else if (!bu.length) a.belirsizBolge = true;
        else if (bu.length === 1) { a.ulke[ulkeAnahtari(bu[0])] = 1; a.ulkeAd[ulkeAnahtari(bu[0])] = bu[0]; }
        else bu.forEach(function (x) { var bk = ulkeAnahtari(x); a.bolgeUlke[bk] = 1; a.bolgeUlkeAd[bk] = x; });
      } else { a.ulke[k] = 1; a.ulkeAd[k] = u; }
    });
    if (!a.iller.length && f.konum && f.konum.kesinlik === 'bolge' && f.konum.bolge_il) a.btkIl = f.konum.bolge_il;
    if (ALAN_ONBELLEK) ALAN_ONBELLEK.set(f, a);
    return a;
  }

  function firmaUlkeleri(f) {
    var a = firmaAlani(f);
    return Object.keys(a.ulke).map(function (k) { return a.ulkeAd[k]; });
  }

  function alaniBelli(f) {
    var a = firmaAlani(f);
    return !!(a.hizmetIller.length || Object.keys(a.ulke).length || a.hepsi || Object.keys(a.bolgeUlke).length);
  }

  function hedefIliskisi(f, hedef) {
    var a = firmaAlani(f);
    if (hedef.tur === 'il') {
      if (a.iller.indexOf(hedef.ad) >= 0) return 'burada';
      if (a.btkIl === hedef.ad) return 'btk';
      if (a.hizmetIller.indexOf(hedef.ad) >= 0) return 'hizmet';
      if (a.hepsi || a.trGeneli || a.bolgeUlke.turkiye) return 'bolgesel';
      return null;
    }
    var k = ulkeAnahtari(hedef.ad);
    var hedefBolge = bolgeUlkeleri(hedef.ad);
    if (hedefBolge !== null) {
      if (a.bolgeler.some(function (b) { return bolgeAnahtari(b) === bolgeAnahtari(hedef.ad); })) return 'hizmet';
      if (hedefBolge === '*') return Object.keys(a.ulke).length || a.hepsi ? 'hizmet' : null;
      var hk = hedefBolge.map(ulkeAnahtari);
      if (hk.some(function (x) { return a.subeUlke[x] || a.ulke[x]; })) return 'hizmet';
      if (a.hepsi || hk.some(function (x) { return a.bolgeUlke[x]; })) return 'bolgesel';
      return null;
    }
    if (a.subeUlke[k]) return 'burada';
    if (a.ulke[k]) return 'hizmet';
    if (a.hepsi || a.bolgeUlke[k]) return 'bolgesel';
    return null;
  }

  function crmBos() {
    return { durum: null, oncelik: null, notlar: [], sonraki_adim: null, evrak: {}, etkilesimler: [],
      etiketler: [], zaman_cizelgesi: [], son_olay: null, son_etkilesim: null };
  }

  function crmAl(crm, tur, id, takma) {
    var anahtarlar = [tur + ':' + id];
    (takma || []).forEach(function (x) { var k = tur + ':' + x; if (anahtarlar.indexOf(k) < 0) anahtarlar.push(k); });
    var parcalar = anahtarlar.map(function (k) { return crm && crm[k]; }).filter(Boolean);
    if (!parcalar.length) return crmBos();

    if (parcalar.length === 1 && Object.prototype.hasOwnProperty.call(parcalar[0], 'durum')) return Object.assign(crmBos(), parcalar[0]);
    var s = crmBos();
    var hepsi = [];
    parcalar.forEach(function (p) { hepsi = hepsi.concat(p.zaman_cizelgesi || []); });
    hepsi.sort(function (a, b) { return String(a.zaman).localeCompare(String(b.zaman)); });
    hepsi.forEach(function (o) {
      s.son_olay = o.zaman;
      var d = o.deger;
      if (o.tur === 'durum') s.durum = d;
      else if (o.tur === 'oncelik') s.oncelik = !!d;
      else if (o.tur === 'not') s.notlar.unshift(o);
      else if (o.tur === 'sonraki_adim') s.sonraki_adim = d && (d.metin || d.tarih) ? d : null;
      else if (o.tur === 'evrak' && d) s.evrak[d.ad] = { durum: d.durum, zaman: o.zaman, yazan: o.yazan };
      else if (o.tur === 'etkilesim' && d) {
        s.etkilesimler.unshift(o);
        if (d.tarih && (!s.son_etkilesim || d.tarih > s.son_etkilesim)) s.son_etkilesim = d.tarih;
      } else if (o.tur === 'etiket' && d) {
        var i = s.etiketler.indexOf(d.ad);
        if (d.islem === 'ekle' && i < 0) s.etiketler.push(d.ad);
        if (d.islem === 'cikar' && i >= 0) s.etiketler.splice(i, 1);
      }
    });
    s.zaman_cizelgesi = hepsi.slice().reverse();
    return s;
  }

  function evrakKaynagi(f) {
    var ev = f.evrak_gereksinimi || {};
    var k = ev.kaynak_tur || (f.alan_kaynaklari || {}).evrak_gereksinimi || null;
    if (!k && typeof ev.kaynak === 'string') {
      if (/(^|\/)mail\//.test(ev.kaynak)) k = 'mail';
      else if (/^https?:/i.test(ev.kaynak)) k = 'arastirma';
    }
    return k || 'arastirma';
  }

  function firmaDurum(f, crm) {
    var c = crmAl(crm, 'firma', f.id, f.kimlik_takma);
    var sonEt = c.son_etkilesim;
    var kayitli = (f.kayitli_etkilesimler || []).filter(Boolean);
    kayitli.forEach(function (e) {
      if (e.tarih && (!sonEt || e.tarih > sonEt)) sonEt = e.tarih;
    });
    var kalemler = (f.evrak_gereksinimi && f.evrak_gereksinimi.kalemler) || [];
    var evrakKaynak = kalemler.length ? evrakKaynagi(f) : null;
    var crmEvrak = Object.keys(c.evrak).length > 0;
    var evrak = kalemler.map(function (ad) {
      var e = c.evrak[ad];
      return { ad: ad, durum: e ? e.durum : 'bekliyor', zaman: e ? e.zaman : null, yazan: e ? e.yazan : null };
    });
    Object.keys(c.evrak).forEach(function (ad) {
      if (kalemler.indexOf(ad) < 0) evrak.push({ ad: ad, durum: c.evrak[ad].durum, zaman: c.evrak[ad].zaman, yazan: c.evrak[ad].yazan });
    });
    var basvuru = evrak.length > 0 && (crmEvrak || evrakKaynak === 'mail' || evrakKaynak === 'musa');
    return {
      durum: c.durum || (kayitli.length ? 'iletisim_kuruldu' : 'yeni'),
      oncelik: c.oncelik === null || c.oncelik === undefined ? !!f.oncelik : c.oncelik,
      sonraki_adim: c.sonraki_adim,
      son_etkilesim: sonEt,
      etiketler: c.etiketler,
      evrak: evrak,
      evrakTuru: evrak.length ? (basvuru ? 'basvuru' : 'gerekecek') : null,
      evrakBekliyor: basvuru && evrak.some(function (x) { return x.durum !== 'tamam'; }),
      crm: c
    };
  }

  function aramaMetni(f, kisiById, sozluk) {
    var p = [f.gorunen_ad, f.liste_adi, f.ticari_unvan, f.btk, f.liste_tanimi, f.ozet];
    (f.diger_adlar || []).forEach(function (x) { p.push(x); });
    (f.iller || []).forEach(function (x) { p.push(x); });
    (f.hizmet_bolgeleri_tr || []).forEach(function (x) { p.push(x); });
    (f.subeler || []).forEach(function (s) { p.push(s.il, s.ilce, s.ulke, s.adres); });
    (f.destinasyonlar || []).forEach(function (d) { p.push(d.ulke, d.ulke_kanonik, d.bolge); });
    tumHizmetler(f).forEach(function (h) { p.push(h, sozluk && sozluk[h] && sozluk[h].ad); });
    (f.kisi_idleri || []).forEach(function (id) {
      var k = kisiById && kisiById[id];
      if (k) p.push(k.ad, k.unvan);
    });
    if (f.konum && f.konum.bolge_il) p.push(f.konum.bolge_il);
    return katla(p.filter(Boolean).join(' | '));
  }

  function bosFiltre() {
    return { metin: '', hizmetler: [], turler: [], btkler: [], kaynaklar: [], durumlar: [], oncelikli: false, tamKonum: false,
      konumsuz: false, bolge: null };
  }

  function kaynakEtiketiAnahtari(kt) {
    return kt === 'brosur' ? 'kartvizit' : kt;
  }

  function konumluMu(f) { return !!(f.konum && typeof f.konum.enlem === 'number' && typeof f.konum.boylam === 'number'); }

  function filtredenGecer(f, filtre, b, haric) {
    var d = b.durumlar[f.id] || firmaDurum(f, b.crm);
    if (filtre.metin) {
      var kelimeler = katla(filtre.metin).split(' ').filter(Boolean);
      var m = b.arama[f.id] || '';
      for (var i = 0; i < kelimeler.length; i++) if (m.indexOf(kelimeler[i]) < 0) return false;
    }
    if (haric !== 'bolge' && filtre.bolge && filtre.bolge.ad && !hedefIliskisi(f, filtre.bolge)) return false;
    if (haric !== 'hizmetler' && filtre.hizmetler.length) {
      var th = tumHizmetler(f);
      if (!filtre.hizmetler.some(function (h) { return th.indexOf(h) >= 0; })) return false;
    }
    if (haric !== 'turler' && filtre.turler.length && filtre.turler.indexOf(f.tur) < 0) return false;
    if (haric !== 'btkler' && filtre.btkler.length && filtre.btkler.indexOf(f.btk || '') < 0) return false;
    if (haric !== 'kaynaklar' && filtre.kaynaklar.length) {
      var kt = (f.kaynak_turleri || []).map(kaynakEtiketiAnahtari);
      if (!filtre.kaynaklar.some(function (k) { return kt.indexOf(k) >= 0; })) return false;
    }
    if (haric !== 'durumlar' && filtre.durumlar.length && filtre.durumlar.indexOf(d.durum) < 0) return false;
    if (haric !== 'oncelikli' && filtre.oncelikli && !d.oncelik) return false;
    if (haric !== 'tamKonum' && filtre.tamKonum && !(f.konum && f.konum.kesinlik === 'tam')) return false;
    if (haric !== 'konumsuz' && filtre.konumsuz && konumluMu(f)) return false;
    return true;
  }

  function filtrele(firmalar, filtre, b) {
    return firmalar.filter(function (f) { return filtredenGecer(f, filtre, b); });
  }

  function yuzSay(firmalar, filtre, b, yuz, degerler) {
    var sayi = {};
    firmalar.forEach(function (f) {
      if (!filtredenGecer(f, filtre, b, yuz)) return;
      degerler(f).forEach(function (v) { sayi[v] = (sayi[v] || 0) + 1; });
    });
    return sayi;
  }

  var DURUM_SIRA = { anlasildi: 5, evrak_teklif: 4, gorusuldu: 3, iletisim_kuruldu: 2, yeni: 1, pasif: 0 };

  function sirala(firmalar, anahtar, b) {
    var l = firmalar.slice();
    var ad = function (f) { return katla(f.gorunen_ad); };
    var il = function (f) { return katla((f.iller && f.iller[0]) || (f.konum && (f.konum.bolge_il || f.konum.ulke)) || 'zzz'); };
    l.sort(function (x, y) {
      var dx = b.durumlar[x.id] || firmaDurum(x, b.crm), dy = b.durumlar[y.id] || firmaDurum(y, b.crm);
      var r = 0;
      var son = function () { return String(dy.son_etkilesim || '').localeCompare(String(dx.son_etkilesim || '')); };
      var onc = function () { return (dy.oncelik ? 1 : 0) - (dx.oncelik ? 1 : 0); };
      if (anahtar === 'il') r = il(x).localeCompare(il(y));
      else if (anahtar === 'durum') r = onc() || (DURUM_SIRA[dy.durum] || 0) - (DURUM_SIRA[dx.durum] || 0);
      else if (anahtar === 'son_etkilesim') r = son();
      else if (anahtar === 'oncelik') r = onc() || son();
      return r || ad(x).localeCompare(ad(y));
    });
    return l;
  }

  function ayniUlke(a, b) { return ulkeAnahtari(a) === ulkeAnahtari(b); }

  function bolgeIcerik(firmalar, bolge) {
    var sonuc = { burada: [], hizmetVeren: [], bolgesel: [] };
    firmalar.forEach(function (f) {
      var il = hedefIliskisi(f, bolge);
      if (il === 'burada' || il === 'btk') sonuc.burada.push(f);
      else if (il === 'hizmet') sonuc.hizmetVeren.push(f);
      else if (il === 'bolgesel') sonuc.bolgesel.push(f);
    });
    return sonuc;
  }

  function bolgeFirmalari(ic) { return ic.burada.concat(ic.hizmetVeren, ic.bolgesel); }

  function bolgeKonulari(firmalar, sozlukSira) {
    var say = {};
    firmalar.forEach(function (f) {
      var g = {};
      tumHizmetler(f).forEach(function (h) { if (h !== 'diger' && !g[h]) { g[h] = 1; say[h] = (say[h] || 0) + 1; } });
    });
    var sira = sozlukSira || [];
    return Object.keys(say).sort(function (a, b) {
      return say[b] - say[a] || (sira.indexOf(a) - sira.indexOf(b)) || a.localeCompare(b);
    }).map(function (h) { return { hizmet: h, sayi: say[h] }; });
  }

  function bolgeSirala(firmalar, b) { return sirala(firmalar, 'durum', b); }

  function hizmeteGoreGrupla(firmalar, sozlukSira, tercih) {
    var g = {};
    firmalar.forEach(function (f) {
      var h = tumHizmetler(f);
      var secilen = (tercih || []).filter(function (x) { return h.indexOf(x) >= 0; })[0] || h[0] || 'diger';
      (g[secilen] = g[secilen] || []).push(f);
    });
    var sira = (sozlukSira || []).filter(function (k) { return g[k]; });
    Object.keys(g).forEach(function (k) { if (sira.indexOf(k) < 0) sira.push(k); });
    return sira.map(function (k) { return { hizmet: k, firmalar: g[k] }; });
  }

  function bolgeSayilari(firmalar, tur) {
    var s = {};
    function art(k, ad, alan) { if (!s[k]) s[k] = { ad: ad, burada: 0, hizmet: 0 }; s[k][alan]++; }
    if (tur === 'il') {
      firmalar.forEach(function (f) {
        var a = firmaAlani(f), gor = {};
        a.iller.forEach(function (il) { if (!gor[il]) { gor[il] = 1; art(il, il, 'burada'); } });
        if (a.btkIl && !gor[a.btkIl]) { gor[a.btkIl] = 1; art(a.btkIl, a.btkIl, 'burada'); }
        a.hizmetIller.forEach(function (il) { if (!gor[il]) { gor[il] = 1; art(il, il, 'hizmet'); } });
      });
      return s;
    }
    var adaylar = {};
    firmalar.forEach(function (f) {
      var a = firmaAlani(f);
      Object.keys(a.ulkeAd).forEach(function (k) { adaylar[k] = adaylar[k] || a.ulkeAd[k]; });
    });
    firmalar.forEach(function (f) {
      Object.keys(adaylar).forEach(function (k) {
        var il = hedefIliskisi(f, { tur: 'ulke', ad: adaylar[k] });
        if (il === 'burada') art(k, adaylar[k], 'burada');
        else if (il === 'hizmet') art(k, adaylar[k], 'hizmet');
      });
    });
    return s;
  }

  function ulkeSayilari(firmalar) {
    var s = bolgeSayilari(firmalar, 'ulke'), o = {};
    Object.keys(s).forEach(function (k) { o[k] = { ad: s[k].ad, sayi: s[k].burada + s[k].hizmet }; });
    return o;
  }

  function ilSayilari(firmalar) {
    var s = bolgeSayilari(firmalar, 'il'), o = {};
    Object.keys(s).forEach(function (k) { if (s[k].burada) o[k] = s[k].burada; });
    return o;
  }

  function istatistikHesapla(firmalar, kisiler) {
    var il = bolgeSayilari(firmalar, 'il'), ul = bolgeSayilari(firmalar, 'ulke');
    var ilB = Object.keys(il).filter(function (k) { return il[k].burada > 0; }).length;
    var ilH = Object.keys(il).filter(function (k) { return il[k].hizmet > 0 || il[k].burada > 0; }).length;
    var ulke = Object.keys(ul).filter(function (k) { return k !== 'turkiye' && (ul[k].burada + ul[k].hizmet) > 0; }).length;
    return { firma: firmalar.length, kisi: (kisiler || []).length, firmasiOlanIl: ilB, hizmetVerilenIl: ilH, hizmetVerilenUlke: ulke,
      konumlu: firmalar.filter(konumluMu).length };
  }

  function genelKapsamIl(a) { return !!(a.hepsi || a.trGeneli || a.ulke.turkiye || a.bolgeUlke.turkiye); }
  function turkiyeyeHizmet(a) { return !!(a.ulke.turkiye || a.hizmetIller.length || a.trGeneli); }

  function hizmetIliskisi(f, bolge) {
    var a = firmaAlani(f);
    if (bolge.tur === 'il') {
      if (a.hizmetIller.indexOf(bolge.ad) >= 0) return 'hizmet';
      return genelKapsamIl(a) ? 'bolgesel' : null;
    }
    var hedefBolge = bolgeUlkeleri(bolge.ad);
    if (hedefBolge !== null) {
      if (a.bolgeler.some(function (b) { return bolgeAnahtari(b) === bolgeAnahtari(bolge.ad); })) return 'hizmet';
      if (hedefBolge === '*') return Object.keys(a.ulke).length || a.hepsi ? 'hizmet' : null;
      var hk = hedefBolge.map(ulkeAnahtari);
      if (hk.some(function (x) { return a.ulke[x]; })) return 'hizmet';
      if (a.hepsi || hk.some(function (x) { return a.bolgeUlke[x]; })) return 'bolgesel';
      return null;
    }
    var k = ulkeAnahtari(bolge.ad);
    if (a.ulke[k] || (k === 'turkiye' && turkiyeyeHizmet(a))) return 'hizmet';
    if (a.hepsi || a.bolgeUlke[k]) return 'bolgesel';
    return null;
  }

  function hizmetSayilari(firmalar, tur) {
    var s = {}, genel = 0;
    function art(k, ad, alan) { if (!s[k]) s[k] = { ad: ad, hizmet: 0, bolgesel: 0 }; s[k][alan]++; }
    firmalar.forEach(function (f) {
      var a = firmaAlani(f), gor = {};
      if (tur === 'il') {
        a.hizmetIller.forEach(function (il) { if (!gor[il]) { gor[il] = 1; art(il, il, 'hizmet'); } });
        if (genelKapsamIl(a)) genel++;
        return;
      }
      Object.keys(a.ulke).forEach(function (k) { gor[k] = 1; art(k, a.ulkeAd[k], 'hizmet'); });
      if (!gor.turkiye && turkiyeyeHizmet(a)) { gor.turkiye = 1; art('turkiye', 'Türkiye', 'hizmet'); }
      if (a.hepsi) { genel++; return; }
      Object.keys(a.bolgeUlke).forEach(function (k) { if (!gor[k]) art(k, a.bolgeUlkeAd[k], 'bolgesel'); });
    });
    return { sayilar: s, genel: genel };
  }

  function hizmetDurumu(hs, k) {
    var x = hs && hs.sayilar[k];
    var h = x ? x.hizmet : 0;
    return { hizmet: h, bolgesel: h ? null : (x ? x.bolgesel : 0) + (hs ? hs.genel : 0) };
  }

  function hizmetOzeti(firmalar, bolge) {
    var o = { hizmet: 0, bolgesel: 0 };
    firmalar.forEach(function (f) { var r = hizmetIliskisi(f, bolge); if (r) o[r]++; });
    return o;
  }

  function bolgeSayimi(firmalar, bolge) {
    var s = { burada: [], hizmetVeren: [], bolgesel: [], hizmet: 0, hizmetOfisli: 0 };
    (firmalar || []).forEach(function (f) {
      var o = hedefIliskisi(f, bolge), h = hizmetIliskisi(f, bolge);
      var ofis = o === 'burada' || o === 'btk';
      if (h === 'hizmet') { s.hizmet++; if (ofis) s.hizmetOfisli++; }
      if (ofis) s.burada.push(f);
      else if (h === 'hizmet') s.hizmetVeren.push(f);
      else if (h === 'bolgesel') s.bolgesel.push(f);
    });
    return s;
  }

  function sayiIlgiEki(n) {
    var e = sayiEki(n);
    var u = e.charAt(e.length - 1);
    return e + 'n' + u + 'n';
  }

  function bolgeOzetParcalari(s, ofisOnce, ulke) {
    var h = s.hizmet ? s.hizmet + ' firma burada hizmet veriyor' +
      (s.hizmetOfisli ? ' (' + s.hizmetOfisli + "'" + sayiIlgiEki(s.hizmetOfisli) + ' ' + (ulke ? 'ofisi ya da şubesi' : 'ofisi') + ' de burada)' : '') : '';
    var o = s.burada.length ? s.burada.length + ' firmanın ' + (ulke ? 'ofisi ya da şubesi' : 'ofisi') + ' burada' : '';
    var b = s.bolgesel.length ? s.bolgesel.length + ' firma bölgesel kapsıyor' : '';
    return (ofisOnce ? [o, h, b] : [h, o, b]).filter(Boolean);
  }

  function ofisSayilari(firmalar) {
    var s = {};
    firmalar.forEach(function (f) {
      var a = firmaAlani(f), gor = {};
      Object.keys(a.subeUlke).forEach(function (k) { gor[k] = a.ulkeAd[k]; });
      if ((a.iller.length || a.btkIl) && !gor.turkiye) gor.turkiye = 'Türkiye';
      Object.keys(gor).forEach(function (k) { if (!s[k]) s[k] = { ad: gor[k], sayi: 0 }; s[k].sayi++; });
    });
    return s;
  }

  var IL_ESIKLERI = [1, 2, 5, 10, 20];
  var ULKE_ESIKLERI = [1, 2, 4, 7, 11];
  function tonBasamagi(n, esikler) {
    if (!n || n < esikler[0]) return -1;
    var i = 0;
    while (i + 1 < esikler.length && n >= esikler[i + 1]) i++;
    return i;
  }

  function hizmetLejantBasligi(secili, adlar) {
    secili = secili || [];
    if (!secili.length) return 'Hizmet veren firmalar';
    var katlar = KATEGORILER.concat([DIGER_HIZMETLER]).filter(function (k) { return kategoriDurumu(secili, k) === 'tum'; });
    var kalan = secili.filter(function (h) { return !katlar.some(function (k) { return k.hizmetler.indexOf(h) >= 0; }); });
    var parca = katlar.map(function (k) { return k.ad + ' hizmeti'; }).concat(kalan.map(function (h) { return (adlar && adlar[h]) || h; }));
    if (parca.length === 1) return parca[0] + ' veren firmalar';
    if (parca.length === 2) return parca[0] + ' ya da ' + parca[1] + ' veren firmalar';
    return 'Seçili ' + parca.length + ' hizmetten birini veren firmalar';
  }

  function sayiEki(n) {
    n = Math.abs(Math.floor(Number(n) || 0));
    if (n === 0) return 'ı';
    var BIR = { 1: 'i', 2: 'si', 3: 'ü', 4: 'ü', 5: 'i', 6: 'sı', 7: 'si', 8: 'i', 9: 'u' };
    var ON = { 1: 'u', 2: 'si', 3: 'u', 4: 'ı', 5: 'si', 6: 'ı', 7: 'i', 8: 'i', 9: 'ı' };
    if (n % 10) return BIR[n % 10];
    if (n % 100) return ON[(n % 100) / 10];
    if (n % 1000) return 'ü';
    if (n % 1000000) return 'i';
    return 'u';
  }

  function karneGruplari(sozlukSira) {
    var sozluk = sozlukSira && sozlukSira.length ? sozlukSira : null;
    var kullanilan = {};
    var gruplar = KATEGORILER.concat([DIGER_HIZMETLER]).map(function (k) {
      var hl = k.hizmetler.filter(function (h) { return h !== 'diger' && (!sozluk || sozluk.indexOf(h) >= 0); });
      if (sozluk) hl.sort(function (x, y) { return sozluk.indexOf(x) - sozluk.indexOf(y); });
      hl.forEach(function (h) { kullanilan[h] = 1; });
      return { id: k.id, ad: k.ad, ikon: k.ikon, hizmetler: hl };
    });
    if (sozluk) {
      var kalan = sozluk.filter(function (h) { return h !== 'diger' && !kullanilan[h]; });
      gruplar[gruplar.length - 1].hizmetler = gruplar[gruplar.length - 1].hizmetler.concat(kalan);
    }
    return gruplar.filter(function (g) { return g.hizmetler.length; });
  }

  function hizmetKarnesi(firmalar, bolge, sozlukSira) {
    var iliski = [];
    firmalar.forEach(function (f) { var r = hizmetIliskisi(f, bolge); if (r) iliski.push({ f: f, r: r, h: tumHizmetler(f) }); });
    var satirlar = [];
    var gruplar = karneGruplari(sozlukSira).map(function (g) {
      return { id: g.id, ad: g.ad, ikon: g.ikon, satirlar: g.hizmetler.map(function (h) {
        var d = [], b = [];
        iliski.forEach(function (x) { if (x.h.indexOf(h) >= 0) (x.r === 'hizmet' ? d : b).push(x.f); });
        var s = { hizmet: h, durum: d.length ? 'var' : (b.length ? 'bolgesel' : 'yok'), dogrudan: d, bolgesel: b };
        satirlar.push(s);
        return s;
      }) };
    });
    return {
      gruplar: gruplar, satirlar: satirlar, toplam: satirlar.length,
      varSayisi: satirlar.filter(function (s) { return s.durum === 'var'; }).length,
      bolgeselSayisi: satirlar.filter(function (s) { return s.durum === 'bolgesel'; }).length,
      yok: satirlar.filter(function (s) { return s.durum === 'yok'; }).map(function (s) { return s.hizmet; })
    };
  }

  var KARNE_ONCELIK = ['ucak', 'otobus', 'transfer', 'otel', 'rehberlik', 'otel_rezervasyon', 'vize', 'sigorta', 'gunubirlik_aktivite',
    'yurtdisi_tur', 'yurtici_tur', 'incoming_dmc', 'arac_kiralama', 'gemi_cruise'];

  function adListesi(l) {
    if (l.length <= 1) return l.join('');
    if (l.some(function (x) { return / ve /.test(x); })) return l.join(', ');
    return l.slice(0, -1).join(', ') + ' ve ' + l[l.length - 1];
  }

  function karneCumlesi(k, adlar) {
    var ad = function (h) { return (adlar && adlar[h]) || h; };
    var s = k.varSayisi ? 'Burada ' + k.toplam + ' hizmetten ' + k.varSayisi + "'" + sayiEki(k.varSayisi) + ' ağımızda var'
      : 'Burada ' + k.toplam + ' hizmetin hiçbiri için doğrudan hizmet veren firma yok';
    if (k.bolgeselSayisi) s += ', ' + k.bolgeselSayisi + "'" + sayiEki(k.bolgeselSayisi) + ' yalnız bölgesel kapsamda';
    if (!k.varSayisi && !k.bolgeselSayisi) return 'Burada ' + k.toplam + ' hizmetin hiçbiri için ağımızda firma yok.';
    if (!k.yok.length) return s + '; her hizmet için en az bir firma var.';
    var yok = k.yok.slice().sort(function (x, y) {
      var a = KARNE_ONCELIK.indexOf(x), b = KARNE_ONCELIK.indexOf(y);
      return (a < 0 ? 99 : a) - (b < 0 ? 99 : b);
    });
    var gorunen = yok.length <= 3 ? yok : yok.slice(0, 2);
    var kalan = yok.length - gorunen.length;
    var adlarL = gorunen.map(ad);
    var liste = kalan ? adlarL.join(', ') + ' ve ' + kalan + ' hizmet daha' : adListesi(adlarL);
    return s + '; ' + liste + ' için firma yok.';
  }

  function sayiMi(x, alt, ust) { return typeof x === 'number' && isFinite(x) && x >= alt && x <= ust; }
  function metinMi(x) { return typeof x === 'string' && x.trim().length > 0; }

  function ucusAgi(firmalar) {
    var harita = {}, liste = [];
    (firmalar || []).forEach(function (f) {
      var ua = f && f.ucus_agi;
      if (!nesneMi(ua) || !Array.isArray(ua.havayollari)) return;
      ua.havayollari.forEach(function (h) {
        if (!nesneMi(h) || !metinMi(h.ad)) return;
        var iata = metinMi(h.iata) && /^[A-Z0-9]{2}$/.test(h.iata.trim()) ? h.iata.trim() : '';
        var k = iata ? 'iata-' + iata.toLowerCase() : 'ad-' + katla(h.ad).replace(/[^a-z0-9]+/g, '-');
        var x = harita[k];
        if (!x) {
          x = harita[k] = { anahtar: k, ad: h.ad.trim(), iata: iata, firmalar: [], kaynak_etiketi: '', kaynak_tarihi: '', hatlar: [],
            aktarmali_ulkeler: [], belirsizler: [], _hat: {}, _akt: {} };
          liste.push(x);
        }
        if (!x.firmalar.some(function (y) { return y.id === f.id; })) {
          x.firmalar.push({ id: f.id, temsil: h.temsil === 'gsa' ? 'gsa' : 'kendi', teyitsiz: h.temsil === 'gsa' && h.temsil_teyitsiz === true });
        }
        var tarih = metinMi(h.kaynak_tarihi) && /^\d{4}-\d{2}$/.test(h.kaynak_tarihi.trim()) ? h.kaynak_tarihi.trim() : '';
        if (tarih && tarih >= x.kaynak_tarihi) { x.kaynak_tarihi = tarih; x.kaynak_etiketi = metinMi(h.kaynak_etiketi) ? h.kaynak_etiketi.trim() : x.kaynak_etiketi; }
        else if (!x.kaynak_etiketi && metinMi(h.kaynak_etiketi)) x.kaynak_etiketi = h.kaynak_etiketi.trim();
        (Array.isArray(h.hatlar) ? h.hatlar : []).forEach(function (t) {
          if (!nesneMi(t) || !metinMi(t.kalkis_il) || !metinMi(t.varis_sehir) || !metinMi(t.varis_ulke) ||
            !sayiMi(t.varis_enlem, -90, 90) || !sayiMi(t.varis_boylam, -180, 180)) return;
          var hk = katla(t.kalkis_il) + '|' + katla(t.varis_sehir) + '|' + ulkeAnahtari(t.varis_ulke);
          if (x._hat[hk]) return;
          x._hat[hk] = 1;
          x.hatlar.push({ kalkis_il: t.kalkis_il.trim(), varis_sehir: t.varis_sehir.trim(), varis_ulke: t.varis_ulke.trim(),
            enlem: t.varis_enlem, boylam: t.varis_boylam, mevsimlik: t.mevsimlik === true ? true : (t.mevsimlik === false ? false : null),
            donem: metinMi(t.donem) ? t.donem.trim() : null, not: metinMi(t.not) ? t.not.trim() : null });
        });
        (Array.isArray(h.aktarmali_ulkeler) ? h.aktarmali_ulkeler : []).forEach(function (u) {
          if (!metinMi(u) || x._akt[ulkeAnahtari(u)]) return;
          x._akt[ulkeAnahtari(u)] = 1;
          x.aktarmali_ulkeler.push(u.trim());
        });
        (Array.isArray(h.belirsizler) ? h.belirsizler : []).forEach(function (b) { if (metinMi(b) && x.belirsizler.indexOf(b.trim()) < 0) x.belirsizler.push(b.trim()); });
      });
    });
    liste.forEach(function (x) { delete x._hat; delete x._akt; });
    liste.sort(function (a, b) { return katla(a.ad).localeCompare(katla(b.ad)); });
    return { havayollari: liste, hatSayisi: liste.reduce(function (t, x) { return t + x.hatlar.length; }, 0) };
  }

  function seciliHavayollari(ag, anahtar) {
    var l = (ag && ag.havayollari) || [];
    return anahtar ? l.filter(function (h) { return h.anahtar === anahtar; }) : l;
  }

  function varisNoktalari(ag, anahtar) {
    var harita = {}, l = [];
    seciliHavayollari(ag, anahtar).forEach(function (h) {
      h.hatlar.forEach(function (t) {
        var k = katla(t.varis_sehir) + '|' + ulkeAnahtari(t.varis_ulke);
        var p = harita[k];
        if (!p) { p = harita[k] = { anahtar: k, sehir: t.varis_sehir, ulke: t.varis_ulke, enlem: t.enlem, boylam: t.boylam, havayollari: [], _h: {} }; l.push(p); }
        var y = p._h[h.anahtar];
        if (!y) { y = p._h[h.anahtar] = { anahtar: h.anahtar, ad: h.ad, kalkislar: [] }; p.havayollari.push(y); }
        y.kalkislar.push({ il: t.kalkis_il, mevsimlik: t.mevsimlik, donem: t.donem });
      });
    });
    l.forEach(function (p) { delete p._h; p.havayollari.sort(function (a, b) { return katla(a.ad).localeCompare(katla(b.ad)); }); });
    l.sort(function (a, b) { return katla(a.ulke).localeCompare(katla(b.ulke)) || katla(a.sehir).localeCompare(katla(b.sehir)); });
    return l;
  }

  function kalkisIlleri(ag, anahtar) {
    var g = {}, l = [];
    seciliHavayollari(ag, anahtar).forEach(function (h) { h.hatlar.forEach(function (t) { if (!g[t.kalkis_il]) { g[t.kalkis_il] = 1; l.push(t.kalkis_il); } }); });
    return l;
  }

  function ucusUlkeleri(ag, anahtar) {
    var d = {}, a = {};
    var sec = seciliHavayollari(ag, anahtar);
    sec.forEach(function (h) { h.hatlar.forEach(function (t) { d[ulkeAnahtari(t.varis_ulke)] = d[ulkeAnahtari(t.varis_ulke)] || t.varis_ulke; }); });
    sec.forEach(function (h) { h.aktarmali_ulkeler.forEach(function (u) { var k = ulkeAnahtari(u); if (!d[k]) a[k] = a[k] || u; }); });
    return { dogrudan: d, aktarmali: a };
  }

  function ayrilmaEki(ad) {
    var s = String(ad || '').trim();
    var son = s.slice(-1).toLocaleLowerCase('tr-TR');
    var unlu = 'e';
    for (var i = s.length - 1; i >= 0; i--) {
      var c = s.charAt(i).toLocaleLowerCase('tr-TR');
      if ('aıou'.indexOf(c) >= 0) { unlu = 'a'; break; }
      if ('eiöü'.indexOf(c) >= 0) { unlu = 'e'; break; }
    }
    var sert = 'fstkçşhp'.indexOf(son) >= 0;
    return "'" + (sert ? 't' : 'd') + unlu + 'n';
  }

  function ilListesiAyrilma(iller) { return iller.length ? adListesi(iller) + ayrilmaEki(iller[iller.length - 1]) : ''; }

  var MEVSIM_ADI = { m: 'mevsimlik', y: 'yıl boyu', b: '' };

  function mevsimMetni(m, donem) {
    return [MEVSIM_ADI[m], metinMi(donem) ? donem.trim() + ' planı' : ''].filter(Boolean).join(', ');
  }

  function kalkisMetni(kalkislar) {
    var gr = [], sira = {};
    (kalkislar || []).forEach(function (k) {
      var m = k.mevsimlik === true ? 'm' : (k.mevsimlik === false ? 'y' : 'b');
      var d = metinMi(k.donem) ? k.donem.trim() : '';
      var a = m + '|' + d;
      if (!Object.prototype.hasOwnProperty.call(sira, a)) { sira[a] = gr.length; gr.push({ m: m, d: d, iller: [] }); }
      if (gr[sira[a]].iller.indexOf(k.il) < 0) gr[sira[a]].iller.push(k.il);
    });
    if (!gr.length) return '';
    if (gr.length === 1) return [ilListesiAyrilma(gr[0].iller), mevsimMetni(gr[0].m, gr[0].d)].filter(Boolean).join(' · ');
    return gr.map(function (g) { var t = mevsimMetni(g.m, g.d); return ilListesiAyrilma(g.iller) + (t ? ' ' + t : ''); }).join(', ');
  }

  function varisSatiri(y) { return [y.ad, kalkisMetni(y.kalkislar)].filter(Boolean).join(' · '); }

  function ulkeUcuslari(ag, ulke) {
    var k = ulkeAnahtari(ulke), dogrudan = [], aktarmali = [];
    seciliHavayollari(ag, '').forEach(function (h) {
      var hat = h.hatlar.filter(function (t) { return ulkeAnahtari(t.varis_ulke) === k; });
      if (hat.length) {
        var sehir = [];
        hat.forEach(function (t) { if (sehir.indexOf(t.varis_sehir) < 0) sehir.push(t.varis_sehir); });
        dogrudan.push({ havayolu: h, sehirler: sehir, kalkislar: hat.map(function (t) { return { il: t.kalkis_il, mevsimlik: t.mevsimlik, donem: t.donem }; }) });
      } else if (h.aktarmali_ulkeler.some(function (u) { return ulkeAnahtari(u) === k; })) aktarmali.push({ havayolu: h });
    });
    return { dogrudan: dogrudan, aktarmali: aktarmali };
  }

  function ilUcuslari(ag, il) {
    var l = [];
    seciliHavayollari(ag, '').forEach(function (h) {
      var hat = h.hatlar.filter(function (t) { return t.kalkis_il === il; });
      if (hat.length) l.push({ havayolu: h, hatlar: hat });
    });
    return l;
  }

  function ulkeyeGoreHatlar(hatlar) {
    var g = {}, l = [];
    (hatlar || []).forEach(function (t) {
      var k = ulkeAnahtari(t.varis_ulke);
      if (!g[k]) { g[k] = { ulke: t.varis_ulke, sehirler: [] }; l.push(g[k]); }
      var v = g[k].sehirler.filter(function (s) { return katla(s.sehir) === katla(t.varis_sehir); })[0];
      if (!v) g[k].sehirler.push({ sehir: t.varis_sehir, mevsimlik: t.mevsimlik });
      else if (v.mevsimlik !== t.mevsimlik) v.mevsimlik = null;
    });
    l.forEach(function (x) { x.sehirler.sort(function (a, b) { return katla(a.sehir).localeCompare(katla(b.sehir)); }); });
    l.sort(function (a, b) { return katla(a.ulke).localeCompare(katla(b.ulke)); });
    return l;
  }

  var AY_TAM = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  function ayYil(s) {
    var m = /^(\d{4})-(\d{2})/.exec(String(s || ''));
    if (!m || +m[2] < 1 || +m[2] > 12) return '';
    return AY_TAM[+m[2] - 1] + ' ' + m[1];
  }

  function hatKaynakMetni(etiket, tarih) {
    var t = ayYil(tarih);
    var e = metinMi(etiket) ? etiket.trim() : '';
    if (t && e) {
      var re = new RegExp('(^|[\\s,·])' + t.replace(/\s+/g, '\\s+') + '(?=$|[\\s,·])', 'i');
      e = e.replace(re, '$1').replace(/^[\s,·]+|[\s,·]+$/g, '').replace(/\s{2,}/g, ' ');
    }
    var d = t ? t + "'" + (/[0-9]$/.test(t) ? tarihEki(t) : 'de') + ' derlendi' : '';
    var p = [e, d].filter(Boolean).join(' · ');
    return p ? 'Hat bilgisi: ' + p : '';
  }

  function tarihEki(t) {
    var y = Number(String(t).replace(/\D+/g, '').slice(-4)) || 0;
    var son = y % 10 ? y % 10 : (y % 100 ? (y % 100) / 10 * 10 : (y % 1000 ? 100 : 1000));
    var OKUNUS = { 0: 'e', 1: 'de', 2: 'de', 3: 'te', 4: 'te', 5: 'te', 6: 'da', 7: 'de', 8: 'de', 9: 'da',
      10: 'da', 20: 'de', 30: 'da', 40: 'ta', 50: 'de', 60: 'ta', 70: 'te', 80: 'de', 90: 'da', 100: 'de', 1000: 'de' };
    return OKUNUS[son] || 'de';
  }

  function ucusYaylari(ag, anahtar, kalkis) {
    var g = {}, l = [];
    seciliHavayollari(ag, anahtar).forEach(function (h) {
      h.hatlar.forEach(function (t) {
        if (kalkis && t.kalkis_il !== kalkis) return;
        var uk = ulkeAnahtari(t.varis_ulke);
        var k = t.kalkis_il + '|' + (uk === 'turkiye' ? 's:' + katla(t.varis_sehir) : 'u:' + uk);
        var y = g[k];
        if (!y) { y = g[k] = { kalkis_il: t.kalkis_il, ulke: t.varis_ulke, sehirler: [], _n: [], hat: 0, havayollari: [], _m: [] }; l.push(y); }
        y.hat++;
        y._m.push(t.mevsimlik);
        if (y.havayollari.indexOf(h.anahtar) < 0) y.havayollari.push(h.anahtar);
        if (y.sehirler.indexOf(t.varis_sehir) < 0) { y.sehirler.push(t.varis_sehir); y._n.push([t.enlem, t.boylam]); }
      });
    });
    l.forEach(function (y) {
      var b0 = y._n[0][1], e = 0, b = 0;
      y._n.forEach(function (p) { var x = p[1]; if (x - b0 > 180) x -= 360; else if (b0 - x > 180) x += 360; e += p[0]; b += x; });
      y.enlem = e / y._n.length;
      y.boylam = b / y._n.length;
      y.demet = y.sehirler.length > 1;
      y.mevsimlik = y._m.every(function (m) { return m === true; });
      delete y._n; delete y._m;
    });
    l.sort(function (a, b) { return b.hat - a.hat || katla(a.kalkis_il + a.ulke).localeCompare(katla(b.kalkis_il + b.ulke)); });
    return l;
  }

  function kalkisSayilari(ag, anahtar) {
    var g = {}, l = [];
    seciliHavayollari(ag, anahtar).forEach(function (h) {
      h.hatlar.forEach(function (t) { if (!g[t.kalkis_il]) { g[t.kalkis_il] = { il: t.kalkis_il, hat: 0 }; l.push(g[t.kalkis_il]); } g[t.kalkis_il].hat++; });
    });
    return l.sort(function (a, b) { return b.hat - a.hat || katla(a.il).localeCompare(katla(b.il)); });
  }

  function yayNoktalari(a, b, adim) {
    adim = adim || 24;
    var lon2 = b[1];
    if (lon2 - a[1] > 180) lon2 -= 360; else if (a[1] - lon2 > 180) lon2 += 360;
    var dx = lon2 - a[1], dy = b[0] - a[0], d = Math.sqrt(dx * dx + dy * dy);
    if (!d) return [a.slice(), [b[0], lon2]];
    var k = Math.min(0.22 * d, 12);
    var nx = -dy / d, ny = dx / d;
    if (ny < 0) { nx = -nx; ny = -ny; }
    var cx = (a[1] + lon2) / 2 + nx * k, cy = (a[0] + b[0]) / 2 + ny * k;
    var l = [];
    for (var i = 0; i <= adim; i++) {
      var t = i / adim, u = 1 - t;
      l.push([u * u * a[0] + 2 * u * t * cy + t * t * b[0], u * u * a[1] + 2 * u * t * cx + t * t * lon2]);
    }
    return l;
  }

  var ETIKET_TURLERI = { ulke: 0, deniz: 1, sehir: 2, ada: 3, il: 4, rozet: 5 };

  function etiketlerHazirla(v) {
    var l = Array.isArray(v) ? v : (nesneMi(v) && Array.isArray(v.etiketler) ? v.etiketler : null);
    if (!l) return null;
    var c = l.filter(function (e) {
      return nesneMi(e) && metinMi(e.ad) && Object.prototype.hasOwnProperty.call(ETIKET_DOSYA_TURLERI, e.tur) &&
        sayiMi(e.enlem, -90, 90) && sayiMi(e.boylam, -180, 180);
    }).map(function (e) {
      return { ad: e.ad.trim(), tur: e.tur, enlem: e.enlem, boylam: e.boylam,
        min_zoom: sayiMi(e.min_zoom, 0, 24) ? e.min_zoom : 0, oncelik: sayiMi(e.oncelik, -1e6, 1e6) ? e.oncelik : 0 };
    });
    return c.length ? c : null;
  }
  var ETIKET_DOSYA_TURLERI = { ulke: 1, deniz: 1, sehir: 1, ada: 1, il: 1 };

  function etiketSirala(l) {
    return l.slice().sort(function (a, b) {
      return b.oncelik - a.oncelik || a.min_zoom - b.min_zoom || ETIKET_TURLERI[a.tur] - ETIKET_TURLERI[b.tur] || katla(a.ad).localeCompare(katla(b.ad));
    });
  }

  function kutuCakisir(a, b, pay) {
    pay = pay || 0;
    return a.x < b.x + b.w + pay && b.x < a.x + a.w + pay && a.y < b.y + b.h + pay && b.y < a.y + a.h + pay;
  }

  function etiketYerlestir(kutular, pay, sinir, engeller) {
    return etiketYerlestirKonumlu(kutular, pay, sinir, engeller).map(function (x) { return x.i; });
  }

  function etiketYerlestirKonumlu(kutular, pay, sinir, engeller) {
    var yer = (engeller || []).filter(Boolean).slice(), secilen = [];
    function sigar(b) {
      if (!b) return false;
      if (sinir && (b.x < sinir.x || b.y < sinir.y || b.x + b.w > sinir.x + sinir.w || b.y + b.h > sinir.y + sinir.h)) return false;
      for (var j = 0; j < yer.length; j++) if (kutuCakisir(yer[j], b, pay)) return false;
      return true;
    }
    (kutular || []).forEach(function (b, i) {
      var adaylar = Array.isArray(b) ? b : [b];
      for (var k = 0; k < adaylar.length; k++) {
        if (sigar(adaylar[k])) { yer.push(adaylar[k]); secilen.push({ i: i, k: k }); return; }
      }
    });
    return secilen;
  }

  var GUVEN_PUAN = { yuksek: 30, orta: 20, dusuk: 10 };
  var DURUM_PUAN = { anlasildi: 500, evrak_teklif: 300, gorusuldu: 200, iletisim_kuruldu: 100, yeni: 0, pasif: -1000 };

  function adayPuani(f, d, hizmet, iliski) {
    var p = 0;
    if (d.oncelik) p += 1000;
    p += DURUM_PUAN[d.durum] || 0;
    p += GUVEN_PUAN[f.guven] || 0;
    if ((f.hizmetler || []).indexOf(hizmet) >= 0) p += 50;
    if (iliski === 'burada') p += 8;
    else if (iliski === 'hizmet') p += 6;
    else if (iliski === 'btk') p += 2;
    else if (iliski === 'bolgesel') p += 1;
    if ((f.telefonlar || []).length || (f.emailler || []).length) p += 15;
    return p;
  }

  function adaySirala(l) {
    l.sort(function (x, y) { return y.puan - x.puan || katla(x.firma.gorunen_ad).localeCompare(katla(y.firma.gorunen_ad)); });
    return l;
  }

  function turAdaylari(firmalar, hedefler, hizmetler, b) {
    return hizmetler.map(function (h) {
      var sunan = firmalar.filter(function (f) { return tumHizmetler(f).indexOf(h) >= 0; });
      var kullanilan = {};
      var hs = hedefler.map(function (hd) {
        var a = [], bl = [];
        sunan.forEach(function (f) {
          var il = hedefIliskisi(f, hd);
          if (!il) return;
          var d = b.durumlar[f.id] || firmaDurum(f, b.crm);
          if (d.durum === 'pasif') return;
          kullanilan[f.id] = true;
          (il === 'bolgesel' ? bl : a).push({ firma: f, iliski: il, puan: adayPuani(f, d, h, il) });
        });
        return { hedef: hd, adaylar: adaySirala(a), bolgesel: adaySirala(bl) };
      });
      var genel = [];
      sunan.forEach(function (f) {
        if (kullanilan[f.id]) return;
        if (hedefler.length && alaniBelli(f)) return;
        var d = b.durumlar[f.id] || firmaDurum(f, b.crm);
        if (d.durum === 'pasif') return;
        genel.push({ firma: f, puan: adayPuani(f, d, h, null) });
      });
      return { hizmet: h, hedefler: hs, genel: adaySirala(genel) };
    });
  }

  function ilkKisi(f, kisiById) {
    var ids = f.kisi_idleri || [];
    for (var i = 0; i < ids.length; i++) {
      var k = kisiById[ids[i]];
      if (k && ((k.telefonlar || []).length || (k.emailler || []).length)) return k;
    }
    return ids.length ? kisiById[ids[0]] : null;
  }

  function adaySatiri(f, kisiById) {
    var p = [adAyir(f.gorunen_ad).ad];
    var k = ilkKisi(f, kisiById);
    if (k) p.push(adAyir(k.ad).ad + (k.unvan ? ' (' + k.unvan + ')' : ''));
    var tel = (k && k.telefonlar && k.telefonlar[0]) || (f.telefonlar || [])[0];
    if (tel) p.push(telefonGoster(tel));
    var ep = (k && k.emailler && k.emailler[0]) || (f.emailler || [])[0];
    if (ep) p.push(ep);
    return p.join(' · ');
  }

  function planMetni(sonuc, hedefler, hizmetAdlari, kisiById, bugun, enCok) {
    enCok = enCok || 3;
    var s = [];
    s.push('Keşifteler tur planı (' + tarihGoster(bugun) + ')');
    s.push('Hedefler: ' + hedefler.map(function (h) { return h.ad; }).join(', '));
    s.push('Hizmetler: ' + sonuc.map(function (r) { return hizmetAdlari[r.hizmet] || r.hizmet; }).join(', '));
    sonuc.forEach(function (r) {
      s.push('');
      s.push((hizmetAdlari[r.hizmet] || r.hizmet).toLocaleUpperCase('tr-TR'));
      r.hedefler.forEach(function (h) {
        var bl = h.bolgesel || [];
        if (!h.adaylar.length && !bl.length) { s.push(h.hedef.ad + ': aday yok'); return; }
        s.push(h.hedef.ad + ':');
        h.adaylar.slice(0, enCok).forEach(function (a) { s.push('- ' + adaySatiri(a.firma, kisiById)); });
        if (bl.length && h.adaylar.length < enCok) {
          s.push('  Bölgesel hizmet:');
          bl.slice(0, enCok - h.adaylar.length).forEach(function (a) { s.push('- ' + adaySatiri(a.firma, kisiById)); });
        }
      });
      if (r.genel.length) {
        s.push('Bölge belirtmeyen adaylar:');
        r.genel.slice(0, enCok).forEach(function (a) { s.push('- ' + adaySatiri(a.firma, kisiById)); });
      }
    });
    return s.join('\n').replace(/\u2014/g, '-');
  }

  function csvHucre(v) {
    var s = v === null || v === undefined ? '' : String(v);
    if (/^[\s]*[=+\-@\t\r]/.test(s)) s = "'" + s;
    if (/[";\n\r]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function csvTelefonlar(l) {
    return (l || []).map(telefonGoster).join(', ');
  }

  function csvOlustur(firmalar, b, sozluk, durumAdlari) {
    var bas = ['firma_id', 'firma', 'tür', 'il', 'şube ülkesi', 'hizmetler', 'firma telefonu', 'firma e-postası', 'web',
      'ilişki durumu', 'öncelikli', 'son etkileşim', 'sonraki adım', 'sonraki adım tarihi', 'kişi', 'unvan',
      'kişi telefonu', 'kişi e-postası', 'kaynaklar'];
    var satirlar = [bas];
    firmalar.forEach(function (f) {
      var d = b.durumlar[f.id] || firmaDurum(f, b.crm);
      var ortak = [f.id, f.gorunen_ad, f.tur, (f.iller || []).join(', ') || (f.konum && f.konum.bolge_il ? f.konum.bolge_il + ' (yaklaşık)' : ''),
        (f.sube_ulkeleri || []).join(', '),
        tumHizmetler(f).map(function (h) { return (sozluk[h] && sozluk[h].ad) || h; }).join(', '),
        csvTelefonlar(f.telefonlar), (f.emailler || []).join(', '), f.web || '',
        durumAdlari[d.durum] || d.durum, d.oncelik ? 'evet' : '', d.son_etkilesim ? tarihGoster(d.son_etkilesim) : '',
        d.sonraki_adim ? d.sonraki_adim.metin || '' : '', d.sonraki_adim && d.sonraki_adim.tarih ? tarihGoster(d.sonraki_adim.tarih) : ''];
      var kaynak = (f.kaynak_turleri || []).join(', ');
      var kisiler = (f.kisi_idleri || []).map(function (id) { return b.kisiById[id]; }).filter(Boolean);
      if (!kisiler.length) satirlar.push(ortak.concat(['', '', '', '', kaynak]));
      kisiler.forEach(function (k) {
        satirlar.push(ortak.concat([k.ad, k.unvan || '', csvTelefonlar(k.telefonlar), (k.emailler || []).join(', '), kaynak]));
      });
    });
    return '﻿' + satirlar.map(function (r) { return r.map(csvHucre).join(';'); }).join('\r\n') + '\r\n';
  }

  function topluVcard(firmalar, kisiById) {
    var parca = [];
    firmalar.forEach(function (f) {
      var ks = (f.kisi_idleri || []).map(function (id) { return kisiById[id]; }).filter(Boolean);
      if (ks.length) ks.forEach(function (k) { if (k.vcard) parca.push(k.vcard); });
      else if (f.vcard) parca.push(f.vcard);
    });
    return parca.join('');
  }

  function hedefSecenekleri(firmalar, iller) {
    var g = {}, l = [];
    function ekle(tur, ad, sayi) {
      var k = tur + ':' + (tur === 'ulke' ? ulkeAnahtari(ad) : katla(ad));
      if (!ad) return;
      if (!g[k]) { g[k] = { tur: tur, ad: ad, sayi: 0 }; l.push(g[k]); }
      g[k].sayi += sayi || 0;
    }
    firmalar.forEach(function (f) {
      var gor = {};
      (f.iller || []).concat(f.hizmet_illeri || []).forEach(function (i) { if (!gor['il' + i]) { gor['il' + i] = 1; ekle('il', i, 1); } });
      firmaUlkeleri(f).concat(f.sube_ulkeleri || []).forEach(function (u) { var k = 'u' + ulkeAnahtari(u); if (!gor[k]) { gor[k] = 1; ekle('ulke', u, 1); } });
    });
    (iller || []).forEach(function (i) { ekle('il', i, 0); });
    l.sort(function (a, b) { return b.sayi - a.sayi || katla(a.ad).localeCompare(katla(b.ad)); });
    return l;
  }

  function seciliEtiketler(filtre, adlar) {
    adlar = adlar || {};
    var l = [];
    if (filtre.bolge && filtre.bolge.ad) l.push({ tur: 'bolge', deger: filtre.bolge.ad, etiket: filtre.bolge.ad });
    var hizmetler = (filtre.hizmetler || []).slice();
    KATEGORILER.concat([DIGER_HIZMETLER]).forEach(function (k) {
      if (kategoriDurumu(hizmetler, k) === 'tum') {
        l.push({ tur: 'kategori', deger: k.id, etiket: k.ad });
        hizmetler = hizmetler.filter(function (h) { return k.hizmetler.indexOf(h) < 0; });
      }
    });
    hizmetler.forEach(function (h) { l.push({ tur: 'hizmetler', deger: h, etiket: (adlar.hizmet || {})[h] || h }); });
    (filtre.turler || []).forEach(function (t) { l.push({ tur: 'turler', deger: t, etiket: (adlar.tur || {})[t] || t }); });
    (filtre.btkler || []).forEach(function (t) { l.push({ tur: 'btkler', deger: t, etiket: t ? trBaslik(t) : 'Bölge yazmıyor' }); });
    (filtre.kaynaklar || []).forEach(function (t) { l.push({ tur: 'kaynaklar', deger: t, etiket: (adlar.kaynak || {})[t] || t }); });
    (filtre.durumlar || []).forEach(function (t) { l.push({ tur: 'durumlar', deger: t, etiket: (adlar.durum || {})[t] || t }); });
    if (filtre.oncelikli) l.push({ tur: 'oncelikli', deger: true, etiket: 'Yalnız öncelikliler' });
    if (filtre.tamKonum) l.push({ tur: 'tamKonum', deger: true, etiket: 'Konumu tam olanlar' });
    if (filtre.konumsuz) l.push({ tur: 'konumsuz', deger: true, etiket: 'Haritada olmayanlar' });
    if (filtre.metin && String(filtre.metin).trim()) l.push({ tur: 'metin', deger: filtre.metin, etiket: 'Arama: ' + String(filtre.metin).trim() });
    return l;
  }

  function etiketKaldir(filtre, e) {
    if (e.tur === 'kategori') {
      var k = kategoriBul(e.deger);
      if (k) filtre.hizmetler = filtre.hizmetler.filter(function (h) { return k.hizmetler.indexOf(h) < 0; });
    } else if (e.tur === 'oncelikli' || e.tur === 'tamKonum' || e.tur === 'konumsuz') filtre[e.tur] = false;
    else if (e.tur === 'metin') filtre.metin = '';
    else if (e.tur === 'bolge') filtre.bolge = null;
    else if (Array.isArray(filtre[e.tur])) filtre[e.tur] = filtre[e.tur].filter(function (x) { return x !== e.deger; });
    return filtre;
  }

  function fotoTurleri(f, kisiById) {
    var tur = {};
    (f.ozetler || []).concat(f.kaynaklar || [], f.foto_aciklamalari || []).forEach(function (o) {
      if (!o || (o.kaynak_tur !== 'kartvizit' && o.kaynak_tur !== 'brosur')) return;
      [o.foto, o.ref].forEach(function (p) {
        if (typeof p === 'string' && fotoYoluMu(p) && tur[p] !== 'brosur') tur[p] = o.kaynak_tur;
      });
    });
    (f.foto_turleri && typeof f.foto_turleri === 'object' ? Object.keys(f.foto_turleri) : []).forEach(function (p) { tur[p] = f.foto_turleri[p]; });
    var kisiFoto = {};
    (f.kisi_idleri || []).forEach(function (id) {
      var k = kisiById && kisiById[id];
      (k && k.kaynak_fotolar || []).forEach(function (p) { kisiFoto[p] = 1; });
    });
    var brosur = [], kartvizit = [];
    (f.kaynak_fotolar || []).forEach(function (p) {
      if (!fotoYoluMu(p)) return;
      var t = tur[p] || (kisiFoto[p] ? 'kartvizit' : 'fuar');
      (t === 'kartvizit' ? kartvizit : brosur).push(p);
    });
    return { brosur: brosur, kartvizit: kartvizit, hepsi: brosur.concat(kartvizit) };
  }

  function b64Bayt(s) {
    if (typeof s !== 'string' || !/^[A-Za-z0-9+\/=\s]+$/.test(s)) throw new Error('bozuk veri');
    var bin = atob(s.replace(/\s+/g, ''));
    var u = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return u;
  }

  function anahtarBilgisiGecerli(a) {
    return !!(a && a.v === 1 && a.kdf === 'PBKDF2-SHA256' && typeof a.iter === 'number' && a.iter >= 100000 && a.iter <= 10000000 &&
      Math.floor(a.iter) === a.iter && typeof a.salt === 'string' && a.salt.length >= 16);
  }

  function zarfGecerli(z) {
    return !!(z && z.v === 1 && typeof z.iv === 'string' && typeof z.ct === 'string');
  }

  function altKripto(subtle) {
    var s = subtle || (kok.crypto && kok.crypto.subtle);
    if (!s) throw new Error('Bu tarayıcı şifre çözmeyi desteklemiyor');
    return s;
  }

  function anahtarTuret(parola, bilgi, subtle) {
    var s;
    try { s = altKripto(subtle); } catch (e) { return Promise.reject(e); }
    if (!anahtarBilgisiGecerli(bilgi)) return Promise.reject(new Error('anahtar bilgisi geçersiz'));
    var bayt = new TextEncoder().encode(String(parola));
    return s.importKey('raw', bayt, 'PBKDF2', false, ['deriveKey']).then(function (k) {
      return s.deriveKey({ name: 'PBKDF2', salt: b64Bayt(bilgi.salt), iterations: bilgi.iter, hash: 'SHA-256' },
        k, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    });
  }

  function zarfCoz(zarf, anahtar, subtle) {
    var s;
    try { s = altKripto(subtle); } catch (e) { return Promise.reject(e); }
    if (!zarfGecerli(zarf)) return Promise.reject(new Error('bozuk veri'));
    var iv;
    try { iv = b64Bayt(zarf.iv); } catch (e) { return Promise.reject(e); }
    if (iv.length !== 12) return Promise.reject(new Error('bozuk veri'));
    return s.decrypt({ name: 'AES-GCM', iv: iv }, anahtar, b64Bayt(zarf.ct));
  }

  function jsonCoz(zarf, anahtar, subtle) {
    return zarfCoz(zarf, anahtar, subtle).then(function (b) { return JSON.parse(new TextDecoder('utf-8').decode(b)); });
  }

  function yayinVerisiCoz(zarf, anahtar, subtle) {
    return jsonCoz(zarf, anahtar, subtle).then(function (j) {
      if (!j || typeof j !== 'object' || !j.rehber || typeof j.rehber !== 'object') throw new Error('bozuk veri');
      return { rehber: j.rehber, crm: j.crm && typeof j.crm === 'object' ? j.crm : {},
        foto_haritasi: j.foto_haritasi && typeof j.foto_haritasi === 'object' ? j.foto_haritasi : {}, uretim: j.uretim || null };
    });
  }

  function fotoKimligiGecerli(id) { return typeof id === 'string' && /^[0-9a-f]{8,64}$/.test(id); }

  var VARSAYILAN_SOZLUK = {
    crm_durumlar: [['yeni', 'Yeni'], ['iletisim_kuruldu', 'İletişim kuruldu'], ['gorusuldu', 'Görüşüldü'],
      ['evrak_teklif', 'Evrak ve teklif'], ['anlasildi', 'Anlaşıldı'], ['pasif', 'Pasif']],
    kanallar: [['fuar', 'Fuar'], ['telefon', 'Telefon'], ['whatsapp', 'WhatsApp'], ['mail', 'Mail'], ['yuz_yuze', 'Yüz yüze']],
    evrak_durumlari: [['bekliyor', 'Bekliyor'], ['gonderildi', 'Gönderildi'], ['tamam', 'Tamam']],
    iller: [], firma_turleri: {}, kaynak_etiketleri: {}, hizmet_gruplari: {}, yazanlar: ['Musa', 'Kerem']
  };
  var FIRMA_DIZILERI = ['hizmetler', 'turetilen_hizmetler', 'bilinmeyen_hizmetler', 'stantlar', 'emailler', 'telefonlar',
    'gecersiz_telefonlar', 'fakslar', 'dahililer', 'whatsapp_adaylari', 'subeler', 'iller', 'sube_ulkeleri', 'destinasyonlar',
    'hizmet_bolgeleri_tr', 'hizmet_illeri', 'hizmet_ulkeleri', 'hizmet_dunya_bolgeleri', 'ozetler', 'kaynaklar', 'adaylar', 'kaynak_fotolar',
    'belirsizler', 'isaretler', 'kayitli_etkilesimler', 'kaynak_turleri', 'kisi_idleri', 'eslesme_suphesi', 'diger_adlar',
    'kimlik_takma', 'foto_aciklamalari'];
  var KISI_DIZILERI = ['telefonlar', 'gecersiz_telefonlar', 'emailler', 'kaynak_fotolar', 'kaynaklar', 'notlar',
    'kaynak_turleri', 'kimlik_takma', 'ayni_kisi_idleri', 'ayrica_firmalar'];

  function nesneMi(x) { return x !== null && typeof x === 'object' && !Array.isArray(x); }

  function rehberHazirla(r) {
    r = nesneMi(r) ? r : {};
    ['firmalar', 'kisiler', 'okunamayan_fotolar', 'haric_tutulan', 'eksik_partiler', 'uyarilar'].forEach(function (k) {
      if (!Array.isArray(r[k])) r[k] = [];
    });
    ['hizmet_sozlugu', 'sozluk', 'istatistik'].forEach(function (k) { if (!nesneMi(r[k])) r[k] = {}; });
    Object.keys(VARSAYILAN_SOZLUK).forEach(function (k) {
      var v = r.sozluk[k], d = VARSAYILAN_SOZLUK[k];
      if (Array.isArray(d) ? !Array.isArray(v) : !nesneMi(v)) r.sozluk[k] = d;
    });
    r.firmalar = r.firmalar.filter(function (f) { return nesneMi(f) && typeof f.id === 'string' && f.id; });
    r.firmalar.forEach(function (f) {
      FIRMA_DIZILERI.forEach(function (k) { if (!Array.isArray(f[k])) f[k] = []; });
      ['hizmet_detay', 'eylemler', 'alan_kaynaklari'].forEach(function (k) { if (!nesneMi(f[k])) f[k] = {}; });
      f.subeler = f.subeler.filter(nesneMi);
      f.destinasyonlar = f.destinasyonlar.filter(nesneMi);
      f.kaynaklar = f.kaynaklar.filter(nesneMi);
      f.ozetler = f.ozetler.filter(nesneMi);
      f.subeler.forEach(function (s) { if (!nesneMi(s.eylemler)) s.eylemler = {}; });
      if (typeof f.gorunen_ad !== 'string' || !f.gorunen_ad.trim()) f.gorunen_ad = f.liste_adi || f.id;
      if (typeof f.tur !== 'string' || !f.tur) f.tur = 'diger';
      if (f.konum && !(typeof f.konum.enlem === 'number' && typeof f.konum.boylam === 'number' && isFinite(f.konum.enlem) && isFinite(f.konum.boylam))) f.konum = null;
      if (f.evrak_gereksinimi && !Array.isArray(f.evrak_gereksinimi.kalemler)) f.evrak_gereksinimi = null;
    });
    var firmaVar = {};
    r.firmalar.forEach(function (f) { firmaVar[f.id] = true; });
    r.kisiler = r.kisiler.filter(function (k) { return nesneMi(k) && typeof k.kisi_id === 'string' && firmaVar[k.firma_id]; });
    var kisiVar = {};
    r.kisiler.forEach(function (k) {
      KISI_DIZILERI.forEach(function (a) { if (!Array.isArray(k[a])) k[a] = []; });
      if (!nesneMi(k.eylemler)) k.eylemler = {};
      if (typeof k.ad !== 'string' || !k.ad.trim()) k.ad = 'Adı okunamadı';
      kisiVar[k.kisi_id] = true;
    });
    r.firmalar.forEach(function (f) { f.kisi_idleri = f.kisi_idleri.filter(function (id) { return kisiVar[id]; }); });
    return r;
  }

  var api = {
    katla: katla, guvenliHref: guvenliHref, eylemHref: eylemHref, guvenliGorsel: guvenliGorsel, fotoUrl: fotoUrl, fotoYoluMu: fotoYoluMu,
    telefonGoster: telefonGoster, tarihGoster: tarihGoster, metinTarihleri: metinTarihleri, bugunTR: bugunTR,
    bosMu: bosMu, icDilMi: icDilMi, temizMetin: temizMetin, onekAt: onekAt, adAyir: adAyir, trBaslik: trBaslik, oncelikNedeni: oncelikNedeni,
    tumHizmetler: tumHizmetler, gorunurHizmetler: gorunurHizmetler, crmBos: crmBos, crmAl: crmAl, firmaDurum: firmaDurum, evrakKaynagi: evrakKaynagi,
    aramaMetni: aramaMetni, bosFiltre: bosFiltre, filtredenGecer: filtredenGecer, filtrele: filtrele, yuzSay: yuzSay, konumluMu: konumluMu,
    kaynakEtiketiAnahtari: kaynakEtiketiAnahtari, sirala: sirala, bolgeIcerik: bolgeIcerik, bolgeFirmalari: bolgeFirmalari,
    bolgeKonulari: bolgeKonulari, bolgeSirala: bolgeSirala, hizmeteGoreGrupla: hizmeteGoreGrupla,
    bolgeSayilari: bolgeSayilari, ulkeSayilari: ulkeSayilari, ilSayilari: ilSayilari, istatistikHesapla: istatistikHesapla,
    BOLGE_ULKELERI: BOLGE_ULKELERI, bolgeUlkeleri: bolgeUlkeleri, firmaAlani: firmaAlani, firmaUlkeleri: firmaUlkeleri, alaniBelli: alaniBelli,
    hedefIliskisi: hedefIliskisi, turAdaylari: turAdaylari, ilkKisi: ilkKisi, planMetni: planMetni,
    csvHucre: csvHucre, csvOlustur: csvOlustur, topluVcard: topluVcard, hedefSecenekleri: hedefSecenekleri,
    KATEGORILER: KATEGORILER, DIGER_HIZMETLER: DIGER_HIZMETLER, PIN_IKONLARI: PIN_IKONLARI, FILTRE_IKON: FILTRE_IKON,
    kategoriBul: kategoriBul, hizmetKategorisi: hizmetKategorisi, hizmetIkonAdi: hizmetIkonAdi, pinIkonAdi: pinIkonAdi,
    kategoriDurumu: kategoriDurumu, kategoriTikla: kategoriTikla, firmaKategorileri: firmaKategorileri,
    seciliEtiketler: seciliEtiketler, etiketKaldir: etiketKaldir, fotoTurleri: fotoTurleri,
    b64Bayt: b64Bayt, anahtarBilgisiGecerli: anahtarBilgisiGecerli, anahtarTuret: anahtarTuret, zarfCoz: zarfCoz, jsonCoz: jsonCoz,
    yayinVerisiCoz: yayinVerisiCoz, fotoKimligiGecerli: fotoKimligiGecerli, rehberHazirla: rehberHazirla,
    ulkeAnahtari: ulkeAnahtari, hizmetIliskisi: hizmetIliskisi, hizmetSayilari: hizmetSayilari, hizmetDurumu: hizmetDurumu,
    hizmetOzeti: hizmetOzeti, ofisSayilari: ofisSayilari, IL_ESIKLERI: IL_ESIKLERI, ULKE_ESIKLERI: ULKE_ESIKLERI, tonBasamagi: tonBasamagi,
    hizmetLejantBasligi: hizmetLejantBasligi, sayiEki: sayiEki, karneGruplari: karneGruplari, hizmetKarnesi: hizmetKarnesi,
    karneCumlesi: karneCumlesi, adListesi: adListesi, ucusAgi: ucusAgi, varisNoktalari: varisNoktalari, kalkisIlleri: kalkisIlleri,
    ucusUlkeleri: ucusUlkeleri, ayrilmaEki: ayrilmaEki, kalkisMetni: kalkisMetni, varisSatiri: varisSatiri, ulkeUcuslari: ulkeUcuslari,
    ilUcuslari: ilUcuslari, ulkeyeGoreHatlar: ulkeyeGoreHatlar, ayYil: ayYil, hatKaynakMetni: hatKaynakMetni, yayNoktalari: yayNoktalari,
    etiketlerHazirla: etiketlerHazirla, etiketSirala: etiketSirala, kutuCakisir: kutuCakisir, etiketYerlestir: etiketYerlestir,
    etiketYerlestirKonumlu: etiketYerlestirKonumlu, bolgeSayimi: bolgeSayimi, sayiIlgiEki: sayiIlgiEki,
    bolgeOzetParcalari: bolgeOzetParcalari, ucusYaylari: ucusYaylari, kalkisSayilari: kalkisSayilari, mevsimMetni: mevsimMetni,
    tarihEki: tarihEki
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else kok.Cekirdek = api;
})(typeof window !== 'undefined' ? window : globalThis);
