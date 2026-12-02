// app.js
// Ekran kodu: formu okur, hesap.js'deki hesapla()'yı çağırır, sonucu gösterir.
// (PILE_TURLERI ve hesapla, hesap.js'den gelir.)

const form = document.getElementById("hesapFormu");
const turSecici = document.getElementById("pileTuru");
const baslangicKutusu = document.getElementById("baslangic");
const bitisKutusu = document.getElementById("bitis");
const sonucAlani = document.getElementById("sonuc");

// Pile türü listesini hesap.js'deki PILE_TURLERI'nden doldur.
for (const anahtar in PILE_TURLERI) {
  const secenek = document.createElement("option");
  secenek.value = anahtar;
  secenek.textContent = PILE_TURLERI[anahtar].ad;
  turSecici.appendChild(secenek);
}

// "10,5" ve "10.5" yazımlarını sayıya çevirir. Boş ya da geçersizse NaN döner.
function sayiOku(metin) {
  const temiz = metin.trim().replace(",", ".");
  if (temiz === "") return NaN;
  return Number(temiz);  // "10abc" gibi karışık yazılar NaN olur
}

// 7.5 -> "7,5"  (Türkçe yazım, binlik ayracı yok)
function sayiYaz(x) {
  return x.toLocaleString("tr-TR", { maximumFractionDigits: 2, useGrouping: false });
}

// Sonuç listesine bir "etiket - değer" satırı ekler.
function satirEkle(liste, etiket, deger) {
  const dt = document.createElement("dt");
  dt.textContent = etiket;
  const dd = document.createElement("dd");
  dd.textContent = deger;
  liste.append(dt, dd);
}

// Öneri satırı: {asagi, yukari} değerlerinden dolu olanları yazar.
function oneriSatiriEkle(liste, baslik, oneri) {
  const degerler = [oneri.asagi, oneri.yukari].filter((d) => d !== null);
  if (degerler.length === 0) return;
  const li = document.createElement("li");
  li.textContent = `${baslik}: ${degerler.map(sayiYaz).join(" veya ")} cm`;
  liste.append(li);
}

function sonucuGoster(r) {
  sonucAlani.replaceChildren();  // eski sonucu temizle
  sonucAlani.hidden = false;

  // Çözüm yoksa: hata mesajı ve varsa öneriler
  if (!r.tamam) {
    const mesaj = document.createElement("p");
    mesaj.className = "hata";
    mesaj.textContent = r.hata;
    sonucAlani.append(mesaj);

    if (r.oneriler) {
      const liste = document.createElement("ul");
      oneriSatiriEkle(liste, "Başlangıç ölçüsünü değiştirirsen", r.oneriler.kumas);
      oneriSatiriEkle(liste, "Bitiş ölçüsünü değiştirirsen", r.oneriler.bitis);
      sonucAlani.append(liste);
    }
    return;
  }

  // Çözüm varsa: önce kumaşa çizerken lazım olan üç ölçü, büyük ve numaralı.
  // Sıra, kumaş üzerinde ölçüm sırasıdır: 1 baş/son boşluk, 2 yarım pile, 3 pileler arası boşluk.
  const olculer = document.createElement("div");
  olculer.className = "olculer";
  olculer.append(
    olcuKutusuOlustur(1, "Baştan ve sondan boşluk", `${sayiYaz(r.kenarBosluk)} cm`, "her iki uçta ayrı ayrı"),
    olcuKutusuOlustur(2, "Yarım pile (kumaşa çizim)", `${sayiYaz(r.pileYarisi)} cm`),
    olcuKutusuOlustur(3, "Pileler arası boşluk", `${sayiYaz(r.pileAraligi)} cm`)
  );

  // Altta küçük bilgi bölümü: ana ölçülerle karışmasın diye ayrı ve soluk.
  const ayrinti = document.createElement("dl");
  ayrinti.className = "ayrinti";
  satirEkle(ayrinti, "Pile sayısı", sayiYaz(r.pileSayisi));
  satirEkle(ayrinti, "Tam pile ölçüsü", `${sayiYaz(r.pileOlcusu)} cm`);

  let bitmis = `${sayiYaz(r.bitmisDeger)} cm`;
  if (r.sapma > 0) {
    bitmis += ` (istenen ${sayiYaz(r.istenenBitis)}, fark ${sayiYaz(r.sapma)})`;
  }
  satirEkle(ayrinti, "Bitmiş değer", bitmis);

  sonucAlani.append(olculer, ayrinti);
}

// Büyük ölçü kutusu: solda sıra numarası, sağda etiket ve büyük değer (isteğe bağlı küçük not).
function olcuKutusuOlustur(sira, etiket, deger, not) {
  const kutu = document.createElement("div");
  kutu.className = "olcu";

  const numara = document.createElement("span");
  numara.className = "sira";
  numara.textContent = sira;

  const metinler = document.createElement("div");
  const etiketYazisi = document.createElement("div");
  etiketYazisi.className = "etiket";
  etiketYazisi.textContent = etiket;
  const degerYazisi = document.createElement("div");
  degerYazisi.className = "deger";
  degerYazisi.textContent = deger;
  metinler.append(etiketYazisi, degerYazisi);

  if (not) {
    const notYazisi = document.createElement("div");
    notYazisi.className = "not";
    notYazisi.textContent = not;
    metinler.append(notYazisi);
  }

  kutu.append(numara, metinler);
  return kutu;
}

