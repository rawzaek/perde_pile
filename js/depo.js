// depo.js
// Hesapların telefonda (tarayıcının localStorage'ında) saklanması.
// Kayda sonuç değil GİRDİLER yazılır: başlangıç, bitiş, pile türü.
// Sonuç her seferinde hesap.js'deki hesapla() ile yeniden hesaplanır.
// Hem tarayıcıda hem Node'da (test.js) çalışır.

const DEPO_ANAHTARI = "pileHesaplari";

// Tarayıcının depolama alanını verir. Erişim engellenmişse (gizlilik ayarı vb.) null döner.
function varsayilanDepo() {
  try {
    return globalThis.localStorage || null;
  } catch (hata) {
    return null;
  }
}

// Benzersiz bir kayıt numarası üretir.
function yeniId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

// Depodan okunan bir kaydın bozuk olup olmadığını denetler.
function kayitGecerliMi(kayit) {
  return Boolean(kayit) &&
    typeof kayit.id === "string" &&
    Number.isFinite(kayit.baslangic) &&
    Number.isFinite(kayit.bitis) &&
    typeof kayit.tur === "string" &&
    Number.isFinite(kayit.tarih);
}

// Tüm kayıtları okur, en yeni en başta. Depo boşsa, yoksa ya da bozuksa boş liste döner.
function kayitlariOku(depo = varsayilanDepo()) {
  if (!depo) return [];
  try {
    const ham = depo.getItem(DEPO_ANAHTARI);
    if (!ham) return [];
    const liste = JSON.parse(ham);
    if (!Array.isArray(liste)) return [];
    return liste.filter(kayitGecerliMi);
  } catch (hata) {
    return [];
  }
}

// Listeyi depoya yazar. Başarılıysa true, yazılamadıysa false döner.
function kayitlariYaz(liste, depo = varsayilanDepo()) {
  if (!depo) return false;
  try {
    depo.setItem(DEPO_ANAHTARI, JSON.stringify(liste));
    return true;
  } catch (hata) {
    return false;  // örneğin depo dolu ya da yazma kapalı
  }
}

// Yeni bir hesap kaydeder. Aynı ölçüler zaten kayıtlıysa ikinci kayıt açılmaz,
// eskisi silinip yenisi en üste konur. Başarılıysa true döner.
function kayitEkle(baslangic, bitis, tur, depo = varsayilanDepo()) {
  const kalanlar = kayitlariOku(depo).filter(
    (k) => !(k.baslangic === baslangic && k.bitis === bitis && k.tur === tur)
  );
  kalanlar.unshift({ id: yeniId(), baslangic, bitis, tur, tarih: Date.now() });
  return kayitlariYaz(kalanlar, depo);
}

// Verilen numaralı kaydı siler. Başarılıysa true döner.
function kayitSil(id, depo = varsayilanDepo()) {
  const kalanlar = kayitlariOku(depo).filter((k) => k.id !== id);
  return kayitlariYaz(kalanlar, depo);
}

// Tüm kayıtları siler (boş liste yazar). Başarılıysa true döner.
function butunKayitlariSil(depo = varsayilanDepo()) {
  return kayitlariYaz([], depo);
}

// Node'da (test.js) kullanılabilsin diye; tarayıcıda "module" yoktur, bu satır atlanır.
if (typeof module !== "undefined") {
  module.exports = { kayitlariOku, kayitlariYaz, kayitEkle, kayitSil, butunKayitlariSil, DEPO_ANAHTARI };
}