// ---- Kaydedilenler listesi ----
// (kayitlariOku, kayitEkle, kayitSil depo.js'den gelir.)

const listeBosYazisi = document.getElementById("listeBos");
const kayitListesi = document.getElementById("kayitListesi");
const depoUyarisi = document.getElementById("depoUyarisi");

// Bir kaydın tek satırlık özeti. Sonuç depoda tutulmaz, burada yeniden hesaplanır.
// Gösterilenler: pile sayısı, pile ölçüsü, pileler arası boşluk, baş/son boşluk ve bitmiş değer.
// (Yarım pile geçmişte gösterilmez.)
function ozetMetni(r) {
  if (!r.tamam) return r.hata;
  return `${sayiYaz(r.pileSayisi)} pile · pile ${sayiYaz(r.pileOlcusu)} cm · ` +
    `boşluk ${sayiYaz(r.pileAraligi)} cm · baş/son ${sayiYaz(r.kenarBosluk)} cm · ` +
    `bitmiş ${sayiYaz(r.bitmisDeger)} cm`;
}

// Bir kayıt için liste satırı (li) oluşturur.
function kayitSatiriOlustur(kayit) {
  const li = document.createElement("li");
  li.className = "kayit";
  li.dataset.id = kayit.id;  // silerken hangi kayıt olduğunu buradan anlarız

  const metinler = document.createElement("div");

  const baslik = document.createElement("strong");
  const tur = PILE_TURLERI[kayit.tur];
  baslik.textContent = `${sayiYaz(kayit.baslangic)} → ${sayiYaz(kayit.bitis)} cm · ${tur ? tur.ad : kayit.tur}`;

  const ozet = document.createElement("div");
  ozet.className = "ozet";
  ozet.textContent = ozetMetni(hesapla(kayit.baslangic, kayit.bitis, kayit.tur));

  metinler.append(baslik, ozet);

  const silDugmesi = document.createElement("button");
  silDugmesi.type = "button";
  silDugmesi.className = "sil";
  silDugmesi.textContent = "Sil";
  silDugmesi.setAttribute("aria-label", `${sayiYaz(kayit.baslangic)} → ${sayiYaz(kayit.bitis)} kaydını sil`);

  li.append(metinler, silDugmesi);
  return li;
}

const tumunuSilDugmesi = document.getElementById("tumunuSil");
const silOnayi = document.getElementById("silOnayi");
const onayEvetDugmesi = document.getElementById("onayEvet");
const onayHayirDugmesi = document.getElementById("onayHayir");

// Depodaki kayıtları ekranda baştan çizer.
function listeyiGoster() {
  const kayitlar = kayitlariOku();
  listeBosYazisi.hidden = kayitlar.length > 0;
  tumunuSilDugmesi.hidden = kayitlar.length === 0;  // silinecek bir şey yoksa düğme görünmez
  silOnayi.hidden = true;                           // yenilenen listede onay sorusu kapalı başlar
  kayitListesi.replaceChildren(...kayitlar.map(kayitSatiriOlustur));
}

// "Tümünü sil" -> önce onay sorusunu göster, düğmeyi gizle.
tumunuSilDugmesi.addEventListener("click", () => {
  silOnayi.hidden = false;
  tumunuSilDugmesi.hidden = true;
});

// "Vazgeç" -> hiçbir şey silmeden eski görünüme dön.
onayHayirDugmesi.addEventListener("click", listeyiGoster);

// "Evet, sil" -> bütün kayıtları sil.
onayEvetDugmesi.addEventListener("click", () => {
  if (butunKayitlariSil()) {
    depoUyarisiTemizle();
  } else {
    depoUyarisiGoster("Silinemedi: tarayıcı kayıt alanına yazmaya izin vermiyor.");
  }
  listeyiGoster();
});

function depoUyarisiGoster(mesaj) {
  depoUyarisi.textContent = mesaj;
  depoUyarisi.hidden = false;
}

function depoUyarisiTemizle() {
  depoUyarisi.hidden = true;
}

// Tek dinleyici: listedeki herhangi bir "Sil" düğmesine basılınca çalışır.
kayitListesi.addEventListener("click", (olay) => {
  const dugme = olay.target.closest(".sil");
  if (!dugme) return;
  const id = dugme.closest(".kayit").dataset.id;
  if (!kayitSil(id)) depoUyarisiGoster("Silinemedi: tarayıcı kayıt alanına yazmaya izin vermiyor.");
  listeyiGoster();
});

form.addEventListener("submit", (olay) => {
  olay.preventDefault();  // sayfanın yeniden yüklenmesini engelle
  const baslangic = sayiOku(baslangicKutusu.value);
  const bitis = sayiOku(bitisKutusu.value);
  const tur = turSecici.value;
  const sonuc = hesapla(baslangic, bitis, tur);
  sonucuGoster(sonuc);

  // Yalnızca çözümü olan hesaplar kaydedilir.
  if (sonuc.tamam) {
    depoUyarisiTemizle();
    if (!kayitEkle(baslangic, bitis, tur)) {
      depoUyarisiGoster("Hesap kaydedilemedi: tarayıcı kayıt alanına yazmaya izin vermiyor.");
    }
    listeyiGoster();
  }
});

// Sayfa açılınca önceki kayıtları göster.
listeyiGoster();
